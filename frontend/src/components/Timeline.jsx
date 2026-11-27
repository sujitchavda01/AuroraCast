import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Sun, Moon, Cloud } from 'lucide-react';

export default function Timeline({ timeline }) {
  const [metricMode, setMetricMode] = useState('both');

  if (!timeline || timeline.length === 0) return null;

  const chartData = timeline.map((item) => {
    const timeStr = item.time.split('T')[1] ? item.time.split('T')[1].slice(0, 5) : item.time;
    return {
      time: timeStr,
      fullTime: item.time,
      probability: item.probability,
      cloudCover: item.cloud_cover,
      isDay: item.is_day,
      ovation: item.ovation_prob
    };
  });

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-black/90 border border-white/20 p-3 rounded shadow-xl font-mono text-xs">
          <p className="text-zinc-400 font-bold border-b border-white/10 pb-1 mb-2">
            {data.fullTime.replace('T', ' ')} UTC
          </p>
          <div className="space-y-1">
            <p className="text-cyan-400 flex justify-between gap-4">
              <span>Visibility Probability:</span>
              <span className="font-bold">{data.probability}%</span>
            </p>
            <p className="text-zinc-300 flex justify-between gap-4">
              <span>Cloud Cover:</span>
              <span className="font-bold">{data.cloudCover}%</span>
            </p>
            <p className="text-emerald-400 flex justify-between gap-4">
              <span>Ovation Intensity:</span>
              <span className="font-bold">{data.ovation}%</span>
            </p>
            <p className="text-zinc-500 text-[10px] pt-1">
              {data.isDay ? 'Daylight (Washes out aurora)' : 'Astronomical Night / Twilight'}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="telemetry-card rounded-md p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
        <div>
          <span className="font-mono text-xs font-semibold tracking-[0.2em] text-cyan-400 uppercase">
            Temporal Forecast
          </span>
          <h3 className="text-lg font-bold text-white uppercase tracking-tight">
            Next 12-Hour Visibility Timeline
          </h3>
        </div>

        <div className="flex items-center space-x-1 font-mono text-xs bg-zinc-900/80 p-1 rounded border border-white/10">
          <button
            onClick={() => setMetricMode('both')}
            className={`px-3 py-1 rounded-sm cursor-pointer transition-colors ${
              metricMode === 'both' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Probability & Clouds
          </button>
          <button
            onClick={() => setMetricMode('prob')}
            className={`px-3 py-1 rounded-sm cursor-pointer transition-colors ${
              metricMode === 'prob' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Probability Only
          </button>
          <button
            onClick={() => setMetricMode('cloud')}
            className={`px-3 py-1 rounded-sm cursor-pointer transition-colors ${
              metricMode === 'cloud' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Cloud Cover Only
          </button>
        </div>
      </div>

      <div className="h-60 w-full mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="probGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.6}/>
                <stop offset="95%" stopColor="#00d4ff" stopOpacity={0.0}/>
              </linearGradient>
              <linearGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#71717a" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#71717a" stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              fontFamily="monospace"
            />
            <YAxis
              stroke="#52525b"
              fontSize={11}
              domain={[0, 100]}
              tickLine={false}
              fontFamily="monospace"
              unit="%"
            />
            <Tooltip content={<CustomTooltip />} />
            
            {(metricMode === 'both' || metricMode === 'cloud') && (
              <Area
                type="monotone"
                dataKey="cloudCover"
                name="Cloud Cover"
                stroke="#71717a"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fillOpacity={1}
                fill="url(#cloudGrad)"
              />
            )}

            {(metricMode === 'both' || metricMode === 'prob') && (
              <Area
                type="monotone"
                dataKey="probability"
                name="Probability"
                stroke="#00d4ff"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#probGrad)"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex space-x-3 overflow-x-auto pb-2 pt-1">
        {timeline.map((hour, idx) => {
          const timeStr = hour.time.split('T')[1] ? hour.time.split('T')[1].slice(0, 5) : hour.time;
          const isHigh = hour.probability >= 50;
          const isMid = hour.probability >= 25 && hour.probability < 50;

          return (
            <div
              key={idx}
              className={`min-w-[105px] flex-1 flex flex-col justify-between p-3 rounded border font-mono transition-all ${
                isHigh
                  ? 'bg-cyan-950/30 border-cyan-400/50 text-cyan-200'
                  : isMid
                  ? 'bg-zinc-900/90 border-amber-400/30 text-zinc-200'
                  : 'bg-zinc-950/80 border-white/10 text-zinc-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-bold text-white">{timeStr}</span>
                {hour.is_day ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-cyan-300" />
                )}
              </div>

              <div className="my-1">
                <div className="text-lg font-black text-white">
                  {Math.round(hour.probability)}%
                </div>
                <div className="text-[10px] text-zinc-500 uppercase">
                  Visibility
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-white/10 text-[10px] space-y-1">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="flex items-center space-x-1">
                    <Cloud className="h-2.5 w-2.5" />
                    <span>Cloud</span>
                  </span>
                  <span>{hour.cloud_cover}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
