import React, { Suspense, lazy } from 'react';
import { Radio } from 'lucide-react';

const Globe3D = lazy(() => import('./Globe3D'));

function GlobeSkeleton({ targetCoords }) {
  return (
    <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[620px] rounded-md overflow-hidden bg-black/90 border border-white/10 flex flex-col items-center justify-center text-center p-6">
      <div className="relative flex items-center justify-center mb-4">
        <div className="h-28 w-28 rounded-full border border-cyan-500/20 border-t-cyan-400 animate-spin" />
        <div className="absolute h-16 w-16 rounded-full border border-emerald-500/20 border-b-emerald-400 animate-spin [animation-direction:reverse]" />
        <Radio className="absolute h-6 w-6 text-cyan-400 animate-pulse" />
      </div>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-white">
        INITIALIZING ORBITAL THREE.JS RECON...
      </p>
      <p className="font-mono text-[11px] text-zinc-500 mt-1">
        Compiling custom GLSL aurora curtain shader & planetary textures for ({targetCoords.lat.toFixed(2)}°, {targetCoords.lon.toFixed(2)}°)
      </p>
    </div>
  );
}

export default function GlobeLazy(props) {
  return (
    <Suspense fallback={<GlobeSkeleton targetCoords={props.targetCoords} />}>
      <Globe3D {...props} />
    </Suspense>
  );
}
