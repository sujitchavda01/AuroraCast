import React, { useEffect, useState } from 'react';
import { Eye, Clock } from 'lucide-react';

export default function ProbabilityGauge({ probability, verdict, verdictBadge, color, summary, bestWindow, modelEngine }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = Math.round(probability);
    if (start === end) {
      setDisplayValue(end);
      return;
    }
    const duration = 1000;
    const stepTime = 15;
    const steps = duration / stepTime;
    const increment = (end - start) / steps;

    const timer = setInterval(() => {
      start += increment;
      if ((increment >= 0 && start >= end) || (increment < 0 && start <= end)) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [probability]);

  const radius = 110;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * (260 / 360);
  const strokeDashoffset = arcLength - (arcLength * (Math.min(100, Math.max(0, displayValue)) / 100));

  let ringStroke = '#00d4ff';
  let badgeBg = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
  let glowStyle = '0 0 25px rgba(0, 212, 255, 0.25)';

  if (color === '#4ade80' || displayValue >= 60) {
    ringStroke = '#4ade80';
    badgeBg = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    glowStyle = '0 0 30px rgba(74, 222, 128, 0.3)';
  } else if (color === '#fbbf24' || (displayValue >= 25 && displayValue < 60)) {
    ringStroke = '#fbbf24';
    badgeBg = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    glowStyle = '0 0 25px rgba(251, 191, 36, 0.25)';
  } else if (color === '#f87171' || color === '#ef4444' || displayValue < 25) {
    ringStroke = '#f87171';
    badgeBg = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    glowStyle = '0 0 20px rgba(248, 113, 113, 0.2)';
  }

  return (
    <div className="telemetry-card rounded-md p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-8">
      {/* Gauge Visualization */}
      <div className="relative flex items-center justify-center" style={{ filter: `drop-shadow(${glowStyle})` }}>
        <svg
          width="280"
          height="280"
          className="transform -rotate-[220deg]"
          viewBox="0 0 260 260"
        >
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke={ringStroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.5s ease' }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pb-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-zinc-500">
            Probability Tonight
          </span>
          <div className="flex items-baseline justify-center">
            <span className="font-mono text-6xl sm:text-7xl font-black tracking-tighter text-white">
              {displayValue}
            </span>
            <span className="font-mono text-2xl font-bold text-zinc-400 ml-1">%</span>
          </div>
          <div className={`mt-1 inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-mono font-bold tracking-wider uppercase border ${badgeBg}`}>
            {verdictBadge || verdict}
          </div>
        </div>
      </div>

      {/* Narrative & Viewing Advice */}
      <div className="flex-1 max-w-xl space-y-4">
        <div className="border-b border-white/10 pb-3">
          <div className="flex items-center space-x-2 text-xs font-mono text-zinc-400 uppercase tracking-widest">
            <Eye className="h-3.5 w-3.5 text-cyan-400" />
            <span>Telemetry Assessment</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-white mt-1">
            {verdict}
          </h3>
        </div>

        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {summary}
        </p>

        {bestWindow && (
          <div className={`flex items-start space-x-3 p-3.5 rounded border ${
            displayValue > 0 && !verdict.includes('NOT') && !verdict.includes('NO AURORA')
              ? 'bg-zinc-950/80 border-white/10'
              : 'bg-rose-950/20 border-rose-500/20'
          }`}>
            <Clock className={`h-4 w-4 mt-0.5 shrink-0 ${
              displayValue > 0 && !verdict.includes('NOT') && !verdict.includes('NO AURORA')
                ? 'text-cyan-400'
                : 'text-rose-400'
            }`} />
            <div>
              <p className={`text-xs font-mono font-bold uppercase tracking-wide ${
                displayValue > 0 && !verdict.includes('NOT') && !verdict.includes('NO AURORA')
                  ? 'text-cyan-300'
                  : 'text-rose-300'
              }`}>
                {displayValue > 0 && !verdict.includes('NOT') && !verdict.includes('NO AURORA') ? 'Optimal Viewing Window' : 'Viewing Window Assessment'}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {bestWindow}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-2">
          <span>Inference: {modelEngine || 'XGBoost Space Optics'}</span>
          <span className="flex items-center space-x-1">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-zinc-400">LIVE NOAA CALIBRATION</span>
          </span>
        </div>
      </div>
    </div>
  );
}
