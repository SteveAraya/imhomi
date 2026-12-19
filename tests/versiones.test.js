// Lo que se sirve con caché de un año tiene que llevar la huella de su
// contenido: si no, un cambio en una hoja o un script no le llega a quien ya
// visitó el sitio. Corren con Node, sin dependencias: `node --test tests/*.test.js`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { revisar } = require('../tools/versionar.js');

const ROOT = path.join(__dirname, '..');

test('cada hoja, script, fuente e imagen se nombra con la huella de su contenido (node tools/versionar.js)', () => {
  assert.deepEqual(revisar(), []);
});

test('la caché de un año es solo para lo versionado; las páginas se revalidan', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const anio = vercel.headers.filter((r) => r.headers.some((h) => h.key === 'Cache-Control' && /immutable/.test(h.value)));
  assert.deepEqual(anio.map((r) => r.source).sort(), ['/assets/(.*)', '/css/(.*)', '/js/(.*)']);
});
