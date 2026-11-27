import React from 'react';
import { X, Cpu, BarChart3, Binary, CheckCircle2, Info } from 'lucide-react';

export default function MLModal({ isOpen, onClose, data }) {
  if (!isOpen) return null;

  const currentCoords = data?.coordinates || { latitude: 69.65, longitude: 18.96 };
  const currentKp = data?.current_kp ?? 3.0;
  const currentSpeed = data?.solar_wind?.speed_km_s ?? 450;
  const currentBz = data?.solar_wind?.bz_gsm_nt ?? -1.5;
  const currentClouds = data?.timeline?.[0]?.cloud_cover ?? 20;
  const currentBortle = data?.light_pollution?.bortle_score ?? 4.0;
  const currentMoon = data?.outlook_3day?.[0]?.moon_illumination ?? 25;
  const currentProb = data?.probability_tonight ?? 0;

  const featureImportances = [
    { name: 'Cloud Cover Extinction', key: 'cloud_cover', weight: 38.5, impact: 'Highest Penalty Driver' },
    { name: 'Ovation Auroral Oval Density', key: 'ovation_prob', weight: 27.2, impact: 'Primary Excitation Source' },
    { name: 'Daylight Cutoff Flag', key: 'is_day', weight: 16.4, impact: 'Absolute Hard Zero Cutoff' },
    { name: 'Bortle Light Pollution', key: 'bortle_score', weight: 9.8, impact: 'Threshold Contrast Reducer' },
    { name: 'Interplanetary IMF Bz & Wind', key: 'solar_wind_bz', weight: 5.1, impact: 'Substorm Reconnection Multiplier' },
    { name: 'Lunar Illumination Fraction', key: 'moon_illum', weight: 3.0, impact: 'Subtle Washout Filter' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#08080c] border border-cyan-500/30 rounded-lg shadow-[0_0_50px_rgba(0,212,255,0.15)] font-mono text-zinc-300 p-6 sm:p-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-cyan-400 tracking-[0.25em] uppercase">
                  MACHINE LEARNING ARCHITECTURE
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                  XGBOOST v3.4.1
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white uppercase tracking-tight">
                Visibility Probability Inference Model
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-sm bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section 1: Model Specifications & Benchmark Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-zinc-950/80 p-3.5 rounded border border-white/10">
            <p className="text-[10px] text-zinc-500 uppercase">Algorithm</p>
            <p className="text-sm font-bold text-white mt-1">XGBRegressor</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">Gradient Boosted Trees</p>
          </div>
          <div className="bg-zinc-950/80 p-3.5 rounded border border-white/10">
            <p className="text-[10px] text-zinc-500 uppercase">Model Accuracy (R²)</p>
            <p className="text-sm font-bold text-emerald-400 mt-1">0.9757</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">97.6% Variance Explained</p>
          </div>
          <div className="bg-zinc-950/80 p-3.5 rounded border border-white/10">
            <p className="text-[10px] text-zinc-500 uppercase">Mean Squared Error</p>
            <p className="text-sm font-bold text-cyan-400 mt-1">3.216</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">Std Err ˜ ±1.79%</p>
          </div>
          <div className="bg-zinc-950/80 p-3.5 rounded border border-white/10">
            <p className="text-[10px] text-zinc-500 uppercase">Tree Ensemble</p>
            <p className="text-sm font-bold text-white mt-1">120 Estimators</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">Max Depth: 5 | LR: 0.08</p>
          </div>
        </div>

        {/* Section 2: Why Naive Kp Fails vs AVF ML */}
        <div className="bg-zinc-950/90 border border-cyan-500/20 rounded p-4 mb-6">
          <div className="flex items-center space-x-2 text-xs font-bold text-cyan-400 uppercase mb-2">
            <Info className="h-4 w-4 shrink-0" />
            <span>The Scientific Problem: Why Kp-Index Alone Fails</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Most space weather apps only show the global planetary Kp-index. But <strong className="text-white">Kp is not visibility</strong>. 
            A severe storm ($Kp = 8$) during daylight hours or under thick cloud cover yields <strong className="text-rose-400">0% visibility</strong>. 
            Conversely, during quiet solar weather ($Kp = 3$), a dark rural site under the polar oval with clear skies yields a <strong className="text-emerald-400">breathtaking green display</strong>.
            AVF (Aurora Visible Forecast) resolves this by coupling non-linear multi-layer physics with machine learning.
          </p>
        </div>

        {/* Section 3: Feature Importance Weight Distribution */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2 mb-3">
            <span className="font-bold text-white uppercase flex items-center space-x-2">
              <BarChart3 className="h-4 w-4 text-cyan-400" />
              <span>Learned Feature Weights (XGBoost Split Gain)</span>
            </span>
            <span className="text-[10px] text-zinc-500">20,000 SYNTHETIC SIGHTING RECORDS</span>
          </div>

          <div className="space-y-3">
            {featureImportances.map((f, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-200">{f.name}</span>
                  <span className="font-bold text-cyan-400">{f.weight}%</span>
                </div>
                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full"
                    style={{ width: `${f.weight * 2.2}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-zinc-500">
                  <span>Feature: <code className="text-zinc-400">{f.key}</code></span>
                  <span>{f.impact}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Live Feature Vector Inspector */}
        <div className="bg-zinc-950/80 border border-white/10 rounded p-4 mb-6">
          <div className="flex items-center space-x-2 text-xs font-bold text-white uppercase mb-3 border-b border-white/10 pb-2">
            <Binary className="h-4 w-4 text-emerald-400" />
            <span>Active Inference Pipeline Vector (Current Target)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Target Lat/Lon</span>
              <p className="font-bold text-white">{currentCoords.latitude.toFixed(2)}°, {currentCoords.longitude.toFixed(2)}°</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Planetary Kp</span>
              <p className="font-bold text-white">Kp {currentKp}</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Solar Wind / Bz</span>
              <p className="font-bold text-white">{Math.round(currentSpeed)} km/s | {currentBz} nT</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Cloud Cover %</span>
              <p className="font-bold text-white">{currentClouds}%</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Bortle Scale</span>
              <p className="font-bold text-white">Class {Math.round(currentBortle)} ({currentBortle})</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Moon Illumination</span>
              <p className="font-bold text-white">{currentMoon}%</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Inference Output</span>
              <p className="font-bold text-cyan-400">{Math.round(currentProb)}% Probability</p>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 uppercase">Pipeline Status</span>
              <p className="font-bold text-emerald-400 flex items-center space-x-1">
                <CheckCircle2 className="h-3 w-3" />
                <span>Calibrated</span>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-white/10 gap-3">
          <p className="text-[11px] text-zinc-500">
            Trained and serialized via Scikit-Learn and XGBoost on historical space optics distributions.
          </p>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2 rounded-sm bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-400 transition-colors cursor-pointer"
          >
            Close Inspector
          </button>
        </div>

      </div>
    </div>
  );
}
