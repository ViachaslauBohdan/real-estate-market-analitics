#!/usr/bin/env node
/**
 * Ingest a scrape JSON into SQLite aggregates.
 * Usage: node server/ingest.js <cityKey> <segment>
 */
const fs = require('fs');
const path = require('path');
const { normalizeListing } = require('../shared/normalize.js');
const { medianOf, filterAffordable, histogramPriceM2, aggregateByNeighborhood } = require('../shared/stats.js');
const { scoreGoodDeals } = require('../shared/score.js');
const { insertSnapshot } = require('./db.js');

const cityKey = process.argv[2];
const segment = process.argv[3];

if (!cityKey || !segment) {
  console.error('Usage: node server/ingest.js <cityKey> <segment>');
  process.exit(1);
}

const file = path.join(__dirname, '..', 'data', 'scrapes', `${cityKey}-${segment}.json`);
if (!fs.existsSync(file)) {
  console.error('Missing file:', file);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const listings = (raw.listings || []).map((r) => normalizeListing(r));
const clean = listings.filter((l) => !l.junk && l.price != null && l.price > 0);

const maxPriceDefault =
  segment.includes('rent') ? 4000 : segment.includes('flat') ? 850000 : 1200000;
const affordable = filterAffordable(clean, { maxPrice: maxPriceDefault, bottomQuartile: false });
const affMedPrice = medianOf(affordable.map((l) => l.price));
const affMedM2 = medianOf(affordable.filter((l) => l.priceM2).map((l) => l.priceM2));

const { medianPriceM2, good } = scoreGoodDeals(clean, 0.9);

const summary = {
  cityKey,
  segment,
  scrapedAt: raw.meta?.scrapedAt || new Date().toISOString(),
  totalRaw: listings.length,
  validCount: clean.length,
  affordableCount: affordable.length,
  medianPrice: medianOf(clean.map((l) => l.price)),
  medianPriceM2,
  affordableMedianPrice: affMedPrice,
  affordableMedianPriceM2: affMedM2,
  goodDealsCount: good.length,
  histogram: histogramPriceM2(affordable, 10),
  neighborhoods: aggregateByNeighborhood(affordable, 2).slice(0, 15),
};

insertSnapshot({
  city_key: cityKey,
  segment,
  scraped_at: summary.scrapedAt,
  listing_count: clean.length,
  median_price: summary.medianPrice,
  median_price_m2: summary.medianPriceM2,
  affordable_count: affordable.length,
  max_price_threshold: maxPriceDefault,
  bottom_quartile: 0,
  json_summary: JSON.stringify(summary),
});

console.log('Ingested', cityKey, segment, 'listings:', clean.length);
