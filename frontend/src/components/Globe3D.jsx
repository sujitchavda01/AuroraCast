import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Globe,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2
} from 'lucide-react';

function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function calcGroundIntensity(prob, kpVal) {
  const p = (prob !== undefined && prob !== null) ? Number(prob) : 0;
  const kp = (kpVal !== undefined && kpVal !== null) ? Number(kpVal) : 3.5;

  // If probability is 0 (or no viewing possible tonight), ground sky camera shows dark starlit sky (NO aurora)
  if (p <= 0.0) {
    return 0.0;
  }

  const pNorm = Math.min(1.0, Math.max(0.0, p / 100.0));
  const kpNorm = Math.min(1.0, Math.max(0.0, kp / 9.0));

  // Intensity scales dynamically with the forecast visibility probability
  return Math.max(0.25, Math.min(1.80, 0.35 + pNorm * 1.10 + kpNorm * 0.35));
}

function calcOrbitalIntensity(prob, kpVal) {
  const kp = kpVal !== undefined && kpVal !== null ? kpVal : 3.3;
  return Math.max(0.40, Math.min(1.8, (kp / 9.0) * 1.5 + (prob ? (prob / 100.0) * 0.5 : 0)));
}

// Crisp Pin-Prick Gaussian Star Point Texture
function createSoftStarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.8)');
  grad.addColorStop(0.6, 'rgba(215, 235, 255, 0.2)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

// 3D Volumetric Auroral Oval Ribbon Geometry (conforming to geomagnetic coordinates)
function createAuroralCurtainGeometry(poleLat, poleLon, ovalRadiusDeg, earthRadius, baseAltKm, topAltKm, segmentsTheta = 256, segmentsH = 32) {
  const kmToUnits = earthRadius / 6371.0;
  const rBase = earthRadius + baseAltKm * kmToUnits;
  const rTop = earthRadius + topAltKm * kmToUnits;

  // Geomagnetic pole unit vector
  const poleDir = latLonToVector3(poleLat, poleLon, 1.0).normalize();

  // Construct orthonormal coordinate basis (U, V, poleDir)
  const refAxis = Math.abs(poleDir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const uAxis = new THREE.Vector3().crossVectors(refAxis, poleDir).normalize();
  const vAxis = new THREE.Vector3().crossVectors(poleDir, uAxis).normalize();

  const ovalRadiusRad = (ovalRadiusDeg * Math.PI) / 180.0;
  const cosOval = Math.cos(ovalRadiusRad);
  const sinOval = Math.sin(ovalRadiusRad);

  const vertexCount = (segmentsTheta + 1) * (segmentsH + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  let vIdx = 0;
  let uvIdx = 0;

  for (let i = 0; i <= segmentsTheta; i++) {
    const u = i / segmentsTheta;
    const tau = u * Math.PI * 2.0;
    const cosTau = Math.cos(tau);
    const sinTau = Math.sin(tau);

    // Direction on the magnetic equatorial disk
    const dX = uAxis.x * cosTau + vAxis.x * sinTau;
    const dY = uAxis.y * cosTau + vAxis.y * sinTau;
    const dZ = uAxis.z * cosTau + vAxis.z * sinTau;

    // Unit direction on the sphere along the auroral oval
    const sX = poleDir.x * cosOval + dX * sinOval;
    const sY = poleDir.y * cosOval + dY * sinOval;
    const sZ = poleDir.z * cosOval + dZ * sinOval;
    const sLen = Math.sqrt(sX * sX + sY * sY + sZ * sZ);
    const sUnitX = sX / sLen;
    const sUnitY = sY / sLen;
    const sUnitZ = sZ / sLen;

    // Transverse outward normal along Earth's surface (perpendicular to ribbon)
    const bX = dX * cosOval - poleDir.x * sinOval;
    const bY = dY * cosOval - poleDir.y * sinOval;
    const bZ = dZ * cosOval - poleDir.z * sinOval;
    const bLen = Math.sqrt(bX * bX + bY * bY + bZ * bZ);
    const bUnitX = bX / bLen;
    const bUnitY = bY / bLen;
    const bUnitZ = bZ / bLen;

    for (let j = 0; j <= segmentsH; j++) {
      const v = j / segmentsH;
      const r = rBase + v * (rTop - rBase);

      positions[vIdx * 3] = sUnitX * r;
      positions[vIdx * 3 + 1] = sUnitY * r;
      positions[vIdx * 3 + 2] = sUnitZ * r;

      // Normal is used by vertex shader to create serpentine folds
      normals[vIdx * 3] = bUnitX;
      normals[vIdx * 3 + 1] = bUnitY;
      normals[vIdx * 3 + 2] = bUnitZ;

      uvs[uvIdx * 2] = u;
      uvs[uvIdx * 2 + 1] = v;

      vIdx++;
      uvIdx++;
    }
  }

  const indices = [];
  const stride = segmentsH + 1;
  for (let i = 0; i < segmentsTheta; i++) {
    for (let j = 0; j < segmentsH; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// Compute accurate Sun illumination direction for Moon phase (0..100)
function calcMoonSunDir(moonPhaseVal) {
  const p = (moonPhaseVal !== undefined && moonPhaseVal !== null) ? Number(moonPhaseVal) : 25;
  // p: 0 = new moon, 25 = first quarter, 50 = full moon, 75 = third quarter, 100 = new moon
  const alpha = (1.0 - p / 50.0) * Math.PI;
  const moonPos = new THREE.Vector3(58, 46, 48);
  const obsPos = new THREE.Vector3(0, 0.5, 0);
  const D = new THREE.Vector3().subVectors(moonPos, obsPos).normalize();
  const U = new THREE.Vector3(0, 1, 0);
  const R = new THREE.Vector3().crossVectors(D, U).normalize();
  return new THREE.Vector3()
    .copy(D).multiplyScalar(-Math.cos(alpha))
    .addScaledVector(R, Math.sin(alpha))
    .normalize();
}

// =========================================================================
// GLSL SHADERS
// =========================================================================

// 1. Continuous 360° Arctic Ground & Horizon Mountain Dome Shader (High-Quality Grass & Tundra, ZERO Diamond Pattern, ZERO Reflection!)
const ArcticEnvironmentDomeShader = {
  vertexShader: `
    varying vec3 vWorldPos;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uIntensity;
    varying vec3 vWorldPos;
    varying vec2 vUv;

    // Non-periodic 2D Hash function
    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    // 2D Value Noise with cubic Hermite interpolation
    float noise2d(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    // Fractal Brownian Motion with rotated octaves (completely eliminates diagonal/grid artifacts!)
    float fbmGrass(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise2d(p);
        p = rot * p * 2.18 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      // 360° mathematically seamless circular coordinates (ZERO SEAM at 0° = 360°!)
      float angle = vUv.x * 6.28318530718;
      vec2 circ = vec2(cos(angle), sin(angle));
      float y = vWorldPos.y;

      // =======================================================================
      // 1. PHOTOREALISTIC JAGGED ARCTIC ALPINE MOUNTAIN SILHOUETTES
      // Authentic sharp basalt crests, 100% periodic around the circle (NO SEAMS!)
      // =======================================================================
      float n1 = 1.0 - abs(noise2d(circ * 2.2 + vec2(1.2, 3.4)) * 2.0 - 1.0);
      float n2 = 1.0 - abs(noise2d(circ * 5.5 + vec2(4.7, 1.8)) * 2.0 - 1.0);
      float n3 = 1.0 - abs(noise2d(circ * 12.0 + vec2(7.1, 9.2)) * 2.0 - 1.0);
      float n4 = 1.0 - abs(noise2d(circ * 26.0 + vec2(2.3, 5.6)) * 2.0 - 1.0);
      float alpineCrest = n1 * 4.2 + n2 * 2.0 + n3 * 1.0 + n4 * 0.4;
      float mountainPeak = 4.0 + alpineCrest;

      // Above mountain peaks, DISCARD so celestial stars & elevated aurora curtains show through cleanly!
      if (y > mountainPeak) {
        discard;
      }

      vec3 finalColor;

      if (y > 0.0) {
        // --- PHOTOREALISTIC ARCTIC BASALT MOUNTAINS (Dark Craggy Night Silhouette) ---
        vec3 rockDeep      = vec3(0.012, 0.016, 0.022); // Deep cliff face shadow
        vec3 rockRidge     = vec3(0.030, 0.038, 0.050); // Weathered basalt face
        vec3 rockHighlight = vec3(0.050, 0.065, 0.082); // Ambient starlit rim

        // Authentic arctic night snow (cold starlit blue-grey, NEVER glowing neon white!):
        vec3 snowShadow    = vec3(0.04, 0.06, 0.09);
        vec3 snowMid       = vec3(0.07, 0.10, 0.14);
        vec3 snowCrest     = vec3(0.11, 0.15, 0.20);

        // High-frequency craggy couloirs and alpine gully textures (100% periodic!)
        float rockNoise = noise2d(circ * 12.0 + vec2(0.0, y * 0.7));
        float couloirNoise = abs(noise2d(circ * 20.0 + vec2(1.7, y * 1.1)) - 0.5) * 2.0;
        float fineCrags = noise2d(circ * 45.0 + vec2(3.1, y * 2.4));

        float peakRatio = clamp(y / mountainPeak, 0.0, 1.0);
        float rockTexture = clamp(rockNoise * 0.55 + fineCrags * 0.45, 0.0, 1.0);
        float snowShelter = smoothstep(0.28, 0.75, couloirNoise);
        float snowThreshold = mix(0.55, 0.22, snowShelter);
        float snowFactor = smoothstep(snowThreshold, 0.95, peakRatio) * (0.65 + 0.35 * snowShelter);

        vec3 rockColor = mix(rockDeep, rockRidge, rockTexture);
        rockColor = mix(rockColor, rockHighlight, smoothstep(0.5, 0.95, peakRatio) * (1.0 - couloirNoise));

        vec3 snowColor = mix(snowShadow, snowMid, smoothstep(0.2, 0.7, peakRatio));
        snowColor = mix(snowColor, snowCrest, smoothstep(0.6, 0.98, peakRatio));

        // Blend rock and snow: dark craggy basalt with couloir snow
        vec3 mountainTerrain = mix(rockColor, snowColor, snowFactor * 0.70);
        finalColor = mountainTerrain;

        // Subtle cold night atmospheric perspective near mountain base
        float valleyMist = smoothstep(2.5, 0.0, y);
        finalColor = mix(finalColor, vec3(0.02, 0.03, 0.05), valleyMist * 0.45);
      } else {
        // =====================================================================
        // 2. REAL HIGH-QUALITY NIGHT GRASS & ARCTIC MEADOW GROUND
        // Zero repeating diamond pattern! Multi-octave natural grass blades & moss sod.
        // =====================================================================
        float depthNorm = clamp(-y / 75.0, 0.0, 1.0);

        // Cylindrical polar unprojected ground coordinates (meters from camera)
        float rGround = max(0.5, -y);
        vec2 groundCoord = vec2(sin(angle) * rGround, cos(angle) * rGround);

        // 1. Macro terrain sod & moss variation (2-5m scale)
        float macroSod = fbmGrass(groundCoord * 0.18);

        // 2. High-frequency grass blade texture (0.2-0.5m scale)
        float bladeTexture = noise2d(groundCoord * 1.85);
        float fineFibers = noise2d(groundCoord * 6.2);

        float grassDensity = macroSod * 0.65 + bladeTexture * 0.25 + fineFibers * 0.10;

        // Natural night grass color palette (cold starlight illumination, zero artificial wash):
        vec3 darkPeatSoil = vec3(0.04, 0.06, 0.05);     // deep loam between grass roots
        vec3 deepNightGrass = vec3(0.08, 0.15, 0.11);   // lush dark meadow blades
        vec3 starlitBlades = vec3(0.15, 0.24, 0.18);    // starlit grass tips
        vec3 mossLichen = vec3(0.12, 0.19, 0.14);       // arctic moss patches
        vec3 stoneGravel = vec3(0.09, 0.11, 0.12);      // embedded pebbles

        // Blend grass layers
        vec3 grassBlades = mix(deepNightGrass, starlitBlades, bladeTexture);
        vec3 meadowBase = mix(darkPeatSoil, grassBlades, smoothstep(0.20, 0.60, grassDensity));
        meadowBase = mix(meadowBase, mossLichen, macroSod * 0.45);
        meadowBase = mix(meadowBase, stoneGravel, (1.0 - fineFibers) * 0.12);

        // Distance atmospheric perspective: distant grass blends into dark night tundra at horizon
        vec3 horizonGroundTone = vec3(0.06, 0.09, 0.10);
        finalColor = mix(horizonGroundTone, meadowBase, smoothstep(0.0, 0.35, depthNorm));

        // Shoreline transition near mountain base
        float shoreContrast = smoothstep(-1.5, 0.0, y);
        finalColor = mix(finalColor, vec3(0.07, 0.09, 0.11), shoreContrast * 0.35);
      }

      // 100% OPAQUE - GUARANTEED ZERO BLACK VOIDS!
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `
};

// 3. Photorealistic NASA Orbital Earth Shader (Natural satellite colors, ZERO blue light wash, specular oceans, night lights)
const NASAOrbitalEarthShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vUv = uv;
      // Transform normal into WORLD SPACE
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uDayMap;
    uniform sampler2D uNightMap;
    uniform sampler2D uSpecularMap;
    uniform vec3 uSunDirection;
    uniform vec3 uCameraPos;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vec3 dayColor = texture2D(uDayMap, vUv).rgb;
      vec3 nightLights = texture2D(uNightMap, vUv).rgb;
      float specularMask = texture2D(uSpecularMap, vUv).r;

      vec3 norm = normalize(vNormal);
      vec3 sunDir = normalize(uSunDirection);
      vec3 viewDir = normalize(uCameraPos - vWorldPos);

      // Spherical sunlight angle in world space
      float NdotL = dot(norm, sunDir);

      // Terminator transition (day to night)
      float dayFactor = smoothstep(-0.06, 0.16, NdotL);
      float nightFactor = 1.0 - dayFactor;

      // Specular ocean reflection glint on day side (ONLY on water!)
      vec3 halfVec = normalize(sunDir + viewDir);
      float specAngle = max(dot(norm, halfVec), 0.0);
      float oceanGlint = pow(specAngle, 50.0) * specularMask * dayFactor * 1.5;

      // Natural satellite day illumination: NO BLUE TINT WASHED ON EARTH!
      float diffuseLight = max(NdotL * 0.95 + 0.05, 0.0);
      vec3 dayLit = dayColor * diffuseLight + vec3(oceanGlint);

      // Warm golden city lights ONLY on night side
      vec3 nightLit = nightLights * vec3(1.3, 1.05, 0.7) * nightFactor * 2.5;

      // Natural night ambient
      vec3 nightEarth = dayColor * 0.02 * nightFactor;

      // Pure natural colors: zero artificial blue glow!
      vec3 finalColor = dayLit + nightLit + nightEarth;
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `
};

// 3. Photorealistic NASA Orbital Cloud Shader (Illuminated by sun on day side, dark translucent shadow on night side)
const NASAOrbitalCloudShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;

    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uCloudMap;
    uniform vec3 uSunDirection;
    varying vec2 vUv;
    varying vec3 vNormal;

    void main() {
      vec4 cloudTex = texture2D(uCloudMap, vUv);
      if (cloudTex.r < 0.04 && cloudTex.a < 0.04) discard;

      vec3 norm = normalize(vNormal);
      vec3 sunDir = normalize(uSunDirection);
      float NdotL = dot(norm, sunDir);

      float dayFactor = smoothstep(-0.10, 0.25, NdotL);
      vec3 cloudColor = mix(vec3(0.03, 0.04, 0.06), vec3(0.98, 0.99, 1.0), dayFactor);
      float cloudAlpha = (cloudTex.a > 0.0 ? cloudTex.a : cloudTex.r) * mix(0.22, 0.68, dayFactor);

      gl_FragColor = vec4(cloudColor, cloudAlpha);
    }
  `
};

// 4. Orbital Volumetric Aurora Ionosphere Curtains (100-380km altitude above Earth)
const RealisticOrbitalAuroraShader = {
  vertexShader: `
    uniform float uTime;
    uniform float uKp;
    uniform float uCurtainIndex;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vUv = uv;
      vec3 pos = position;

      // Local radial direction pointing outward from Earth center
      vec3 radialDir = normalize(pos);

      // Normal attribute holds the transverse outward vector on Earth's surface perpendicular to the oval ribbon
      vec3 ribbonTransverse = normalize(normal);

      // Organic serpentine drapery folding along the auroral oval
      // Exact integer harmonics guarantee 100% periodicity across 0° = 360° (ZERO SEAMS!)
      float theta = uv.x * 6.28318530718;
      float phase = uCurtainIndex * 2.4 + uTime * 0.22;

      float wave1 = sin(theta * 3.0 + phase) * 0.045;
      float wave2 = sin(theta * 6.0 - phase * 1.4) * 0.025;
      float wave3 = cos(theta * 12.0 + phase * 2.2) * 0.012;
      float wave4 = sin(theta * 24.0 - phase * 3.5) * 0.006;

      // Storm dynamics: higher Kp makes folds more pronounced and energetic
      float stormAmp = clamp(uKp / 4.0, 0.7, 1.55);
      float serpentineDisp = (wave1 + wave2 + wave3 + wave4) * stormAmp;

      // Displace along the ribbon's transverse normal (undulating ribbon folds)
      pos += ribbonTransverse * serpentineDisp;

      // Upper curtain flares out slightly in the high ionosphere (vUv.y: 0=base, 1=top)
      pos += ribbonTransverse * (serpentineDisp * uv.y * 0.35);

      // Subtle vertical fluttering
      float altFlutter = sin(theta * 8.0 + uTime * 0.5) * 0.006 * uv.y;
      pos += radialDir * altFlutter;

      vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uIntensity;
    uniform float uKp;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      if (uIntensity <= 0.005) {
        discard;
      }

      float theta = vUv.x * 6.28318530718;

      // Field-aligned vertical ray striations (electrons cascading down magnetic field lines)
      float ray1 = pow(max(0.0, sin(theta * 110.0 + uTime * 2.8 + sin(vUv.y * 2.0))), 6.0);
      float ray2 = pow(max(0.0, sin(theta * 220.0 - uTime * 4.0)), 4.0);
      float ray3 = pow(max(0.0, cos(theta * 55.0 + uTime * 1.2)), 3.0);
      float rayStructure = ray1 * 0.50 + ray2 * 0.25 + ray3 * 0.25;

      // Serpentine curtain density envelope with luminous surges
      float curtainFold = pow(0.5 + 0.5 * sin(theta * 6.0 + uTime * 0.3), 1.8);
      float curtainEnvelope = 0.50 + 0.50 * curtainFold;

      // Combined structure
      float filamentStrength = mix(0.50, 1.0, rayStructure);
      float brightness = curtainEnvelope * filamentStrength;

      // Atmospheric altitude profile (sharp lower border at 100km, gradual fade at 380km)
      float lowerBorder = smoothstep(0.0, 0.10, vUv.y);
      float upperFade = smoothstep(1.0, 0.40, vUv.y);
      float altitudeProfile = lowerBorder * upperFade;

      // Authentic spectroscopic emission lines:
      vec3 nitrogenViolet = vec3(0.58, 0.18, 0.90); // 427.8 nm N2+ Molecular Nitrogen
      vec3 nitrogenPink   = vec3(0.96, 0.22, 0.65); // 670.0 nm Nitrogen First Positive
      vec3 oxygenGreen    = vec3(0.08, 1.00, 0.46); // 557.7 nm O(1S) Atomic Oxygen Emerald
      vec3 cyanCore       = vec3(0.30, 1.00, 0.92); // High-energy ionization filament
      vec3 oxygenRed      = vec3(0.94, 0.12, 0.24); // 630.0 nm O(1D) Crimson Red
      vec3 deepRuby       = vec3(0.75, 0.08, 0.38);

      vec3 col = oxygenGreen;

      // 1. Lower border nitrogen pink/violet fringe (< 16% altitude)
      float lowerFringe = smoothstep(0.16, 0.01, vUv.y);
      col = mix(col, mix(nitrogenPink, nitrogenViolet, 0.45), lowerFringe * 0.85);

      // 2. Cyan ionization highlights along intense ray filaments
      col = mix(col, cyanCore, ray1 * 0.60);

      // 3. Upper altitude crimson red veil (> 38% altitude)
      float redOnset = smoothstep(0.38, 0.95, vUv.y);
      float kpStormBoost = clamp(uKp / 4.5, 0.6, 1.8);
      vec3 redVeil = mix(deepRuby, oxygenRed, 0.65);
      col = mix(col, redVeil, redOnset * 0.92 * kpStormBoost);

      // 4. White-hot energetic core on peak surges
      col = mix(col, vec3(0.92, 1.0, 0.95), pow(rayStructure, 3.5) * 0.42);

      // Dynamic breathing pulsation
      float breathing = 0.88 + 0.12 * sin(uTime * 1.6 + vUv.x * 12.0);

      // Limb / Grazing angle volumetric optical depth boost
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float viewDot = abs(dot(normalize(vNormal), viewDir));
      float limbBoost = 1.0 + 0.45 * pow(1.0 - viewDot, 2.0);

      float alpha = brightness * altitudeProfile * uIntensity * breathing * limbBoost * 1.35;
      gl_FragColor = vec4(col, alpha);
    }
  `
};

// 5. Ground High-Altitude Aurora Curtains (Photorealistic ribbons with organic serpentine draperies and vertical rays)
const RealisticGroundAuroraShader = {
  vertexShader: `
    uniform float uTime;
    uniform float uCurtainIndex;
    varying vec2 vUv;
    varying vec3 vPos;

    void main() {
      vUv = uv;
      vec3 pos = position;

      // Polar angle around the celestial dome
      float theta = atan(pos.x, pos.z);
      
      // Normalized vertical height along the curtain (0.0 at base to 1.0 at top)
      float h = uv.y;

      // Organic 3D serpentine folding curtains (original multi-octave harmonic waves)
      float freqMult = 1.0 + uCurtainIndex * 0.35;
      float phaseOff = uCurtainIndex * 1.85;

      float wave1 = sin(theta * (2.0 * freqMult) + uTime * 0.24 + phaseOff) * 4.6;
      float wave2 = sin(theta * (4.0 * freqMult) - uTime * 0.36 + phaseOff * 1.3) * 2.5;
      float wave3 = cos(theta * (8.0 * freqMult) + uTime * 0.55) * 1.2;
      float wave4 = sin(theta * (16.0 * freqMult) - uTime * 0.85) * 0.5;
      
      float radialDisp = (wave1 + wave2 + wave3 + wave4) * (0.75 + h * 0.55);

      // Displace radially from center
      vec2 dir = normalize(pos.xz);
      pos.x += dir.x * radialDisp;
      pos.z += dir.y * radialDisp;

      // Subtle vertical ripple along geomagnetic field
      pos.y += sin(theta * (4.0 * freqMult) + uTime * 0.30 + phaseOff) * 1.3 * (1.0 - h * 0.35);

      vPos = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uIntensity;
    uniform float uKp;
    uniform float uCurtainIndex;
    uniform float uCloudCover;
    varying vec2 vUv;
    varying vec3 vPos;

    void main() {
      if (uIntensity <= 0.005) {
        discard;
      }

      // Vertical altitude profile:
      // Crisp lower boundary elevated safely above the mountains (~100km ionosphere, NEVER touches ground)
      float baseCut = smoothstep(0.04, 0.18, vUv.y);
      // Diffuse upper ionospheric fade into the cosmos
      float topFade = 1.0 - smoothstep(0.70, 0.98, vUv.y);
      float elevationProfile = baseCut * topFade;

      // =========================================================================
      // 1. ORGANIC CONTINUOUS AURORAL DRAPERIES (ORIGINAL NATURAL FLOW)
      // Natural fluid plasma ribbons - NO artificial lines with rigid angle or spacing!
      // =========================================================================
      float phi = vUv.x * 6.28318530718;
      float phaseOff = uCurtainIndex * 2.2;
      
      // Slanted magnetic field alignment: soft natural undulation along field lines
      float rayU = phi * 14.0 + vUv.y * 3.5;

      // Slow, majestic billowing drapery folds (macro curtain movement)
      float fold1 = sin(phi * 2.0 - uTime * 0.20 + phaseOff) * 0.5 + 0.5;
      float fold2 = cos(phi * 4.0 + uTime * 0.35 + vUv.y * 3.0) * 0.5 + 0.5;
      float fold3 = sin(phi * 8.0 - uTime * 0.45) * 0.5 + 0.5;
      float macroFold = fold1 * 0.50 + fold2 * 0.32 + fold3 * 0.18;

      // Soft natural plasma filaments streaming organically along magnetic field lines (NO harsh comb lines!)
      float r1 = sin(rayU * 1.00 + uTime * 0.70 + sin(vUv.y * 8.0 + uTime * 0.4) * 1.8);
      float r2 = sin(rayU * 2.00 - uTime * 1.00 + cos(vUv.y * 12.0 - uTime * 0.5) * 1.4);
      float r3 = sin(rayU * 4.00 + uTime * 1.40 + sin(vUv.y * 20.0) * 0.9);
      float rFine = sin(rayU * 8.00 - uTime * 2.00);

      // Continuous, organic curtain body with fluid dynamic motion
      float raySum = (r1 * 0.40 + r2 * 0.32 + r3 * 0.18 + rFine * 0.10) * 0.5 + 0.5;
      float continuousRibbon = 0.50 + 0.50 * macroFold;
      float structure = continuousRibbon * (0.65 + 0.35 * raySum);

      // =========================================================================
      // 2. DYNAMIC PULSATING AURORA / SUBSTORM BREATHING (NATURAL SWELLS)
      // Sometimes glows brilliant & intense, other times softens to gentle faint celestial glow
      // =========================================================================
      // Slow substorm surge cycle (~30-45s full breath period)
      float substormBreath = sin(uTime * 0.14 + uCurtainIndex * 2.1) * 0.5 + 0.5;
      // Secondary pulsation wave (~12s swell)
      float swellCycle = sin(uTime * 0.38 + phi * 1.5) * 0.5 + 0.5;
      // Faster auroral shimmer (~3.5s micro-flicker)
      float shimmer = sin(uTime * 0.85 + uCurtainIndex * 4.2) * 0.5 + 0.5;

      // Swings naturally between faint/light (~0.18) and bright/vibrant (~1.25)
      float dynamicBrightness = mix(0.20, 1.25, pow(substormBreath * 0.65 + swellCycle * 0.25 + shimmer * 0.10, 1.4));

      // =========================================================================
      // 3. AUTHENTIC ORIGINAL SPECTROSCOPIC COLORS
      // Towering central magenta/violet pillar + brilliant emerald/mint curtains
      // =========================================================================
      // Central shimmering purple/magenta pillar waves
      float wavePillar = pow(max(0.0, sin(phi * 2.0 - uTime * 0.25 + phaseOff) * 0.5 + 0.5), 3.0) * 0.65;
      float wavePillar2 = pow(max(0.0, cos(phi * 1.0 + 0.7) * 0.5 + 0.5), 3.5) * 0.50;
      float purpleWeight = max(wavePillar, wavePillar2);

      // Royal violet to vibrant magenta vertical gradient
      vec3 deepViolet   = vec3(0.58, 0.12, 0.94);
      vec3 vividMagenta = vec3(0.95, 0.18, 0.84);
      vec3 purpleColumnColor = mix(deepViolet, vividMagenta, smoothstep(0.12, 0.88, vUv.y));

      // Luminous Atomic Oxygen 557.7nm emerald & mint green body
      vec3 emeraldGreen  = vec3(0.06, 0.95, 0.45);
      vec3 mintHighlight = vec3(0.28, 1.00, 0.68);
      vec3 cyanFilament  = vec3(0.55, 1.00, 0.88);

      vec3 greenBody = mix(emeraldGreen, mintHighlight, smoothstep(0.20, 0.75, structure));
      greenBody = mix(greenBody, cyanFilament, pow(clamp(structure - 0.45, 0.0, 1.0) * 1.6, 2.0) * 0.65);

      // Interweave emerald green body with towering central purple/magenta pillar
      vec3 col = mix(greenBody, purpleColumnColor, purpleWeight * 0.80);

      // Subtle bright lower ribbon rim (soft mint glow, NOT solid white additive blowout!)
      float rimGlow = exp(-pow((vUv.y - 0.10) * 10.0, 2.0));
      col = mix(col, vec3(0.40, 1.00, 0.75), rimGlow * 0.35);

      // Delicate Nitrogen pink fringe at the very bottom edge (< 100km)
      float lowerFringe = smoothstep(0.14, 0.03, vUv.y);
      vec3 nitrogenPink = vec3(0.94, 0.22, 0.62);
      col = mix(col, nitrogenPink, lowerFringe * 0.68 * smoothstep(0.15, 0.75, structure));

      // High-altitude violet & soft crimson veil fading into starry sky
      float upperGrad = smoothstep(0.45, 0.95, vUv.y);
      float stormScale = clamp(uKp / 4.5, 0.6, 1.55) * dynamicBrightness;
      vec3 upperCrown = mix(deepViolet, vec3(0.85, 0.16, 0.30), smoothstep(0.55, 0.98, vUv.y) * stormScale);
      col = mix(col, upperCrown, upperGrad * 0.75);

      // Guarantee colors never blow out above 1.0
      col = clamp(col, 0.0, 1.0);

      // Celestial luminous alpha: continuous, smooth, natural transparency (ZERO gaps or artificial lines)
      float cloudDimming = clamp(1.0 - uCloudCover * 0.80, 0.15, 1.0);
      float alpha = (0.24 + structure * 0.68) * elevationProfile * dynamicBrightness * (0.45 + uIntensity * 0.55) * cloudDimming;
      gl_FragColor = vec4(col, alpha);
    }
  `
};

// 4. Photorealistic NASA Moon Shader with Dynamic Spherical Phase Terminator (NEVER BLOWS OUT!)
const NASAAuthenticMoonShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldNormal;

    void main() {
      vUv = uv;
      vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    uniform vec3 uSunDirection;
    varying vec2 vUv;
    varying vec3 vWorldNormal;

    void main() {
      // Sample authentic NASA photographic Apollo maria & Tycho crater rays
      vec4 texColor = texture2D(uMap, vUv);

      // Spherical sunlight dot product with world-space sun direction
      float NdotL = dot(vWorldNormal, normalize(uSunDirection));

      // Realistic steep lunar terminator falloff
      float sunlight = smoothstep(-0.02, 0.06, NdotL);

      // Natural lunar basalt tone (balanced contrast, NO white blowout!)
      vec3 naturalMoon = texColor.rgb * sunlight;

      // Unlit hemisphere is completely transparent against the starry sky
      // Completely eliminates the double outline and dark disc glitch!
      float alpha = smoothstep(-0.01, 0.05, NdotL);
      if (alpha <= 0.001) {
        discard;
      }

      gl_FragColor = vec4(naturalMoon, alpha);
    }
  `
};

// 5. Realistic Drifting Night Cloud Deck Shader (responds to cloudCover: 0% to 100%)
const RealisticNightCloudShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPos;

    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uCloudCover;
    varying vec2 vUv;
    varying vec3 vWorldPos;

    float hashC(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noiseC(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hashC(i);
      float b = hashC(i + vec2(1.0, 0.0));
      float c = hashC(i + vec2(0.0, 1.0));
      float d = hashC(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbmCloud(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noiseC(p);
        p = rot * p * 2.1 + vec2(1.5, 3.7);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      if (uCloudCover <= 0.03 || vWorldPos.y < 8.0) {
        discard;
      }

      // Wind drift across celestial vault (100% seamless world-space coordinates!)
      vec2 windUv = vWorldPos.xz * 0.035 + vec2(uTime * 0.012, uTime * 0.007);
      float cloudVal = fbmCloud(windUv);
      float cloudVal2 = fbmCloud(windUv * 1.7 + vec2(uTime * 0.018, -uTime * 0.009));
      float combinedCloud = cloudVal * 0.62 + cloudVal2 * 0.38;

      // Dynamic density threshold based on real cloud cover (0.0 to 1.0)
      float threshold = mix(0.72, 0.22, uCloudCover);
      float density = smoothstep(threshold, threshold + 0.28, combinedCloud);

      if (density <= 0.03) {
        discard;
      }

      // Night cloud colors: dark slate blue with soft starlight scatter on edges
      vec3 cloudBase = vec3(0.04, 0.06, 0.09);
      vec3 cloudLit  = vec3(0.12, 0.16, 0.22);
      vec3 col = mix(cloudBase, cloudLit, density);

      float horizonFade = smoothstep(8.0, 16.0, vWorldPos.y);
      float alpha = density * uCloudCover * 0.50 * horizonFade;

      gl_FragColor = vec4(col, alpha);
    }
  `
};

// High-Contrast Canvas Compass Sprite for On-Ground Navigation
function createCompassSprite(label, bearing, isMain) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 128, 128);

  // Outer badge ring
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = isMain ? 'rgba(6, 26, 20, 0.85)' : 'rgba(8, 16, 28, 0.80)';
  ctx.fill();
  ctx.lineWidth = isMain ? 4 : 2.5;
  ctx.strokeStyle = isMain ? '#4ade80' : '#00d4ff';
  ctx.stroke();

  // Glow ring
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isMain ? 'rgba(74, 222, 128, 0.4)' : 'rgba(0, 212, 255, 0.3)';
  ctx.stroke();

  // Cardinal Heading text
  ctx.font = isMain ? 'bold 40px monospace' : 'bold 32px monospace';
  ctx.fillStyle = isMain ? '#4ade80' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 50);

  // Bearing degrees text
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = isMain ? '#86efac' : '#38bdf8';
  ctx.fillText(bearing, 64, 84);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(isMain ? 4.2 : 3.4, isMain ? 4.2 : 3.4, 1.0);
  return sprite;
}

export default function Globe3D({ targetCoords, placeName, probabilityTonight, kp, cloudCover, moonPhase, canSee, verdict }) {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [viewMode, setViewMode] = useState('orbital'); // 'orbital' | 'ground'
  const viewModeRef = useRef('orbital');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isSouthernHemisphere = targetCoords.lat < 0;
  const initialYaw = isSouthernHemisphere ? Math.PI : 0;
  const yawRef = useRef(initialYaw);
  const pitchRef = useRef(0.46);

  const transitionRef = useRef({
    active: false,
    direction: null,
    startTime: 0,
    duration: 1200,
    startCamPos: new THREE.Vector3(),
    startLookAt: new THREE.Vector3(),
    diveCamPos: new THREE.Vector3(),
    diveLookAt: new THREE.Vector3(),
    targetCamPos: new THREE.Vector3(),
    targetLookAt: new THREE.Vector3()
  });

  useEffect(() => {
    yawRef.current = targetCoords.lat < 0 ? Math.PI : 0;
    pitchRef.current = 0.46;
  }, [targetCoords.lat]);


  const sceneStateRef = useRef({
    scene: null,
    camera: null,
    controls: null,
    renderer: null,
    orbitalGroup: null,
    groundGroup: null,
    markerGroup: null,
    earthRadius: 1.6,
    surfacePos: new THREE.Vector3(),
    orbitalMats: [],
    groundMats: [],
    earthMat: null,
    groundShaderMat: null,
    moonShaderMat: null,
    cloudMat: null,
    milkyWayCube: null
  });

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.warn('Fullscreen request failed:', err);
      });
    } else {
      document.exitFullscreen().catch((err) => {
        console.warn('Exit fullscreen failed:', err);
      });
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 100);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key.toLowerCase() === 'f' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (viewModeRef.current !== 'ground') return;
      const step = 0.06;
      if (e.key === 'ArrowLeft') {
        yawRef.current -= step;
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        yawRef.current += step;
        e.preventDefault();
      } else if (e.key === 'ArrowUp') {
        pitchRef.current = Math.min(Math.PI / 2.05, pitchRef.current + step);
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        pitchRef.current = Math.max(-0.55, pitchRef.current - step);
        e.preventDefault();
      }
    },
    [toggleFullscreen]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Mode Switcher (Seamless Three.js state transition with cinematic zoom dive)
  const switchViewMode = useCallback((targetMode) => {
    const state = sceneStateRef.current;
    if (!state.camera || !state.orbitalGroup || !state.groundGroup) return;

    if (targetMode === viewModeRef.current) return;

    if (targetMode === 'ground') {
      // Cinematic zoom dive from orbit to Earth surface pin
      if (state.controls) state.controls.enabled = false;

      const surf = state.surfacePos.clone();
      const normSurf = surf.clone().normalize();
      const diveCam = normSurf.clone().multiplyScalar(state.earthRadius * 1.06);

      transitionRef.current = {
        active: true,
        direction: 'toGround',
        startTime: performance.now(),
        duration: 1200,
        startCamPos: state.camera.position.clone(),
        startLookAt: state.controls ? state.controls.target.clone() : new THREE.Vector3(0, 0, 0),
        diveCamPos: diveCam,
        diveLookAt: surf
      };

      state.orbitalGroup.visible = true;
      state.groundGroup.visible = false;
      viewModeRef.current = 'ground';
      setViewMode('ground');
    } else {
      // Cinematic pull-out from ground to orbital space
      if (state.controls) state.controls.enabled = false;
      state.orbitalGroup.visible = true;
      state.groundGroup.visible = false;

      const surf = state.surfacePos.clone();
      const normSurf = surf.clone().normalize();
      const diveCam = normSurf.clone().multiplyScalar(state.earthRadius * 1.08);
      const spaceCam = normSurf.clone().multiplyScalar(4.6).add(new THREE.Vector3(0, 1.2, 0));

      transitionRef.current = {
        active: true,
        direction: 'toOrbital',
        startTime: performance.now(),
        duration: 1100,
        startCamPos: diveCam,
        startLookAt: surf,
        targetCamPos: spaceCam,
        targetLookAt: new THREE.Vector3(0, 0, 0)
      };

      state.camera.position.copy(diveCam);
      state.camera.lookAt(surf);

      viewModeRef.current = 'orbital';
      setViewMode('orbital');
    }
  }, []);

  // Intensity & Kp sync
  useEffect(() => {
    const state = sceneStateRef.current;
    const currentKp = kp !== undefined && kp !== null ? kp : 3.5;
    const groundIntensity = calcGroundIntensity(probabilityTonight, currentKp);
    const orbitalIntensity = calcOrbitalIntensity(probabilityTonight, currentKp);

    state.orbitalMats.forEach((m) => {
      m.uniforms.uIntensity.value = orbitalIntensity;
      if (m.uniforms.uKp) m.uniforms.uKp.value = currentKp;
    });
    state.groundMats.forEach((m) => {
      m.uniforms.uIntensity.value = groundIntensity;
      if (m.uniforms.uKp) m.uniforms.uKp.value = currentKp;
    });
    if (state.groundShaderMat) {
      state.groundShaderMat.uniforms.uIntensity.value = groundIntensity;
    }

    // Dynamic marker pin color update based on forecast probability
    if (state.markerGroup) {
      const pinColor = (probabilityTonight >= 50) ? 0x4ade80 : (probabilityTonight >= 20) ? 0x00d4ff : 0xf87171;
      state.markerGroup.traverse((child) => {
        if (child.isMesh && child.material && child.material.color) {
          child.material.color.setHex(pinColor);
        }
      });
    }
  }, [probabilityTonight, kp]);

  // Moon Phase Sync
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state.moonShaderMat) return;
    const sunDir = calcMoonSunDir(moonPhase);
    state.moonShaderMat.uniforms.uSunDirection.value.copy(sunDir);
  }, [moonPhase]);

  // Cloud Cover Sync
  useEffect(() => {
    const state = sceneStateRef.current;
    const coverFrac = Math.max(0.0, Math.min(1.0, (cloudCover || 0) / 100.0));
    if (state.cloudMat) {
      state.cloudMat.uniforms.uCloudCover.value = coverFrac;
    }
    state.groundMats.forEach((m) => {
      if (m.uniforms.uCloudCover) {
        m.uniforms.uCloudCover.value = coverFrac;
      }
    });
  }, [cloudCover]);

  // Coordinates sync
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state.markerGroup) return;

    const surfacePos = latLonToVector3(targetCoords.lat, targetCoords.lon, state.earthRadius);
    state.surfacePos.copy(surfacePos);
    state.markerGroup.position.copy(surfacePos);
    state.markerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), surfacePos.clone().normalize());

    const newYaw = targetCoords.lat < 0 ? Math.PI : 0;
    yawRef.current = newYaw;
    pitchRef.current = 0.46;
  }, [targetCoords.lat, targetCoords.lon]);

  // Main Three.js Scene Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const isMobile = window.innerWidth < 768;
    const lowPerf = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || isMobile;
    const segments = lowPerf ? 48 : 64;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 1.8, 4.8);

    const renderer = new THREE.WebGLRenderer({ antialias: !lowPerf, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.minDistance = 2.4;
    controls.maxDistance = 7.5;

    const textureLoader = new THREE.TextureLoader();
    const cubeLoader = new THREE.CubeTextureLoader();

    // =========================================================================
    // 0. AUTHENTIC NASA / ESO MILKY WAY SKYBOX CUBEMAP
    // =========================================================================
    cubeLoader.setPath('/textures/milkyway/');
    const milkyWayCube = cubeLoader.load([
      'dark-s_px.jpg',
      'dark-s_nx.jpg',
      'dark-s_py.jpg',
      'dark-s_ny.jpg',
      'dark-s_pz.jpg',
      'dark-s_nz.jpg'
    ]);
    scene.background = milkyWayCube;

    // Unified Groups
    const orbitalGroup = new THREE.Group();
    const groundGroup = new THREE.Group();
    scene.add(orbitalGroup);
    scene.add(groundGroup);
    groundGroup.visible = false;

    const state = sceneStateRef.current;
    state.scene = scene;
    state.camera = camera;
    state.controls = controls;
    state.renderer = renderer;
    state.orbitalGroup = orbitalGroup;
    state.groundGroup = groundGroup;
    state.orbitalMats = [];
    state.groundMats = [];
    state.milkyWayCube = milkyWayCube;

    // =========================================================================
    // 1. PHOTOREALISTIC NASA EARTH & ATMOSPHERE (Orbital Mode - Salvatore Orlando Style)
    // High-resolution, zero external embed lag, 60fps WebGL
    // =========================================================================
    const earthRadius = 1.6;
    state.earthRadius = earthRadius;

    const dayMap = textureLoader.load('/textures/earth_day.jpg');
    const specularMap = textureLoader.load('/textures/earth_specular.jpg');
    const cloudsMap = textureLoader.load('/textures/earth_clouds.png');
    const lightsMap = textureLoader.load('/textures/earth_lights.png');

    const earthGeo = new THREE.SphereGeometry(earthRadius, segments, segments);
    const sunDir = new THREE.Vector3(6, 3, 5).normalize();

    const earthMat = new THREE.ShaderMaterial({
      vertexShader: NASAOrbitalEarthShader.vertexShader,
      fragmentShader: NASAOrbitalEarthShader.fragmentShader,
      uniforms: {
        uDayMap: { value: dayMap },
        uNightMap: { value: lightsMap },
        uSpecularMap: { value: specularMap },
        uSunDirection: { value: sunDir },
        uCameraPos: { value: camera.position }
      }
    });
    state.earthMat = earthMat;
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    orbitalGroup.add(earthMesh);

    // Rotating Cloud Shell
    const cloudGeo = new THREE.SphereGeometry(earthRadius * 1.012, segments, segments);
    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: NASAOrbitalCloudShader.vertexShader,
      fragmentShader: NASAOrbitalCloudShader.fragmentShader,
      uniforms: {
        uCloudMap: { value: cloudsMap },
        uSunDirection: { value: sunDir }
      },
      transparent: true,
      depthWrite: false
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    orbitalGroup.add(cloudMesh);



    const currentKp = kp !== undefined && kp !== null ? kp : 3.5;
    const orbitalAuroraIntensity = calcOrbitalIntensity(probabilityTonight, currentKp);

    // =========================================================================
    // 3D VOLUMETRIC AURORAL OVAL CURTAINS (Both Poles: Borealis & Australis)
    // Field-aligned vertical ray ribbons conforming to Earth's geomagnetic coordinates
    // Multi-layer dynamic curtains with organic serpentine drapery folds
    // =========================================================================
    // North Pole Auroral Curtains (Aurora Borealis - centered at geomagnetic 80.5°N, -72.5°W)
    const geoNorthPrimary = createAuroralCurtainGeometry(80.5, -72.5, 20.0, earthRadius, 95, 360, 256, 32);
    const matNorthPrimary = new THREE.ShaderMaterial({
      vertexShader: RealisticOrbitalAuroraShader.vertexShader,
      fragmentShader: RealisticOrbitalAuroraShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: orbitalAuroraIntensity },
        uKp: { value: currentKp },
        uCurtainIndex: { value: 0.0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    state.orbitalMats.push(matNorthPrimary);
    const meshNorthPrimary = new THREE.Mesh(geoNorthPrimary, matNorthPrimary);
    meshNorthPrimary.renderOrder = 15;
    orbitalGroup.add(meshNorthPrimary);

    const geoNorthSecondary = createAuroralCurtainGeometry(80.5, -72.5, 22.8, earthRadius, 105, 310, 256, 32);
    const matNorthSecondary = new THREE.ShaderMaterial({
      vertexShader: RealisticOrbitalAuroraShader.vertexShader,
      fragmentShader: RealisticOrbitalAuroraShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: orbitalAuroraIntensity * 0.72 },
        uKp: { value: currentKp },
        uCurtainIndex: { value: 1.0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    state.orbitalMats.push(matNorthSecondary);
    const meshNorthSecondary = new THREE.Mesh(geoNorthSecondary, matNorthSecondary);
    meshNorthSecondary.renderOrder = 15;
    orbitalGroup.add(meshNorthSecondary);

    // South Pole Auroral Curtains (Aurora Australis - centered at geomagnetic -80.5°S, 107.5°E)
    const geoSouthPrimary = createAuroralCurtainGeometry(-80.5, 107.5, 20.0, earthRadius, 95, 360, 256, 32);
    const matSouthPrimary = new THREE.ShaderMaterial({
      vertexShader: RealisticOrbitalAuroraShader.vertexShader,
      fragmentShader: RealisticOrbitalAuroraShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: orbitalAuroraIntensity },
        uKp: { value: currentKp },
        uCurtainIndex: { value: 0.0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    state.orbitalMats.push(matSouthPrimary);
    const meshSouthPrimary = new THREE.Mesh(geoSouthPrimary, matSouthPrimary);
    meshSouthPrimary.renderOrder = 15;
    orbitalGroup.add(meshSouthPrimary);

    const geoSouthSecondary = createAuroralCurtainGeometry(-80.5, 107.5, 22.8, earthRadius, 105, 310, 256, 32);
    const matSouthSecondary = new THREE.ShaderMaterial({
      vertexShader: RealisticOrbitalAuroraShader.vertexShader,
      fragmentShader: RealisticOrbitalAuroraShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: orbitalAuroraIntensity * 0.72 },
        uKp: { value: currentKp },
        uCurtainIndex: { value: 1.0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    state.orbitalMats.push(matSouthSecondary);
    const meshSouthSecondary = new THREE.Mesh(geoSouthSecondary, matSouthSecondary);
    meshSouthSecondary.renderOrder = 15;
    orbitalGroup.add(meshSouthSecondary);

    // Location Pin
    const markerGroup = new THREE.Group();
    orbitalGroup.add(markerGroup);
    state.markerGroup = markerGroup;

    const pinColor = probabilityTonight >= 50 ? 0x4ade80 : probabilityTonight >= 20 ? 0x00d4ff : 0xf87171;
    const stemGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.25, 16);
    const stemMat = new THREE.MeshBasicMaterial({ color: pinColor });
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.position.y = 0.125;
    markerGroup.add(stemMesh);

    const headGeo = new THREE.SphereGeometry(0.045, 16, 16);
    const headMat = new THREE.MeshBasicMaterial({ color: pinColor });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.25;
    markerGroup.add(headMesh);

    const ringGeo = new THREE.RingGeometry(0.035, 0.085, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: pinColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const groundRing = new THREE.Mesh(ringGeo, ringMat);
    groundRing.rotation.x = Math.PI / 2;
    markerGroup.add(groundRing);

    const surfacePos = latLonToVector3(targetCoords.lat, targetCoords.lon, earthRadius);
    state.surfacePos.copy(surfacePos);
    markerGroup.position.copy(surfacePos);
    markerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), surfacePos.clone().normalize());

    // =========================================================================
    // 2. PHOTOREALISTIC ARCTIC GROUND SKY CAM VIEW
    // =========================================================================
    const groundIntensity = calcGroundIntensity(probabilityTonight, currentKp);

    // 1. Continuous 360° Arctic Ground & Horizon Mountain Dome (100% OPAQUE, ZERO Black Void Anywhere!)
    // Encloses from +25.8° above horizon down to -90° at nadir (straight down underfoot)
    const groundGeo = new THREE.SphereGeometry(
      75,
      64,
      48,
      0,
      Math.PI * 2,
      Math.PI / 2 - 0.45,
      Math.PI / 2 + 0.45
    );
    const groundShaderMat = new THREE.ShaderMaterial({
      vertexShader: ArcticEnvironmentDomeShader.vertexShader,
      fragmentShader: ArcticEnvironmentDomeShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: groundIntensity }
      },
      side: THREE.BackSide,
      depthWrite: true,
      depthTest: true
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundShaderMat);
    groundMesh.renderOrder = 2;
    groundGroup.add(groundMesh);
    state.groundShaderMat = groundShaderMat;

    // =========================================================================
    // 3. AUTHENTIC NASA PHOTOGRAPHIC MOON (Apollo Maria, Tycho Craters, NEVER BLOWS OUT!)
    // Rendered with custom shader: guaranteed natural grey lunar contrast, Apollo maria,
    // smooth terminator shadow based on moonPhase, and subtle earthshine!
    // Placed at South-East (Azimuth 140°, Elevation ~36°) in clear sky away from green aurora!
    // =========================================================================
    const moonGroup = new THREE.Group();
    const moonTexture = textureLoader.load('/textures/moon_1024.jpg');

    const moonSunDir = calcMoonSunDir(moonPhase);

    const moonShaderMat = new THREE.ShaderMaterial({
      vertexShader: NASAAuthenticMoonShader.vertexShader,
      fragmentShader: NASAAuthenticMoonShader.fragmentShader,
      uniforms: {
        uMap: { value: moonTexture },
        uSunDirection: { value: moonSunDir }
      },
      transparent: true,
      depthTest: true,
      depthWrite: false
    });
    state.moonShaderMat = moonShaderMat;

    // Realistic celestial lunar scale: radius 1.2m at distance ~88m ("little bit far")
    const moonGeo = new THREE.SphereGeometry(1.2, 64, 64);
    const moonMesh = new THREE.Mesh(moonGeo, moonShaderMat);
    moonMesh.rotation.y = 1.1;
    moonMesh.renderOrder = 30; // higher than aurora/stars so it is never washed out
    moonGroup.add(moonMesh);

    // Position Moon in South-East celestial night sky (Azimuth ~145°, Elevation ~32°)
    // Placed at 88m distance, well beyond the cloud deck (39m) and mountains (75m)
    // ZERO halo billboards = ZERO artificial outer lines or double outlines!
    moonGroup.position.set(58, 46, 48);
    moonGroup.lookAt(0, 0.5, 0);
    groundGroup.add(moonGroup);

    // =========================================================================
    // 4. CRISP PIN-PRICK TWINKLING FOREGROUND NAVIGATION STARS
    // =========================================================================
    const starTex = createSoftStarTexture();
    const starCount = 1600;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starCols = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const r = 50 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.96);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 0.5;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const starType = Math.random();
      if (starType > 0.88) {
        starCols[i * 3] = 0.8; starCols[i * 3 + 1] = 0.92; starCols[i * 3 + 2] = 1.0;
      } else if (starType > 0.72) {
        starCols[i * 3] = 1.0; starCols[i * 3 + 1] = 0.84; starCols[i * 3 + 2] = 0.62;
      } else {
        starCols[i * 3] = 0.96; starCols[i * 3 + 1] = 0.98; starCols[i * 3 + 2] = 1.0;
      }
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.65, // Crisp, sharp pin-pricks of light
      map: starTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      depthWrite: false,
      depthTest: false
    });
    const starField = new THREE.Points(starGeo, starMat);
    starField.renderOrder = -40;
    groundGroup.add(starField);

    // =========================================================================
    // 5. AURORA BOREALIS ELEVATED HIGH IN THE SKY (NOT ON GROUND!)
    // Photorealistic multi-layered celestial ribbons arching across the sky dome
    // =========================================================================
    const sideAuroraGroup = new THREE.Group();
    groundGroup.add(sideAuroraGroup);

    const curtainConfigs = [
      { radius: 64.0, height: 26.0, yPos: 27.0, phase: 0.0, index: 0.0 }, // Far distant northern horizon ribbon (base elevated at y=14m, distance 64m)
      { radius: 54.0, height: 28.0, yPos: 31.0, phase: 1.4, index: 0.5 }, // Mid-distant undulating drapery (base elevated at y=17m, distance 54m)
      { radius: 44.0, height: 32.0, yPos: 36.0, phase: 2.8, index: 1.0 }  // High-altitude overhead arc (base elevated at y=20m, distance 44m)
    ];

    const thetaLength = Math.PI * 2.0; // 360° closed seamless cylinder - ZERO cut-off edges!
    const thetaStart = 0;

    const initialCloudFraction = Math.max(0.0, Math.min(1.0, (cloudCover || 0) / 100.0));

    const curtainGeos = [];
    curtainConfigs.forEach((cfg) => {
      const curtainGeo = new THREE.CylinderGeometry(
        cfg.radius,
        cfg.radius,
        cfg.height,
        128,
        32,
        true,
        thetaStart,
        thetaLength
      );
      curtainGeos.push(curtainGeo);

      const sideAuroraMat = new THREE.ShaderMaterial({
        vertexShader: RealisticGroundAuroraShader.vertexShader,
        fragmentShader: RealisticGroundAuroraShader.fragmentShader,
        uniforms: {
          uTime: { value: cfg.phase },
          uIntensity: { value: groundIntensity },
          uKp: { value: currentKp },
          uCurtainIndex: { value: cfg.index },
          uCloudCover: { value: initialCloudFraction }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true
      });
      state.groundMats.push(sideAuroraMat);

      const curtainMesh = new THREE.Mesh(curtainGeo, sideAuroraMat);
      curtainMesh.position.set(0, cfg.yPos, 0);
      curtainMesh.renderOrder = 20;
      sideAuroraGroup.add(curtainMesh);
    });

    // =========================================================================
    // 6. ON-GROUND 3D COMPASS DIRECTION MARKERS & RING (N, NE, E, SE, S, SW, W, NW)
    // =========================================================================
    const compassGroup = new THREE.Group();
    groundGroup.add(compassGroup);

    const directions = [
      { label: 'N', deg: '0° NORTH', angle: 0, isMain: true },
      { label: 'NE', deg: '45°', angle: Math.PI / 4, isMain: false },
      { label: 'E', deg: '90° EAST', angle: Math.PI / 2, isMain: true },
      { label: 'SE', deg: '135°', angle: (3 * Math.PI) / 4, isMain: false },
      { label: 'S', deg: '180° SOUTH', angle: Math.PI, isMain: true },
      { label: 'SW', deg: '225°', angle: (5 * Math.PI) / 4, isMain: false },
      { label: 'W', deg: '270° WEST', angle: (3 * Math.PI) / 2, isMain: true },
      { label: 'NW', deg: '315°', angle: (7 * Math.PI) / 4, isMain: false }
    ];

    const compassRadius = 36.0;
    directions.forEach((dir) => {
      const sprite = createCompassSprite(dir.label, dir.deg, dir.isMain);
      // Coordinate orientation: -Z is North (angle = 0), +X is East, +Z is South, -X is West
      const x = Math.sin(dir.angle) * compassRadius;
      const z = -Math.cos(dir.angle) * compassRadius;
      sprite.position.set(x, 1.3, z);
      compassGroup.add(sprite);
    });

    // Luminous ground navigation ring
    const compassRingGeo = new THREE.RingGeometry(35.2, 36.4, 64);
    const compassRingMat = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.38,
      depthTest: true
    });
    const compassRingMesh = new THREE.Mesh(compassRingGeo, compassRingMat);
    compassRingMesh.rotation.x = Math.PI / 2;
    compassRingMesh.position.y = 0.08;
    compassGroup.add(compassRingMesh);

    // =========================================================================
    // 7. REALISTIC NIGHT CLOUD DECK (Physical cloud occlusion based on real-time weather)
    // =========================================================================
    const cloudDomeGeo = new THREE.SphereGeometry(39.0, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const nightCloudMat = new THREE.ShaderMaterial({
      vertexShader: RealisticNightCloudShader.vertexShader,
      fragmentShader: RealisticNightCloudShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uCloudCover: { value: initialCloudFraction }
      },
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true
    });
    state.cloudMat = nightCloudMat;
    const nightCloudMesh = new THREE.Mesh(cloudDomeGeo, nightCloudMat);
    nightCloudMesh.renderOrder = 8;
    groundGroup.add(nightCloudMesh);

    // Global Lighting for orbital mode
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
    sunLight.position.set(6, 3, 5);
    scene.add(sunLight);

    const spaceAmbient = new THREE.AmbientLight(0x061122, 0.95);
    scene.add(spaceAmbient);

    // First-Person Mouse Drag Controls (Non-inverted)
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onMouseDown = (e) => {
      if (viewModeRef.current !== 'ground') return;
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseMove = (e) => {
      if (!isDragging || viewModeRef.current !== 'ground') return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      yawRef.current += deltaX * 0.0055;
      pitchRef.current = Math.min(Math.PI / 2.05, Math.max(-0.55, pitchRef.current - deltaY * 0.0055));
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    const onTouchStart = (e) => {
      if (viewModeRef.current !== 'ground' || e.touches.length !== 1) return;
      isDragging = true;
      prevMouseX = e.touches[0].clientX;
      prevMouseY = e.touches[0].clientY;
    };

    const onTouchMove = (e) => {
      if (!isDragging || viewModeRef.current !== 'ground' || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - prevMouseX;
      const deltaY = e.touches[0].clientY - prevMouseY;
      prevMouseX = e.touches[0].clientX;
      prevMouseY = e.touches[0].clientY;

      yawRef.current += deltaX * 0.0065;
      pitchRef.current = Math.min(Math.PI / 2.05, Math.max(-0.55, pitchRef.current - deltaY * 0.0065));
    };

    const onTouchEnd = () => {
      isDragging = false;
    };

    domElement.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);

    // Animation Loop
    const clock = new THREE.Clock();
    let frameId;
    let isTabVisible = true;
    let isElementVisible = true;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isElementVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    if (container) {
      observer.observe(container);
    }

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isTabVisible || !isElementVisible) return;

      const elapsedTime = clock.getElapsedTime();

      // Cloud rotation in orbit
      cloudMesh.rotation.y = elapsedTime * 0.015;

      if (state.earthMat) {
        state.earthMat.uniforms.uCameraPos.value.copy(camera.position);
      }

      if (state.groundShaderMat) {
        state.groundShaderMat.uniforms.uTime.value = elapsedTime;
      }

      // Update orbital shaders
      state.orbitalMats.forEach((m) => {
        m.uniforms.uTime.value = elapsedTime;
      });

      // Update ground shaders
      state.groundMats.forEach((m, idx) => {
        m.uniforms.uTime.value = elapsedTime + idx * 1.5;
      });

      // Update ground cloud shader
      if (state.cloudMat) {
        state.cloudMat.uniforms.uTime.value = elapsedTime;
      }

      // Starlight twinkle
      starMat.opacity = 0.86 + 0.14 * Math.sin(elapsedTime * 3.5);

      // Pulse pin
      const pulseScale = 1.0 + 0.35 * Math.sin(elapsedTime * 4.0);
      groundRing.scale.set(pulseScale, pulseScale, 1.0);
      ringMat.opacity = 0.4 + 0.4 * Math.cos(elapsedTime * 4.0);

      // Cinematic Camera View Transition (Orbital <-> Ground zoom)
      const trans = transitionRef.current;
      if (trans && trans.active) {
        const elapsed = performance.now() - trans.startTime;
        const progress = Math.min(1.0, elapsed / trans.duration);
        // Quintic smoothstep easing
        const t = progress * progress * progress * (progress * (progress * 6.0 - 15.0) + 10.0);

        if (trans.direction === 'toGround') {
          if (progress < 0.70) {
            // Phase 1: High-speed orbital descent diving into the Earth location pin
            const curT = t / 0.70;
            camera.position.lerpVectors(trans.startCamPos, trans.diveCamPos, Math.min(1.0, curT));
            const curLook = new THREE.Vector3().lerpVectors(trans.startLookAt, trans.diveLookAt, Math.min(1.0, curT));
            camera.lookAt(curLook);
          } else {
            // Phase 2: Touchdown onto the ground observatory dome looking up into the sky
            if (state.orbitalGroup.visible) {
              state.orbitalGroup.visible = false;
              state.groundGroup.visible = true;
            }
            const groundT = (progress - 0.70) / 0.30;
            camera.position.set(0, 0.5, 0);

            // Smoothly elevate gaze upward toward the auroral ribbons
            const curPitch = 0.46 * groundT;
            const cosPitch = Math.cos(curPitch);
            const sinPitch = Math.sin(curPitch);
            const sinYaw = Math.sin(yawRef.current);
            const cosYaw = Math.cos(yawRef.current);

            const lookTarget = new THREE.Vector3(
              sinYaw * cosPitch,
              0.5 + sinPitch,
              -cosYaw * cosPitch
            );
            camera.lookAt(lookTarget);
          }

          if (progress >= 1.0) {
            trans.active = false;
            pitchRef.current = 0.46;
          }
        } else if (trans.direction === 'toOrbital') {
          // Pull back from surface to deep orbit
          camera.position.lerpVectors(trans.startCamPos, trans.targetCamPos, t);
          const curLook = new THREE.Vector3().lerpVectors(trans.startLookAt, trans.targetLookAt, t);
          camera.lookAt(curLook);

          if (progress >= 1.0) {
            trans.active = false;
            if (controls) {
              controls.enabled = true;
              controls.target.copy(trans.targetLookAt);
              controls.update();
            }
          }
        }
      } else if (viewModeRef.current === 'orbital') {
        controls.update();
      } else {
        const cosPitch = Math.cos(pitchRef.current);
        const sinPitch = Math.sin(pitchRef.current);
        const sinYaw = Math.sin(yawRef.current);
        const cosYaw = Math.cos(yawRef.current);

        const lookTarget = new THREE.Vector3(
          camera.position.x + sinYaw * cosPitch,
          camera.position.y + sinPitch,
          camera.position.z - cosYaw * cosPitch
        );
        camera.lookAt(lookTarget);
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      domElement.removeEventListener('mousedown', onMouseDown);
      domElement.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();
      cancelAnimationFrame(frameId);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      moonGeo.dispose();
      moonShaderMat.dispose();
      geoNorthPrimary.dispose();
      geoNorthSecondary.dispose();
      geoSouthPrimary.dispose();
      geoSouthSecondary.dispose();
      matNorthPrimary.dispose();
      matNorthSecondary.dispose();
      matSouthPrimary.dispose();
      matSouthSecondary.dispose();
      groundGeo.dispose();
      groundShaderMat.dispose();
      cloudDomeGeo.dispose();
      nightCloudMat.dispose();
      compassRingGeo.dispose();
      compassRingMat.dispose();
      curtainGeos.forEach((g) => g.dispose());
    };
  }, [isSouthernHemisphere]);

  const pan = (dYaw, dPitch) => {
    yawRef.current += dYaw;
    pitchRef.current = Math.min(Math.PI / 2.05, Math.max(-0.55, pitchRef.current + dPitch));
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full transition-all duration-300 overflow-hidden bg-black border border-white/10 shadow-2xl flex items-center justify-center select-none ${
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen rounded-none'
          : 'h-[480px] sm:h-[560px] lg:h-[640px] rounded-md'
      }`}
    >
      {/* Three.js Canvas Container - ALWAYS MOUNTED so WebGL context is permanent and ground view always loads! */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* View Switcher & Fullscreen Controls Header */}
      <div className="absolute top-4 right-4 z-20 flex items-center space-x-2 font-mono text-xs">
        <div className="flex items-center space-x-1 bg-black/85 backdrop-blur-md p-1 rounded border border-white/20 shadow-lg">
          <button
            onClick={() => switchViewMode('orbital')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-sm cursor-pointer transition-all ${
              viewMode === 'orbital'
                ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/50 shadow-[0_0_12px_rgba(0,212,255,0.3)] font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Orbital Earth</span>
          </button>

          <button
            onClick={() => switchViewMode('ground')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-sm cursor-pointer transition-all ${
              viewMode === 'ground'
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(74,222,128,0.3)] font-bold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span>Ground Sky Cam</span>
          </button>
        </div>

        {/* Fullscreen Toggle Button */}
        <button
          onClick={toggleFullscreen}
          className="p-2 rounded bg-black/85 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/20 shadow-lg transition-all cursor-pointer flex items-center justify-center"
          title={isFullscreen ? 'Exit Full Screen (F or Esc)' : 'Full Screen View (F)'}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4 text-cyan-400" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* SpaceX-styled HUD telemetry overlays */}
      <div className="absolute top-4 left-4 pointer-events-none font-mono text-[11px] text-cyan-400/90 space-y-1 bg-black/80 backdrop-blur-md p-3 rounded border border-white/15 shadow-xl">
        <div className="flex items-center space-x-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="font-bold text-white tracking-widest uppercase">
            {viewMode === 'orbital' ? 'ORBITAL ATMOSPHERE RECON' : 'GROUND SKY OBSERVATORY CAM'}
          </span>
        </div>
        <div className="text-zinc-400">
          LOCATION: <span className="text-white font-bold">{placeName || `${targetCoords.lat.toFixed(2)}°N, ${targetCoords.lon.toFixed(2)}°E`}</span>
        </div>
        <div className="text-zinc-400">
          VIEW: {viewMode === 'orbital' ? 'NASA Earth + Ionosphere Curtains' : (isSouthernHemisphere ? 'Facing South toward Polar Oval' : 'Facing North toward Sky Curtains')}
        </div>
        <div className={(probabilityTonight > 0 && canSee !== false) ? "font-bold text-emerald-400" : "font-bold text-rose-400"}>
          AURORA STATUS: {(probabilityTonight > 0 && canSee !== false)
            ? `${Math.round(probabilityTonight)}% PROBABILITY • CURTAINS VISIBLE`
            : `${Math.round(probabilityTonight || 0)}% PROBABILITY • NOT VISIBLE TONIGHT`}
        </div>
      </div>

      {/* Ground Sky Cam Status Banner */}
      {viewMode === 'ground' && (probabilityTonight <= 0 || canSee === false) && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-rose-950/90 border border-rose-500/50 text-rose-200 px-4 py-1.5 rounded-full font-mono text-[11px] flex items-center space-x-2 backdrop-blur-md shadow-2xl">
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          <span className="font-bold tracking-wide">
            {verdict ? `${verdict} • 0% PROBABILITY` : 'CANNOT SEE AURORA TONIGHT • 0% PROBABILITY'}
          </span>
        </div>
      )}

      {viewMode === 'ground' && (probabilityTonight > 0 && canSee !== false) && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 px-4 py-1.5 rounded-full font-mono text-[11px] flex items-center space-x-2 backdrop-blur-md shadow-2xl">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-bold tracking-wide">
            AURORA VISIBLE • {Math.round(probabilityTonight)}% PROBABILITY • CELESTIAL CURTAINS ACTIVE
          </span>
        </div>
      )}

      {/* Ground View Interactive Arrow Key & Touch Controls HUD */}
      {viewMode === 'ground' && (
        <div className="absolute bottom-4 right-4 z-20 flex flex-col items-center bg-black/85 backdrop-blur-md p-2 rounded border border-white/20 shadow-xl space-y-1">
          <span className="font-mono text-[9px] text-cyan-400 uppercase tracking-wider font-bold mb-0.5">
            LOOK CONTROLS
          </span>
          <button
            onClick={() => pan(0, 0.08)}
            className="p-1.5 rounded bg-zinc-900 hover:bg-cyan-500/20 text-zinc-300 hover:text-cyan-300 border border-white/10 transition-colors cursor-pointer"
            title="Tilt Up to Sky (Up Arrow)"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => pan(-0.08, 0)}
              className="p-1.5 rounded bg-zinc-900 hover:bg-cyan-500/20 text-zinc-300 hover:text-cyan-300 border border-white/10 transition-colors cursor-pointer"
              title="Pan Left (Left Arrow)"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => pan(0, -0.08)}
              className="p-1.5 rounded bg-zinc-900 hover:bg-cyan-500/20 text-zinc-300 hover:text-cyan-300 border border-white/10 transition-colors cursor-pointer"
              title="Tilt Down to Horizon (Down Arrow)"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => pan(0.08, 0)}
              className="p-1.5 rounded bg-zinc-900 hover:bg-cyan-500/20 text-zinc-300 hover:text-cyan-300 border border-white/10 transition-colors cursor-pointer"
              title="Pan Right (Right Arrow)"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 pointer-events-none font-mono text-[10px] text-zinc-400 bg-black/80 backdrop-blur-sm px-3 py-1.5 rounded border border-white/10">
        {viewMode === 'orbital'
          ? 'DRAG TO ROTATE EARTH • SCROLL TO ZOOM • [F] FULLSCREEN'
          : 'DRAG MOUSE OR USE ARROW KEYS (← ↑ ↓ →) TO LOOK UP AT AURORA & MILKY WAY • [F] FULLSCREEN'}
      </div>
    </div>
  );
}
