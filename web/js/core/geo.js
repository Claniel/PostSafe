// Offline place lookup: turns GPS coordinates into "near <town>, <region>, <country>"
// using a bundled list of places (GeoNames, CC BY 4.0). Nothing is sent anywhere.

const R = 6371; // Earth radius in km

export function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Parses the bundled TSV into compact arrays. */
export function parsePlaces(tsv) {
  const lines = tsv.split('\n');
  const names = new Array(lines.length);
  const cc = new Array(lines.length);
  const region = new Array(lines.length);
  const lat = new Float32Array(lines.length);
  const lon = new Float32Array(lines.length);
  lines.forEach((line, i) => {
    const p = line.split('\t');
    names[i] = p[0];
    cc[i] = p[1];
    region[i] = p[2];
    lat[i] = +p[3];
    lon[i] = +p[4];
  });
  return { names, cc, region, lat, lon, length: lines.length };
}

/** Finds the nearest place to a point. */
export function nearestPlace(places, latitude, longitude) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < places.length; i++) {
    // Quick reject before the exact distance
    if (Math.abs(places.lat[i] - latitude) > 3) continue;
    const d = distanceKm(latitude, longitude, places.lat[i], places.lon[i]);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0) return null;
  return {
    name: places.names[best],
    countryCode: places.cc[best],
    regionCode: places.region[best],
    km: bestD,
  };
}

export function countryName(code) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

/** "near Springfield, Oregon, United States" */
export function describePlace(place, regions) {
  if (!place) return null;
  const parts = [place.name];
  const region = regions?.[`${place.countryCode}.${place.regionCode}`];
  if (region && region !== place.name) parts.push(region);
  parts.push(countryName(place.countryCode));
  const prefix = place.km < 2 ? 'in' : 'near';
  return `${prefix} ${parts.join(', ')}`;
}

export function formatCoord(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${ns}, ${Math.abs(lon).toFixed(5)}° ${ew}`;
}
