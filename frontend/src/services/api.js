const API_BASE = '/api';

export function calcGeomagneticLatitude(lat, lon) {
  const latR = (lat * Math.PI) / 180;
  const lonR = (lon * Math.PI) / 180;
  const poleLatR = (80.65 * Math.PI) / 180;
  const poleLonR = (-72.68 * Math.PI) / 180;
  const sinGeomag = Math.sin(latR) * Math.sin(poleLatR) + Math.cos(latR) * Math.cos(poleLatR) * Math.cos(lonR - poleLonR);
  return Math.asin(Math.max(-1, Math.min(1, sinGeomag))) * (180 / Math.PI);
}

export async function fetchAuroraForecast(lat, lon) {
  const url = API_BASE + '/forecast?lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lon);
  const res = await fetch(url);
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || ('Server returned ' + res.status));
  }
  const data = await res.json();
  const absMag = Math.abs(calcGeomagneticLatitude(lat, lon));
  if (absMag < 38.0) {
    data.probability_tonight = 0;
    data.verdict = 'NO AURORA VISIBLE';
    data.verdict_badge = 'CANNOT SEE AURORA HERE';
    data.can_see_tonight = false;
    data.best_window = `No viewing window - Location is at geomagnetic latitude ${absMag.toFixed(1)}° (permanently outside the auroral zone).`;
  }
  return data;
}

export async function fetchHealth() {
  const res = await fetch(API_BASE + '/health');
  if (!res.ok) throw new Error('Health check failed');
  return await res.json();
}

export async function fetchOvationSummary() {
  const res = await fetch(API_BASE + '/ovation-summary');
  if (!res.ok) throw new Error('Ovation fetch failed');
  return await res.json();
}

export const POPULAR_LOCATIONS = [
  { name: 'Tromsø, Norway', lat: 69.65, lon: 18.96, tag: 'Optimal Ring' },
  { name: 'Reykjavik, Iceland', lat: 64.14, lon: -21.94, tag: 'High Activity' },
  { name: 'Fairbanks, Alaska', lat: 64.84, lon: -147.72, tag: 'Interior Dark' },
  { name: 'Yellowknife, Canada', lat: 62.45, lon: -114.37, tag: 'Sub-Arctic' },
  { name: 'Rovaniemi, Finland', lat: 66.50, lon: 25.73, tag: 'Lapland' },
  { name: 'Edinburgh, UK', lat: 55.95, lon: -3.19, tag: 'Storm Watch' },
  { name: 'Minneapolis, USA', lat: 44.98, lon: -93.26, tag: 'Mid-Latitude' },
  { name: 'Hobart, Tasmania', lat: -42.88, lon: 147.33, tag: 'Aurora Australis' },
];
