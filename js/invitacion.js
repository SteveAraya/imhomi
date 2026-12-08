/* =====================================================================
   ImHomi · la página de una invitación (imhomi.com/i/<código>#<clave>)
   Decisiones 81 y 82. Se ve cuando el enlace se abre sin la app: dice
   cómo seguir y muestra el código para ponerlo a mano.

   - El código sale de la dirección y se valida: seis dígitos (con un guion
     en el medio también, como se dicta). Si no, se dice que el enlace no
     sirve, con la salida.
   - La clave del enlace (después de `#`, 128 bits) **no se manda a ningún
     lado**: el navegador no la pide al servidor ni la pone en el Referer, y
     esta página no llama a la API (`connect-src 'none'`). Se borra de la
     barra de direcciones, para que no viaje si se copia la dirección.
   - El fragmento dice también el rol, si es una convivencia (`#<clave>.c`,
     o `#c` si salió sin clave) o ceder un contrato (`.s`, decisión 88,
     verificación de la 2.7, R13): el texto de «Qué es esto» habla de
     convivir y no de «tu propietario o tu inquilino». Sin JavaScript, el
     texto de la página es cierto para los tres.
   - No muestra quién invita ni qué propiedad: un código de seis dígitos se
     puede probar al azar.
   - Se escribe con textContent, nunca como HTML: la dirección la arma
     cualquiera.
   El botón «Ya tengo la app: abrir la invitación» se sacó: no estaba en el
   lienzo aprobado (verificación R13). Con la app, el enlace del mensaje ya
   la abre.
   ===================================================================== */
(() => {
  const $ = (id) => document.getElementById(id);
  const partes = location.pathname.split('/').filter(Boolean);
  let crudo = '';
  try { crudo = partes[0] === 'i' && partes.length === 2 ? decodeURIComponent(partes[1]) : ''; }
  catch (e) { crudo = ''; }
  const code = crudo.replace(/-/g, '');

  if (!/^\d{6}$/.test(code)) {
    // Con el enlace roto, «tocá de nuevo el enlace» no sirve (M10): solo que
    // hace falta la app, y el aviso dice qué hacer.
    $('inv-lead').textContent = 'Para aceptar una invitación necesitás la app de ImHomi.';
    $('inv-invalid').hidden = false;
    return;
  }

  const fragmento = location.hash.slice(1);
  // `#<clave>.c`, o `#c` si salió sin clave: la marca no depende de ella.
  // `.s` es ceder un contrato (decisión 88): seguir en el lugar de quien se va.
  const convivir = /^([A-Za-z0-9_-]{22}\.)?c$/.test(fragmento);
  const ceder = /^([A-Za-z0-9_-]{22}\.)?s$/.test(fragmento);
  if (location.hash) {
    // Fuera de la barra de direcciones; queda solo en esta variable.
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* sin historial */ }
  }

  const agrupado = `${code.slice(0, 3)}-${code.slice(3)}`;
  $('inv-lead').textContent = '';
  $('inv-lead').append(
    'Para aceptar la invitación necesitás la app. Bajala, abrila y tocá de nuevo el enlace que te mandaron. O poné este código en ',
    Object.assign(document.createElement('strong'), { textContent: 'Más › Mi cuenta › Tengo un código de invitación' }),
    ':',
  );
  $('inv-code-value').textContent = agrupado;
  $('inv-code-sr').textContent = `Código ${code.split('').join(' ')}`;
  $('inv-code').hidden = false;

  // Qué es esto, según el rol del enlace.
  $('inv-que').textContent = convivir
    ? 'Quien vive en el lugar te invitó a ImHomi para convivir: el cuarto, la cuota, los gastos compartidos y el depósito, con los términos que te propone. Quién te invitó y los términos los ves en la app, con la cuenta del correo al que te llegó la invitación.'
    : ceder
    ? 'Quien alquila hoy el lugar se va y te invitó a ImHomi para seguir en su lugar. Al aceptar no firmás nada: el propietario decide si te propone un contrato nuevo, y lo revisás antes de aceptarlo. Quién te invitó y de qué propiedad se trata lo ves en la app, con tu cuenta.'
    : 'Alguien que alquila con vos —tu propietario o tu inquilino— te invitó a ImHomi para llevar juntos el alquiler: el contrato, las averías y el depósito. Quién te invitó y para qué propiedad lo ves en la app, con tu cuenta.';

  const label = $('inv-copy-label');
  const msg = $('inv-copy-msg');
  let vuelta = 0;
  $('inv-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      label.textContent = '¡Copiado!';
      msg.textContent = 'Pegalo en la app, en Más › Mi cuenta › Tengo un código de invitación.';
      clearTimeout(vuelta);
      vuelta = setTimeout(() => { label.textContent = 'Copiar código'; }, 2500);
    } catch (e) {
      // Sin permiso para el portapapeles (o un navegador viejo): el código
      // queda seleccionado entero con un toque o un clic, para copiarlo a mano
      // (B10: «mantené apretado» no sirve en una compu).
      msg.textContent = 'No se pudo copiar solo. Seleccioná el código y copialo.';
    }
  });
})();
