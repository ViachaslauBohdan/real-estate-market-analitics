/**
 * Otodom search URL builder — segment ↔ path mapping.
 * Example: wielkopolskie/poznan/poznan/poznan for Poznań (city repeated in path).
 */

const BASE = 'https://www.otodom.pl';

/** @typedef {'flat-sale'|'flat-rent'|'house-sale'|'house-rent'} Segment */

/** @type {Record<Segment, { transaction: string, property: string }>} */
const SEGMENT_PATHS = {
  'flat-sale': { transaction: 'sprzedaz', property: 'mieszkanie' },
  'flat-rent': { transaction: 'wynajem', property: 'mieszkanie' },
  'house-sale': { transaction: 'sprzedaz', property: 'dom' },
  'house-rent': { transaction: 'wynajem', property: 'dom' },
};

/** @type {Record<string, { voivodeship: string, citySlug: string }>} */
const CITY_PRESETS = {
  poznan: { voivodeship: 'wielkopolskie', citySlug: 'poznan' },
  warszawa: { voivodeship: 'mazowieckie', citySlug: 'warszawa' },
  wroclaw: { voivodeship: 'dolnoslaskie', citySlug: 'wroclaw' },
  lodz: { voivodeship: 'lodzkie', citySlug: 'lodz' },
  katowice: { voivodeship: 'slaskie', citySlug: 'katowice' },
  krakow: { voivodeship: 'malopolskie', citySlug: 'krakow' },
  gdansk: { voivodeship: 'pomorskie', citySlug: 'gdansk' },
};

/**
 * Build results URL: /pl/wyniki/{transaction}/{property}/{voivodeship}/{city}/{city}/{city}
 * @param {object} opts
 * @param {Segment} opts.segment
 * @param {string} [opts.cityKey] preset key, default poznan
 * @param {string} [opts.voivodeship] override
 * @param {string} [opts.citySlug] override
 * @param {number} [opts.distanceRadius] km, default 10
 * @param {string} [opts.sortBy] PRICE | DEFAULT
 * @param {string} [opts.direction] ASC | DESC
 */
function buildSearchUrl(opts) {
  const segment = opts.segment || 'house-sale';
  const { transaction, property } = SEGMENT_PATHS[segment];
  const preset = CITY_PRESETS[opts.cityKey || 'poznan'];
  const voiv = opts.voivodeship || preset.voivodeship;
  const city = opts.citySlug || preset.citySlug;
  const path = `/pl/wyniki/${transaction}/${property}/${voiv}/${city}/${city}/${city}`;
  const params = new URLSearchParams({
    ownerTypeSingleSelect: 'ALL',
    distanceRadius: String(opts.distanceRadius ?? 10),
    by: opts.sortBy || 'PRICE',
    direction: opts.direction || 'ASC',
  });
  return `${BASE}${path}?${params.toString()}`;
}

function listCityKeys() {
  return Object.keys(CITY_PRESETS);
}

function listSegments() {
  return /** @type {Segment[]} */ (Object.keys(SEGMENT_PATHS));
}

module.exports = {
  BASE,
  SEGMENT_PATHS,
  CITY_PRESETS,
  buildSearchUrl,
  listCityKeys,
  listSegments,
};
