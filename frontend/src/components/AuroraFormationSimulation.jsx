import React, { useState } from 'react';
import { Zap, Compass, Waves, Sparkles, Layers } from 'lucide-react';

const STAGES = [
  {
    id: 0,
    title: '1. Solar Ejection (CME & Solar Wind)',
    subtitle: 'Coronal Mass Ejections launch billion-ton magnetized plasma clouds into interplanetary space at supersonic velocities.',
    altitude: '150,000,000 km (1.0 AU)',
    particles: 'Protons (H+ 95%) & Electrons (e- 4%)',
    speed: '400 - 800 km/s (Supersonic)',
    density: '5 - 25 particles/cm³',
    details: "The Sun's turbulent magnetic dynamo twists field lines above active sunspot regions. When magnetic stress exceeds plasma pressure, explosive solar flares and Coronal Mass Ejections (CMEs) erupt, hurling billions of tons of high-energy magnetized plasma into interplanetary space toward Earth.",
    color: '#fbbf24',
    accent: 'from-amber-500/30 to-yellow-500/10',
    badge: 'Solar Wind & CME',
    icon: Sparkles
  },
  {
    id: 1,
    title: '2. Bow Shock & Magnetosphere Deflection',
    subtitle: "Earth's geodynamo creates a protective magnetic bubble, deflecting 99% of dangerous solar particles around the flanks.",
    altitude: '65,000 km (10-12 Earth Radii)',
    particles: 'Magnetosheath Plasma Deceleration',
    speed: 'Decelerated to Subsonic (<250 km/s)',
    density: 'Compressed Plasma Shockfront',
    details: "Supersonic solar wind slams into Earth's dipolar magnetic field, forming a standing bow shock wave. Plasma is violently decelerated and redirected around the magnetopause flanks, compressing dayside magnetic field lines and stretching nightside lines into a vast magnetotail.",
    color: '#38bdf8',
    accent: 'from-sky-500/30 to-cyan-500/10',
    badge: 'Bow Shock Deflection',
    icon: Compass
  },
  {
    id: 2,
    title: '3. Magnetotail & Magnetic Reconnection',
    subtitle: 'Oppositely directed magnetic field lines snap, release explosive energy, and slingshot relativistic electrons Earthward.',
    altitude: '20 - 30 Earth Radii (Nightside Tail)',
    particles: 'Relativistic Electron Beams',
    speed: 'Up to 20,000 km/s (~0.07c)',
    density: 'Plasma Sheet Trapping & Acceleration',
    details: 'Solar wind drags magnetic flux into the elongated nightside magnetotail. In the central plasma sheet, oppositely polarized field lines pinch together at the neutral X-point. Explosive magnetic reconnection violently snaps the lines, slingshotting high-energy electron beams back Earthward along magnetic funnel lines.',
    color: '#c084fc',
    accent: 'from-purple-500/30 to-violet-500/10',
    badge: 'Magnetic Reconnection',
    icon: Zap
  },
  {
    id: 3,
    title: '4. Atmospheric Ionization & Spectral Emissions',
    subtitle: 'Electrons collide with Atmospheric Oxygen and Nitrogen, releasing distinct green, red, and purple auroral photons.',
    altitude: '80 km - 300 km (Ionosphere / Thermosphere)',
    particles: 'Atomic Oxygen (O) & Molecular Nitrogen (N2)',
    speed: 'Quantum Photon Emission (De-excitation)',
    density: 'Thermospheric Ionization Deck',
    details: 'Relativistic electrons spiral down polar magnetic cusps into the upper atmosphere. Collisions with atomic oxygen at 100-150 km release vibrant 557.7 nm emerald green light. Higher collisions at >200 km emit 630.0 nm crimson red, while ionized nitrogen molecules produce 427.8 nm violet lower borders and 670 nm pink fringes.',
    color: '#22c55e',
    accent: 'from-emerald-500/30 to-green-500/10',
    badge: 'Atmospheric Ionization',
    icon: Waves
  }
];

const SPECTROSCOPY = [
  {
    element: 'Atomic Oxygen (O)',
    state: '¹S → ¹D State Transition',
    altitude: '100 - 150 km',
    wavelength: '557.7 nm',
    colorName: 'Emerald Green',
    hex: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.4)',
    share: 'Dominant (75-80%)',
    desc: 'Most common auroral color. High-speed electrons collide with ground-state oxygen atoms in the dense E-region ionosphere.'
  },
  {
    element: 'Atomic Oxygen (O)',
    state: '¹D → ³P State Transition',
    altitude: '200 - 350 km',
    wavelength: '630.0 nm',
    colorName: 'Crimson Red',
    hex: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.4)',
    share: 'High Altitude Veil',
    desc: 'Forbidden transition with long radiative lifetime (~110 seconds). Only occurs at high altitudes where low atmospheric density prevents collisional deactivation.'
  },
  {
    element: 'Ionized Nitrogen (N₂⁺)',
    state: 'First Negative Band System',
    altitude: '80 - 100 km',
    wavelength: '427.8 nm',
    colorName: 'Royal Violet / Blue',
    hex: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.4)',
    share: 'Lower Edge / Crown',
    desc: 'High-energy electron impacts ionize and excite molecular nitrogen at deep ionospheric penetration depths during intense substorms.'
  },
  {
    element: 'Molecular Nitrogen (N₂)',
    state: 'First Positive Band System',
    altitude: '75 - 90 km',
    wavelength: '670.0 nm',
    colorName: 'Nitrogen Pink / Magenta',
    hex: '#ec4899',
    glow: 'rgba(236, 72, 153, 0.4)',
    share: 'Fast Moving Fringe',
    desc: 'Forms the delicate, shimmering pink lower border of fast-moving curtains when extreme energetic particles penetrate below 90 km.'
  }
];

export default function AuroraFormationSimulation() {
  const [activeStage, setActiveStage] = useState(0);

  const current = STAGES[activeStage];

  return (
    <div className="telemetry-card rounded-md p-5 border border-white/10 bg-black/85 backdrop-blur-xl shadow-2xl relative overflow-hidden">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 mb-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold">
              Physics Formation Dynamics // Heliophysics Schematic
            </span>
          </div>
          <h3 className="font-mono text-lg sm:text-xl font-extrabold text-white mt-0.5 tracking-wide">
            How The Aurora Forms: Solar Wind to Atmospheric Ionization
          </h3>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded bg-white/5 border border-white/10 font-mono text-xs text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-zinc-400">STAGE</span>
            <span className="font-bold text-white">{activeStage + 1}</span>
            <span className="text-zinc-500">/ 4</span>
          </div>
        </div>
      </div>

      {/* 4-Stage Pipeline Navigation Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        {STAGES.map((s, idx) => {
          const isActive = activeStage === s.id;
          const IconComp = s.icon;
          return (
            <button
              key={s.id}
              onClick={() => setActiveStage(idx)}
              className={`text-left p-3 rounded border transition-all cursor-pointer font-mono relative overflow-hidden ${
                isActive
                  ? 'bg-white/15 border-cyan-400 shadow-[0_0_20px_rgba(56,189,248,0.25)] ring-1 ring-cyan-400/50'
                  : 'bg-black/40 border-white/10 hover:bg-white/5 hover:border-white/20 text-zinc-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border"
                  style={{
                    color: s.color,
                    borderColor: `${s.color}40`,
                    backgroundColor: `${s.color}15`
                  }}
                >
                  Stage 0{idx + 1}
                </span>
                <IconComp className="w-4 h-4" style={{ color: isActive ? s.color : '#71717a' }} />
              </div>
              <div className="text-xs font-bold text-white truncate">{s.badge}</div>
              <div className="text-[10px] text-zinc-400 truncate mt-0.5">{s.speed}</div>

              {isActive && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-0.5"
                  style={{ backgroundColor: s.color }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* MAIN SCIENTIFIC VECTOR SCHEMATIC DIAGRAM */}
      <div className="relative w-full rounded border border-white/15 bg-[#03060f] p-4 sm:p-6 overflow-hidden shadow-inner mb-4">
        {/* Subtle coordinate grid overlay */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        {/* Scalable Vector Graphics Diagram */}
        <div className="relative w-full max-w-5xl mx-auto">
          <svg
            viewBox="0 0 1000 480"
            className="w-full h-auto drop-shadow-2xl select-none"
            style={{ minHeight: '300px' }}
          >
            <defs>
              {/* Glow Filters */}
              <filter id="glow-gold" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-cyan" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-purple" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-green" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Linear & Radial Gradients */}
              <radialGradient id="sun-core" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="40%" stopColor="#fef08a" />
                <stop offset="80%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </radialGradient>

              <radialGradient id="earth-gradient" cx="40%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#1e40af" />
                <stop offset="85%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
              </radialGradient>

              <linearGradient id="streamline-flow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.9" />
                <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0.6" />
              </linearGradient>

              <linearGradient id="aurora-cusp" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                <stop offset="40%" stopColor="#22c55e" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0.9" />
              </linearGradient>
            </defs>

            {/* Background space lines */}
            <g opacity="0.15">
              <line x1="120" y1="240" x2="950" y2="240" stroke="#38bdf8" strokeDasharray="4 8" />
              <line x1="620" y1="40" x2="620" y2="440" stroke="#38bdf8" strokeDasharray="4 8" />
            </g>

            {/* 1. THE SUN & CME ERUPTION (Left Side) */}
            <g
              className="cursor-pointer transition-opacity duration-300"
              opacity={activeStage === 0 ? 1.0 : 0.6}
              onClick={() => { setActiveStage(0); setIsAutoTour(false); }}
            >
              <circle cx="80" cy="240" r="110" fill="#f59e0b" opacity="0.08" filter="url(#glow-gold)" />
              <circle cx="80" cy="240" r="85" fill="#fbbf24" opacity="0.16" filter="url(#glow-gold)" />
              <circle cx="80" cy="240" r="68" fill="url(#sun-core)" />

              <path
                d="M 120 185 Q 165 170 142 225"
                fill="none"
                stroke="#fef08a"
                strokeWidth="2.5"
                filter="url(#glow-gold)"
              />
              <path
                d="M 135 230 Q 185 240 138 280"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                filter="url(#glow-gold)"
              />
              <path
                d="M 115 285 Q 160 315 130 330"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2"
                filter="url(#glow-gold)"
              />

              <path
                d="M 160 140 Q 230 240 160 340"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="4"
                strokeDasharray="8 4"
                filter="url(#glow-gold)"
                className="animate-pulse"
              />

              <rect x="25" y="45" width="135" height="42" rx="4" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
              <text x="35" y="63" fill="#fbbf24" fontFamily="monospace" fontSize="11" fontWeight="bold">THE SUN // CME</text>
              <text x="35" y="78" fill="#94a3b8" fontFamily="monospace" fontSize="9">Plasma Ejection: 600 km/s</text>
              <line x1="90" y1="87" x2="90" y2="160" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 3" />
            </g>

            {/* SUPERSONIC SOLAR WIND PLASMA STREAMLINES (Transit to Earth) */}
            <g
              className="cursor-pointer transition-opacity duration-300"
              opacity={activeStage === 0 || activeStage === 1 ? 1.0 : 0.45}
              onClick={() => { setActiveStage(1); setIsAutoTour(false); }}
            >
              <path
                d="M 165 170 C 300 170, 440 120, 560 90 S 750 70, 920 60"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.2"
              />
              <path
                d="M 175 200 C 320 200, 460 165, 545 135 S 720 115, 920 100"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.5"
              />
              <path
                d="M 180 220 C 330 220, 460 205, 515 175 S 680 150, 920 140"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.8"
                filter="url(#glow-cyan)"
              />

              <path
                d="M 185 240 L 485 240"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.2"
                strokeDasharray="10 5"
                filter="url(#glow-cyan)"
              />

              <path
                d="M 180 260 C 330 260, 460 275, 515 305 S 680 330, 920 340"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.8"
                filter="url(#glow-cyan)"
              />
              <path
                d="M 175 280 C 320 280, 460 315, 545 345 S 720 365, 920 380"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.5"
              />
              <path
                d="M 165 310 C 300 310, 440 360, 560 390 S 750 410, 920 420"
                fill="none"
                stroke="url(#streamline-flow)"
                strokeWidth="2.2"
              />

              <g fill="#fbbf24">
                <circle cx="260" cy="205" r="3" />
                <circle cx="340" cy="225" r="3.5" />
                <circle cx="420" cy="240" r="4" filter="url(#glow-gold)" />
                <circle cx="340" cy="255" r="3.5" />
                <circle cx="260" cy="275" r="3" />
              </g>

              <rect x="250" y="105" width="165" height="38" rx="4" fill="#090d16" stroke="#38bdf8" strokeWidth="1" />
              <text x="260" y="122" fill="#38bdf8" fontFamily="monospace" fontSize="10" fontWeight="bold">SOLAR WIND (IMF)</text>
              <text x="260" y="135" fill="#94a3b8" fontFamily="monospace" fontSize="8.5">Protons & Electrons: 500 km/s</text>
            </g>

            {/* 2. BOW SHOCK & MAGNETOPAUSE (Dayside Shield) */}
            <g
              className="cursor-pointer transition-opacity duration-300"
              opacity={activeStage === 1 ? 1.0 : 0.65}
              onClick={() => { setActiveStage(1); setIsAutoTour(false); }}
            >
              <path
                d="M 465 50 C 495 140, 495 340, 465 430"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="4.5"
                filter="url(#glow-cyan)"
              />
              <path
                d="M 475 75 C 502 155, 502 325, 475 405"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="5 3"
              />

              <path
                d="M 525 80 C 560 160, 560 320, 525 400"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              <rect x="420" y="20" width="160" height="42" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="430" y="38" fill="#38bdf8" fontFamily="monospace" fontSize="11" fontWeight="bold">BOW SHOCK (10-12 RE)</text>
              <text x="430" y="53" fill="#94a3b8" fontFamily="monospace" fontSize="8.5">99% Particle Deflection</text>
              <line x1="490" y1="62" x2="485" y2="105" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3" />
            </g>

            {/* 3. EARTH MAGNETOSPHERE & MAGNETOTAIL RECONNECTION */}
            <g
              className="cursor-pointer transition-opacity duration-300"
              opacity={activeStage === 2 ? 1.0 : 0.65}
              onClick={() => { setActiveStage(2); setIsAutoTour(false); }}
            >
              <path
                d="M 618 205 C 585 190, 560 210, 560 240 C 560 270, 585 290, 618 275"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <path
                d="M 615 195 C 560 175, 530 205, 530 240 C 530 275, 560 305, 615 285"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.8"
              />

              <path
                d="M 622 205 C 680 180, 770 190, 840 235"
                fill="none"
                stroke="#c084fc"
                strokeWidth="2.2"
              />
              <path
                d="M 622 275 C 680 300, 770 290, 840 245"
                fill="none"
                stroke="#c084fc"
                strokeWidth="2.2"
              />

              <path
                d="M 618 190 C 720 135, 820 180, 940 210"
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.8"
              />
              <path
                d="M 618 290 C 720 345, 820 300, 940 270"
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.8"
              />

              <rect x="800" y="234" width="130" height="12" fill="#a855f7" opacity="0.25" />
              <line x1="770" y1="240" x2="940" y2="240" stroke="#f43f5e" strokeWidth="2" strokeDasharray="3 3" />

              <g filter="url(#glow-purple)">
                <circle cx="840" cy="240" r="14" fill="#ffffff" opacity="0.95" />
                <circle cx="840" cy="240" r="26" fill="#c084fc" opacity="0.45" />
                <line x1="840" y1="240" x2="740" y2="240" stroke="#f43f5e" strokeWidth="3" />
                <path d="M 750 235 L 735 240 L 750 245 Z" fill="#f43f5e" />
              </g>

              <path
                d="M 830 240 Q 730 235 632 216"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                filter="url(#glow-purple)"
                className="animate-pulse"
              />
              <path
                d="M 830 240 Q 730 245 632 264"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                filter="url(#glow-purple)"
                className="animate-pulse"
              />

              <rect x="740" y="145" width="200" height="42" rx="4" fill="#0f172a" stroke="#c084fc" strokeWidth="1.5" />
              <text x="750" y="163" fill="#c084fc" fontFamily="monospace" fontSize="11" fontWeight="bold">X-POINT RECONNECTION</text>
              <text x="750" y="178" fill="#94a3b8" fontFamily="monospace" fontSize="8.5">Slingshot Electrons: 20,000 km/s</text>
              <line x1="840" y1="187" x2="840" y2="220" stroke="#c084fc" strokeWidth="1" strokeDasharray="3 3" />
            </g>

            {/* 4. THE EARTH & ATMOSPHERIC IONIZATION (Right Center) */}
            <g
              className="cursor-pointer transition-opacity duration-300"
              opacity={activeStage === 3 ? 1.0 : 0.75}
              onClick={() => { setActiveStage(3); setIsAutoTour(false); }}
            >
              <circle cx="620" cy="240" r="48" fill="#38bdf8" opacity="0.25" filter="url(#glow-cyan)" />
              <circle cx="620" cy="240" r="42" fill="url(#earth-gradient)" stroke="#38bdf8" strokeWidth="1.5" />

              <path d="M 605 220 Q 615 210 630 215 Q 635 230 620 235 Z" fill="#22c55e" opacity="0.75" />
              <path d="M 610 245 Q 625 240 635 255 Q 620 265 612 255 Z" fill="#22c55e" opacity="0.7" />
              <path d="M 620 198 A 42 42 0 0 1 620 282 Z" fill="#000000" opacity="0.65" />

              {/* Polar Auroral Oval Rings (Spherical Oval Caps) */}
              <ellipse
                cx="620"
                cy="208"
                rx="22"
                ry="7"
                fill="none"
                stroke="#22c55e"
                strokeWidth="3.5"
                filter="url(#glow-green)"
              />
              <ellipse
                cx="620"
                cy="207"
                rx="24"
                ry="8"
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.5"
                opacity="0.8"
              />

              <ellipse
                cx="620"
                cy="272"
                rx="22"
                ry="7"
                fill="none"
                stroke="#22c55e"
                strokeWidth="3.5"
                filter="url(#glow-green)"
              />

              {/* Vertical Polar Cusp Rays Rising into Ionosphere */}
              <g filter="url(#glow-green)">
                <line x1="608" y1="208" x2="602" y2="185" stroke="url(#aurora-cusp)" strokeWidth="2.5" />
                <line x1="616" y1="205" x2="614" y2="180" stroke="url(#aurora-cusp)" strokeWidth="3" />
                <line x1="624" y1="205" x2="626" y2="180" stroke="url(#aurora-cusp)" strokeWidth="3" />
                <line x1="632" y1="208" x2="638" y2="185" stroke="url(#aurora-cusp)" strokeWidth="2.5" />
              </g>

              <rect x="535" y="320" width="170" height="44" rx="4" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" />
              <text x="545" y="338" fill="#22c55e" fontFamily="monospace" fontSize="11" fontWeight="bold">IONOSPHERE (80-300km)</text>
              <text x="545" y="353" fill="#94a3b8" fontFamily="monospace" fontSize="8.5">557.7nm Green / 630nm Red</text>
              <line x1="620" y1="320" x2="620" y2="285" stroke="#22c55e" strokeWidth="1" strokeDasharray="3 3" />
            </g>
          </svg>
        </div>

        {/* Interactive Focus Badge */}
        <div className="absolute top-3 right-3 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded border border-white/20 text-[11px] font-mono flex items-center space-x-2 shadow-lg">
          <span className="h-2 w-2 rounded-full animate-ping" style={{ backgroundColor: current.color }} />
          <span className="text-zinc-400">ACTIVE FOCUS:</span>
          <span className="font-bold text-white uppercase">{current.badge}</span>
        </div>
      </div>

      {/* ACTIVE STAGE SCIENTIFIC DEEP DIVE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        {/* Left Column: Stage Explanation & Physics */}
        <div className="lg:col-span-7 bg-black/60 rounded border border-white/10 p-4">
          <div className="flex items-center space-x-2 mb-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: current.color }}
            />
            <h4 className="font-mono text-sm sm:text-base font-extrabold text-white">
              {current.title}
            </h4>
          </div>
          <p className="text-xs font-mono text-zinc-300 mb-3 leading-relaxed">
            {current.subtitle}
          </p>
          <div className="text-xs text-zinc-400 font-sans leading-relaxed p-3 rounded bg-white/5 border border-white/10">
            {current.details}
          </div>
        </div>

        {/* Right Column: Stage Telemetry Metrics */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-2 font-mono">
          <div className="p-3 rounded bg-white/5 border border-white/10 flex flex-col justify-between">
            <span className="text-[10px] uppercase text-zinc-400 tracking-wider">Spatial Altitude</span>
            <span className="text-xs sm:text-sm font-extrabold text-white mt-1 truncate" title={current.altitude}>
              {current.altitude}
            </span>
            <span className="text-[9px] text-cyan-400 mt-0.5">Location Domain</span>
          </div>

          <div className="p-3 rounded bg-white/5 border border-white/10 flex flex-col justify-between">
            <span className="text-[10px] uppercase text-zinc-400 tracking-wider">Plasma Velocity</span>
            <span className="text-xs sm:text-sm font-extrabold text-emerald-400 mt-1 truncate" title={current.speed}>
              {current.speed}
            </span>
            <span className="text-[9px] text-zinc-400 mt-0.5">Kinetic Speed</span>
          </div>

          <div className="p-3 rounded bg-white/5 border border-white/10 flex flex-col justify-between">
            <span className="text-[10px] uppercase text-zinc-400 tracking-wider">Key Particles</span>
            <span className="text-xs sm:text-sm font-extrabold text-amber-400 mt-1 truncate" title={current.particles}>
              {current.particles}
            </span>
            <span className="text-[9px] text-zinc-400 mt-0.5">Charge Carriers</span>
          </div>

          <div className="p-3 rounded bg-white/5 border border-white/10 flex flex-col justify-between">
            <span className="text-[10px] uppercase text-zinc-400 tracking-wider">Medium Density</span>
            <span className="text-xs sm:text-sm font-extrabold text-purple-400 mt-1 truncate" title={current.density}>
              {current.density}
            </span>
            <span className="text-[9px] text-zinc-400 mt-0.5">Plasma State</span>
          </div>
        </div>
      </div>

      {/* QUANTUM SPECTROSCOPY EMISSION TABLE */}
      <div className="bg-black/60 rounded border border-white/10 p-4">
        <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wider">
              Quantum Spectroscopy Emission Breakdown (Atmospheric Ionization Colors)
            </h4>
          </div>
          <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
            AVF Physics Verification Engine
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SPECTROSCOPY.map((item, i) => (
            <div
              key={i}
              className="p-3 rounded border bg-white/5 transition-all hover:bg-white/10 font-mono flex flex-col justify-between relative overflow-hidden"
              style={{ borderColor: `${item.hex}40` }}
            >
              <div
                className="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl pointer-events-none opacity-20"
                style={{ backgroundColor: item.hex }}
              />

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="text-xs font-extrabold px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: `${item.hex}25`, color: item.hex }}
                  >
                    {item.wavelength}
                  </span>
                  <span className="text-[10px] text-zinc-400">{item.altitude}</span>
                </div>

                <div className="text-xs font-bold text-white">{item.element}</div>
                <div className="text-[10px] font-semibold text-zinc-300 mt-0.5">{item.colorName}</div>
                <div className="text-[9px] text-zinc-400 italic mb-2">{item.state}</div>
              </div>

              <p className="text-[10px] text-zinc-300 font-sans leading-normal border-t border-white/10 pt-2">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
