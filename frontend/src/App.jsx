import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import GlobeLazy from './components/GlobeLazy';
import ProbabilityGauge from './components/ProbabilityGauge';
import Timeline from './components/Timeline';
import FactorsBreakdown from './components/FactorsBreakdown';
import Outlook3Day from './components/Outlook3Day';
import MLModal from './components/MLModal';
import GuideModal from './components/GuideModal';
import AuroraFormationSimulation from './components/AuroraFormationSimulation';
import { fetchAuroraForecast } from './services/api';
import { AlertCircle, RefreshCw, Radio } from 'lucide-react';

export default function App() {
  const [coords, setCoords] = useState({ lat: 69.65, lon: 18.96 });
  const [placeName, setPlaceName] = useState('Tromsø, Norway');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modals state
  const [isMLModalOpen, setIsMLModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  const loadForecast = async (latitude, longitude) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAuroraForecast(latitude, longitude);
      setData(res);
    } catch (err) {
      console.error('Forecast load error:', err);
      setError(err.message || 'Unable to load real-time space weather forecast.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForecast(coords.lat, coords.lon);
  }, [coords.lat, coords.lon]);

  const handleSelectCoords = ({ lat, lon, name }) => {
    setCoords({ lat, lon });
    if (name) setPlaceName(name);
  };

  return (
    <div className="min-h-screen bg-[#030305] text-zinc-100 selection:bg-cyan-500 selection:text-black flex flex-col font-sans">
      {/* Telemetry Header */}
      <Navbar
        kp={data?.current_kp}
        solarWind={data?.solar_wind}
        onOpenMLModal={() => setIsMLModalOpen(true)}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
      />

      {/* Main Content */}
      <main className="flex-1">
        <Hero
          currentCoords={coords}
          onSelectCoords={handleSelectCoords}
          loading={loading}
          placeName={placeName}
          onOpenMLModal={() => setIsMLModalOpen(true)}
          onOpenGuideModal={() => setIsGuideModalOpen(true)}
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-16 space-y-8">
          {/* Error State */}
          {error && (
            <div className="telemetry-card rounded-md p-6 border-rose-500/40 bg-rose-950/20 text-rose-200 flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-rose-400 mt-0.5 shrink-0" />
              <div className="flex-1">
                <h4 className="font-mono font-bold uppercase text-rose-300">Telemetry Link Disrupted</h4>
                <p className="text-xs text-rose-300/80 mt-1">{error}</p>
                <button
                  onClick={() => loadForecast(coords.lat, coords.lon)}
                  className="mt-3 inline-flex items-center space-x-1.5 font-mono text-xs font-bold uppercase tracking-wider px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 rounded text-rose-200 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry Link</span>
                </button>
              </div>
            </div>
          )}

          {/* 3D Earth Centerpiece with Dual Modes (Orbital & Ground Sky Cam) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-xs text-zinc-400 px-1">
              <span className="uppercase tracking-[0.2em] text-cyan-400 font-semibold">
                Atmospheric Reconnaissance // 3D Interactive Centerpiece
              </span>
              <span className="hidden sm:inline text-zinc-500 text-[11px]">
                DUAL-VIEW: ORBITAL 3D GLOBE & 1ST-PERSON GROUND SKY CAM
              </span>
            </div>
            <GlobeLazy
              targetCoords={coords}
              placeName={placeName}
              probabilityTonight={data?.probability_tonight || 0}
              kp={data?.current_kp || 3.0}
              cloudCover={data?.timeline?.[0]?.cloud_cover ?? 0}
              moonPhase={data?.moon_phase !== undefined ? data.moon_phase * 100 : (data?.outlook_3day?.[0]?.moon_illumination ?? 25)}
              canSee={data?.can_see}
              verdict={data?.verdict}
            />
          </div>

          {/* Loading Radar Skeleton if data is still fetching */}
          {loading && !data && (
            <div className="telemetry-card rounded-md p-16 flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative flex items-center justify-center">
                <div className="h-20 w-20 rounded-full border-2 border-cyan-400/20 border-t-cyan-400 animate-spin" />
                <Radio className="absolute h-6 w-6 text-cyan-400 animate-pulse" />
              </div>
              <div>
                <p className="font-mono text-sm font-bold uppercase tracking-widest text-white">
                  Syncing Planetary Telemetry...
                </p>
                <p className="font-mono text-xs text-zinc-500 mt-1">
                  Acquiring NOAA SWPC Ovation grid, Kp index, and Open-Meteo cloud layers
                </p>
              </div>
            </div>
          )}

          {/* Real Data Rendered */}
          {data && (
            <div className="space-y-8 animate-fade-in">
              {/* Primary Gauge */}
              <ProbabilityGauge
                probability={data.probability_tonight}
                verdict={data.verdict}
                verdictBadge={data.verdict_badge}
                color={data.color}
                summary={data.summary}
                bestWindow={data.best_window}
                modelEngine={data.model_engine}
              />

              {/* 12-Hour Timeline */}
              <Timeline timeline={data.timeline} />

              {/* Contributing Multi-Sensor Factors */}
              <FactorsBreakdown factors={data.factors} />

              {/* 3-Day Outlook */}
              <Outlook3Day outlook={data.outlook_3day} />
            </div>
          )}

          {/* Physics Formation Dynamics // Heliophysics Schematic (Shown At Last) */}
          <AuroraFormationSimulation />
        </div>
      </main>

      {/* SpaceX-styled Telemetry Footer */}
      <footer className="border-t border-white/10 bg-black/60 py-8 text-center text-xs font-mono text-zinc-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>AVF (Aurora Visible Forecast) // TELEMETRY SYSTEM</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <button onClick={() => setIsMLModalOpen(true)} className="hover:text-cyan-400 underline cursor-pointer">
              XGBoost ML Specs
            </button>
            <span>•</span>
            <button onClick={() => setIsGuideModalOpen(true)} className="hover:text-cyan-400 underline cursor-pointer">
              Operator UI Guide
            </button>
            <span>•</span>
            <span>NOAA Space Weather Prediction Center</span>
            <span>•</span>
            <span>Open-Meteo API</span>
            <span>•</span>
            <span>VIIRS Light Pollution Grid</span>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <MLModal
        isOpen={isMLModalOpen}
        onClose={() => setIsMLModalOpen(false)}
        data={data}
      />
      <GuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />
    </div>
  );
}
