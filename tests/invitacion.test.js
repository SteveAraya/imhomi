// Pruebas de js/invitacion.js (la página de imhomi.com/i/<código>#<clave>).
// Corren con Node, sin dependencias: `node --test tests/*.test.js`.
//
// La página no exporta nada: se corre el script con un documento mínimo y se
// mira qué escribió en «Qué es esto» según la marca del enlace (`.c`
// convivir, `.s` ceder un contrato —decisión 88—, nada: propietario o
// inquilino).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '../js/invitacion.js');
const CLAVE = 'o1n6YEAQGnWTzJdR8ukcZA';

function abrir(pathname, hash) {
  const nodos = {};
  const nodo = () => ({
    textContent: '',
    hidden: true,
    append(...partes) { this.textContent += partes.map((p) => (typeof p === 'string' ? p : p.textContent)).join(''); },
    addEventListener() {},
  });
  global.document = {
    getElementById: (id) => (nodos[id] ??= nodo()),
    createElement: () => nodo(),
  };
  global.location = { pathname, hash };
  global.history = { replaceState() {} };
  delete require.cache[require.resolve(SCRIPT)];
  require(SCRIPT);
  return nodos;
}

test('ceder un contrato (.s): habla de seguir en el lugar de quien se va, no de propietario o inquilino', () => {
  for (const hash of [`#${CLAVE}.s`, '#s']) {
    const que = abrir('/i/903108', hash)['inv-que'].textContent;
    assert.match(que, /seguir en su lugar/);
    assert.match(que, /no firmás nada/);
    assert.doesNotMatch(que, /tu propietario o tu inquilino/);
  }
});

test('convivir (.c) y sin marca siguen como estaban', () => {
  assert.match(abrir('/i/903108', `#${CLAVE}.c`)['inv-que'].textContent, /para convivir/);
  assert.match(abrir('/i/903108', `#${CLAVE}`)['inv-que'].textContent, /tu propietario o tu inquilino/);
});

test('la marca no muestra nada de la persona ni de la propiedad: solo el código', () => {
  const nodos = abrir('/i/903-108', `#${CLAVE}.s`);
  assert.equal(nodos['inv-code-value'].textContent, '903-108');
  assert.doesNotMatch(nodos['inv-que'].textContent, /\d{6}/);
});
