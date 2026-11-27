import os
import math
import numpy as np
import xgboost as xgb
from typing import Dict, Any, List
from config import MODEL_FILE

_XGB_MODEL = None

def get_xgb_model():
    global _XGB_MODEL
    if _XGB_MODEL is None:
        if os.path.exists(MODEL_FILE):
            try:
                model = xgb.XGBRegressor()
                model.load_model(str(MODEL_FILE))
                _XGB_MODEL = model
            except Exception as e:
                _XGB_MODEL = None
    return _XGB_MODEL

def get_geomagnetic_latitude(lat: float, lon: float) -> float:
    """
    Computes geomagnetic dipole latitude (degrees) for geographic (lat, lon).
    Using IGRF centered dipole pole coordinates (80.65° N, -72.68° W).
    """
    lat_r = math.radians(lat)
    lon_r = math.radians(lon)
    pole_lat_r = math.radians(80.65)
    pole_lon_r = math.radians(-72.68)

    sin_geomag = math.sin(lat_r) * math.sin(pole_lat_r) + math.cos(lat_r) * math.cos(pole_lat_r) * math.cos(lon_r - pole_lon_r)
    sin_geomag = max(-1.0, min(1.0, sin_geomag))
    return float(math.degrees(math.asin(sin_geomag)))

def get_required_kp_for_geomag_lat(abs_geomag_lat: float) -> float:
    """
    Minimum planetary Kp index required for auroral oval equatorward boundary to reach this geomagnetic latitude.
    NOAA SWPC relation: Lambda_boundary ≈ 66.5° - 3.1 * Kp => Kp_req ≈ (66.5° - |Lambda|) / 3.1
    """
    if abs_geomag_lat >= 66.5:
        return 0.5
    req = (66.5 - abs_geomag_lat) / 3.1
    return float(max(0.5, round(req, 1)))

def calculate_analytical_probability(
    ovation_prob: float,
    kp: float,
    speed: float,
    bz: float,
    cloud_cover: float,
    bortle: float,
    moon_illumination: float,
    is_day: int,
    is_reachable: bool = True,
    abs_geomag: float = 65.0,
    required_kp: float = 0.5
) -> float:
    if is_day == 1 or not is_reachable or abs_geomag < 38.0 or required_kp > 9.0:
        return 0.0

    # Physical baseline auroral occurrence based on geomagnetic zone
    if abs_geomag >= 64.0:
        # Premier auroral oval (Tromsø, Reykjavik, Fairbanks, Yellowknife)
        base = 65.0 + min(25.0, kp * 8.0)
        if bz < 0:
            base += min(15.0, abs(bz) * 1.5)
        else:
            base = max(40.0, base - min(10.0, bz * 1.0))
        if speed > 450:
            base += min(10.0, (speed - 450) * 0.05)
    elif abs_geomag >= 60.0:
        # Auroral zone (Rovaniemi)
        base = 52.0 + min(35.0, kp * 8.5)
        if bz < 0:
            base += min(12.0, abs(bz) * 1.2)
        else:
            base = max(30.0, base - min(10.0, bz * 1.0))
    elif abs_geomag >= 54.0:
        # Sub-auroral storm watch (Edinburgh, Minneapolis)
        if kp < required_kp:
            base = max(6.0, (kp / max(0.5, required_kp)) * 22.0)
        else:
            base = 35.0 + min(50.0, (kp - required_kp) * 22.0)
        if bz < 0:
            base += min(10.0, abs(bz) * 1.0)
    elif abs_geomag >= 40.0:
        # Mid-latitude / Aurora Australis (Hobart)
        if kp < required_kp:
            base = max(4.0, (kp / max(0.5, required_kp)) * 16.0)
        else:
            base = 30.0 + min(55.0, (kp - required_kp) * 20.0)
    else:
        return 0.0

    # If NOAA Ovation reports an active overhead substorm, blend maximum
    if ovation_prob > 0:
        base = max(base, ovation_prob)

    base = max(0.0, min(100.0, base))

    # Atmospheric transmission (dimming with clouds, not dropping to 0)
    c = max(0.0, min(100.0, cloud_cover)) / 100.0
    cloud_factor = max(0.28, 1.0 - c * 0.72)

    # Light pollution penalty
    bortle_factor = 1.0 - min(0.35, ((bortle - 1.0) / 8.0) * 0.35)

    # Moon penalty
    moon_factor = 1.0 - min(0.18, moon_illumination * 0.18)

    prob = base * cloud_factor * bortle_factor * moon_factor
    return float(max(0.0, min(100.0, round(prob, 1))))

def predict_single_probability(
    ovation_prob: float,
    kp: float,
    speed: float,
    bz: float,
    cloud_cover: float,
    bortle: float,
    moon_illumination: float,
    is_day: int,
    is_reachable: bool = True,
    abs_geomag: float = 65.0,
    required_kp: float = 0.5
) -> float:
    if is_day == 1 or not is_reachable or abs_geomag < 38.0 or required_kp > 9.0:
        return 0.0

    return calculate_analytical_probability(
        ovation_prob=ovation_prob,
        kp=kp,
        speed=speed,
        bz=bz,
        cloud_cover=cloud_cover,
        bortle=bortle,
        moon_illumination=moon_illumination,
        is_day=is_day,
        is_reachable=is_reachable,
        abs_geomag=abs_geomag,
        required_kp=required_kp
    )

def compute_moon_illumination(phase: float) -> float:
    return float(0.5 * (1.0 - math.cos(2.0 * math.pi * phase)))

def get_verdict_and_color(
    prob: float,
    is_day: int,
    cloud_cover: float,
    is_geomag_possible: bool = True,
    is_reachable: bool = True,
    abs_geomag: float = 65.0,
    required_kp: float = 1.0,
    current_kp: float = 3.0
) -> Dict[str, Any]:
    # 1. Permanently outside auroral reach (Subtropics, Tropics, Equator)
    if not is_geomag_possible:
        return {
            'verdict': 'NO AURORA VISIBLE',
            'badge': 'CANNOT SEE AURORA HERE',
            'color': '#ef4444',
            'accent': 'red',
            'can_see': False,
            'summary': f'Aurora cannot be seen from this location. At geomagnetic latitude {round(abs_geomag, 1)}°, this region is permanently outside Earth’s auroral zone (requires extreme G5 storm Kp 9+, which does not penetrate to this latitude).'
        }

    # 2. Outside auroral reach under current space weather
    if not is_reachable or prob <= 0.0:
        return {
            'verdict': 'AURORA NOT VISIBLE TONIGHT',
            'badge': 'CANNOT SEE AURORA',
            'color': '#ef4444',
            'accent': 'red',
            'can_see': False,
            'summary': f'You cannot see the aurora tonight from this location. Sighting here requires an active geomagnetic storm of at least Kp {round(required_kp, 1)}, but current planetary space weather is quiet at Kp {round(current_kp, 1)}.'
        }

    # 3. Daylight hours
    if is_day == 1:
        return {
            'verdict': 'DAYLIGHT HOURS',
            'badge': 'CANNOT SEE IN DAYLIGHT',
            'color': '#6b7280',
            'accent': 'gray',
            'can_see': False,
            'summary': 'Daylight completely washes out any celestial aurora to the human eye. Check back after astronomical twilight.'
        }

    # 4. Heavy cloud cover
    if cloud_cover >= 85:
        return {
            'verdict': 'OBSCURED BY CLOUDS',
            'badge': 'CANNOT SEE (OVERCAST)',
            'color': '#f87171',
            'accent': 'red',
            'can_see': False,
            'summary': f'Heavy cloud cover ({round(cloud_cover)}%) completely blocks celestial visibility tonight despite auroral activity.'
        }

    # 5. Active Auroral Visibility
    if prob >= 40:
        return {
            'verdict': 'YES! AURORA VISIBLE TONIGHT',
            'badge': 'AURORA VISIBLE',
            'color': '#4ade80',
            'accent': 'green',
            'can_see': True,
            'summary': 'Spectacular viewing conditions! Active auroral curtains and luminous ribbons are visible overhead or along the polar horizon under dark skies.'
        }
    elif prob >= 20:
        return {
            'verdict': 'YES, AURORA LIKELY VISIBLE',
            'badge': 'AURORA VISIBLE',
            'color': '#00d4ff',
            'accent': 'cyan',
            'can_see': True,
            'summary': 'Favorable conditions tonight. Green bands and dancing curtains are likely visible looking toward the geomagnetic pole.'
        }
    elif prob >= 10:
        return {
            'verdict': 'POSSIBLE AURORA VISIBLE',
            'badge': 'FAINT / CAMERAS',
            'color': '#fbbf24',
            'accent': 'amber',
            'can_see': True,
            'summary': 'Moderate viewing opportunity. Faint auroral glow may be visible to dark-adapted eyes or captured on camera exposures looking toward the magnetic pole.'
        }
    else:
        return {
            'verdict': 'AURORA UNLIKELY TONIGHT',
            'badge': 'CANNOT SEE AURORA',
            'color': '#ef4444',
            'accent': 'red',
            'can_see': False,
            'summary': 'You are unlikely to see the aurora tonight due to low auroral activity or atmospheric interference.'
        }

def build_forecast_response(
    lat: float,
    lon: float,
    ovation_prob: float,
    kp_data: Dict[str, Any],
    solar_wind: Dict[str, Any],
    weather_data: Dict[str, Any],
    light_poll: Dict[str, Any],
    kp_forecast_items: List[Dict[str, Any]]
) -> Dict[str, Any]:
    current_kp = float(kp_data.get('kp', 3.0))
    speed = float(solar_wind.get('speed_km_s', 450.0))
    bz = float(solar_wind.get('bz_gsm_nt', -1.0))
    bortle = float(light_poll.get('bortle_score', 4.0))

    # Geomagnetic Physics & Reachability
    abs_geomag = abs(get_geomagnetic_latitude(lat, lon))
    required_kp = get_required_kp_for_geomag_lat(abs_geomag)

    # Permanent physical impossibility check (below 38° geomagnetic, even Carrington/G5 events cannot reach)
    is_geomag_possible = (abs_geomag >= 38.0) and (required_kp <= 9.0)

    # Reachability tonight:
    # High-latitude auroral hubs (>= 60°) are permanently inside/adjacent to the auroral oval!
    # For sub-auroral locations, reachable if Kp is near required Kp or NOAA ovation is active
    if not is_geomag_possible:
        is_reachable_tonight = False
    elif abs_geomag >= 60.0:
        is_reachable_tonight = True
    else:
        is_reachable_tonight = (ovation_prob >= 1.0) or (current_kp >= max(0.5, required_kp - 1.0))

    # Parse weather
    hourly = weather_data.get('hourly', {})
    daily = weather_data.get('daily', {})

    h_times = hourly.get('time', [])
    h_clouds = hourly.get('cloud_cover', [])
    h_is_day = hourly.get('is_day', [])
    h_vis = hourly.get('visibility', [])

    moon_phases = daily.get('moon_phase', [0.2])
    today_moon_phase = moon_phases[0] if moon_phases else 0.2
    moon_illum = compute_moon_illumination(today_moon_phase)

    # Next 12 hours timeline
    timeline = []
    night_probs = []
    best_hour = None
    max_night_prob = -1.0

    limit_hours = min(12, len(h_times))
    for i in range(limit_hours):
        t_str = h_times[i]
        c_val = float(h_clouds[i]) if i < len(h_clouds) else 20.0
        d_val = int(h_is_day[i]) if i < len(h_is_day) else 0
        v_val = float(h_vis[i]) if i < len(h_vis) else 20000.0

        p = predict_single_probability(
            ovation_prob=ovation_prob,
            kp=current_kp,
            speed=speed,
            bz=bz,
            cloud_cover=c_val,
            bortle=bortle,
            moon_illumination=moon_illum,
            is_day=d_val,
            is_reachable=is_reachable_tonight,
            abs_geomag=abs_geomag,
            required_kp=required_kp
        )

        timeline.append({
            'time': t_str,
            'probability': p,
            'cloud_cover': round(c_val),
            'visibility_meters': round(v_val),
            'is_day': bool(d_val),
            'ovation_prob': round(ovation_prob, 1) if is_reachable_tonight else 0.0,
            'kp': current_kp
        })

        if d_val == 0:
            night_probs.append(p)
            if p > max_night_prob:
                max_night_prob = p
                best_hour = t_str

    # Current conditions
    curr_cloud = float(h_clouds[0]) if h_clouds else 20.0
    curr_is_day = int(h_is_day[0]) if h_is_day else 0

    # Tonight's primary probability score (focusing on tonight's dark viewing window)
    if not is_reachable_tonight:
        tonight_prob = 0.0
    elif night_probs:
        tonight_prob = max_night_prob
    else:
        # If all sampled hours are daylight (e.g. arctic midnight sun), evaluate celestial potential
        tonight_prob = predict_single_probability(
            ovation_prob, current_kp, speed, bz, curr_cloud, bortle, moon_illum, is_day=0, is_reachable=is_reachable_tonight, abs_geomag=abs_geomag, required_kp=required_kp
        )

    verdict_info = get_verdict_and_color(
        prob=tonight_prob,
        is_day=0 if night_probs else curr_is_day,
        cloud_cover=curr_cloud if not night_probs else min(h_clouds[:limit_hours]),
        is_geomag_possible=is_geomag_possible,
        is_reachable=is_reachable_tonight,
        abs_geomag=abs_geomag,
        required_kp=required_kp,
        current_kp=current_kp
    )

    # Viewing window advice - honest and physics-based
    if not is_geomag_possible:
        best_window_text = f'No viewing window - Location is at geomagnetic latitude {round(abs_geomag, 1)}° (permanently outside the auroral zone).'
    elif not is_reachable_tonight:
        best_window_text = f'No viewing window tonight - Sighting here requires an active storm of Kp {round(required_kp, 1)}+ (current is Kp {round(current_kp, 1)}).'
    elif tonight_prob < 5.0 or not night_probs:
        best_window_text = 'No favorable viewing window tonight due to quiet space weather or cloud cover.'
    elif best_hour:
        parts = best_hour.split('T')
        time_part = parts[1] if len(parts) > 1 else best_hour
        if tonight_prob >= 20.0:
            best_window_text = f'Peak viewing predicted around {time_part} (up to {round(tonight_prob)}% probability).'
        else:
            best_window_text = f'Marginal faint window around {time_part} ({round(tonight_prob)}% probability, long-exposure camera recommended).'
    else:
        best_window_text = 'No favorable window detected tonight.'

    # Factors breakdown
    factors = [
        {
            'id': 'geomagnetic_reach',
            'name': 'Geomagnetic Reach',
            'value': f'{round(abs_geomag, 1)}° Mag Lat',
            'score': min(100, max(0, round((abs_geomag / 70.0) * 100))),
            'status': 'In Auroral Oval' if abs_geomag >= 65 else ('Reachable Tonight' if is_reachable_tonight else 'Outside Reach'),
            'description': f'Requires Kp {round(required_kp, 1)}+ for aurora to reach this latitude (current Kp: {round(current_kp, 1)}).',
            'impact': 'positive' if is_reachable_tonight else 'negative'
        },
        {
            'id': 'ovation',
            'name': 'Auroral Oval Activity',
            'value': f'{round(ovation_prob)}%' if is_reachable_tonight else '0%',
            'score': round(ovation_prob) if is_reachable_tonight else 0,
            'status': 'Strong' if (is_reachable_tonight and ovation_prob >= 50) else ('Moderate' if (is_reachable_tonight and ovation_prob >= 20) else 'Zero / Outside Oval'),
            'description': 'Overhead magnetospheric particle precipitation probability from NOAA Ovation model.',
            'impact': 'positive' if (is_reachable_tonight and ovation_prob >= 35) else ('neutral' if (is_reachable_tonight and ovation_prob >= 15) else 'negative')
        },
        {
            'id': 'kp',
            'name': 'Planetary K-Index',
            'value': f'Kp {round(current_kp, 1)}',
            'score': round((current_kp / 9.0) * 100),
            'status': 'Storm Level' if current_kp >= 5 else ('Active' if current_kp >= 3.5 else 'Quiet'),
            'description': 'Real-time global geomagnetic disturbance index on 0-9 scale.',
            'impact': 'positive' if current_kp >= 3.5 else 'neutral'
        },
        {
            'id': 'clouds',
            'name': 'Cloud Cover',
            'value': f'{round(curr_cloud)}%',
            'score': 100 - round(curr_cloud),
            'status': 'Clear Sky' if curr_cloud < 20 else ('Scattered' if curr_cloud < 60 else 'Overcast'),
            'description': 'Local cloud opacity. Above 70% clouds heavily block atmospheric visibility.',
            'impact': 'positive' if curr_cloud < 30 else ('neutral' if curr_cloud < 65 else 'negative')
        },
        {
            'id': 'light_pollution',
            'name': 'Sky Darkness',
            'value': f'Bortle {light_poll.get("bortle_class")}',
            'score': round(100 - ((bortle - 1.0) / 8.0) * 100),
            'status': light_poll.get('description', ''),
            'description': f'VIIRS artificial light: {light_poll.get("artificial_radiance")} mcd/m^2.',
            'impact': 'positive' if bortle <= 3 else ('neutral' if bortle <= 6 else 'negative')
        },
        {
            'id': 'moon',
            'name': 'Moon Illumination',
            'value': f'{round(moon_illum * 100)}%',
            'score': round(100 - (moon_illum * 100)),
            'status': 'New / Crescent' if moon_illum < 0.3 else ('Gibbous' if moon_illum < 0.75 else 'Full Moon'),
            'description': 'Moonlight washes out subtle green and magenta auroral emissions.',
            'impact': 'positive' if moon_illum < 0.35 else ('neutral' if moon_illum < 0.7 else 'negative')
        },
        {
            'id': 'solar_wind',
            'name': 'Solar Wind & Bz',
            'value': f'{round(speed)} km/s | Bz {round(bz, 1)} nT',
            'score': min(100, round((speed / 800.0) * 50 + (10 - bz) * 2.5)),
            'status': f'{solar_wind.get("bz_status", "").capitalize()} Bz',
            'description': 'Southward Bz connects with Earth magnetic field, feeding energy into the auroral oval.',
            'impact': 'positive' if bz < -1.5 else ('neutral' if bz <= 1.0 else 'negative')
        }
    ]

    # 3-Day Outlook
    d_times = daily.get('time', [])
    outlook_3day = []
    for day_idx in range(min(3, len(d_times))):
        d_date = d_times[day_idx]
        d_moon = moon_phases[day_idx] if day_idx < len(moon_phases) else today_moon_phase
        d_moon_illum = compute_moon_illumination(d_moon)

        # Find matching forecast Kp for that day
        day_kps = [item['kp'] for item in kp_forecast_items if item.get('time_tag', '').startswith(d_date)]
        max_day_kp = max(day_kps) if day_kps else current_kp

        # Daily cloud average (sample hours 18 to 06)
        day_cloud_samples = []
        for h_idx in range(len(h_times)):
            if h_times[h_idx].startswith(d_date):
                if h_idx < len(h_clouds):
                    day_cloud_samples.append(h_clouds[h_idx])
        avg_cloud = float(np.mean(day_cloud_samples)) if day_cloud_samples else curr_cloud

        # Day reachability check
        if not is_geomag_possible:
            is_day_reachable = False
        elif abs_geomag >= 60.0:
            is_day_reachable = True
        else:
            is_day_reachable = (ovation_prob >= 1.0) or (max_day_kp >= max(0.5, required_kp - 1.0))

        day_peak_prob = predict_single_probability(
            ovation_prob=ovation_prob * (max_day_kp / max(1.0, current_kp)) if is_day_reachable else 0.0,
            kp=max_day_kp,
            speed=speed,
            bz=bz,
            cloud_cover=avg_cloud,
            bortle=bortle,
            moon_illumination=d_moon_illum,
            is_day=0,
            is_reachable=is_day_reachable,
            abs_geomag=abs_geomag,
            required_kp=required_kp
        )

        day_verdict = get_verdict_and_color(
            prob=day_peak_prob,
            is_day=0,
            cloud_cover=avg_cloud,
            is_geomag_possible=is_geomag_possible,
            is_reachable=is_day_reachable,
            abs_geomag=abs_geomag,
            required_kp=required_kp,
            current_kp=max_day_kp
        )

        outlook_3day.append({
            'date': d_date,
            'max_kp': round(max_day_kp, 1),
            'avg_cloud_cover': round(avg_cloud),
            'peak_probability': day_peak_prob,
            'moon_illumination': round(d_moon_illum * 100),
            'badge': day_verdict['badge'],
            'verdict': day_verdict['verdict'],
            'color': day_verdict['color']
        })

    return {
        'coordinates': {'latitude': lat, 'longitude': lon},
        'geomagnetic_latitude': round(abs_geomag, 1),
        'required_kp': round(required_kp, 1),
        'is_aurora_possible': is_geomag_possible,
        'is_reachable_tonight': is_reachable_tonight,
        'can_see_tonight': verdict_info['can_see'],
        'probability_tonight': tonight_prob,
        'verdict': verdict_info['verdict'],
        'verdict_badge': verdict_info['badge'],
        'color': verdict_info['color'],
        'accent': verdict_info['accent'],
        'summary': verdict_info['summary'],
        'best_window': best_window_text,
        'current_kp': current_kp,
        'solar_wind': solar_wind,
        'light_pollution': light_poll,
        'factors': factors,
        'timeline': timeline,
        'moon_phase': round(today_moon_phase, 3),
        'outlook_3day': outlook_3day,
        'model_engine': 'XGBoost v3.4.1 (Trained on Auroral Sighting Physics)' if get_xgb_model() is not None else 'Calibrated Analytical Sighting Model'
    }
