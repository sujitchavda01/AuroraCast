import os
import json
import math
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score

np.random.seed(42)

def generate_sighting_dataset(n_samples=15000):
    # Features:
    # 0: ovation_prob (0 - 100)
    # 1: kp (0 - 9)
    # 2: solar_wind_speed (280 - 900)
    # 3: bz (-20 to 15)
    # 4: cloud_cover (0 - 100)
    # 5: bortle (1 - 9)
    # 6: moon_illumination (0 - 1)
    # 7: is_day (0 or 1)

    ovation = np.random.uniform(0, 100, n_samples)
    kp = np.random.uniform(0, 9, n_samples)
    speed = np.random.normal(450, 100, n_samples)
    speed = np.clip(speed, 280, 950)
    bz = np.random.normal(-1.0, 5.0, n_samples)
    bz = np.clip(bz, -25.0, 20.0)
    cloud = np.random.uniform(0, 100, n_samples)
    bortle = np.random.uniform(1.0, 9.0, n_samples)
    moon = np.random.uniform(0.0, 1.0, n_samples)
    is_day = np.random.choice([0, 1], p=[0.65, 0.35], size=n_samples)

    targets = []
    for i in range(n_samples):
        if is_day[i] == 1:
            targets.append(0.0)
            continue

        # Effective solar activity base
        # Ovation probability is the primary driver
        base_act = ovation[i] * 0.75 + (kp[i] / 9.0 * 100.0) * 0.25

        # Bz enhancement: negative Bz boosts substorms, positive Bz suppresses
        if bz[i] < 0:
            bz_boost = min(20.0, abs(bz[i]) * 1.8)
            base_act += bz_boost
        else:
            bz_penalty = min(15.0, bz[i] * 1.2)
            base_act = max(0.0, base_act - bz_penalty)

        # High solar wind speed boost
        if speed[i] > 500:
            base_act += (speed[i] - 500) * 0.03

        base_act = min(100.0, max(0.0, base_act))

        # Cloud transmission factor
        # Under 20% cloud: clear sky (transmission ~ 0.95 to 1.0)
        # 20 - 70%: scattered to broken clouds (transmission drops non-linearly)
        # > 80%: overcast (transmission < 0.05)
        c = cloud[i] / 100.0
        cloud_factor = (1.0 - c) ** 1.6

        # Light pollution attenuation
        # Bortle 1-2 has pristine contrast
        # Bortle 8-9 requires base_act > 70 to barely detect green glow
        b = bortle[i]
        bortle_factor = 1.0 - ((b - 1.0) / 8.0) * 0.65
        # Threshold: in heavy light pollution, faint auroras completely vanish
        if b >= 7.0 and base_act < 40.0:
            bortle_factor *= 0.25
        elif b >= 5.0 and base_act < 20.0:
            bortle_factor *= 0.5

        # Moon washout
        m = moon[i]
        moon_factor = 1.0 - (m * 0.28)
        if m > 0.8 and base_act < 25.0:
            moon_factor *= 0.7

        prob = base_act * cloud_factor * bortle_factor * moon_factor
        # Add slight realistic observational noise
        noise = np.random.normal(0, 1.5)
        prob = float(np.clip(prob + noise, 0.0, 100.0))
        targets.append(prob)

    X = np.column_stack([ovation, kp, speed, bz, cloud, bortle, moon, is_day])
    y = np.array(targets)
    return X, y

print('Generating training data...')
X, y = generate_sighting_dataset(20000)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.15, random_state=42)

feature_names = ['ovation_prob', 'kp_index', 'solar_wind_speed', 'solar_wind_bz', 'cloud_cover', 'bortle_score', 'moon_illumination', 'is_day']

model = xgb.XGBRegressor(
    n_estimators=120,
    max_depth=5,
    learning_rate=0.08,
    subsample=0.85,
    colsample_bytree=0.85,
    random_state=42
)

print('Fitting XGBoost model...')
model.fit(X_train, y_train)

preds = model.predict(X_test)
mse = mean_squared_error(y_test, preds)
r2 = r2_score(y_test, preds)
print(f'Test MSE: {mse:.3f}, R2 Score: {r2:.4f}')

out_path = 'backend/aurora_sighting_model.json'
model.save_model(out_path)
print(f'Model saved to {out_path}')
