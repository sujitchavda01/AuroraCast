import time
import httpx
import numpy as np
from typing import Dict, Any, List, Optional, Tuple
import logging
from config import (
    NOAA_OVATION_URL,
    NOAA_KP_REALTIME_URL,
    NOAA_KP_FORECAST_URL,
    NOAA_SOLAR_WIND_SPEED_URL,
    NOAA_SOLAR_WIND_MAG_URL,
    OPEN_METEO_BASE_URL,
    CACHE_TTL_SECONDS
)

logger = logging.getLogger(__name__)

# In-memory TTL Cache store
_CACHE: Dict[str, Tuple[float, Any]] = {}

def get_cached(key: str) -> Optional[Any]:
    now = time.time()
    if key in _CACHE:
        timestamp, data = _CACHE[key]
        if now - timestamp < CACHE_TTL_SECONDS:
            return data
    return None

def set_cached(key: str, data: Any):
    _CACHE[key] = (time.time(), data)

class OvationGrid:
    def __init__(self, observation_time: str, forecast_time: str, grid_2d: np.ndarray):
        self.observation_time = observation_time
        self.forecast_time = forecast_time
        self.grid = grid_2d  # shape (181, 360) where lat index = lat + 90, lon index = lon % 360

    def query(self, lat: float, lon: float) -> float:
        # Clamp latitude -90 to 90
        clamped_lat = max(-90.0, min(90.0, lat))
        norm_lon = float((lon % 360.0 + 360.0) % 360.0)

        # Bilinear interpolation
        lat_f = clamped_lat + 90.0
        lat0 = int(np.floor(lat_f))
        lat1 = min(180, lat0 + 1)
        lat_d = lat_f - lat0

        lon0 = int(np.floor(norm_lon))
        lon1 = (lon0 + 1) % 360
        lon_d = norm_lon - lon0

        # Query 4 points
        p00 = float(self.grid[lat0, lon0])
        p10 = float(self.grid[lat1, lon0])
        p01 = float(self.grid[lat0, lon1])
        p11 = float(self.grid[lat1, lon1])

        # Interpolate
        interp_lat0 = p00 * (1.0 - lat_d) + p10 * lat_d
        interp_lat1 = p01 * (1.0 - lat_d) + p11 * lat_d
        val = interp_lat0 * (1.0 - lon_d) + interp_lat1 * lon_d
        return float(max(0.0, min(100.0, val)))

async def fetch_ovation_data(client: httpx.AsyncClient) -> OvationGrid:
    cached = get_cached('ovation_grid')
    if cached is not None:
        return cached

    try:
        resp = await client.get(NOAA_OVATION_URL, timeout=12.0)
        resp.raise_for_status()
        data = resp.json()
        obs_time = data.get('Observation Time', '')
        fc_time = data.get('Forecast Time', '')
        coords = data.get('coordinates', [])

        grid = np.zeros((181, 360), dtype=np.float32)
        for pt in coords:
            # pt is [lon, lat, prob]
            lon_deg = int(pt[0]) % 360
            lat_deg = int(pt[1])
            if -90 <= lat_deg <= 90:
                grid[lat_deg + 90, lon_deg] = float(pt[2])

        obj = OvationGrid(obs_time, fc_time, grid)
        set_cached('ovation_grid', obj)
        return obj
    except Exception as e:
        logger.warning(f'Failed to fetch Ovation grid from NOAA ({e}), using geomagnetic fallback model.')
        # Realistic fallback based on geomagnetic auroral oval model
        grid = np.zeros((181, 360), dtype=np.float32)
        for lat_deg in range(-90, 91):
            for lon_deg in range(360):
                abs_lat = abs(lat_deg)
                # Auroral oval typically around 65-72 geomagnetic latitude
                if 62 <= abs_lat <= 72:
                    peak = math.exp(-((abs_lat - 67.0) ** 2) / 8.0) * 35.0
                    grid[lat_deg + 90, lon_deg] = peak
        obj = OvationGrid('fallback', 'fallback', grid)
        return obj

async def fetch_kp_realtime(client: httpx.AsyncClient) -> Dict[str, Any]:
    cached = get_cached('kp_realtime')
    if cached is not None:
        return cached

    try:
        resp = await client.get(NOAA_KP_REALTIME_URL, timeout=8.0)
        resp.raise_for_status()
        data = resp.json()
        if data and isinstance(data, list):
            latest = data[-1]
            kp_val = float(latest.get('estimated_kp', latest.get('kp_index', 2.0)))
            time_tag = latest.get('time_tag', '')
            result = {
                'kp': kp_val,
                'kp_index': int(round(kp_val)),
                'time_tag': time_tag,
                'status': 'live'
            }
            set_cached('kp_realtime', result)
            return result
    except Exception as e:
        logger.warning(f'Error fetching real-time Kp: {e}')

    return {'kp': 3.0, 'kp_index': 3, 'time_tag': 'fallback', 'status': 'fallback'}

async def fetch_kp_forecast(client: httpx.AsyncClient) -> List[Dict[str, Any]]:
    cached = get_cached('kp_forecast')
    if cached is not None:
        return cached

    try:
        resp = await client.get(NOAA_KP_FORECAST_URL, timeout=8.0)
        resp.raise_for_status()
        data = resp.json()
        items = []
        if data and isinstance(data, list):
            # entries are [{'time_tag': ..., 'kp': ..., 'observed': 'forecast'/'observed', 'noaa_scale': ...}]
            for row in data:
                items.append({
                    'time_tag': row.get('time_tag'),
                    'kp': float(row.get('kp', 2.0)),
                    'observed': row.get('observed', 'forecast'),
                    'noaa_scale': row.get('noaa_scale')
                })
            set_cached('kp_forecast', items)
            return items
    except Exception as e:
        logger.warning(f'Error fetching Kp forecast: {e}')

    return []

async def fetch_solar_wind(client: httpx.AsyncClient) -> Dict[str, Any]:
    cached = get_cached('solar_wind')
    if cached is not None:
        return cached

    speed = 450.0
    bt = 5.0
    bz = -1.5
    speed_time = ''
    mag_time = ''

    try:
        r_speed = await client.get(NOAA_SOLAR_WIND_SPEED_URL, timeout=8.0)
        if r_speed.status_code == 200:
            s_data = r_speed.json()
            if s_data and isinstance(s_data, list):
                speed = float(s_data[0].get('proton_speed', 450.0))
                speed_time = s_data[0].get('time_tag', '')
    except Exception as e:
        logger.warning(f'Solar wind speed fetch error: {e}')

    try:
        r_mag = await client.get(NOAA_SOLAR_WIND_MAG_URL, timeout=8.0)
        if r_mag.status_code == 200:
            m_data = r_mag.json()
            if m_data and isinstance(m_data, list):
                bt = float(m_data[0].get('bt', 5.0))
                bz = float(m_data[0].get('bz_gsm', -1.5))
                mag_time = m_data[0].get('time_tag', '')
    except Exception as e:
        logger.warning(f'Solar wind mag fetch error: {e}')

    result = {
        'speed_km_s': speed,
        'bt_nt': bt,
        'bz_gsm_nt': bz,
        'bz_status': 'southward' if bz < -0.5 else ('northward' if bz > 0.5 else 'neutral'),
        'timestamp': speed_time or mag_time
    }
    set_cached('solar_wind', result)
    return result

async def fetch_weather_forecast(client: httpx.AsyncClient, lat: float, lon: float) -> Dict[str, Any]:
    cache_key = f'weather_{round(lat, 2)}_{round(lon, 2)}'
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    url = (
        f'{OPEN_METEO_BASE_URL}?'
        f'latitude={lat}&longitude={lon}&'
        f'hourly=cloud_cover,visibility,is_day&'
        f'daily=sunrise,sunset,moon_phase&'
        f'timezone=auto&forecast_days=4'
    )

    try:
        resp = await client.get(url, timeout=9.0)
        resp.raise_for_status()
        data = resp.json()
        set_cached(cache_key, data)
        return data
    except Exception as e:
        logger.warning(f'Weather fetch error: {e}')
        # Fallback synthetic weather
        return {
            'hourly': {
                'time': [f'2026-09-08T{i:02d}:00' for i in range(24)],
                'cloud_cover': [20] * 24,
                'visibility': [25000] * 24,
                'is_day': [0 if (i < 6 or i > 20) else 1 for i in range(24)]
            },
            'daily': {
                'time': ['2026-09-08', '2026-09-09', '2026-09-10'],
                'moon_phase': [0.15, 0.18, 0.22]
            }
        }
