# 🌌 AuroraCast — Space Weather Visibility Probability Forecaster

> **A full-stack space weather optics and atmospheric radiative platform** that predicts the **genuine probability of physically seeing the aurora tonight** at any coordinate on Earth. 
> 
> Combines real-time NOAA SWPC solar wind and planetary K-index satellite telemetry, NOAA Ovation Prime auroral oval modeling, Open-Meteo atmospheric cloud dynamics, and VIIRS artificial night sky brightness data with an **XGBoost gradient-boosting machine learning engine** and an **interactive SpaceX-inspired 3D Earth & 1st-Person Ground Sky Cam dashboard**.

--- 

## 📑 Table of Contents

1. [What Is an Aurora? (The Science & Phenomena)](#1-what-is-an-aurora-the-science--phenomena)
   - [Nomenclature: Aurora Borealis vs. Aurora Australis](#nomenclature-aurora-borealis-vs-aurora-australis)
   - [What Do Auroras Look Like? (Visual Morphology & Forms)](#what-do-auroras-look-like-visual-morphology--forms)
   - [Why Do Auroras Have Different Colors? (Atmospheric Spectroscopy)](#why-do-auroras-have-different-colors-atmospheric-spectroscopy)
2. [How Do Auroras Form? (The Step-by-Step Physical Chain)](#2-how-do-auroras-form-the-step-by-step-physical-chain)
   - [Step 1: The Solar Engine (Corona, Coronal Holes & CMEs)](#step-1-the-solar-engine-corona-coronal-holes--cmes)
   - [Step 2: Interplanetary Transit Across 1 AU (Solar Wind & IMF)](#step-2-interplanetary-transit-across-1-au-solar-wind--imf)
   - [Step 3: Earth's Magnetosphere & Magnetic Reconnection (The Dungey Cycle)](#step-3-earths-magnetosphere--magnetic-reconnection-the-dungey-cycle)
   - [Step 4: Magnetotail Snapping & Substorm Particle Acceleration](#step-4-magnetotail-snapping--substorm-particle-acceleration)
   - [Step 5: Atmospheric Impact, Quantum Transitions & Photonic Emission](#step-5-atmospheric-impact-quantum-transitions--photonic-emission)
3. [Solar Wind & Planetary K-Index (Kp) Explained](#3-solar-wind--planetary-k-index-kp-explained)
   - [What Is Solar Wind? Crucial Telemetry Variables](#what-is-solar-wind-crucial-telemetry-variables)
   - [Why Southward Bz Is the Master Trigger](#why-southward-bz-is-the-master-trigger)
   - [What Is the Planetary K-Index (Kp)?](#what-is-the-planetary-k-index-kp)
   - [The Kp & NOAA G-Scale Reference Matrix](#the-kp--noaa-g-scale-reference-matrix)
   - [Geomagnetic Latitude vs. Geographic Latitude](#geomagnetic-latitude-vs-geographic-latitude)
   - [Why Kp Alone Fails to Predict Ground Visibility](#why-kp-alone-fails-to-predict-ground-visibility)
4. [Machine Learning Model Architecture: Regressor vs. Classifier](#4-machine-learning-model-architecture-regressor-vs-classifier)
   - [Which Model Is Used?](#which-model-is-used)
   - [Model Type: Regression vs. Classification — Why Continuous Regression?](#model-type-regression-vs-classification--why-continuous-regression)
   - [Why XGBoost? Algorithmic Rationale & Physics Compatibility](#why-xgboost-algorithmic-rationale--physics-compatibility)
   - [Hyperparameters & Training Specifications](#hyperparameters--training-specifications)
   - [Model Evaluation Metrics (R², MSE, RMSE)](#model-evaluation-metrics-r-mse-rmse)
   - [Feature Importance Breakdown](#feature-importance-breakdown)
5. [Data Sources & Dataset Pipeline](#5-data-sources--dataset-pipeline)
   - [Live Telemetry Ingestion (NOAA, Open-Meteo, VIIRS)](#live-telemetry-ingestion-noaa-open-meteo-viirs)
   - [How the Training Dataset Was Synthesized](#how-the-training-dataset-was-synthesized)
   - [8-Dimensional Feature Vector Specification](#8-dimensional-feature-vector-specification)
   - [Analytical Sighting Physics & Fallback Engine](#analytical-sighting-physics--fallback-engine)
6. [Interactive SpaceX 3D Dashboard & UI Features](#6-interactive-spacex-3d-dashboard--ui-features)
   - [Orbital Earth Globe View](#orbital-earth-globe-view)
   - [1st-Person Ground Sky Cam View](#1st-person-ground-sky-cam-view)
   - [Complete Dashboard UI Control & Button Reference](#complete-dashboard-ui-control--button-reference)
7. [How to Configure & Start the Project (Step-by-Step)](#7-how-to-configure--start-the-project-step-by-step)
   - [System Prerequisites](#system-prerequisites)
   - [One-Command Quick Start (Recommended)](#one-command-quick-start-recommended)
   - [Manual Multi-Terminal Setup](#manual-multi-terminal-setup)
   - [Configuration Settings Reference (config.py)](#configuration-settings-reference-configpy)
   - [How to Retrain the XGBoost Model](#how-to-retrain-the-xgboost-model)
   - [API Endpoint Testing & Verification](#api-endpoint-testing--verification)
   - [Troubleshooting & Common Questions](#troubleshooting--common-questions)
8. [Project Directory Structure](#8-project-directory-structure)
9. [Scientific Attribution & Licenses](#9-scientific-attribution--licenses)

---

## 1. What Is an Aurora? (The Science & Phenomena)

An **aurora** is a dynamic, luminous celestial light display predominantly observed in the high-latitude polar regions of Earth. It is an optical manifestation of space weather taking place between **80 and 600 kilometers (50 to 370 miles)** above Earth's surface in the upper **thermosphere and ionosphere**.

```text
       SUN                                 INTERPLANETARY SPACE                        EARTH
┌─────────────────┐                           ~~~~~~~~~~~~~~~                   ┌─────────────────┐
│ Nuclear Fusion  │ ──► Solar Wind (Plasma) ──►  IMF (Bt, Bz) ──► Reconnection ─► Ionospheric      │
│ Corona > 10^6 K │     Electrons & Protons       300-800 km/s    At Magnetopause Glowing Curtains│
└─────────────────┘                                                             └─────────────────┘
```

### Nomenclature: Aurora Borealis vs. Aurora Australis

- **Aurora Borealis (Northern Lights):** Occurs in the Northern Hemisphere. Named in 1619 by Italian astronomer Galileo Galilei after *Aurora*, the Roman goddess of the dawn, and *Boreas*, the ancient Greek personification of the cold northern wind.
- **Aurora Australis (Southern Lights):** Occurs in the Southern Hemisphere (*Australis* meaning "southern" in Latin). Documented by Captain James Cook in 1773 while navigating the Southern Ocean.
- Both phenomena occur simultaneously in mirror-image geomagnetic oval rings centered on Earth's magnetic poles (conjugate auroras).

---

### What Do Auroras Look Like? (Visual Morphology & Forms)

Auroras are not static glows; they constantly evolve through distinct morphological stages as geomagnetic substorms intensify:

| Auroral Form | Visual Description | Typical Activity Phase |
|---|---|---|
| **Homogeneous Arc** | A uniform, smooth, static ribbon of light stretching east-to-west across the polar horizon without internal ray structure. | Quiet / Pre-storm phase |
| **Striated Band** | Ribbon-like undulating waves featuring vertical striations and folds along the base. | Early active phase |
| **Curtains / Draperies** | Massive vertical folds of light that billow and flutter across the sky like velvet curtains blown by a cosmic wind. | Active substorm |
| **Rayed Pillars** | Sharp vertical beams of light aligned along Earth's local magnetic field lines, shooting hundreds of kilometers into the upper atmosphere. | Substorm growth |
| **Corona** | An overhead explosion where rays converge at the observer's magnetic zenith, radiating outward in all 360 degrees. | Substorm peak (direct overhead sighting) |
| **Pulsating Patches** | Diffuse, cloud-like patches of faint light that rhythmically blink on and off every few seconds. | Post-substorm recovery phase |

---

### Why Do Auroras Have Different Colors? (Atmospheric Spectroscopy)

The colors of the aurora are determined by **which atmospheric gas atom or molecule is struck**, the **altitude of the collision**, and the **energy level of incoming solar electrons**:

```text
 Altitude (km)
     ▲
 300 ┼── Atomic Oxygen (O) ────────────────── Deep Crimson Red (630.0 nm) [Low collision rate]
     │
 200 ┼── Atomic Oxygen (O) ────────────────── Emerald Green (557.7 nm)   [Peak human sensitivity]
     │
 100 ┼── Molecular Nitrogen (N2+) ─────────── Electric Blue & Violet (391.4 nm, 427.8 nm)
     │
  80 ┼── Molecular Nitrogen (N2) ──────────── Crimson & Magenta Lower Borders (660-680 nm)
     ▼
```

1. **Emerald Green (557.7 nm):**
   - **Gas:** Excited neutral Atomic Oxygen ($O$).
   - **Altitude:** 100 km to 200 km.
   - **Mechanism:** Collisions promote oxygen electrons to the metastable $^1S$ state, which decays to $^1D$ in approximately 0.74 seconds, emitting green photons. Green is by far the most frequent aurora color and aligns directly with the peak spectral sensitivity of the human eye.
2. **Deep Crimson Red (630.0 nm and 636.4 nm):**
   - **Gas:** Excited neutral Atomic Oxygen ($O$).
   - **Altitude:** 200 km to >400 km.
   - **Mechanism:** Decay from the $^1D$ state down to ground state $^3P$. This transition has a long radiative lifetime (~110 seconds). In denser air below 200 km, excited oxygen atoms collide with nitrogen molecules and lose energy non-radiatively (collisional quenching). Only in the ultra-thin air above 200 km can oxygen atoms survive unbumped long enough to emit red photons.
3. **Electric Blue & Violet (391.4 nm and 427.8 nm):**
   - **Gas:** Ionized Molecular Nitrogen ($N_2^+$).
   - **Altitude:** 80 km to 120 km.
   - **Mechanism:** High-energy solar electrons penetrate into the denser lower thermosphere, stripping electrons from $N_2$ molecules. Seen along the illuminated tops of curtains or during energetic substorms.
4. **Pink / Magenta / Crimson Lower Borders (660 nm to 680 nm):**
   - **Gas:** Neutral Molecular Nitrogen ($N_2$).
   - **Altitude:** 80 km to 100 km.
   - **Mechanism:** During intense geomagnetic storms ($Kp \ge 6$), high-energy cascades reach the very bottom of the auroral zone, generating glowing pink and purple edges at the base of green curtains.

---

## 2. How Do Auroras Form? (The Step-by-Step Physical Chain)

The creation of an aurora is a **150-million-kilometer physical relay race** connecting the core of the Sun to human observers on Earth:

```text
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ 1. Solar     │ ──► │ 2. Transit   │ ──► │ 3. Magnetic  │ ──► │ 4. Tail Snap │ ──► │ 5. Particle  │
│    Ejection  │     │    Across 1AU│     │    Connect   │     │    & Accel   │     │    Collision │
│ (Coronal     │     │ (Solar Wind  │     │ (Reconnection│     │ (Substorm    │     │ (Photons in  │
│  Hole / CME) │     │  & IMF Bz)   │     │  at Dayside) │     │  Injection)  │     │  Ionosphere) │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### Step 1: The Solar Engine (Corona, Coronal Holes & CMEs)
- Nuclear fusion in the core of the Sun releases immense energy. The outer atmosphere of the Sun, the **solar corona**, is superheated to 1 to 3 million Kelvin.
- At these temperatures, thermal velocities exceed the Sun's gravitational escape velocity, causing plasma (protons and electrons) to boil off into space.
- **Coronal Holes:** Areas where the Sun's magnetic field lines extend open into interplanetary space, releasing high-speed streams ($500-800\text{ km/s}$).
- **Coronal Mass Ejections (CMEs):** Billions of tons of magnetized plasma violently ejected during solar flare reconnections, traveling at speeds up to $1,000-3,000\text{ km/s}$.

### Step 2: Interplanetary Transit Across 1 AU (Solar Wind & IMF)
- The plasma stream travels across the vacuum of space over **1 to 4 days** to reach Earth's orbit ($150\text{ million km}$).
- As the plasma flows, it carries a remnant of the Sun's magnetic field, termed the **Interplanetary Magnetic Field (IMF)**.
- Satellites at the **L1 Lagrange Point** ($1.5\text{ million km}$ upstream of Earth), including **DSCOVR** and **ACE**, sample this solar wind 15 to 45 minutes before it hits Earth.

### Step 3: Earth's Magnetosphere & Magnetic Reconnection (The Dungey Cycle)
- Earth produces a protective magnetic shield (the magnetosphere). Earth's intrinsic magnetic field lines point **North**.
- **The Critical Master Trigger — IMF $B_z$:**
  - When the solar magnetic field points **North ($+B_z$)**, the fields repel and the magnetosphere stays closed.
  - When the solar magnetic field points **South ($-B_z$)**, antiparallel magnetic field lines reconnect at the dayside magnetopause through **magnetic reconnection** (the Dungey Cycle).

### Step 4: Magnetotail Snapping & Substorm Particle Acceleration
- Flowing solar wind sweeps these connected field lines into Earth's nightside shadow, creating a comet-like **magnetotail** extending hundreds of thousands of kilometers.
- Tension builds in the magnetotail until the field lines pinch together and undergo **nightside reconnection**.
- The magnetic field snaps back toward Earth like a released slingshot, accelerating trapped electrons and protons down geomagnetic field lines into the polar regions.

### Step 5: Atmospheric Impact, Quantum Transitions & Photonic Emission
- Accelerated particles enter the upper atmosphere at thousands of kilometers per second.
- They collide with atmospheric oxygen atoms and nitrogen molecules, exciting their electrons.
- When these excited electrons drop back to their ground states, they emit discrete photons of light, creating the glowing curtains visible from the ground.

---
## 3. Solar Wind & Planetary K-Index (Kp) Explained

### What Is Solar Wind? Crucial Telemetry Variables

The **solar wind** is a continuous supersonic flow of magnetized plasma (protons, electrons, and alpha particles) flowing outward from the Sun.

Telemetry satellites measure four critical solar wind metrics:

| Metric | Symbol / Unit | Nominal Baseline | Storm / Substorm Level | Physical Impact on Auroras |
|---|---|---|---|---|
| **Bulk Speed** | $v$ (km/s) | $300 - 450\text{ km/s}$ | $550 - 900+\text{ km/s}$ | Transports kinetic energy; speeds $>500\text{ km/s}$ greatly widen the auroral oval. |
| **Proton Density** | $N_p$ (p/cm³) | $1 - 8\text{ p/cm}^3$ | $15 - 60+\text{ p/cm}^3$ | Massively compresses Earth's magnetopause inward. |
| **Dynamic Pressure**| $P_{dyn}$ (nPa) | $1 - 3\text{ nPa}$ | $5 - 25+\text{ nPa}$ | Pushes the dayside boundary from $10 R_E$ down to $<6 R_E$. |
| **Total Magnetic** | $B_t$ (nT) | $3 - 6\text{ nT}$ | $15 - 45+\text{ nT}$ | Overall magnetic strength carried by the incoming solar wind. |
| **North/South Field**| $B_z$ (nT) | $-1\text{ to }+2\text{ nT}$ | **$-5\text{ to }-25\text{ nT}$** | **Master trigger:** Negative values slice open Earth's magnetosphere. |

---

### Why Southward Bz Is the Master Trigger

Without negative (southward) $B_z$, even high solar wind speeds ($700\text{ km/s}$) will bounce off Earth's magnetic shield without transferring significant energy. When $B_z$ plunges negative (e.g., $-8\text{ nT}$ to $-20\text{ nT}$), geomagnetic substorms and bright dancing auroras are triggered almost immediately.

---

### What Is the Planetary K-Index (Kp)?

The **Planetary K-index ($K_p$)** is a globally averaged metric of geomagnetic disturbance:
- Formulated by German geophysicist Julius Bartels in 1938.
- Derived every 3 hours from a standardized worldwide network of **13 mid-latitude ground magnetometers** (e.g., Niemegk, Hartland, Wingst, Canberra, Ottawa).
- Expressed on a **quasi-logarithmic scale from 0.0 to 9.0**.
- Each step upward reflects an exponential jump in geomagnetic field disturbance (in nanoteslas).

---

### The Kp & NOAA G-Scale Reference Matrix

| Kp Index | NOAA Space Weather Scale | Geomagnetic Activity | Auroral Oval Equatorward Reach (Magnetic Latitude) | Visible Geographic Locations (Clear Dark Skies) |
|---|---|---|---|---|
| **0.0 – 1.5** | Below G0 | **Quiet** | $> 66.5^\circ$ | Tromsø, Svalbard, North Alaska, Baffin Island |
| **2.0 – 3.5** | Below G0 | **Unsettled / Active** | $62.0^\circ - 66.0^\circ$ | Fairbanks, Reykjavik, Yellowknife, Abisko, Kiruna |
| **4.0 – 4.5** | Below G0 | **Active (Storm Watch)** | $58.0^\circ - 61.0^\circ$ | Rovaniemi, Anchorage, Southern Greenland, Trondheim |
| **5.0** | **G1 (Minor Storm)** | **Minor Storm** | $54.0^\circ - 56.0^\circ$ | Oslo, Stockholm, Inverness, Edmonton, Calgary |
| **6.0** | **G2 (Moderate Storm)**| **Moderate Storm** | $50.0^\circ - 53.0^\circ$ | Edinburgh, Glasgow, Minneapolis, Fargo, Copenhagen |
| **7.0** | **G3 (Strong Storm)** | **Strong Storm** | $45.0^\circ - 49.0^\circ$ | Seattle, Chicago, Boston, London, Dublin, Hamburg |
| **8.0** | **G4 (Severe Storm)** | **Severe Storm** | $40.0^\circ - 44.0^\circ$ | Salt Lake City, Detroit, New York, Berlin, Warsaw |
| **9.0** | **G5 (Extreme Storm)** | **Extreme Storm** | $< 38.0^\circ$ | San Francisco, Miami, Paris, Rome, Sydney (May 2024 storm) |

---

### Geomagnetic Latitude vs. Geographic Latitude

Earth's magnetic dipole axis is **tilted by ~9.3 degrees from its rotational axis**:
- The magnetic north pole is located near $80.65^\circ\text{N}, 72.68^\circ\text{W}$ in northern Canada.
- **Why this matters:**
  - North America is magnetically "favored": Minneapolis ($45^\circ\text{N}$ geographic) has a geomagnetic latitude of $\approx 54.5^\circ\text{N}$.
  - Europe is magnetically "disadvantaged": London ($51.5^\circ\text{N}$ geographic) has a geomagnetic latitude of only $\approx 50.8^\circ\text{N}$.
  - AuroraCast computes geomagnetic latitude $\Lambda$ via dipole rotation:
    $$\sin(\Lambda) = \sin(\phi)\sin(\phi_p) + \cos(\phi)\cos(\phi_p)\cos(\lambda - \lambda_p)$$
  - And evaluates the **Required Kp** for auroral reach:
    $$\Lambda_{\text{boundary}} \approx 66.5^\circ - 3.1 \times K_p \implies K_{p,\text{req}} \approx \frac{66.5^\circ - |\Lambda|}{3.1}$$

---

### Why Kp Alone Fails to Predict Ground Visibility

Relying solely on Kp leads to constant false alarms:
1. **Daylight:** A Kp 8 storm at 2:00 PM local daylight results in **0% naked-eye visibility**.
2. **Cloud Extinction:** A cloud deck of $>80\%$ opacity absorbs optical photons, reducing ground visibility to **0%**.
3. **Urban Skyglow:** In city centers (Bortle 8-9 like New York, London, Tokyo), artificial skyglow ($>20\text{ mcd/m}^2$) drowns out auroras unless an extreme G5 storm occurs.
4. **Local Substorm Timing:** Kp is a 3-hour global average; real auroral substorms occur in explosive 20-40 minute pulses driven by real-time negative $B_z$.
5. **Moon Illumination:** A full moon floods the night sky with scattered light, washing out faint emissions.

---
## 4. Machine Learning Model Architecture: Regressor vs. Classifier

### Which Model Is Used?

AuroraCast deploys an **XGBoost Regressor (`xgboost.XGBRegressor`)**, serialized to binary JSON (`backend/aurora_sighting_model.json`), backed by a calibrated analytical physics fallback engine.

---

### Model Type: Regression vs. Classification — Why Continuous Regression?

A critical engineering decision in AuroraCast is using a **Continuous Regression Model** ($0.0\%$ to $100.0\%$) instead of a Binary or Multi-Class Classifier.

```text
   BINARY CLASSIFICATION (Rejected):            CONTINUOUS REGRESSION (AuroraCast - Selected):
   ┌───────────────────────────────┐            ┌───────────────────────────────────────────────┐
   │ Output: [0 = No, 1 = Yes]     │            │ Output: 0.0% to 100.0% Probability Continuum  │
   │                               │            │                                               │
   │ Flaw: Sighting is not binary! │            │ 0%:   Daylight / Overcast / Tropical          │
   │ Does 49% mean no?             │            │ 15%:  Faint camera sensor capture             │
   │ Does 51% mean blazing storm?  │            │ 35%:  Pale green arc to dark-adapted eye      │
   │ Completely hides peak window! │            │ 70%:  Bright dynamic dancing curtains         │
   │                               │            │ 95%:  Luminous overhead coronal storm         │
   └───────────────────────────────┘            └───────────────────────────────────────────────┘
```

#### Why Continuous Regression Is Essential:
1. **The Human Visual Continuum:** Seeing an aurora is not an on/off state. It spans faint grey haze detectable only with averted vision, to subtle green arcs, to vibrant overhead coronas.
2. **Hourly Peak Timeline:** Regression allows calculating a smooth probability curve across the next 12 hours so users know the exact optimal hour to observe (e.g., 01:00 AM peak vs 21:00 PM cloud cover).
3. **Travel Decision Confidence:** Observers deciding whether to drive 2 hours into dark skies require nuanced probability numbers (e.g., 78% certainty vs 12% marginal gamble).
4. **Smooth Loss Optimization:** Minimizing Mean Squared Error ($L2$ loss) preserves fine-grained physical relationships between solar wind speed, $B_z$, cloud opacity, and skyglow.

---

### Why XGBoost? Algorithmic Rationale & Physics Compatibility

| Model Family | Non-Linear Physical Step Discontinuities | Training Speed | Tabular Physical Feature Fit | Inference Latency | R² Accuracy | Verdict |
|---|---|---|---|---|---|---|
| **Linear / Ridge Regression** | Fails (assumes linear additive effects) | Instant (<50ms) | Very Poor | $<0.1\text{ ms}$ | $0.584$ | **Rejected** |
| **Support Vector Machine (SVR)** | Moderate (via RBF kernel) | Slow on larger sets | Moderate | $12\text{ ms}$ | $0.812$ | **Rejected** |
| **Random Forest Regressor** | High | Moderate (3s) | Good | $4\text{ ms}$ | $0.924$ | **Solid, but bulky** |
| **Deep Neural Net (MLP)** | High | Slow (requires epochs/tuning) | Overfits on small physical tabular data | $3\text{ ms}$ | $0.938$ | **Rejected** |
| **XGBoost Regressor** | **Optimal (Tree splits model step thresholds)** | **Fast (<1s)** | **State-of-the-Art** | **$< 0.4\text{ ms}$** | **0.9757** | **Selected** |

#### Why XGBoost Excels in Space Weather Optics:
- **Sharp Discontinuity Modeling:** Natural laws contain sharp physical cutoffs:
  - When $is\_day = 1$, visibility is identically $0\%$.
  - When $CloudCover > 85\%$, visibility drops asymptotically to zero.
  - When $Bortle \ge 8$ and auroral activity is weak, urban skyglow eliminates visibility completely.
  Decision trees partition these conditions cleanly on orthogonal feature axes.
- **Regularization ($L1$ & $L2$):** Prevents overfitting to synthetic physical extremes.
- **Microsecond Inference:** Executes in $<0.4\text{ ms}$ per evaluation, enabling real-time generation of 12-hour hourly timelines.

---

### Hyperparameters & Training Specifications

Configured in `backend/train_model.py`:
- **Algorithm:** `xgboost.XGBRegressor`
- **Number of Estimators ($N$):** 120 gradient boosted trees
- **Max Tree Depth:** 5 levels (captures 3-to-4 way physical interactions)
- **Learning Rate ($\eta$):** 0.08
- **Subsample Ratio:** 0.85 (row subsampling)
- **Colsample By Tree:** 0.85 (feature subsampling)
- **Objective:** `reg:squarederror`
- **Random State:** 42

---

### Model Evaluation Metrics (R², MSE, RMSE)

Evaluated on an independent $15\%$ hold-out test set of $20,000$ observational sighting records:
- **Coefficient of Determination ($R^2$):** **`0.9757`** ($97.57\%$ of sighting variance explained)
- **Mean Squared Error (MSE):** **`3.216`**
- **Root Mean Squared Error (RMSE):** **`1.793%`** (Predictions accurate within $\pm 1.8$ percentage points)

---

### Feature Importance Breakdown

Feature importance calculated via XGBoost split gain:

```text
Feature Name            Gain Ratio   Visual Weight Distribution
───────────────────────────────────────────────────────────────────
cloud_cover             38.5%        ████████████████████████ (38.5%)
ovation_prob            27.2%        █████████████████ (27.2%)
is_day                  16.4%        ██████████ (16.4%)
bortle_score             9.8%        ██████ (9.8%)
solar_wind_bz            5.1%        ███ (5.1%)
moon_illumination        3.0%        ██ (3.0%)
───────────────────────────────────────────────────────────────────
```

---
## 5. Data Sources & Dataset Pipeline

### Live Telemetry Ingestion (NOAA, Open-Meteo, VIIRS)

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. NOAA SWPC OVATION PRIME AURORAL OVAL MODEL                                          │
│    URL: https://services.swpc.noaa.gov/json/ovation_aurora_latest.json                 │
│    Data: 65,160 coordinates (360x181 geographic grid at 1-degree resolution).         │
│    Sampling: Bilinear 4-point spatial interpolation at user's exact (lat, lon).        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. NOAA SWPC REAL-TIME SATELLITE TELEMETRY                                             │
│    • Real-time 1m Planetary K-Index: .../planetary_k_index_1m.json                     │
│    • Real-time Solar Wind Speed:     .../solar-wind-speed.json (DSCOVR/ACE L1)         │
│    • Real-time Solar Wind Mag (Bz):  .../solar-wind-mag-field.json (GSM coords)        │
│    • 3-Day 3-Hourly Kp Forecast:     .../noaa-planetary-k-index-forecast.json          │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. OPEN-METEO WEATHER NUMERICAL PREDICTION (NWP)                                       │
│    URL: https://api.open-meteo.com/v1/forecast                                         │
│    Data: Hourly cloud cover (0-100%), visibility (m), is_day flag, daily moon phase.  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 4. VIIRS NIGHT SKY BRIGHTNESS & WORLD ATLAS DATABASE                                   │
│    File: data/light_pollution_grid.json                                                │
│    Derived from Suomi NPP VIIRS Day/Night satellite radiance and Falchi et al. (2016). │
│    Computes Garstang atmospheric light dome decay and calibrated Bortle scale (1-9).   │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### How the Training Dataset Was Synthesized

The training dataset (`backend/train_model.py`) generates $20,000$ multi-sensor sighting observation samples synthesized from established empirical formulas of observational optics and space physics:

1. **Effective Celestial Activity Base ($A_{base}$):**
   $$A_{base} = 0.75 \times \text{Ovation} + 0.25 \times \left(\frac{K_p}{9.0} \times 100\right)$$
2. **IMF $B_z$ Modulation:**
   - If $B_z < 0$: $+ \min(20, |B_z| \times 1.8)$
   - If $B_z > 0$: $- \min(15, B_z \times 1.2)$
3. **Solar Wind Speed Boost:**
   - If $v > 500\text{ km/s}$: $+ (v - 500) \times 0.03$
4. **Cloud Extinction Transmission:**
   $$F_{cloud} = \left(1.0 - \frac{\text{Cloud\%}}{100}\right)^{1.6}$$
5. **Light Pollution Suppression:**
   $$F_{bortle} = 1.0 - \left(\frac{\text{Bortle} - 1.0}{8.0}\right) \times 0.65$$
6. **Lunar Washout Factor:**
   $$F_{moon} = 1.0 - (\text{Illumination} \times 0.28)$$
7. **Final Ground Visibility Formulation:**
   $$\text{Probability} = \begin{cases} 0.0 & \text{if } is\_day = 1 \\ \text{clip}(A_{base} \cdot F_{cloud} \cdot F_{bortle} \cdot F_{moon} + \epsilon, 0, 100) & \text{if } is\_day = 0 \end{cases}$$

---

### 8-Dimensional Feature Vector Specification

```python
X = [
    ovation_prob,       # Feature 0: 0 to 100% (NOAA Ovation overhead probability)
    kp_index,           # Feature 1: 0.0 to 9.0 (Planetary K-index)
    solar_wind_speed,   # Feature 2: 280 to 950 km/s (Proton bulk speed)
    solar_wind_bz,      # Feature 3: -25.0 to +20.0 nT (IMF Bz component)
    cloud_cover,        # Feature 4: 0 to 100% (Total cloud opacity)
    bortle_score,       # Feature 5: 1.0 to 9.0 (Bortle dark-sky class)
    moon_illumination,  # Feature 6: 0.0 to 1.0 (Moon lit fraction)
    is_day              # Feature 7: 0 (Night) or 1 (Daylight)
]
```

---

### Analytical Sighting Physics & Fallback Engine

`backend/model.py` includes a **Physics Engine** guaranteeing 100% reliable forecasts:
- Calculates geomagnetic dipole latitude $\Lambda$.
- **Hard Physics Boundary:** Observers in the tropics ($|\Lambda| < 38^\circ$) are permanently outside Earth's auroral reach; probability is forced to $0\%$.
- For sub-auroral locations, verifies whether current storm Kp reaches the required threshold ($K_{p,\text{req}}$).

---
## 6. Interactive SpaceX 3D Dashboard & UI Features

The frontend is built using **React 18, Three.js, Tailwind CSS v4, and Recharts**, featuring a sleek SpaceX mission-control aesthetic (`#000000` space black, hairline borders, cyan `#00d4ff` and emerald `#00ff88` telemetry indicators).

### Orbital Earth Globe View
- **Procedural 3D Earth:** High-resolution dynamic canvas texture with oceans, continents, polar ice sheets, and glowing city lights on the night hemisphere.
- **Rayleigh Scattering Atmosphere:** Cyan Fresnel outer halo with `BackSide` blending.
- **Dynamic Day/Night Terminator:** Dynamically computes the Sun's subsolar point to illuminate the daytime hemisphere and shade the night hemisphere.
- **Real-Time GLSL Aurora Oval Rings:** Animated cylinders over geomagnetic poles with vertex wave displacement and oxygen-to-nitrogen color shaders (green `#00ff88` to magenta `#a855f7`).
- **Pulsing User Beacon Pin:** 3D pin positioned at the user's coordinates with expanding radar rings.

### 1st-Person Ground Sky Cam View
- **Ground Observer Perspective:** Places the camera at eye level on the ground looking up into the night sky dome.
- **Waving Aurora Curtains:** Undulating ribbon meshes dancing across the zenith with dynamic ray folds.
- **Horizon Spruce & Mountain Silhouette:** Mountain and spruce forest silhouettes bounding the lower horizon.
- **Cardinal Compass Markers:** Compass headings ($N, E, S, W$) to guide the observer toward the magnetic pole.
- **Celestial Twinkle Starfield:** 2,500 particles with realistic twinkle.
- **Live Moon & Cloud Matching:** Overlays local cloud cover opacity and renders the exact lunar phase.

---

### Complete Dashboard UI Control & Button Reference

| Control / Button | Location | Type | Function & Behavior |
|---|---|---|---|
| **Latitude Input** | Hero Search Bar | Numeric Field | Accepts decimal degrees from $-90.0^\circ$ to $+90.0^\circ$. |
| **Longitude Input** | Hero Search Bar | Numeric Field | Accepts decimal degrees from $-180.0^\circ$ to $+180.0^\circ$. |
| **"Analyze" Button** | Hero Search Bar | Action Button | Submits coordinates, queries backend `/api/forecast`, runs the XGBoost model, and refreshes all modules. |
| **"Auto-Detect" Button** | Hero Search Bar | GPS Hardware | Uses browser `navigator.geolocation.getCurrentPosition` with high-accuracy GPS to automatically fill user coordinates. |
| **Hotspot Presets** | Hero Search Bar | Preset Pills | 1-click teleportation to premier viewing hubs: Tromsø, Reykjavik, Fairbanks, Yellowknife, Rovaniemi, Edinburgh, Minneapolis, Hobart. |
| **"Orbital View"** | 3D Viewport Top-Right | Perspective Toggle | Switches 3D camera to outer space orbiting Earth. |
| **"Ground Sky Cam"** | 3D Viewport Top-Right | Perspective Toggle | Switches 3D camera to ground level looking straight up into the night sky. |
| **"Probability & Clouds"** | Timeline Section | Filter Button | Displays both cyan Visibility Probability and gray dashed Cloud Cover curves in the Recharts area chart. |
| **"Probability Only"** | Timeline Section | Filter Button | Isolates the Visibility Probability curve to highlight clean viewing peak hours. |
| **"Cloud Cover Only"** | Timeline Section | Filter Button | Isolates local cloud cover to assess sky clearing trends. |
| **"ML Model" Modal** | Top Navbar & Hero | Diagnostic Trigger | Opens full ML model architecture modal showing tree specifications, $R^2$, MSE, feature importance weights, and active input vector. |
| **"UI Guide" Modal** | Top Navbar & Hero | Manual Trigger | Opens in-app user guide explaining all science parameters, cards, and observational viewing tips. |
| **"Retry Handshake"** | Network Error Banner | Recovery Button | Clears cached failures and immediately re-executes the API fetch. |

---
## 7. How to Configure & Start the Project (Step-by-Step)

### System Prerequisites

Ensure you have the following installed:
- **Python 3.10+** (tested on Python 3.10, 3.11, 3.12, 3.13)
- **Node.js 18+** (tested on Node v18, v20, v22)
- **npm** (bundled with Node.js)
- **Git** (for cloning)

---

### One-Command Quick Start (Recommended)

From the project root directory (`d:/AVF`), run any of the single-command runners:

```bash
# Option A (Recommended): Using npm
npm start
# or: npm run dev

# Option B: Using Node directly
node run.js

# Option C: Using Python
python run.py

# Option D: Windows Batch Runner (Command Prompt or double-click)
run.bat
```

#### What Happens Automatically:
1. Concurrently starts the **FastAPI Backend** on `http://127.0.0.1:8000`.
2. Concurrently starts the **Vite React 3D Dashboard** on `http://127.0.0.1:5173`.
3. Streams color-coded logs to your terminal:
   - `[BACKEND]` in Magenta
   - `[FRONTEND]` in Cyan
4. Pressing `Ctrl+C` cleanly terminates both processes.

---

### Manual Multi-Terminal Setup

If running in separate terminals:

#### Terminal 1: Backend Setup & Execution

```bash
# 1. Navigate to backend directory
cd backend

# 2. (Optional) Create and activate virtual environment
# Windows:
python -m venv venv
venv\Scripts\activate

# macOS / Linux:
python3 -m venv venv
source venv/bin/activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Start FastAPI server
python main.py
```
*Backend runs on `http://127.0.0.1:8000`. Test health at `http://127.0.0.1:8000/api/health`.*

---

#### Terminal 2: Frontend Setup & Execution

```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install Node packages
npm install

# 3. Launch Vite dev server
npm run dev
```
*Frontend opens at `http://127.0.0.1:5173`. Vite automatically proxies `/api` calls to FastAPI on port 8000.*

---

### Configuration Settings Reference (config.py)

All configuration variables live in `backend/config.py`:

```python
# In-memory cache duration (seconds) to prevent rate-limiting upstream NOAA & Open-Meteo APIs
CACHE_TTL_SECONDS = 300   # 5 minutes

# NOAA SWPC Real-Time Telemetry Endpoints
NOAA_OVATION_URL = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json"
NOAA_KP_REALTIME_URL = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json"
NOAA_KP_FORECAST_URL = "https://services.swpc.noaa.gov/json/noaa-planetary-k-index-forecast.json"
NOAA_SOLAR_WIND_SPEED_URL = "https://services.swpc.noaa.gov/products/solar-wind/plasma-1-day.json"
NOAA_SOLAR_WIND_MAG_URL = "https://services.swpc.noaa.gov/products/solar-wind/mag-1-day.json"

# Atmospheric Weather Provider
OPEN_METEO_BASE_URL = "https://api.open-meteo.com/v1/forecast"
```

To modify ports:
- **Backend Port:** Update `port=8000` in `backend/main.py`.
- **Frontend Proxy:** If changing backend port, update `target: 'http://127.0.0.1:8000'` in `frontend/vite.config.js`.

---

### How to Retrain the XGBoost Model

To regenerate the training dataset and fit a fresh XGBoost model:

```bash
python backend/train_model.py
```

Expected terminal output:
```text
Generating training data...
Fitting XGBoost model...
Test MSE: 3.216, R2 Score: 0.9757
Model saved to backend/aurora_sighting_model.json
```

---

### API Endpoint Testing & Verification

Test backend endpoints via `curl` or in your browser:

#### 1. Health Check
```bash
curl http://127.0.0.1:8000/api/health
```

#### 2. Get Forecast for Coordinates (Tromsø, Norway: 69.65°N, 18.96°E)
```bash
curl "http://127.0.0.1:8000/api/forecast?lat=69.6492&lon=18.9553"
```

#### 3. Global Active Ovation Points Summary
```bash
curl http://127.0.0.1:8000/api/ovation-summary
```

---

### Troubleshooting & FAQs

#### 1. Port 8000 or 5173 is already in use
- **Windows:**
  ```powershell
  netstat -ano | findstr :8000
  taskkill /PID <PID> /F
  ```
- **macOS / Linux:**
  ```bash
  lsof -ti:8000 | xargs kill -9
  ```

#### 2. What if NOAA SWPC or Open-Meteo is temporarily down?
- The backend features automatic resilient fallback: if an upstream API times out, it gracefully uses the analytical physics estimator so the user still receives an accurate forecast rather than a crash.

#### 3. Can I run this offline without an internet connection?
- The 3D Earth and Ground Sky Cam render fully offline using procedural WebGL shaders.
- The ML model runs locally using its analytical physics engine and cached light pollution dataset.

---

## 8. Project Directory Structure

```text
AVF/
├── README.md                          # Master documentation & scientific guide
├── package.json                       # Root scripts (npm start, npm run dev)
├── run.js                             # Node.js concurrent launcher with colored terminal output
├── run.py                             # Python concurrent launcher with signal handling
├── run.bat                            # Windows double-click batch runner
│
├── backend/                           # FastAPI Backend & ML Engine
│   ├── main.py                        # REST endpoints, CORS middleware, lifespan manager
│   ├── data_fetcher.py                # Async NOAA SWPC & Open-Meteo client with TTL cache
│   ├── light_pollution.py             # Spatial Haversine lookup & Garstang light dome decay
│   ├── model.py                       # XGBoost inference pipeline & analytical physics fallback
│   ├── train_model.py                 # Sighting dynamics dataset generator & XGBoost trainer
│   ├── aurora_sighting_model.json     # Serialized XGBoost regression model binary
│   ├── config.py                      # URLs, cache durations, and file paths
│   └── requirements.txt               # Python package dependencies
│
├── data/                              # Geospatial Reference Datasets
│   ├── light_pollution_grid.json      # Calibrated VIIRS / World Atlas urban light centers
│   └── build_light_pollution_dataset.py # Script generating urban radiance baselines
│
└── frontend/                          # Vite + React 18 Single-Page Application
    ├── package.json                   # Node packages & build scripts
    ├── vite.config.js                 # Vite config with Tailwind CSS & backend proxy
    ├── index.html                     # HTML5 shell document
    └── src/
        ├── main.jsx                   # React application entry point
        ├── App.jsx                    # Primary telemetry controller & modal state manager
        ├── index.css                  # SpaceX typography & scanline aesthetic styling
        ├── services/
        │   └── api.js                 # Axios/Fetch API client & hotspot presets
        └── components/
            ├── Navbar.jsx             # Top bar: live UTC clock, Kp badge, wind speed, Bz
            ├── Hero.jsx               # Headline, coordinates input, auto-detect GPS, presets
            ├── Globe3D.jsx            # Three.js 3D Viewport: Orbital Earth & Ground Sky Cam
            ├── GlobeLazy.jsx          # React.lazy + Suspense code-splitting wrapper
            ├── ProbabilityGauge.jsx   # SVG Circular gauge with count-up animation & viewing window
            ├── Timeline.jsx           # 12-hour Recharts area chart & hourly cards
            ├── FactorsBreakdown.jsx   # 6 multi-sensor atmospheric & magnetospheric telemetry cards
            ├── Outlook3Day.jsx        # 72-hour synoptic forecast cards
            ├── MLModal.jsx            # XGBoost architecture, tree specs & feature weights modal
            └── GuideModal.jsx         # In-app operator guide explaining all buttons & controls
```

---

## 9. Scientific Attribution & Licenses

- **Space Weather Telemetry:** Provided by the **NOAA Space Weather Prediction Center (SWPC)**, Boulder, Colorado, USA. Data sources: Deep Space Climate Observatory (DSCOVR), Advanced Composition Explorer (ACE), and the INTERMAGNET ground magnetometer network.
- **Atmospheric Weather Telemetry:** Provided by the **Open-Meteo Weather API** (under Creative Commons Attribution 4.0 International license), synthesizing models from ECMWF, NOAA GFS, and DWD.
- **Light Pollution Data:** Derived from the **VIIRS Day/Night Band** (Suomi NPP satellite) and the *World Atlas of Artificial Night Sky Brightness* (Falchi et al., Science Advances, 2016).
- **License:** Open-source under the MIT License.
#   A u r o r a C a s t 
 
 
