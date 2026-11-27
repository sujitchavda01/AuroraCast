import uvicorn
import httpx
from fastapi import FastAPI, Query, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import Optional
import logging

from data_fetcher import (
    fetch_ovation_data,
    fetch_kp_realtime,
    fetch_kp_forecast,
    fetch_solar_wind,
    fetch_weather_forecast,
    _CACHE
)
from light_pollution import lookup_light_pollution
from model import build_forecast_response, get_xgb_model

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')
logger = logging.getLogger('auroracast')

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.client = httpx.AsyncClient(timeout=15.0)
    yield
    await app.state.client.aclose()

app = FastAPI(
    title='AuroraCast API',
    description='Visibility Probability Forecaster combining NOAA SWPC space weather, Open-Meteo weather, and VIIRS light pollution',
    version='1.0.0',
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

async def get_client(request: Optional[Request] = None) -> httpx.AsyncClient:
    if request and hasattr(request.app.state, 'client') and not request.app.state.client.is_closed:
        return request.app.state.client
    return httpx.AsyncClient(timeout=15.0)

@app.get('/api/health')
async def health_check():
    model_loaded = get_xgb_model() is not None
    return {
        'status': 'healthy',
        'service': 'AuroraCast API',
        'cache_entries': len(_CACHE),
        'ml_model_loaded': model_loaded
    }

@app.get('/api/forecast')
async def get_forecast(
    lat: float = Query(..., ge=-90.0, le=90.0, description='Latitude (-90 to 90)'),
    lon: float = Query(..., ge=-180.0, le=180.0, description='Longitude (-180 to 180)'),
    request: Request = None
):
    client = await get_client(request)
    should_close = not (request and hasattr(request.app.state, 'client') and not request.app.state.client.is_closed)
    try:
        ovation_grid = await fetch_ovation_data(client)
        kp_data = await fetch_kp_realtime(client)
        solar_wind = await fetch_solar_wind(client)
        weather = await fetch_weather_forecast(client, lat, lon)
        kp_forecast = await fetch_kp_forecast(client)

        light_poll = lookup_light_pollution(lat, lon)
        ovation_prob = ovation_grid.query(lat, lon)

        response = build_forecast_response(
            lat=lat,
            lon=lon,
            ovation_prob=ovation_prob,
            kp_data=kp_data,
            solar_wind=solar_wind,
            weather_data=weather,
            light_poll=light_poll,
            kp_forecast_items=kp_forecast
        )

        return response
    except Exception as e:
        logger.error(f'Error processing forecast for ({lat}, {lon}): {e}', exc_info=True)
        raise HTTPException(status_code=500, detail=f'Forecast calculation failed: {str(e)}')
    finally:
        if should_close and not client.is_closed:
            await client.aclose()

@app.get('/api/ovation-summary')
async def get_ovation_summary(request: Request = None):
    client = await get_client(request)
    should_close = not (request and hasattr(request.app.state, 'client') and not request.app.state.client.is_closed)
    try:
        ovation = await fetch_ovation_data(client)
        active_points = []
        for lat_deg in range(-90, 91, 3):
            for lon_deg in range(0, 360, 4):
                val = float(ovation.grid[lat_deg + 90, lon_deg])
                if val > 12.0:
                    active_points.append({
                        'lat': lat_deg,
                        'lon': lon_deg if lon_deg <= 180 else lon_deg - 360,
                        'val': round(val, 1)
                    })
        return {
            'observation_time': ovation.observation_time,
            'forecast_time': ovation.forecast_time,
            'active_points_count': len(active_points),
            'points': active_points
        }
    except Exception as e:
        logger.error(f'Error generating ovation summary: {e}')
        return {'points': []}
    finally:
        if should_close and not client.is_closed:
            await client.aclose()

if __name__ == '__main__':
    uvicorn.run('main:app', host='0.0.0.0', port=8000, reload=True)
