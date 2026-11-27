import React, { useState } from 'react';
import { Crosshair, MapPin, Navigation, Cpu, BookOpen } from 'lucide-react';
import { POPULAR_LOCATIONS } from '../services/api';

export default function Hero({ currentCoords, onSelectCoords, loading, placeName, onOpenMLModal, onOpenGuideModal }) {
  const [latInput, setLatInput] = useState(currentCoords.lat.toString());
  const [lonInput, setLonInput] = useState(currentCoords.lon.toString());
  const [geoError, setGeoError] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const lat = parseFloat(latInput);
    const lon = parseFloat(lonInput);
    if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      setGeoError(null);
      onSelectCoords({ lat, lon, name: `Coordinates (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)` });
    } else {
      setGeoError('Please enter valid coordinates (-90 to 90 lat, -180 to 180 lon)');
    }
  };

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser');
      return;
    }
    setIsLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = parseFloat(pos.coords.latitude.toFixed(4));
        const lon = parseFloat(pos.coords.longitude.toFixed(4));
        setLatInput(lat.toString());
        setLonInput(lon.toString());
        onSelectCoords({ lat, lon, name: 'Current GPS Location' });
      },
      (err) => {
        setIsLocating(false);
        setGeoError(`Location access error: ${err.message}`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center space-x-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-mono text-xs font-semibold tracking-[0.3em] text-cyan-400 uppercase">
              ATMOSPHERIC OPTICS • MULTI-SENSOR RECON
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onOpenMLModal}
              className="flex items-center space-x-1.5 font-mono text-[11px] px-2.5 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer"
            >
              <Cpu className="h-3 w-3" />
              <span>XGBoost Architecture</span>
            </button>
            <button
              onClick={onOpenGuideModal}
              className="flex items-center space-x-1.5 font-mono text-[11px] px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/10 transition-all cursor-pointer"
            >
              <BookOpen className="h-3 w-3" />
              <span>Controls Manual</span>
            </button>
          </div>
        </div>

        <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl uppercase leading-none">
          Will You See The <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-300 to-teal-200">
            Aurora Tonight?
          </span>
        </h1>

        <p className="mt-4 max-w-2xl text-sm sm:text-base text-zinc-400 font-normal leading-relaxed">
          Precision visibility forecasting powered by real-time NOAA magnetospheric Ovation oval models, 
          Open-Meteo hourly cloud cover & lunar illumination, and VIIRS artificial sky darkness analytics.
        </p>

        {/* Location Selector Controls */}
        <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl">
          <form onSubmit={handleSubmit} className="flex-1 flex items-center bg-zinc-900/90 border border-white/15 rounded-sm p-1.5 focus-within:border-cyan-400/70 transition-colors">
            <div className="flex items-center pl-2 pr-3 text-zinc-500">
              <Crosshair className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="grid grid-cols-2 gap-2 flex-1 font-mono text-xs">
              <input
                type="number"
                step="any"
                placeholder="Lat (-90 to 90)"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="bg-transparent text-white placeholder-zinc-500 focus:outline-none px-2 py-1"
              />
              <input
                type="number"
                step="any"
                placeholder="Lon (-180 to 180)"
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                className="bg-transparent text-white placeholder-zinc-500 focus:outline-none px-2 py-1 border-l border-white/10"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-white text-black font-mono text-xs font-bold uppercase tracking-wider px-4 py-2 hover:bg-cyan-400 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Analyze
            </button>
          </form>

          {/* Auto Geolocation Button */}
          <button
            onClick={handleGeolocation}
            disabled={isLocating || loading}
            className="flex items-center justify-center space-x-2 font-mono text-xs font-bold uppercase tracking-wider px-4 py-3 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border border-white/15 hover:border-cyan-400/50 transition-colors rounded-sm cursor-pointer disabled:opacity-50"
          >
            <Navigation className={`h-3.5 w-3.5 text-cyan-400 ${isLocating ? 'animate-spin' : ''}`} />
            <span>{isLocating ? 'Detecting...' : 'Auto-Detect'}</span>
          </button>
        </div>

        {geoError && (
          <p className="mt-2 font-mono text-xs text-rose-400">
            {geoError}
          </p>
        )}

        {/* Current target coordinates badge */}
        <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="text-zinc-500 uppercase tracking-widest text-[11px]">Active Target:</span>
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 rounded">
            <MapPin className="h-3 w-3 text-cyan-400" />
            <span className="font-bold">{placeName || `${currentCoords.lat.toFixed(2)}°, ${currentCoords.lon.toFixed(2)}°`}</span>
          </span>
        </div>

        {/* Preset quick buttons */}
        <div className="mt-6">
          <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 mb-2.5">
            Observatory & Hotspot Presets:
          </p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_LOCATIONS.map((loc) => {
              const isSelected = Math.abs(currentCoords.lat - loc.lat) < 0.1 && Math.abs(currentCoords.lon - loc.lon) < 0.1;
              return (
                <button
                  key={loc.name}
                  onClick={() => {
                    setLatInput(loc.lat.toString());
                    setLonInput(loc.lon.toString());
                    onSelectCoords({ lat: loc.lat, lon: loc.lon, name: loc.name });
                  }}
                  className={`flex items-center space-x-2 font-mono text-xs px-3 py-1.5 rounded-sm border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_12px_rgba(0,212,255,0.2)]'
                      : 'bg-zinc-950/80 text-zinc-400 border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>{loc.name}</span>
                  <span className="text-[10px] text-zinc-500 border-l border-white/10 pl-2">
                    {loc.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
