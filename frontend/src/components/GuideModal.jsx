import React from 'react';
import { X, BookOpen, Navigation, Search, MapPin, AreaChart, RotateCw, Globe, Sparkles } from 'lucide-react';

export default function GuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const buttonGuides = [
    {
      icon: Search,
      title: 'Analyze Button',
      category: 'Targeting',
      description: 'Validates entered latitude (-90° to 90°) and longitude (-180° to 180°), requests real-time space weather from NOAA SWPC and Open-Meteo, queries the VIIRS light pollution database, and triggers the XGBoost ML model to calculate instant visibility probabilities.'
    },
    {
      icon: Navigation,
      title: 'Auto-Detect Button',
      category: 'Geolocation',
      description: 'Activates browser HTML5 Geolocation with high-accuracy GPS hardware polling to determine your exact coordinates and automatically fetch tonight’s hyper-local aurora probability.'
    },
    {
      icon: MapPin,
      title: 'Observatory & Hotspot Presets',
      category: 'Quick-Targeting',
      description: 'Quick-select buttons for premier auroral viewing hubs (Tromsø, Reykjavik, Fairbanks, Yellowknife, Rovaniemi, Edinburgh, Minneapolis, and Hobart for Aurora Australis). Instantly pivots the 3D Earth and runs fresh atmospheric inference.'
    },
    {
      icon: Globe,
      title: 'Orbital View Switcher',
      category: '3D Centerpiece',
      description: 'Switches the 3D viewport into outer space perspective. Shows the full rotating Earth sphere, day/night terminator blend, real-time GLSL aurora glow oval rings around geomagnetic poles, and your location beacon pin.'
    },
    {
      icon: Sparkles,
      title: 'Ground Sky Cam Switcher',
      category: '3D Centerpiece',
      description: 'Switches into a 1st-person ground observer perspective looking straight up into the night sky from your exact location! Renders dancing aurora curtains, cardinal direction compass points, realistic moon phase, and cloud opacity overlays.'
    },
    {
      icon: AreaChart,
      title: 'Timeline Metric Switches',
      category: 'Temporal Chart',
      description: 'Toggles the 12-hour Recharts area graph between "Probability & Clouds" (dual comparison), "Probability Only" (focus on viewing window), or "Cloud Cover Only" (focus on sky transparency).'
    },
    {
      icon: RotateCw,
      title: 'Retry Link Button',
      category: 'Fault Recovery',
      description: 'Clears failed cache entries and re-initiates an asynchronous HTTP handshake with NOAA Space Weather Prediction Center and Open-Meteo weather servers.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#08080c] border border-cyan-500/30 rounded-lg shadow-[0_0_50px_rgba(0,212,255,0.15)] font-mono text-zinc-300 p-6 sm:p-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-cyan-400 tracking-[0.25em] uppercase">
                  OPERATOR TELEMETRY MANUAL
                </span>
                <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-1.5 py-0.5 rounded">
                  UI GUIDE
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white uppercase tracking-tight">
                Controls, Buttons & Telemetry Functions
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

        {/* Introduction */}
        <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
          AVF (Aurora Visible Forecast) is engineered to SpaceX telemetry specifications — pure black minimal UI, high-contrast typography, and immediate actionable space optics. Below is a complete guide to every interactive button and control available on this console.
        </p>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {buttonGuides.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div key={idx} className="bg-zinc-950/80 border border-white/10 rounded p-4 flex flex-col justify-between hover:border-cyan-500/30 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2 text-cyan-300">
                      <div className="p-1 rounded bg-zinc-900 border border-white/10 text-cyan-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-xs uppercase text-white">{b.title}</span>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-zinc-500 border border-white/10 px-1.5 py-0.5 rounded">
                      {b.category}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed mt-2">
                    {b.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Tips */}
        <div className="bg-cyan-950/20 border border-cyan-500/30 rounded p-4 mb-6 text-xs space-y-2">
          <p className="font-bold text-cyan-300 uppercase">Pro Viewing Tips:</p>
          <ul className="list-disc list-inside text-zinc-400 space-y-1">
            <li><strong>Ground Sky Cam:</strong> Click "Ground View" to see what the aurora looks like dancing directly in the sky from the user’s vantage point.</li>
            <li><strong>Best Window:</strong> Check the "Optimal Viewing Window" badge on the circular gauge to know the exact peak hour tonight.</li>
            <li><strong>Dark Skies:</strong> In urban centers (Bortle 7-9), drive 20-30 minutes outside city limits to dramatically boost contrast.</li>
          </ul>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-sm bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-400 transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>

      </div>
    </div>
  );
}
