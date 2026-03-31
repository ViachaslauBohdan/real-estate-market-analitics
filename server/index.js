const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { buildCityReport, buildComparisonReport } = require('./analytics.js');
const { getExternalsForCity } = require('./externals.js');
const { installSeoRoutes } = require('./seoRoutes.js');

const app = express();
const PORT = process.env.PORT || 8787;

app.use(cors());
app.use(express.json());

installSeoRoutes(app);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/report', async (req, res) => {
  try {
    const cityKey = req.query.city || 'poznan';
    const maxPrice = req.query.maxPrice;
    const bottomQuartile = req.query.bottomQuartile;
    const report = buildCityReport(cityKey, {
      maxPrice: maxPrice != null ? Number(maxPrice) : undefined,
      bottomQuartile,
    });
    const ext = await getExternalsForCity(cityKey);
    res.json({ ...report, externals: ext });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

/** Query: cities=warszawa,wroclaw,lodz,katowice (comma-separated city keys) */
app.get('/api/compare', (req, res) => {
  try {
    const raw = req.query.cities || '';
    const cityKeys = String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!cityKeys.length) {
      return res.status(400).json({ error: 'Provide ?cities=key1,key2,...' });
    }
    const maxPrice = req.query.maxPrice;
    const bottomQuartile = req.query.bottomQuartile;
    const report = buildComparisonReport(cityKeys, {
      maxPrice: maxPrice != null ? Number(maxPrice) : undefined,
      bottomQuartile,
    });
    res.json(report);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

const distDir = path.join(__dirname, '..', 'web', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`API + static http://localhost:${PORT}`);
});
