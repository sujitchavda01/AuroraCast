import React, { useState, useEffect } from 'react';
import { Activity, Compass, Radio, Zap, Cpu, BookOpen } from 'lucide-react';

export default function Navbar({ kp, solarWind, onOpenMLModal, onOpenGuideModal }) {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().replace('GMT', 'UTC'));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-cyan-500/10 border border-cyan-400/40 text-cyan-400">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-sm font-bold tracking-[0.25em] text-white uppercase">
                AVF
              </span>
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-400 border border-cyan-500/30">
                NOAA • ML
              </span>
            </div>
            <p className="font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
              Aurora Visible Forecast // Space Optics
            </p>
          </div>
        </div>

        {/* Telemetry Stats & Action Modals */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          {/* Live UTC Clock */}
          <div className="hidden lg:flex items-center space-x-2 border-r border-white/10 pr-3 text-zinc-400">
            <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
            <span className="text-[11px] text-zinc-300">{utcTime || 'SYNCING...'}</span>
          </div>

          {/* Planetary Kp */}
          {kp !== undefined && (
            <div className="hidden sm:flex items-center space-x-1.5 bg-zinc-900/80 px-2.5 py-1 rounded border border-white/10">
              <Activity className="h-3 w-3 text-cyan-400" />
              <span className="text-zinc-400 text-[11px]">KP:</span>
              <span className={`font-bold text-[11px] ${kp >= 5 ? 'text-rose-400' : (kp >= 3.5 ? 'text-amber-400' : 'text-emerald-400')}`}>
                {kp}
              </span>
            </div>
          )}

          {/* Solar Wind */}
          {solarWind && (
            <div className="hidden md:flex items-center space-x-1.5 bg-zinc-900/80 px-2.5 py-1 rounded border border-white/10">
              <Compass className="h-3 w-3 text-cyan-400" />
              <span className="text-zinc-400 text-[11px]">WIND:</span>
              <span className="font-bold text-[11px] text-zinc-200">
                {Math.round(solarWind.speed_km_s)} km/s
              </span>
              <span className={`text-[10px] ${solarWind.bz_gsm_nt < 0 ? 'text-emerald-400' : 'text-zinc-400'}`}>
                (Bz {solarWind.bz_gsm_nt.toFixed(1)})
              </span>
            </div>
          )}

          {/* Modal Action Buttons */}
          <button
            onClick={onOpenMLModal}
            className="flex items-center space-x-1.5 px-3 py-1 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:border-cyan-400 rounded transition-all cursor-pointer"
            title="Inspect XGBoost ML Architecture & Feature Weights"
          >
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline font-bold">ML Model</span>
          </button>

          <button
            onClick={onOpenGuideModal}
            className="flex items-center space-x-1.5 px-3 py-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/10 hover:border-white/30 rounded transition-all cursor-pointer"
            title="Open UI & Telemetry Controls Manual"
          >
            <BookOpen className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden sm:inline font-bold">UI Guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
