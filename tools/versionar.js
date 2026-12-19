// Versiona por contenido lo que el sitio sirve con caché de un año (vercel.json:
// /css, /js y /assets con `immutable`): cada referencia lleva `?v=<huella>`, los
// primeros 10 caracteres del SHA-256 del archivo. Si un archivo cambia, cambia
// su huella, cambia la dirección y el navegador lo baja de nuevo; si no, ni
// pregunta.
//
// Uso: `node tools/versionar.js` después de tocar algo de css/, js/ o assets/.
// La prueba tests/versiones.test.js falla (y con ella la CI) si quedó una
// referencia sin versionar o con la huella vieja.
//
// Orden: las fuentes e imágenes no nombran a nadie; las hojas nombran fuentes
// (su huella depende de eso, así que se reescriben primero); las páginas
// nombran hojas, scripts, fuentes e imágenes.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const DIRS = '(?:css|js|assets/fonts|assets/images)';
// En una página: href="css/site.css", src="/js/site.js", href="assets/fonts/x.woff2?v=…".
const EN_HTML = new RegExp(`((?:href|src)=")((?:\\./|/)?(${DIRS}/[^"?#]+))(\\?v=[0-9a-f]*)?(")`, 'g');
// En una hoja: url(../assets/fonts/x.woff2), con o sin comillas.
const EN_CSS = new RegExp(`(url\\(['"]?)(\\.\\./(${DIRS}/[^'")?#]+))(\\?v=[0-9a-f]*)?(['"]?\\))`, 'g');

const leer = (rel) => fs.readFileSync(path.join(ROOT, rel));
const huella = (rel) => crypto.createHash('sha256').update(leer(rel)).digest('hex').slice(0, 10);

// Las páginas que se publican: las de la raíz (la de Google Search Console es
// un archivo de verificación vacío).
const paginas = () => fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !f.startsWith('google'));
const hojas = () => fs.readdirSync(path.join(ROOT, 'css')).filter((f) => f.endsWith('.css')).map((f) => `css/${f}`);

// Recorre las referencias de un texto; `cambio` devuelve el `?v=` que va.
const reescribir = (texto, re, cambio) => texto.replace(re, (_, antes, ruta, destino, v, despues) => `${antes}${ruta}${cambio(destino, v)}${despues}`);

function versionar() {
  const cambiados = [];
  const aplicar = (rel, re) => {
    const viejo = leer(rel).toString('utf8');
    const nuevo = reescribir(viejo, re, (destino) => `?v=${huella(destino)}`);
    if (nuevo !== viejo) { fs.writeFileSync(path.join(ROOT, rel), nuevo); cambiados.push(rel); }
  };
  hojas().forEach((h) => aplicar(h, EN_CSS));
  paginas().forEach((p) => aplicar(p, EN_HTML));
  return cambiados;
}

// Lo que está mal, sin tocar nada: referencias sin `?v=`, con una huella que
// ya no es la del archivo, o a un archivo que no existe.
function revisar() {
  const problemas = [];
  const mirar = (rel, re) => {
    reescribir(leer(rel).toString('utf8'), re, (destino, v) => {
      if (!fs.existsSync(path.join(ROOT, destino))) problemas.push(`${rel}: ${destino} no existe`);
      else if (!v) problemas.push(`${rel}: ${destino} sin ?v=`);
      else if (v !== `?v=${huella(destino)}`) problemas.push(`${rel}: ${destino}${v} tiene la huella vieja`);
      return v || '';
    });
  };
  hojas().forEach((h) => mirar(h, EN_CSS));
  paginas().forEach((p) => mirar(p, EN_HTML));
  return problemas;
}

module.exports = { versionar, revisar, huella, paginas };

if (require.main === module) {
  const cambiados = versionar();
  const quedan = revisar();
  console.log(cambiados.length ? `Versionados: ${cambiados.join(', ')}` : 'Nada que versionar: todo al día.');
  if (quedan.length) { console.error(quedan.join('\n')); process.exit(1); }
}
