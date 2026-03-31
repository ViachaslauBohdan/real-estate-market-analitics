const path = require('path');
let chromedriverPath;
try {
  chromedriverPath = require('chromedriver').path;
} catch (_) {
  chromedriverPath = undefined;
}

exports.config = {
  framework: 'jasmine',
  specs: [path.join(__dirname, 'scrape.e2e.js')],
  directConnect: true,
  ...(chromedriverPath ? { chromeDriver: chromedriverPath } : {}),
  capabilities: {
    browserName: 'chrome',
    chromeOptions: {
      args: (() => {
        const headless = process.env.OTODOM_HEADLESS !== '0';
        const base = [
          '--no-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--window-size=1920,1080',
          '--lang=pl-PL',
          '--disable-blink-features=AutomationControlled',
          '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        ];
        if (headless) base.unshift('--headless=new');
        return base;
      })(),
    },
  },
  jasmineNodeOpts: {
    defaultTimeoutInterval: 180000,
    showColors: true,
  },
};
