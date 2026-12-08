/* =====================================================================
   ImHomi · ¿Tu anuncio sigue disponible? (decisión 86.1)
   Lee el token del enlace del correo (va después del #, así no llega a
   ningún servidor ni queda en sus registros) y la respuesta que traía el
   botón (`r=si` o `r=no`), espera a que la persona confirme y recién ahí se
   lo manda a la API. Sin librerías.
   ===================================================================== */

/**
 * Qué hacer con una respuesta que no es 2xx. Aparte y sin DOM para poder
 * probarla (`tests/disponible.test.js`; `node --test tests/*.test.js`).
 *
 * «Sigue disponible» después de vencer vuelve a publicar el anuncio, con sus
 * reglas. Si no puede, el servidor manda el motivo ya con su salida en el
 * texto, y la salida en `details.exit`: `fix_in_app` (sin señas, sin fotos:
 * se arregla editando el anuncio) o `not_available` (sin cupo, con un
 * contrato vigente, el arriendo terminado: lo que corresponde es «Ya no
 * está», y la página pasa a esa opción). Antes a todo 400 le sumaba
 * «Arreglalo desde la app…», y para un cuarto lleno no había nada que
 * arreglar (verificación de Reportar 2.8).
 *
 * Devuelve `{ kind, text }`: `invalid` (el enlace ya no sirve), `yaNoEsta`,
 * `arreglar` o `reintentar`.
 */
function rechazoDisponibilidad(status, body) {
  const message = body && typeof body.message === 'string' ? body.message : '';
  const code = body && body.code;
  if (code === 'ENLACE_INVALIDO' || code === 'DISPONIBILIDAD_CERRADA') {
    return { kind: 'invalid', text: message || 'Ya contestaste, o la pregunta se cerró.' };
  }
  const exit = body && body.details && body.details.exit;
  if ((status === 400 || status === 409) && message && (exit === 'not_available' || exit === 'fix_in_app')) {
    return { kind: exit === 'not_available' ? 'yaNoEsta' : 'arreglar', text: message };
  }
  if (status === 429) {
    return { kind: 'reintentar', text: message || 'Hiciste varios intentos seguidos. Esperá un momento y tocá el botón de nuevo.' };
  }
  // Otro 400 (la respuesta no es una de las tres, un token mal formado): el
  // servidor dice qué pasó, sin agregarle una salida que no sabemos.
  if (status === 400 && message) return { kind: 'reintentar', text: message };
  return { kind: 'reintentar', text: 'Tuvimos un problema de nuestro lado. Probá de nuevo en un momento.' };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { rechazoDisponibilidad };

(() => {
  if (typeof document === 'undefined') return;
  const $ = (s) => document.querySelector(s);
  const ask = $('#disp-ask');
  const done = $('#disp-done');
  const invalid = $('#disp-invalid');
  if (!ask || !done || !invalid) return;

  const api = (document.body.dataset.api || '').replace(/\/+$/, '');
  const error = $('#disp-error');

  /* ---------- El token y lo que eligió en el correo ---------- */
  const match = /^#t=([A-Za-z0-9_-]{20,200})&r=(si|no)$/.exec(location.hash);
  const token = match ? match[1] : null;
  let sigue = match ? match[2] === 'si' : true;
  if (token && history.replaceState) {
    history.replaceState(null, '', location.pathname + location.search);
  }

  const show = (section, focus) => {
    [ask, done, invalid].forEach((s) => { s.hidden = s !== section; });
    window.imhomiPaso(section, focus);
  };
  const showInvalid = (title, text) => {
    if (title) $('#disp-invalid-title').textContent = title;
    if (text) $('#disp-invalid-text').textContent = text;
    show(invalid, $('#disp-invalid-title'));
  };

  if (!token) {
    showInvalid('Este enlace está incompleto', 'Abrilo de nuevo desde el correo, tocando uno de los dos botones.');
    return;
  }

  /* ---------- Qué se pregunta ---------- */
  // Lo que eligió en el correo va primero; la otra salida, a un toque.
  const paint = () => {
    $('#disp-ask-text').textContent = sigue
      ? 'Confirmá que tu anuncio sigue disponible: no cambia nada y sigue en la búsqueda.'
      : 'Confirmá qué pasó con tu anuncio.';
    $('#disp-yes-box').hidden = !sigue;
    $('#disp-no-box').hidden = sigue;
    $('#disp-switch').textContent = sigue ? 'En realidad, ya no está' : 'En realidad, sigue disponible';
    error.hidden = true;
  };
  $('#disp-switch').addEventListener('click', (e) => {
    e.preventDefault();
    sigue = !sigue;
    paint();
  });
  paint();
  show(ask);

  /* ---------- Contestar ---------- */
  const buttons = ['#disp-yes', '#disp-rented', '#disp-paused'].map((s) => $(s));
  const setBusy = (on) => buttons.forEach((b) => {
    b.disabled = on;
    b.setAttribute('aria-busy', on ? 'true' : 'false');
  });
  let sent = false;
  const answer = async (value) => {
    if (sent) return;
    sent = true;
    error.hidden = true;
    setBusy(true);
    let response;
    let body = null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      response = await fetch(api + '/availability-checks/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, answer: value }),
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      clearTimeout(timer);
      body = await response.json().catch(() => null);
    } catch (e) {
      sent = false;
      setBusy(false);
      error.textContent = 'No pudimos conectar. Revisá tu internet y tocá el botón de nuevo.';
      error.hidden = false;
      return;
    }
    const data = body && body.data ? body.data : body || {};
    if (response.ok) {
      $('#disp-done-text').textContent = data.message || 'Gracias por contestar.';
      show(done, $('#disp-done-title'));
      return;
    }
    const r = rechazoDisponibilidad(response.status, body);
    if (r.kind === 'invalid') {
      showInvalid('Este enlace ya no sirve', r.text);
      return;
    }
    sent = false;
    setBusy(false);
    // Sin cupo, con contrato, el arriendo terminado: la salida es «Ya no
    // está», así que la página pasa a esas dos opciones, con el motivo arriba.
    if (r.kind === 'yaNoEsta') {
      sigue = false;
      paint();
    }
    error.textContent = r.text;
    error.hidden = false;
  };
  $('#disp-yes').addEventListener('click', () => answer('available'));
  $('#disp-rented').addEventListener('click', () => answer('rented'));
  $('#disp-paused').addEventListener('click', () => answer('paused'));
})();
