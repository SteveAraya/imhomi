// Arma la imagen para redes con las piezas reales de la portada: el sprite de íconos, el logo de
// la cabecera, el titular del hero, la primera frase de la bajada y el teléfono en su pantalla
// principal (Postal con vidrio líquido), ya resuelta. Al terminar marca <html data-listo>, que es
// lo que espera tools/og/generar.mjs para sacar la foto.
(async () => {
  const $ = (s, r = document) => r.querySelector(s);
  const doc = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
  const take = (sel) => {
    const el = $(sel, doc);
    if (!el) throw new Error(`index.html ya no tiene ${sel}: revisar tools/og/og.js`);
    return document.importNode(el, true);
  };

  // Los íconos del teléfono y de la ficha (<use href="#…">).
  const sprite = [...doc.querySelectorAll('body > svg')].find((s) => s.getAttribute('width') === '0');
  document.body.prepend(document.importNode(sprite, true));

  $('#ogLogo').append(take('.hdr .logo .logo-t'));
  const h1 = take('.hero h1');
  h1.removeAttribute('data-split');
  $('#ogTitle').append(h1);
  // Solo la primera frase: la imagen se mira de pasada.
  $('#ogLead').textContent = take('.hero .lead').textContent.trim().split(/(?<=\.)\s/)[0];

  // El teléfono, en la pantalla principal y quieto: sin la segunda vista ni los toques.
  const phone = take('#phone');
  phone.removeAttribute('id');
  phone.classList.add('still');
  phone.querySelectorAll('.scr').forEach((s, i) => { if (i) s.remove(); });
  phone.querySelectorAll('.sv.v2, .m-touch').forEach((e) => e.remove());
  $('#ogStage').prepend(phone);

  await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  await document.fonts.ready;
  document.documentElement.dataset.listo = '1';
})().catch((e) => { document.documentElement.dataset.error = e.message; throw e; });
