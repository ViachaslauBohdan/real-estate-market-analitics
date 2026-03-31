#!/usr/bin/env node
/**
 * CLI: node scraper/run.js --city=poznan --segment=house-sale [--pages=3]
 */
const fs = require('fs');
const { spawn } = require('child_process');
const path = require('path');
const { buildSearchUrl, listCityKeys, listSegments } = require('../shared/urls.js');

function parseArgs(argv) {
  const out = { city: 'poznan', segment: 'house-sale', pages: 3 };
  for (const a of argv) {
    if (a.startsWith('--city=')) out.city = a.slice('--city='.length);
    if (a.startsWith('--segment=')) out.segment = a.slice('--segment='.length);
    if (a.startsWith('--pages=')) out.pages = parseInt(a.slice('--pages='.length), 10) || 3;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const cityKey = args.city;
const segment = args.segment;

if (!listSegments().includes(segment)) {
  console.error('Invalid --segment. Use one of:', listSegments().join(', '));
  process.exit(1);
}
if (!listCityKeys().includes(cityKey)) {
  console.error('Unknown --city. Use one of:', listCityKeys().join(', '));
  process.exit(1);
}

const url = buildSearchUrl({ segment, cityKey });
const outDir = path.join(__dirname, '..', 'data', 'scrapes');
const outFile = path.join(outDir, `${cityKey}-${segment}.json`);
const lastFile = path.join(__dirname, '..', 'data', 'last-scrape.json');
const conf = path.join(__dirname, 'protractor.conf.js');

process.env.OTODOM_URL = url;
process.env.OTODOM_OUT = outFile;
process.env.OTODOM_MAX_PAGES = String(args.pages);
process.env.OTODOM_META = JSON.stringify({
  cityKey,
  segment,
});

console.log('Scraping:', url);
console.log('Output:', outFile);

fs.mkdirSync(outDir, { recursive: true });

const proc = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['protractor', conf],
  {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env },
  }
);

proc.on('exit', (code) => {
  if (code === 0 && fs.existsSync(outFile)) {
    try {
      fs.copyFileSync(outFile, lastFile);
    } catch (e) {
      console.warn('Could not copy to last-scrape.json', e.message);
    }
    const ingest = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'ingest.js'), cityKey, segment], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
    });
    ingest.on('exit', (ic) => process.exit(ic === 0 ? 0 : code));
  } else {
    process.exit(code ?? 1);
  }
});
