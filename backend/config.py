import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
DATA_DIR = ROOT_DIR / 'data'

LIGHT_POLLUTION_DATA_FILE = DATA_DIR / 'light_pollution_grid.json'
MODEL_FILE = BASE_DIR / 'aurora_sighting_model.json'

CACHE_TTL_SECONDS = 300  # 5 minutes cache for dynamic APIs

# NOAA SWPC Endpoints
NOAA_KP_REALTIME_URL = 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json'
NOAA_KP_FORECAST_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json'
NOAA_OVATION_URL = 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json'
NOAA_SOLAR_WIND_SPEED_URL = 'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json'
NOAA_SOLAR_WIND_MAG_URL = 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json'

# Open-Meteo Endpoint
OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast'
