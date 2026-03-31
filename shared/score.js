/**
 * "Good deal" scoring vs segment median zł/m²
 */

const { medianOf } = require('./stats');

/**
 * @param {import('./types').NormalizedListing[]} listings non-junk with priceM2
 * @param {number} [belowRatio] flag if priceM2 < median * belowRatio (default 0.9)
 */
function scoreGoodDeals(listings, belowRatio = 0.9) {
  const valid = listings.filter((l) => !l.junk && l.priceM2 != null && l.priceM2 > 0);
  const med = medianOf(valid.map((l) => l.priceM2));
  if (med == null) return { medianPriceM2: null, good: [] };

  const good = [];
  for (const l of valid) {
    const ratio = l.priceM2 / med;
    if (ratio < belowRatio) {
      good.push({
        ...l,
        dealReason: `~${Math.round((1 - ratio) * 100)}% below median zł/m²`,
        belowMedianPct: Math.round((1 - ratio) * 100),
      });
    }
  }
  good.sort((a, b) => a.priceM2 - b.priceM2);
  return { medianPriceM2: med, good };
}

module.exports = { scoreGoodDeals };
