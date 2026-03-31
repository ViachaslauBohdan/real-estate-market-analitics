/**
 * robots.txt + sitemap.xml with absolute URLs for search engines.
 * Set PUBLIC_SITE_URL in production (e.g. https://twoja-domena.pl).
 */
function installSeoRoutes(app) {
  const site = (process.env.PUBLIC_SITE_URL || 'http://localhost:8787').replace(/\/$/, '');

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        '',
        `# Sitemap: ${site}/sitemap.xml`,
        `Sitemap: ${site}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const urls = [
      { loc: `${site}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${site}/compare`, changefreq: 'daily', priority: '0.9' },
    ];
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml; charset=utf-8');
    res.send(body);
  });
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { installSeoRoutes };
