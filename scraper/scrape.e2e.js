const fs = require('fs');
const path = require('path');
const { browser, element, by, ExpectedConditions: EC } = require('protractor');

const OUT = process.env.OTODOM_OUT || path.join(__dirname, '..', 'data', 'last-scrape.json');
const MAX_PAGES = Math.max(1, parseInt(process.env.OTODOM_MAX_PAGES || '3', 10) || 3);
const PAUSE_MS = parseInt(process.env.OTODOM_PAUSE_MS || '800', 10) || 800;

async function acceptCookiesIfPresent() {
  try {
    const buttons = [
      '//button[contains(., "Akceptuję")]',
      '//button[contains(., "akceptuj")]',
      '[data-testid="accept-cookies"]',
      'button#onetrust-accept-btn-handler',
    ];
    for (const sel of buttons) {
      try {
        const el =
          sel.startsWith('//')
            ? element(by.xpath(sel))
            : element(by.css(sel));
        if (await el.isPresent()) {
          await el.click();
          await browser.sleep(500);
          break;
        }
      } catch (_) {
        /* next */
      }
    }
  } catch (_) {
    /* ignore */
  }
}

async function scrapeCurrentPage() {
  return browser.executeScript(() => {
    const anchors = [
      ...document.querySelectorAll('a[href*="/oferta/"]'),
      ...document.querySelectorAll('a[href*="oferta"]'),
    ];
    const seen = new Set();
    const out = [];
    for (const a of anchors) {
      let href = a.getAttribute('href') || '';
      if (!href) continue;
      if (href.startsWith('/')) href = window.location.origin + href;
      href = href.split('?')[0];
      if (seen.has(href)) continue;
      seen.add(href);
      const title = (a.textContent || '').trim().replace(/\s+/g, ' ');
      let card =
        a.closest('article') ||
        a.closest('[data-cy="listing-item"]') ||
        a.closest('li') ||
        a.parentElement;
      let rawText = '';
      for (let depth = 0; depth < 8 && card; depth++) {
        rawText = card.innerText || '';
        if (rawText.includes('zł')) break;
        card = card.parentElement;
      }
      if (!rawText) rawText = (a.closest('div') && a.closest('div').innerText) || '';
      out.push({
        offerUrl: href,
        title,
        rawText: rawText.slice(0, 8000),
      });
    }
    return out;
  });
}

async function goNextPage() {
  const nextSelectors = [
    by.css('a[rel="next"]'),
    by.css('[data-cy="pagination-forward-button"]'),
    by.partialLinkText('Następna'),
  ];
  for (const locator of nextSelectors) {
    try {
      const el = element(locator);
      if (await el.isPresent()) {
        const disabled = await el.getAttribute('disabled');
        const cls = (await el.getAttribute('class')) || '';
        if (disabled || cls.includes('disabled')) continue;
        await el.click();
        await browser.sleep(PAUSE_MS);
        return true;
      }
    } catch (_) {
      /* try next */
    }
  }
  return false;
}

describe('Otodom listing scrape', () => {
  it('collects listings from search URL', async () => {
    const url = process.env.OTODOM_URL;
    if (!url) {
      throw new Error('OTODOM_URL is not set');
    }
    await browser.waitForAngularEnabled(false);
    await browser.get(url);
    await browser.sleep(1500);
    await acceptCookiesIfPresent();
    await browser.sleep(500);
    try {
      await browser.wait(EC.presenceOf(element(by.css('a[href*="/oferta/"]'))), 25000);
    } catch (_) {
      /* continue — fallback selectors below */
    }
    await browser.executeScript(() => window.scrollTo(0, document.body.scrollHeight));
    await browser.sleep(1500);
    await browser.executeScript(() => window.scrollTo(0, 0));
    await browser.sleep(500);

    const all = [];
    let page = 0;
    while (page < MAX_PAGES) {
      const chunk = await scrapeCurrentPage();
      for (const row of chunk) {
        if (!all.find((x) => x.offerUrl === row.offerUrl)) all.push(row);
      }
      page += 1;
      if (page >= MAX_PAGES) break;
      const moved = await goNextPage();
      if (!moved) break;
    }

    let meta = {};
    try {
      meta = JSON.parse(process.env.OTODOM_META || '{}');
    } catch (_) {
      meta = {};
    }

    const payload = {
      meta: {
        ...meta,
        scrapedAt: new Date().toISOString(),
        url,
        pageCount: page,
      },
      listings: all,
    };

    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(payload, null, 2), 'utf8');
  });
});
