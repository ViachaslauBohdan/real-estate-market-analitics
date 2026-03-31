const fs = require('fs');
const path = require('path');
const { normalizeListing } = require('../shared/normalize.js');
const {
  medianOf,
  filterAffordable,
  histogramPriceM2,
  aggregateByNeighborhood,
  propertyTypeBreakdown,
  quantileSorted,
} = require('../shared/stats.js');
const { scoreGoodDeals } = require('../shared/score.js');
const { listSegments, listCityKeys } = require('../shared/urls.js');
const { getSnapshotsForCitySegment, getAllSnapshotsForCity } = require('./db.js');

function loadScrapeFile(cityKey, segment) {
  const f = path.join(__dirname, '..', 'data', 'scrapes', `${cityKey}-${segment}.json`);
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

function buildSegmentAnalytics(payload, segment, affordableOpts) {
  const listings = (payload.listings || []).map((r) => normalizeListing(r));
  const clean = listings.filter((l) => !l.junk && l.price != null && l.price > 0);
  const maxP = affordableOpts?.maxPrice;
  const useQ = !!affordableOpts?.bottomQuartile;
  const affordable = filterAffordable(clean, {
    maxPrice: maxP,
    bottomQuartile: useQ,
  });

  const prices = clean.map((l) => l.price).sort((a, b) => a - b);
  const q1 = quantileSorted(prices, 0.25);

  const { medianPriceM2, good } = scoreGoodDeals(clean, affordableOpts?.belowMedianRatio ?? 0.9);

  return {
    segment,
    scrapedAt: payload.meta?.scrapedAt,
    url: payload.meta?.url,
    counts: {
      raw: listings.length,
      valid: clean.length,
      affordable: affordable.length,
      goodDeals: good.length,
    },
    medians: {
      price: medianOf(clean.map((l) => l.price)),
      priceM2: medianPriceM2,
      affordablePrice: medianOf(affordable.map((l) => l.price)),
      affordablePriceM2: medianOf(affordable.filter((l) => l.priceM2).map((l) => l.priceM2)),
    },
    quartiles: { q1Price: q1 },
    histogram: histogramPriceM2(affordable, 12),
    neighborhoods: aggregateByNeighborhood(affordable, 3).slice(0, 20),
    propertyTypes: propertyTypeBreakdown(affordable, segment),
    goodDeals: good.slice(0, 50),
    allListings: clean.slice(0, 200),
  };
}

function trendFromSnapshots(rows, field = 'median_price_m2') {
  return rows
    .slice()
    .reverse()
    .map((r) => ({
      date: r.scraped_at?.slice(0, 10),
      value: r[field],
      count: r.listing_count,
    }))
    .filter((x) => x.value != null);
}

/**
 * Gross yield proxy — not matched units.
 */
function grossYieldProxy(flatSaleMedians, flatRentMedians) {
  if (!flatSaleMedians || flatSaleMedians.missing || !flatRentMedians || flatRentMedians.missing) {
    return { pct: null, note: 'Need both sale and rent scrapes for this property type (same city).' };
  }
  const sale = flatSaleMedians?.medians?.affordablePrice || flatSaleMedians?.medians?.price;
  const rentMonthly =
    flatRentMedians?.medians?.affordablePrice || flatRentMedians?.medians?.price;
  if (!sale || !rentMonthly || sale <= 0) {
    return { pct: null, note: 'Need both segments with valid medians (run scrapes for sale + rent).' };
  }
  const annual = rentMonthly * 12;
  const pct = (annual / sale) * 100;
  return {
    pct: Math.round(pct * 100) / 100,
    formula: '(median monthly rent × 12) / median sale price (same city, affordable band)',
    disclaimer:
      'Proxy only — not the same units; use for rough comparison. Otodom rent is typically monthly.',
  };
}

function buildCityReport(cityKey, options = {}) {
  const affordable = {
    maxPrice: options.maxPrice != null ? Number(options.maxPrice) : undefined,
    bottomQuartile: options.bottomQuartile === true || options.bottomQuartile === 'true',
    belowMedianRatio: options.belowMedianRatio != null ? Number(options.belowMedianRatio) : 0.9,
  };

  const defaults = {
    flatSale: 850000,
    flatRent: 4000,
    houseSale: 1200000,
    houseRent: 6000,
  };

  function maxFor(seg) {
    if (affordable.maxPrice != null && affordable.maxPrice > 0) return affordable.maxPrice;
    if (seg.startsWith('flat-rent')) return defaults.flatRent;
    if (seg.startsWith('house-rent')) return defaults.houseRent;
    if (seg.startsWith('flat-sale')) return defaults.flatSale;
    return defaults.houseSale;
  }

  const segments = listSegments();
  const perSegment = {};
  for (const seg of segments) {
    const payload = loadScrapeFile(cityKey, seg);
    if (!payload) {
      perSegment[seg] = { missing: true, segment: seg };
      continue;
    }
    perSegment[seg] = buildSegmentAnalytics(payload, seg, {
      ...affordable,
      maxPrice: maxFor(seg),
    });
  }

  const snapAll = getAllSnapshotsForCity(cityKey);
  const trends = {};
  for (const seg of segments) {
    trends[seg] = {
      medianPriceM2: trendFromSnapshots(snapAll[seg] || [], 'median_price_m2'),
      medianPrice: trendFromSnapshots(snapAll[seg] || [], 'median_price'),
    };
  }

  return {
    cityKey,
    affordableDefinition: {
      maxPriceBySegment: options.maxPrice != null ? 'user override' : 'defaults per segment',
      bottomQuartile: affordable.bottomQuartile,
    },
    yieldProxy: {
      flats: grossYieldProxy(perSegment['flat-sale'], perSegment['flat-rent']),
      houses: grossYieldProxy(perSegment['house-sale'], perSegment['house-rent']),
    },
    segments: perSegment,
    trends,
    limitations: [
      'Offer-to-demand ratio: not available from Otodom listings.',
      'Vacancy rate: not available from listing feeds.',
      'Time on market: requires listing date (detail scrape / phase 2).',
      '3y/5y trends: need long history of snapshots or imported indices.',
      'Supply vs demand: only supply (listing counts) is observed; buyer demand is not.',
    ],
  };
}

/**
 * Slim per-city metrics for cross-city comparison (same affordable rules as buildCityReport).
 * @param {string[]} cityKeys
 */
function buildComparisonReport(cityKeys, options = {}) {
  const allowed = new Set(listCityKeys());
  const keys = [...new Set(cityKeys)].filter((k) => allowed.has(k));
  const invalid = cityKeys.filter((k) => !allowed.has(k));

  const rows = keys.map((cityKey) => {
    const r = buildCityReport(cityKey, options);
    const pick = (name) => {
      const x = r.segments[name];
      if (!x || x.missing) {
        return { missing: true, segment: name };
      }
      return {
        missing: false,
        segment: name,
        scrapedAt: x.scrapedAt,
        affordableCount: x.counts?.affordable,
        validCount: x.counts?.valid,
        medianPrice: x.medians?.affordablePrice,
        medianPriceM2: x.medians?.affordablePriceM2,
      };
    };

    return {
      cityKey,
      yieldFlats: r.yieldProxy.flats,
      yieldHouses: r.yieldProxy.houses,
      segments: {
        'flat-sale': pick('flat-sale'),
        'flat-rent': pick('flat-rent'),
        'house-sale': pick('house-sale'),
        'house-rent': pick('house-rent'),
      },
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    cities: rows,
    invalidCityKeys: invalid.length ? invalid : undefined,
    affordableNote:
      'Same affordable caps / bottom-quartile rules as the single-city report. Scrape each city segment to populate data.',
  };
}

module.exports = {
  buildCityReport,
  buildComparisonReport,
  loadScrapeFile,
  getSnapshotsForCitySegment,
  trendFromSnapshots,
};
