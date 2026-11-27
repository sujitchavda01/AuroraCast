import React from 'react';
import { Activity, Cloud, Moon, Zap, Shield, Sparkles } from 'lucide-react';

const ICON_MAP = {
  ovation: Zap,
  kp: Activity,
  clouds: Cloud,
  light_pollution: Shield,
  moon: Moon,
  solar_wind: Sparkles
};

export default function FactorsBreakdown({ factors }) {
  if (!factors || factors.length === 0) return null;

  return (
    <div className="telemetry-card rounded-md p-6">
      <div className="border-b border-white/10 pb-4 mb-6">
        <span className="font-mono text-xs font-semibold tracking-[0.2em] text-cyan-400 uppercase">
          Multi-Sensor Breakdown
        </span>
        <h3 className="text-lg font-bold text-white uppercase tracking-tight">
          Contributing Atmospheric & Orbital Factors
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {factors.map((factor) => {
          const Icon = ICON_MAP[factor.id] || Activity;

          let badgeColor = 'bg-zinc-800 text-zinc-300 border-zinc-700';
          let progressColor = 'bg-cyan-400';

          if (factor.impact === 'positive') {
            badgeColor = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
            progressColor = 'bg-emerald-400';
          } else if (factor.impact === 'negative') {
            badgeColor = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
            progressColor = 'bg-rose-400';
          } else {
            badgeColor = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
            progressColor = 'bg-amber-400';
          }

          return (
            <div
              key={factor.id}
              className="bg-zinc-950/70 border border-white/10 rounded p-4 flex flex-col justify-between hover:border-white/20 transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded bg-zinc-900 border border-white/10 text-cyan-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-300">
                      {factor.name}
                    </span>
                  </div>
                  <span className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeColor}`}>
                    {factor.status}
                  </span>
                </div>

                <div className="mt-4">
                  <span className="font-mono text-2xl font-black text-white tracking-tight">
                    {factor.value}
                  </span>
                </div>

                <p className="mt-2 text-xs text-zinc-400 leading-relaxed min-h-[36px]">
                  {factor.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/5">
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 mb-1">
                  <span>Favorable Index</span>
                  <span>{factor.score}%</span>
                </div>
                <div className="w-full bg-zinc-900 rounded-full h-1 overflow-hidden">
                  <div
                    className={`h-full ${progressColor} transition-all duration-700`}
                    style={{ width: `${Math.min(100, Math.max(0, factor.score))}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
