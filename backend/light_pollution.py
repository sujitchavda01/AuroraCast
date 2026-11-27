import json
import math
from typing import Dict, Any, Tuple
from config import LIGHT_POLLUTION_DATA_FILE

_LIGHT_DATA = None

def load_light_data():
    global _LIGHT_DATA
    if _LIGHT_DATA is None:
        try:
            with open(LIGHT_POLLUTION_DATA_FILE, 'r', encoding='utf-8') as f:
                _LIGHT_DATA = json.load(f)
        except Exception as e:
            _LIGHT_DATA = {'centers': [], 'metadata': {'baseline_pristine_bortle': 1.5, 'baseline_pristine_radiance': 0.02}}
    return _LIGHT_DATA

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth's radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def get_bortle_description(bortle: float) -> Tuple[int, str]:
    b = round(bortle)
    b = max(1, min(9, b))
    descriptions = {
        1: 'Class 1: Pristine Dark-Sky (Ideal)',
        2: 'Class 2: Truly Dark Sky Site',
        3: 'Class 3: Rural Sky',
        4: 'Class 4: Rural/Suburban Transition',
        5: 'Class 5: Suburban Sky',
        6: 'Class 6: Bright Suburban Sky',
        7: 'Class 7: Suburban/Urban Transition',
        8: 'Class 8: City Sky',
        9: 'Class 9: Inner-City Sky (Severe Pollution)'
    }
    return b, descriptions.get(b, f'Class {b}')

def lookup_light_pollution(lat: float, lon: float) -> Dict[str, Any]:
    data = load_light_data()
    centers = data.get('centers', [])
    baseline_rad = data.get('metadata', {}).get('baseline_pristine_radiance', 0.02)
    baseline_bortle = data.get('metadata', {}).get('baseline_pristine_bortle', 1.5)

    # If coordinate is high latitude / polar remote, baseline is very dark
    abs_lat = abs(lat)
    if abs_lat > 65:
        baseline_bortle = 1.2
        baseline_rad = 0.01

    total_artificial_rad = 0.0
    nearest_center_name = None
    nearest_dist = 99999.0

    for center in centers:
        dist = haversine_distance_km(lat, lon, center['lat'], center['lon'])
        if dist < nearest_dist:
            nearest_dist = dist
            nearest_center_name = center['name']

        radius = center.get('radius_km', 25.0)
        core_rad = center.get('core_rad', 10.0)

        # Garstang-like dome decay: radiance drops off with squared ratio + exponential atmospheric attenuation
        if dist < radius * 4.0:
            norm_dist = dist / max(radius, 1.0)
            dome_factor = 1.0 / (1.0 + (norm_dist ** 2.2))
            # Atmospheric extinction factor beyond the immediate urban core
            extinction = math.exp(-dist / (radius * 2.5))
            contrib = core_rad * dome_factor * extinction
            total_artificial_rad += contrib

    effective_radiance = baseline_rad + total_artificial_rad

    # Calibrate to Bortle scale from artificial radiance (mcd/m^2)
    # Ref: Falchi et al. 2016 World Atlas conversion
    if effective_radiance < 0.03:
        bortle = 1.0 + (effective_radiance / 0.03) * 0.5
    elif effective_radiance < 0.10:
        bortle = 1.5 + ((effective_radiance - 0.03) / 0.07) * 0.9
    elif effective_radiance < 0.35:
        bortle = 2.4 + ((effective_radiance - 0.10) / 0.25) * 1.0
    elif effective_radiance < 1.0:
        bortle = 3.4 + ((effective_radiance - 0.35) / 0.65) * 1.0
    elif effective_radiance < 3.0:
        bortle = 4.4 + ((effective_radiance - 1.0) / 2.0) * 1.2
    elif effective_radiance < 7.0:
        bortle = 5.6 + ((effective_radiance - 3.0) / 4.0) * 1.2
    elif effective_radiance < 16.0:
        bortle = 6.8 + ((effective_radiance - 7.0) / 9.0) * 1.1
    elif effective_radiance < 30.0:
        bortle = 7.9 + ((effective_radiance - 16.0) / 14.0) * 0.9
    else:
        bortle = min(9.0, 8.8 + ((effective_radiance - 30.0) / 30.0) * 0.2)

    bortle_class, description = get_bortle_description(bortle)

    return {
        'bortle_class': bortle_class,
        'bortle_score': round(bortle, 2),
        'description': description,
        'artificial_radiance': round(effective_radiance, 3),
        'nearest_urban_hub': nearest_center_name,
        'distance_to_hub_km': round(nearest_dist, 1) if nearest_dist < 5000 else None
    }
