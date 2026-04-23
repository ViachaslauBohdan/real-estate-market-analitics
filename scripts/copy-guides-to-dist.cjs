/**
 * After Vite build, copy static HTML guides into web/dist so Vercel serves them.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'web', 'dist');

if (!fs.existsSync(dist)) {
  console.error('copy-guides-to-dist: web/dist not found. Run vite build first.');
  process.exit(1);
}

const dirs = ['italy', 'spain', 'ukraine', 'guides'];
for (const d of dirs) {
  const src = path.join(root, d);
  const dest = path.join(dist, d);
  if (!fs.existsSync(src)) {
    console.warn('copy-guides-to-dist: skip missing', d);
    continue;
  }
  fs.cpSync(src, dest, { recursive: true });
}

console.log('copy-guides-to-dist: copied', dirs.join(', '), '→ web/dist');
