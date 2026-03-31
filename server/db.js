const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'data', 'aggregate-history.json');

function readAll() {
  if (!fs.existsSync(dbPath)) return [];
  try {
    const j = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch {
    return [];
  }
}

function writeAll(rows) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, JSON.stringify(rows, null, 2), 'utf8');
}

function insertSnapshot(row) {
  const all = readAll();
  all.push({
    id: all.length ? Math.max(...all.map((r) => r.id || 0)) + 1 : 1,
    city_key: row.city_key,
    segment: row.segment,
    scraped_at: row.scraped_at,
    listing_count: row.listing_count,
    median_price: row.median_price,
    median_price_m2: row.median_price_m2,
    affordable_count: row.affordable_count,
    max_price_threshold: row.max_price_threshold,
    bottom_quartile: row.bottom_quartile,
    json_summary: row.json_summary,
  });
  writeAll(all);
}

function getSnapshotsForCitySegment(cityKey, segment, limit = 400) {
  return readAll()
    .filter((r) => r.city_key === cityKey && r.segment === segment)
    .sort((a, b) => (b.scraped_at || '').localeCompare(a.scraped_at || ''))
    .slice(0, limit);
}

function getAllSnapshotsForCity(cityKey, limitPerSegment = 120) {
  const segments = ['flat-sale', 'flat-rent', 'house-sale', 'house-rent'];
  const all = readAll();
  const out = {};
  for (const seg of segments) {
    out[seg] = all
      .filter((r) => r.city_key === cityKey && r.segment === seg)
      .sort((a, b) => (b.scraped_at || '').localeCompare(a.scraped_at || ''))
      .slice(0, limitPerSegment);
  }
  return out;
}

module.exports = {
  dbPath,
  insertSnapshot,
  getSnapshotsForCitySegment,
  getAllSnapshotsForCity,
};
