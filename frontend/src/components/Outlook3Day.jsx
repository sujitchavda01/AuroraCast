import React from 'react';
import { Calendar, Cloud, Moon } from 'lucide-react';

export default function Outlook3Day({ outlook }) {
  if (!outlook || outlook.length === 0) return null;

  return (
    <div className="telemetry-card rounded-md p-6">
      <div className="border-b border-white/10 pb-4 mb-6 flex items-center justify-between">
        <div>
          <span className="font-mono text-xs font-semibold tracking-[0.2em] text-cyan-400 uppercase">
            Space Weather Synoptic
          </span>
          <h3 className="text-lg font-bold text-white uppercase tracking-tight">
            3-Day Visibility Outlook
          </h3>
        </div>
        <div className="hidden sm:flex items-center space-x-1.5 font-mono text-xs text-zinc-400">
          <Calendar className="h-3.5 w-3.5 text-cyan-400" />
          <span>72-HR FORECAST WINDOW</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        {outlook.map((day, idx) => {
          const dateObj = new Date(day.date + 'T12:00:00Z');
          const dayName = idx === 0 ? 'Tonight' : dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

          const isFavorable = day.peak_probability >= 45;
          const isModerate = day.peak_probability >= 20 && day.peak_probability < 45;

          return (
            <div
              key={idx}
              className={`bg-zinc-950/80 rounded p-5 border transition-all ${
                isFavorable
                  ? 'border-emerald-500/40 shadow-[0_0_15px_rgba(74,222,128,0.15)]'
                  : isModerate
                  ? 'border-cyan-500/30'
                  : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-bold text-sm text-white tracking-wider uppercase">
                  {dayName}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                  isFavorable
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : isModerate
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}>
                  {day.badge}
                </span>
              </div>

              <div className="my-4 flex items-baseline justify-between">
                <div>
                  <div className="text-3xl font-black text-white tracking-tighter">
                    {Math.round(day.peak_probability)}%
                  </div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-widest">
                    Peak Probability
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-bold text-cyan-400">
                    Kp {day.max_kp}
                  </div>
                  <div className="text-[10px] text-zinc-500 uppercase">
                    Max Geomagnetic
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/5 text-xs text-zinc-400">
                <div className="flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Cloud className="h-3 w-3 text-zinc-500" />
                    <span>Avg Clouds:</span>
                  </span>
                  <span className="font-bold text-zinc-200">{day.avg_cloud_cover}%</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Moon className="h-3 w-3 text-zinc-500" />
                    <span>Moon Light:</span>
                  </span>
                  <span className="font-bold text-zinc-200">{day.moon_illumination}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
