// Genera og-image.jpg, la vista previa al compartir imhomi.com o una invitación (/i/<código>).
//
//   node tools/og/generar.mjs
//
// Sirve el sitio en un puerto local, abre tools/og/og.html en Chromium a 1200 × 630, con
// movimiento reducido (todo en su estado final) y le saca la foto. og.html arma la imagen con
// el logo, el titular y el teléfono de index.html: si cambia la portada, se vuelve a correr.
//
// Necesita Playwright. Si no está instalado en este repo, se le indica dónde está:
//   PLAYWRIGHT=/ruta/a/node_modules/playwright node tools/og/generar.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// JPEG y no PNG: con el degradé y el grano, el PNG pesaba 690 KB, y WhatsApp deja sin imagen las
// vistas previas pesadas. Con calidad 86 pesa lo que una foto chica y no se notan escalones.
const OUT = path.join(ROOT, 'og-image.jpg');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(data);
  });
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(path.join(process.env.PLAYWRIGHT, 'index.mjs')).href : 'playwright');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('requestfailed', (r) => errores.push(`no cargó ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) errores.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${base}/tools/og/og.html`);
  await page.waitForFunction(() => document.documentElement.dataset.listo || document.documentElement.dataset.error, null, { timeout: 15000 });
  const fallo = await page.evaluate(() => document.documentElement.dataset.error);
  if (fallo || errores.length) throw new Error([fallo, ...errores].filter(Boolean).join('\n'));
  await page.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
  console.log(`og-image.jpg  1200x630  ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
} finally {
  await browser.close();
  server.close();
}
