/**
 * Optional income + macro — NBP EUR rate; local JSON override for income.
 */
const fs = require('fs');
const path = require('path');

const EXTERNALS_PATH = path.join(__dirname, '..', 'data', 'externals.json');

function loadLocalExternals() {
  if (!fs.existsSync(EXTERNALS_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(EXTERNALS_PATH, 'utf8'));
  } catch {
    return null;
  }
}

async function fetchNbpEurPln() {
  try {
    const res = await fetch('https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json');
    const j = await res.json();
    const rate = j?.rates?.[0]?.mid;
    if (rate && Number.isFinite(rate)) {
      return { eurPln: rate, effectiveDate: j?.rates?.[0]?.effectiveDate };
    }
  } catch {
    /* ignore */
  }
  return { eurPln: null, effectiveDate: null };
}

/**
 * Placeholder narrative — replace with GUS series when imported.
 */
function macroNarrative() {
  return {
    inflationNote:
      'National CPI and credit conditions move affordability; city-level series can be added via GUS imports.',
    ratesNote: 'Mortgage pricing follows NBP reference patterns and bank margins — see NBP for policy context.',
  };
}

async function getExternalsForCity(cityKey) {
  const local = loadLocalExternals();
  const nbp = await fetchNbpEurPln();
  const income = local?.incomeByCity?.[cityKey] ?? null;
  return {
    cityKey,
    incomeMedianMonthly: income?.medianMonthly ?? null,
    incomeSource: income?.source ?? 'Add data/externals.json with incomeByCity',
    eurPln: nbp.eurPln,
    eurEffectiveDate: nbp.effectiveDate,
    macro: macroNarrative(),
  };
}

module.exports = { getExternalsForCity, loadLocalExternals, fetchNbpEurPln };
