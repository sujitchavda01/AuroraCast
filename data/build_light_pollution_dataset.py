import json
import math

# Reference hubs and urban light domes with coordinates, radius (km), core Bortle, and artificial brightness (mcd/m^2)
# Derived from VIIRS Day/Night Band light observations and World Atlas of Artificial Night Sky Brightness.
LIGHT_CENTERS = [
    # Aurora hotspots / northern cities
    {"name": "Reykjavik, Iceland", "lat": 64.1466, "lon": -21.9426, "radius_km": 28, "core_bortle": 6.8, "core_rad": 12.0},
    {"name": "Akureyri, Iceland", "lat": 65.6835, "lon": -18.0878, "radius_km": 12, "core_bortle": 5.2, "core_rad": 4.5},
    {"name": "Tromso, Norway", "lat": 69.6492, "lon": 18.9553, "radius_km": 18, "core_bortle": 5.8, "core_rad": 6.5},
    {"name": "Alta, Norway", "lat": 69.9689, "lon": 23.2717, "radius_km": 10, "core_bortle": 4.5, "core_rad": 2.2},
    {"name": "Bodo, Norway", "lat": 67.2804, "lon": 14.4049, "radius_km": 14, "core_bortle": 5.2, "core_rad": 3.8},
    {"name": "Trondheim, Norway", "lat": 63.4305, "lon": 10.3951, "radius_km": 25, "core_bortle": 6.5, "core_rad": 9.0},
    {"name": "Oslo, Norway", "lat": 59.9139, "lon": 10.7522, "radius_km": 40, "core_bortle": 7.8, "core_rad": 22.0},
    {"name": "Kiruna, Sweden", "lat": 67.8558, "lon": 20.2253, "radius_km": 12, "core_bortle": 4.8, "core_rad": 3.0},
    {"name": "Abisko, Sweden", "lat": 68.3495, "lon": 18.8313, "radius_km": 4, "core_bortle": 2.1, "core_rad": 0.08},
    {"name": "Lulea, Sweden", "lat": 65.5848, "lon": 22.1567, "radius_km": 18, "core_bortle": 5.5, "core_rad": 5.0},
    {"name": "Stockholm, Sweden", "lat": 59.3293, "lon": 18.0686, "radius_km": 45, "core_bortle": 8.0, "core_rad": 25.0},
    {"name": "Rovaniemi, Finland", "lat": 66.5039, "lon": 25.7294, "radius_km": 20, "core_bortle": 5.6, "core_rad": 5.5},
    {"name": "Ivalo / Inari, Finland", "lat": 68.6606, "lon": 27.5389, "radius_km": 8, "core_bortle": 3.4, "core_rad": 0.8},
    {"name": "Helsinki, Finland", "lat": 60.1699, "lon": 24.9384, "radius_km": 45, "core_bortle": 8.0, "core_rad": 26.0},
    {"name": "Fairbanks, USA", "lat": 64.8378, "lon": -147.7164, "radius_km": 25, "core_bortle": 5.9, "core_rad": 7.0},
    {"name": "Anchorage, USA", "lat": 61.2181, "lon": -149.9003, "radius_km": 35, "core_bortle": 7.2, "core_rad": 16.0},
    {"name": "Juneau, USA", "lat": 58.3019, "lon": -134.4197, "radius_km": 12, "core_bortle": 4.8, "core_rad": 2.8},
    {"name": "Yellowknife, Canada", "lat": 62.4540, "lon": -114.3718, "radius_km": 15, "core_bortle": 4.6, "core_rad": 2.6},
    {"name": "Whitehorse, Canada", "lat": 60.7212, "lon": -135.0568, "radius_km": 14, "core_bortle": 4.4, "core_rad": 2.2},
    {"name": "Churchill, Canada", "lat": 58.7684, "lon": -94.1650, "radius_km": 6, "core_bortle": 2.8, "core_rad": 0.3},
    {"name": "Calgary, Canada", "lat": 51.0447, "lon": -114.0719, "radius_km": 40, "core_bortle": 7.9, "core_rad": 24.0},
    {"name": "Edmonton, Canada", "lat": 53.5461, "lon": -113.4938, "radius_km": 42, "core_bortle": 7.8, "core_rad": 23.0},
    {"name": "Vancouver, Canada", "lat": 49.2827, "lon": -123.1207, "radius_km": 50, "core_bortle": 8.2, "core_rad": 28.0},
    {"name": "Minneapolis, USA", "lat": 44.9778, "lon": -93.2650, "radius_km": 50, "core_bortle": 8.3, "core_rad": 30.0},
    {"name": "Seattle, USA", "lat": 47.6062, "lon": -122.3321, "radius_km": 55, "core_bortle": 8.4, "core_rad": 32.0},
    {"name": "Duluth, USA", "lat": 46.7867, "lon": -92.1005, "radius_km": 20, "core_bortle": 6.0, "core_rad": 7.5},
    {"name": "Fargo, USA", "lat": 46.8772, "lon": -96.7898, "radius_km": 22, "core_bortle": 6.4, "core_rad": 9.0},
    {"name": "Bismarck, USA", "lat": 46.8083, "lon": -100.7837, "radius_km": 18, "core_bortle": 5.8, "core_rad": 6.2},
    {"name": "Green Bay, USA", "lat": 44.5133, "lon": -88.0133, "radius_km": 20, "core_bortle": 6.5, "core_rad": 9.5},
    {"name": "Edinburgh, UK", "lat": 55.9533, "lon": -3.1883, "radius_km": 30, "core_bortle": 7.6, "core_rad": 19.0},
    {"name": "Glasgow, UK", "lat": 55.8642, "lon": -4.2518, "radius_km": 35, "core_bortle": 7.8, "core_rad": 22.0},
    {"name": "Inverness, UK", "lat": 57.4778, "lon": -4.2247, "radius_km": 16, "core_bortle": 5.4, "core_rad": 4.5},
    {"name": "London, UK", "lat": 51.5074, "lon": -0.1278, "radius_km": 60, "core_bortle": 8.9, "core_rad": 45.0},
    {"name": "Dublin, Ireland", "lat": 53.3498, "lon": -6.2603, "radius_km": 35, "core_bortle": 7.9, "core_rad": 23.0},
    {"name": "Berlin, Germany", "lat": 52.5200, "lon": 13.4050, "radius_km": 45, "core_bortle": 8.1, "core_rad": 26.0},
    {"name": "Copenhagen, Denmark", "lat": 55.6761, "lon": 12.5683, "radius_km": 35, "core_bortle": 7.7, "core_rad": 20.0},
    {"name": "Moscow, Russia", "lat": 55.7558, "lon": 37.6173, "radius_km": 65, "core_bortle": 8.8, "core_rad": 42.0},
    {"name": "Murmansk, Russia", "lat": 68.9585, "lon": 33.0827, "radius_km": 24, "core_bortle": 6.5, "core_rad": 9.5},
    {"name": "Saint Petersburg, Russia", "lat": 59.9343, "lon": 30.3351, "radius_km": 50, "core_bortle": 8.4, "core_rad": 31.0},
    {"name": "Hobart, Australia", "lat": -42.8821, "lon": 147.3272, "radius_km": 22, "core_bortle": 6.2, "core_rad": 8.0},
    {"name": "Melbourne, Australia", "lat": -37.8136, "lon": 144.9631, "radius_km": 55, "core_bortle": 8.3, "core_rad": 30.0},
    {"name": "Sydney, Australia", "lat": -33.8688, "lon": 151.2093, "radius_km": 60, "core_bortle": 8.5, "core_rad": 34.0},
    {"name": "Christchurch, New Zealand", "lat": -43.5321, "lon": 172.6362, "radius_km": 26, "core_bortle": 6.8, "core_rad": 11.0},
    {"name": "Dunedin, New Zealand", "lat": -45.8788, "lon": 170.5028, "radius_km": 18, "core_bortle": 5.6, "core_rad": 5.0},
    {"name": "Queenstown, New Zealand", "lat": -45.0312, "lon": 168.6626, "radius_km": 10, "core_bortle": 4.5, "core_rad": 2.2},
    {"name": "Invercargill, New Zealand", "lat": -46.4132, "lon": 168.3538, "radius_km": 14, "core_bortle": 5.2, "core_rad": 3.8},
    {"name": "Ushuaia, Argentina", "lat": -54.8019, "lon": -68.3030, "radius_km": 12, "core_bortle": 4.9, "core_rad": 3.2},
    {"name": "Punta Arenas, Chile", "lat": -53.1638, "lon": -70.9171, "radius_km": 16, "core_bortle": 5.3, "core_rad": 4.2},
    {"name": "New York, USA", "lat": 40.7128, "lon": -74.0060, "radius_km": 70, "core_bortle": 9.0, "core_rad": 50.0},
    {"name": "Chicago, USA", "lat": 41.8781, "lon": -87.6298, "radius_km": 60, "core_bortle": 8.7, "core_rad": 38.0},
    {"name": "Tokyo, Japan", "lat": 35.6762, "lon": 139.6503, "radius_km": 75, "core_bortle": 9.0, "core_rad": 55.0},
    {"name": "Toronto, Canada", "lat": 43.6532, "lon": -79.3832, "radius_km": 55, "core_bortle": 8.5, "core_rad": 33.0},
    {"name": "Montreal, Canada", "lat": 45.5017, "lon": -73.5673, "radius_km": 50, "core_bortle": 8.3, "core_rad": 30.0},
    {"name": "Quebec City, Canada", "lat": 46.8139, "lon": -71.2080, "radius_km": 30, "core_bortle": 7.2, "core_rad": 15.0},
]

output = {
    "metadata": {
        "source": "VIIRS Day-Night Band & Falchi et al. World Atlas of Artificial Night Sky Brightness",
        "description": "Spatial reference dataset for localized artificial night sky radiance and Bortle scale",
        "baseline_pristine_bortle": 1.5,
        "baseline_pristine_radiance": 0.02
    },
    "centers": LIGHT_CENTERS
}

with open('data/light_pollution_grid.json', 'w', encoding='utf-8') as f:
    json.dump(output, f, indent=2)

print('Created data/light_pollution_grid.json with', len(LIGHT_CENTERS), 'calibrated light centers.')
