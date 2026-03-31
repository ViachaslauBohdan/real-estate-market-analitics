/**
 * Medians, histograms, affordable bands, neighborhood aggregation.
 */

function median(sortedArr) {
  if (!sortedArr.length) return null;
  const mid = Math.floor(sortedArr.length / 2);
  if (sortedArr.length % 2) return sortedArr[mid];
  return (sortedArr[mid - 1] + sortedArr[mid]) / 2;
}

function quantileSorted(sorted, q) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

/**
 * @param {number[]} values
 */
function medianOf(values) {
  const v = values.filter((x) => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  return median(v);
}

/**
 * @param {import('./types').NormalizedListing[]} listings
 * @param {object} [affordable]
 * @param {number} [affordable.maxPrice]
 * @param {boolean} [affordable.bottomQuartile] use listings at or below Q1 price
 */
function filterAffordable(listings, affordable) {
  if (!affordable) return listings;
  let list = listings.filter((l) => !l.junk && l.price != null && l.price > 0);
  const prices = list.map((l) => l.price).sort((a, b) => a - b);
  const q1 = quantileSorted(prices, 0.25);
  if (affordable.maxPrice != null && affordable.maxPrice > 0) {
    list = list.filter((l) => l.price <= affordable.maxPrice);
  }
  if (affordable.bottomQuartile && q1 != null) {
    list = list.filter((l) => l.price <= q1);
  }
  return list;
}

/**
 * Rough neighborhood key from Otodom location line (comma-separated)
 */
function neighborhoodKey(locationSnippet) {
  if (!locationSnippet) return 'unknown';
  const low = locationSnippet.toLowerCase();
  if (low.includes('inwestycji') || low.includes('ogłoszenia') || locationSnippet.length > 80) {
    return 'unknown';
  }
  const parts = locationSnippet.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 2] || parts[0];
  return parts[0] || 'unknown';
}

/**
 * @param {import('./types').NormalizedListing[]} listings
 */
function aggregateByNeighborhood(listings, minCount = 3) {
  const by = new Map();
  for (const l of listings) {
    if (l.junk || !l.priceM2) continue;
    const k = neighborhoodKey(l.locationSnippet);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(l);
  }
  const rows = [];
  for (const [name, arr] of by) {
    if (arr.length < minCount) continue;
    const m2 = arr.map((x) => x.priceM2).sort((a, b) => a - b);
    rows.push({
      name,
      count: arr.length,
      medianPriceM2: median(m2),
      medianPrice: median(arr.map((x) => x.price).sort((a, b) => a - b)),
    });
  }
  rows.sort((a, b) => a.medianPriceM2 - b.medianPriceM2);
  return rows;
}

/**
 * Histogram buckets for price per m²
 */
function histogramPriceM2(listings, bucketCount = 12) {
  const vals = listings.filter((l) => !l.junk && l.priceM2).map((l) => l.priceM2);
  if (!vals.length) return [];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  if (min === max) return [{ from: min, to: max, count: vals.length }];
  const step = (max - min) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, i) => ({
    from: min + i * step,
    to: min + (i + 1) * step,
    count: 0,
  }));
  for (const v of vals) {
    let i = Math.floor((v - min) / step);
    if (i >= bucketCount) i = bucketCount - 1;
    if (i < 0) i = 0;
    buckets[i].count += 1;
  }
  return buckets.map((b) => ({
    from: Math.round(b.from),
    to: Math.round(b.to),
    count: b.count,
    label: `${Math.round(b.from)}–${Math.round(b.to)}`,
  }));
}

function propertyTypeBreakdown(listings, segment) {
  const isHouse = segment && String(segment).includes('house');
  const nonJunk = listings.filter((l) => !l.junk);
  const rooms = { 1: 0, 2: 0, 3: 0, '4+': 0, studio: 0 };
  for (const l of nonJunk) {
    if (l.isStudio) rooms.studio += 1;
    else if (l.rooms === 1) rooms[1] += 1;
    else if (l.rooms === 2) rooms[2] += 1;
    else if (l.rooms === 3) rooms[3] += 1;
    else if (l.rooms != null && l.rooms >= 4) rooms['4+'] += 1;
  }
  return {
    segmentHouse: isHouse,
    mieszkanieVsDom: isHouse ? { dom: nonJunk.length } : { mieszkanie: nonJunk.length },
    rooms,
  };
}

module.exports = {
  medianOf,
  median,
  quantileSorted,
  filterAffordable,
  aggregateByNeighborhood,
  histogramPriceM2,
  propertyTypeBreakdown,
  neighborhoodKey,
};
