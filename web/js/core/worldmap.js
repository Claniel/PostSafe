// Draws a small offline map with a pin. Map data: Natural Earth (public domain).
import { parsePlaces, nearestPlace, describePlace } from './geo.js';

const ROOT = new URL('../../', import.meta.url);
let worldPromise = null;
let placesPromise = null;

function loadWorld() {
  worldPromise ||= fetch(new URL('data/world.json', ROOT)).then((r) => r.json());
  return worldPromise;
}

function loadPlaces() {
  placesPromise ||= Promise.all([
    fetch(new URL('data/cities.tsv', ROOT)).then((r) => r.text()),
    fetch(new URL('data/regions.json', ROOT)).then((r) => r.json()),
  ]).then(([tsv, regions]) => ({ places: parsePlaces(tsv), regions }));
  return placesPromise;
}

/** "near Springfield, Oregon, United States" – computed on this device. */
export async function placeName(lat, lon) {
  try {
    const { places, regions } = await loadPlaces();
    return describePlace(nearestPlace(places, lat, lon), regions);
  } catch {
    return null;
  }
}

/** Returns an <svg> element showing the area around the point. */
export async function drawMap(lat, lon, spanLon = 36) {
  const rings = await loadWorld();
  const W = 400;
  const H = 170;
  const spanLat = (spanLon * H) / W;
  const minLon = lon - spanLon / 2;
  const maxLat = Math.min(85, lat + spanLat / 2);
  const px = (x) => ((x - minLon) / spanLon) * W;
  const py = (y) => ((maxLat - y) / spanLat) * H;
  let d = '';
  for (const r of rings) {
    let inside = false;
    for (let i = 0; i < r.length; i += 2) {
      const x = r[i];
      const y = r[i + 1];
      if (x > minLon - 5 && x < minLon + spanLon + 5 && y < maxLat + 5 && y > maxLat - spanLat - 5) { inside = true; break; }
    }
    if (!inside) continue;
    for (let i = 0; i < r.length; i += 2) d += `${i ? 'L' : 'M'}${px(r[i]).toFixed(1)} ${py(r[i + 1]).toFixed(1)}`;
    d += 'Z';
  }
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const land = document.createElementNS(ns, 'path');
  land.setAttribute('class', 'land');
  land.setAttribute('d', d);
  svg.append(land);
  const cx = px(lon);
  const cy = py(lat);
  const halo = document.createElementNS(ns, 'circle');
  halo.setAttribute('class', 'halo');
  halo.setAttribute('cx', cx);
  halo.setAttribute('cy', cy);
  halo.setAttribute('r', 14);
  const pin = document.createElementNS(ns, 'path');
  pin.setAttribute('class', 'pin');
  pin.setAttribute('d', `M${cx} ${cy}c-2-6-9-10-9-17a9 9 0 0 1 18 0c0 7-7 11-9 17z`);
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('cx', cx);
  dot.setAttribute('cy', cy - 17);
  dot.setAttribute('r', 3.4);
  dot.setAttribute('fill', '#fff');
  svg.append(halo, pin, dot);
  return svg;
}
