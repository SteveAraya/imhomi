// Pruebas de js/disponible.js (la página del correo «¿Sigue disponible?»).
// Corren con Node, sin dependencias: `node --test tests/*.test.js`.
const test = require('node:test');
const assert = require('node:assert/strict');
const { rechazoDisponibilidad } = require('../js/disponible.js');

// Cada motivo con su salida real (verificación de Reportar 2.8): a un cuarto
// lleno no se le dice «al volver a publicarlo»; a uno sin fotos, sí.
const cuerpo = (message, exit, code = 'DISPONIBILIDAD_NO_VUELVE') => ({ message, code, details: { exit } });

test('sin cupo: «Ya no está», con el motivo tal cual y sin «volver a publicar»', () => {
  const texto = 'No quedan cupos libres en este anuncio. Así no puede volver a la búsqueda: contestá «Ya no está».';
  const r = rechazoDisponibilidad(400, cuerpo(texto, 'not_available'));
  assert.equal(r.kind, 'yaNoEsta');
  assert.equal(r.text, texto);
  assert.doesNotMatch(r.text, /volver a publicarlo|Arreglalo/);
});

test('el contrato vigente o terminado, y un 409 de otro cuarto: también «Ya no está»', () => {
  assert.equal(rechazoDisponibilidad(400, cuerpo('El anuncio tiene un contrato vigente. …', 'not_available')).kind, 'yaNoEsta');
  assert.equal(rechazoDisponibilidad(409, cuerpo('Ya tenés un anuncio de cuarto…', 'not_available')).kind, 'yaNoEsta');
});

test('sin fotos o sin señas: se arregla en la app, y el texto es el del servidor', () => {
  const texto = 'Agregale al menos una foto al anuncio antes de publicarlo. Hacelo en la app: al volver a publicarlo, esta pregunta queda contestada.';
  const r = rechazoDisponibilidad(400, cuerpo(texto, 'fix_in_app', 'ANUNCIO_SIN_FOTOS'));
  assert.equal(r.kind, 'arreglar');
  assert.equal(r.text, texto);
});

test('un 400 sin salida no inventa una: muestra el motivo', () => {
  const r = rechazoDisponibilidad(400, { message: 'Elegí una respuesta válida.', code: 'VALIDACION' });
  assert.equal(r.kind, 'reintentar');
  assert.equal(r.text, 'Elegí una respuesta válida.');
});

test('el enlace que ya no sirve, el tope y el error nuestro', () => {
  assert.equal(rechazoDisponibilidad(400, { message: 'Este enlace ya no sirve…', code: 'ENLACE_INVALIDO' }).kind, 'invalid');
  assert.equal(rechazoDisponibilidad(409, { message: '', code: 'DISPONIBILIDAD_CERRADA' }).text, 'Ya contestaste, o la pregunta se cerró.');
  assert.match(rechazoDisponibilidad(429, null).text, /varios intentos/);
  assert.match(rechazoDisponibilidad(500, null).text, /problema de nuestro lado/);
});
