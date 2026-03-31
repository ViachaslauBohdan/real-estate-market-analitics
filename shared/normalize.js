/**
 * Parse raw scraped text into numbers; classify junk listings.
 */

const JUNK_TITLE_PATTERNS = [
  /\budział\b/i,
  /\brod\b/i,
  /\bdziałka\b/i,
  /bez prawa/i,
];

const BAD_STATE_HINTS = ['do remontu', 'do wykończenia', 'do remontu generalnego', 'do adaptacji'];
const GOOD_STATE_HINTS = ['do zamieszkania', 'po remoncie', 'wykończone', 'stan idealny'];

/**
 * Parse Polish price string "1 234 567,89 zł" or "1234567 zł"
 * @param {string} raw
 * @returns {number|null}
 */
function parsePricePln(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s/g, '').replace(/\u00a0/g, '').replace('zł', '').replace('PLN', '').trim();
  const comma = cleaned.lastIndexOf(',');
  let numStr = cleaned;
  if (comma > 0 && cleaned.length - comma <= 3) {
    numStr = cleaned.slice(0, comma).replace(/\./g, '') + '.' + cleaned.slice(comma + 1);
  } else {
    numStr = cleaned.replace(/\./g, '').replace(/,/g, '');
  }
  const n = parseFloat(numStr);
  return Number.isFinite(n) ? n : null;
}

/**
 * Extract first price in zł from blob
 */
function extractTotalPrice(text) {
  if (!text) return null;
  const m = text.match(/([\d\s\u00a0.,]+)\s*zł(?!\s*\/)/i);
  if (!m) return null;
  return parsePricePln(m[1] + ' zł');
}

/**
 * zł/m² or zł/m2
 */
function extractPricePerM2(text) {
  if (!text) return null;
  const m = text.match(/([\d\s\u00a0.,]+)\s*zł\s*\/\s*m/i);
  if (!m) return null;
  return parsePricePln(m[1] + ' zł');
}

/**
 * Area in m²
 */
function extractAreaM2(text) {
  if (!text) return null;
  const m = text.match(/(\d+[.,]?\d*)\s*m\s*²/i) || text.match(/(\d+[.,]?\d*)\s*m2/i);
  if (!m) return null;
  return parseFloat(m[1].replace(',', '.'));
}

/**
 * Room count
 */
function extractRooms(text) {
  if (!text) return null;
  const m = text.match(/(\d+)\s*pok/i);
  if (!m) return null;
  return parseInt(m[1], 10);
}

function isStudioTitle(title) {
  if (!title) return false;
  return /\bkawalerk/i.test(title) || /\bstudio\b/i.test(title);
}

function isJunkListing(title, description) {
  const t = `${title || ''} ${description || ''}`;
  return JUNK_TITLE_PATTERNS.some((re) => re.test(t));
}

function stateScoreFromText(text) {
  const low = (text || '').toLowerCase();
  let s = 0;
  for (const h of BAD_STATE_HINTS) if (low.includes(h)) s -= 1;
  for (const h of GOOD_STATE_HINTS) if (low.includes(h)) s += 1;
  return s;
}

/** Heuristic: location line often has commas and no leading price digit at start */
function extractLocationSnippet(rawText) {
  if (!rawText) return '';
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    if (line.includes(',') && !/^\d/.test(line) && line.length > 5 && !/zł\s*\//i.test(line)) {
      return line;
    }
  }
  return lines.slice(0, 3).find((l) => l.includes(',')) || '';
}

/**
 * @param {object} row
 * @returns {import('./types').NormalizedListing}
 */
function normalizeListing(row) {
  const title = row.title || '';
  const blob = `${title}\n${row.rawText || ''}`;
  let price = row.price != null ? row.price : extractTotalPrice(blob);
  let priceM2 = row.priceM2 != null ? row.priceM2 : extractPricePerM2(blob);
  let area = row.area != null ? row.area : extractAreaM2(blob);
  const rooms = row.rooms != null ? row.rooms : extractRooms(blob) || (isStudioTitle(title) ? 1 : null);

  if ((!area || area <= 0) && price && priceM2 && priceM2 > 0) {
    area = price / priceM2;
  }
  if ((priceM2 == null || priceM2 <= 0) && price && area && area > 0) {
    priceM2 = price / area;
  }

  const roundedM2 =
    priceM2 != null && Number.isFinite(priceM2) ? Math.round(priceM2 * 100) / 100 : null;

  return {
    id: row.id || row.offerUrl,
    offerUrl: row.offerUrl,
    title,
    price,
    priceM2: roundedM2,
    area: area && Number.isFinite(area) ? Math.round(area * 100) / 100 : null,
    rooms,
    isStudio: isStudioTitle(title),
    locationSnippet: row.locationSnippet || extractLocationSnippet(row.rawText || ''),
    junk: isJunkListing(title, row.rawText),
    stateScore: stateScoreFromText(blob),
    rawText: row.rawText,
  };
}

module.exports = {
  parsePricePln,
  extractTotalPrice,
  extractPricePerM2,
  extractAreaM2,
  extractRooms,
  isJunkListing,
  stateScoreFromText,
  normalizeListing,
};
