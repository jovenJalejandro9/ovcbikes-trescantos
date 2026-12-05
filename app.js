/* OVC Bikes · ronda 2 · «Tu bici, pieza a pieza» + tu mensaje */
(() => {
  const WA = '34670057154';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bici = $('#bici');
  const puntos = $$('.punto');
  const bocas = $$('.bocadillo');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  const cabecera = $('.cabecera');
  const caja = $('.portada__bici');

  /* ================= bocadillos sobre la bici: rotan solos hasta el primer toque ================= */
  // Máquina de estados con UN temporizador (regla 35): `activa` (qué pieza), `rotando` (hasta el primer toque, para siempre),
  // `pausa` (hover, foco, fuera de pantalla, pestaña oculta). Cada acción cancela lo pendiente.
  const ORDEN_P = puntos.map(p => p.dataset.pieza);
  let activa = ORDEN_P[0], rotando = !reducido.matches, pausa = { hover: false, foco: false, fuera: false, oculta: false }, tRot = 0;
  const pausado = () => Object.values(pausa).some(Boolean);
  function abre(k) {
    activa = k;
    puntos.forEach(p => { const on = p.dataset.pieza === k; p.classList.toggle('activo', on); p.setAttribute('aria-expanded', on); });
    bocas.forEach(b => b.classList.toggle('abierto', b.dataset.pieza === k));
    caja.classList.toggle('con-bocadillo', !!k);
    if (!k) { $('#conector').classList.remove('visible'); return; }
    coloca();
  }
  // cerrar: pulsar fuera de la bici y del bocadillo, o Escape (y la rotación se queda parada)
  const panel = () => innerWidth < 960; // en móvil el bocadillo es un panel bajo la bici: no se cierra
  document.addEventListener('pointerdown', e => { if (activa && !panel() && !e.target.closest('.portada__bici')) { para(); abre(null); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && activa) { const p = puntos.find(x => x.dataset.pieza === activa); para(); if (panel()) return; abre(null); if (caja.contains(document.activeElement) && p) p.focus(); }
  });
  // escritorio: el bocadillo junto a su punto, en la posición que no tapa ningún otro punto ni se sale de la caja
  function coloca() {
    const b = bocas.find(x => x.dataset.pieza === activa); const p = puntos.find(x => x.dataset.pieza === activa);
    if (!b || !p) return;
    const lin = $('#conector-l'), cir = $('#conector-c'), con = $('#conector');
    if (innerWidth < 960) { b.style.left = b.style.top = ''; con.classList.remove('visible'); return; }
    const cb = caja.getBoundingClientRect(), rp = p.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
    const px = rp.left + rp.width / 2 - cb.left, py = rp.top + rp.height / 2 - cb.top, g = 34, m = 10;
    // ronda 6: carriles a los lados de la bici (nunca encima). Puntos de la mitad trasera → izquierda; delantera → derecha.
    // En vertical, a la altura del punto pero dentro de la caja y de la pantalla.
    const rb = bici.getBoundingClientRect(), bl = rb.left - cb.left + rb.width * .03, br = rb.right - cb.left - rb.width * .03;
    const izq = px < (bl + br) / 2;
    // ≥1280: borde exterior del bocadillo en el borde del contenedor (la caja); si no, pegado a la bici
    const gl = innerWidth >= 1280 ? g : 20; // en 960–1279 el carril es más justo
    let xl = innerWidth >= 1280 ? (izq ? 0 : cb.width - w) : (izq ? bl - gl - w : br + gl);
    if (innerWidth >= 1280 && (izq ? xl + w > bl - 16 : xl < br + 16)) xl = izq ? bl - gl - w : br + gl;
    if (xl >= 0 && xl + w <= cb.width) {
      const tx0 = $('.portada__texto').getBoundingClientRect().bottom - cb.top + 24; // nunca a la altura de la columna de texto
      const techo = Math.max(m, tx0, -cb.top + (cabecera ? cabecera.offsetHeight : 0) + m), suelo = Math.min(cb.height, innerHeight - cb.top) - h - m;
      const y = Math.round(Math.max(techo, Math.min(suelo, py - h / 2)));
      b.style.left = Math.round(xl) + 'px'; b.style.top = y + 'px'; b.dataset.lado = izq ? 'izq' : 'der';
      const tx = izq ? xl + w : xl, ty = Math.max(y + 14, Math.min(y + h - 14, py));
      const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy) || 1, r0 = 18;
      lin.setAttribute('x1', px + dx / d * r0); lin.setAttribute('y1', py + dy / d * r0); lin.setAttribute('x2', tx); lin.setAttribute('y2', ty);
      cir.setAttribute('cx', tx); cir.setAttribute('cy', ty); con.classList.toggle('visible', d > r0 + 6);
      return;
    }
    const otros = puntos.filter(x => x !== p).map(x => { const r = x.getBoundingClientRect(); return [r.left - cb.left - 8, r.top - cb.top - 8, r.right - cb.left + 8, r.bottom - cb.top + 8]; });
    const cand = [
      ['der', px + g, py - h / 2], ['izq', px - g - w, py - h / 2],
      ['der', px + g, py - h + 40], ['der', px + g, py - 40], ['izq', px - g - w, py - h + 40], ['izq', px - g - w, py - 40],
    ];
    // y una rejilla por toda la caja, por si junto al punto no hay sitio libre
    const ys = [], xs = [];
    for (let yy = m; yy < cb.height - h - m; yy += 14) ys.push(yy); ys.push(cb.height - h - m);
    for (let xx = m; xx < cb.width - w - m; xx += 20) xs.push(xx); xs.push(cb.width - w - m);
    ys.forEach(yy => xs.forEach(xx => cand.push([xx > px ? 'der' : 'izq', xx, yy])));
    let mejor = null;
    for (const [lado, x0, y0] of cand) {
      const x = Math.max(m, Math.min(cb.width - w - m, x0)), y = Math.max(m, Math.min(cb.height - h - m, y0));
      const tapa = otros.filter(([a, b2, c, d]) => a < x + w && c > x && b2 < y + h && d > y).length;
      const tapaPropio = px > x - 30 && px < x + w + 30 && py > y - 30 && py < y + h + 30 ? 1 : 0;
      const dx = lado === 'der' ? x - px : px - (x + w), dy = Math.max(0, y - py, py - (y + h));
      const coste = tapa * 100 + tapaPropio * 200 + Math.max(0, dx - g) / 6 + dy / 3;
      if (!mejor || coste < mejor.coste) mejor = { lado, x, y, coste, pegado: dx <= g + 4 && dy === 0 };
    }
    b.style.left = mejor.x + 'px'; b.style.top = mejor.y + 'px';
    b.dataset.lado = mejor.pegado ? mejor.lado : 'suelto';
    b.style.setProperty('--flecha', Math.max(18, Math.min(h - 18, py - mejor.y)) + 'px');
    // conector: del punto activo al borde más cercano del bocadillo
    const tx = Math.max(mejor.x, Math.min(mejor.x + w, px)), ty = Math.max(mejor.y, Math.min(mejor.y + h, py));
    const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy) || 1, r0 = 24;
    lin.setAttribute('x1', px + dx / d * r0); lin.setAttribute('y1', py + dy / d * r0); lin.setAttribute('x2', tx); lin.setAttribute('y2', ty);
    cir.setAttribute('cx', tx); cir.setAttribute('cy', ty);
    con.classList.toggle('visible', d > r0 + 6);
  }
  function programa() {
    clearTimeout(tRot);
    if (!rotando || pausado()) return;
    tRot = setTimeout(() => { if (!activa) return; const i = ORDEN_P.indexOf(activa); abre(ORDEN_P[(i + 1) % ORDEN_P.length]); programa(); }, 3000);
  }
  function para() { rotando = false; clearTimeout(tRot); caja.classList.add('quieta'); }
  puntos.forEach(p => p.addEventListener('click', () => { para(); abre(p.dataset.pieza); }));
  // cualquier toque, clic o tecla dentro de la bici o de un bocadillo la para para siempre
  ['pointerdown', 'keydown'].forEach(ev => caja.addEventListener(ev, para));
  caja.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pausa.hover = true; programa(); } });
  caja.addEventListener('pointerleave', () => { pausa.hover = false; programa(); });
  caja.addEventListener('focusin', () => { pausa.foco = true; programa(); });
  caja.addEventListener('focusout', () => { pausa.foco = false; programa(); });
  new IntersectionObserver(es => { pausa.fuera = !es[0].isIntersecting; programa(); }, { threshold: .25 }).observe(caja);
  document.addEventListener('visibilitychange', () => { pausa.oculta = document.hidden; programa(); });
  addEventListener('resize', coloca);
  addEventListener('scroll', () => { if (activa && innerWidth >= 960) coloca(); }, { passive: true });
  abre(activa);
  addEventListener('load', coloca);
  programa();
  window.__ovc = { get activa() { return activa; }, get rotando() { return rotando; }, timer: () => tRot };

  /* ================= estado del mensaje ================= */
  // Solo entra en el mensaje lo que el cliente marca. Nada viene marcado de serie.
  const PIEZAS = {
    rueda: { nombre: 'Ruedas', frase: 'Las ruedas: pincho a menudo o la rueda hace «ocho».' },
    cambio: { nombre: 'Cambio', frase: 'El cambio: las marchas saltan o no entran a la primera.' },
    cadena: { nombre: 'Cadena y platos', frase: 'La cadena: cruje al apretar, se sale o se ha partido.' },
    horquilla: { nombre: 'Horquilla', frase: 'La horquilla: golpea en los baches o noto holgura al frenar.' },
    direccion: { nombre: 'Dirección', frase: 'La dirección: el manillar baila o va dura.' },
    freno: { nombre: 'Frenos', frase: 'Los frenos: chirrían, frenan poco o la maneta llega al manillar.' },
    revision: { nombre: 'Revisión completa', frase: 'Quiero hacerle una revisión completa.' },
    otra: { nombre: 'Otra cosa', frase: 'Y le pasa otra cosa que te cuento por aquí.' },
  };
  const ORDEN = Object.keys(PIEZAS);
  const st = { piezas: new Set(), tipo: '', dia: '', franja: '', nombre: '' };

  /* ---- días según su horario real, en hora de Madrid ---- */
  const FESTIVOS = ['2026-12-07', '2026-12-08', '2026-12-25', '2027-01-01', '2027-01-06', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-03'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_C = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const HORARIO = [[11 * 60, 14 * 60], [17 * 60, 19 * 60]]; // L–V
  function madrid() {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const o = Object.fromEntries(f.formatToParts(new Date()).map(p => [p.type, p.value]));
    return { iso: `${o.year}-${o.month}-${o.day}`, min: +o.hour * 60 + +o.minute, fecha: new Date(Date.UTC(+o.year, +o.month - 1, +o.day)) };
  }
  const isoDe = d => d.toISOString().slice(0, 10);
  const abreDia = d => { const w = d.getUTCDay(); return w >= 1 && w <= 5 && !FESTIVOS.includes(isoDe(d)); };
  function diasOfrecidos() {
    const ahora = madrid(); const out = [];
    const d = new Date(ahora.fecha);
    for (let k = 0; out.length < 6 && k < 30; k++, d.setUTCDate(d.getUTCDate() + 1)) {
      if (!abreDia(d)) continue;
      const hoy = k === 0;
      // hoy solo si aún queda una franja por delante (OVC abre por la tarde: a las 13:00 hoy sigue)
      const franjas = HORARIO.map(([a, b]) => !hoy || ahora.min < b - 30);
      if (!franjas.some(Boolean)) continue;
      out.push({ iso: isoDe(d), w: d.getUTCDay(), n: d.getUTCDate(), hoy, manana: k === 1, franjas });
    }
    return out;
  }
  const dias = diasOfrecidos();
  const cajaDias = $('#chips-dias');
  dias.forEach(x => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip chip--dia'; b.setAttribute('aria-pressed', 'false'); b.dataset.dia = x.iso;
    b.innerHTML = `<b>${x.hoy ? 'Hoy' : x.manana ? 'Mañana' : DIAS_C[x.w]}</b><span>${x.hoy || x.manana ? DIAS_C[x.w] + ' ' : ''}${x.n}</span>`;
    cajaDias.appendChild(b);
  });
  const otro = document.createElement('button');
  otro.type = 'button'; otro.className = 'chip chip--dia'; otro.setAttribute('aria-pressed', 'false'); otro.dataset.dia = 'otro';
  otro.innerHTML = '<b>Otro día</b>';
  cajaDias.appendChild(otro);
  const cajaFranja = $('#chips-franja');
  const notaDia = $('#nota-dia');

  function fraseDia() {
    const fr = st.franja === 'manana' ? ' por la mañana' : st.franja === 'tarde' ? ' por la tarde' : '';
    if (!st.dia) return fr ? `Me viene mejor llevarla${fr}. ¿Qué día te va bien?` : '';
    if (st.dia === 'otro') return `Aún no sé qué día puedo llevarla${fr ? ' (mejor' + fr + ')' : ''}. ¿Cuándo te viene bien?`;
    const x = dias.find(d => d.iso === st.dia);
    // si ese día ya no tiene la franja elegida, no se escribe (pero no se borra: vuelve al cambiar de día)
    if (st.franja && !x.franjas[st.franja === 'manana' ? 0 : 1]) return `Podría llevarla ${x.hoy ? 'hoy' : 'ese día'} por la tarde. ¿Te viene bien?`;
    const cuando = x.hoy ? 'hoy' : x.manana ? 'mañana' : `el ${DIAS[x.w]} ${x.n}`;
    return `Podría llevarla ${cuando}${fr}. ¿Te viene bien?`;
  }
  function genera() {
    const l = ['Hola Óscar.'];
    if (st.tipo) l[0] += ` Tengo una bici ${st.tipo}.`;
    const ps = ORDEN.filter(k => st.piezas.has(k));
    const fallos = ps.filter(k => k !== 'revision' && k !== 'otra');
    if (fallos.length) l.push((st.tipo ? 'Le pasa esto:\n' : 'A mi bici le pasa esto:\n') + fallos.map(k => '· ' + PIEZAS[k].frase).join('\n'));
    if (ps.includes('revision')) l.push(PIEZAS.revision.frase);
    if (ps.includes('otra')) l.push(fallos.length || ps.includes('revision') ? 'Y le pasa otra cosa que te cuento por aquí.' : 'Le pasa algo que te cuento por aquí.');
    const d = fraseDia();
    if (d) l.push(d);
    else if (ps.length || st.tipo) l.push('¿Cuándo puedo llevarla?');
    else l.push('Quería llevarte la bici. ¿Cuándo puedo pasar?');
    if (st.nombre) l.push(`Soy ${st.nombre}.`);
    return l.join('\n');
  }

  /* ---- texto editable: lo que escribe el cliente no se pisa ---- */
  const texto = $('#texto');
  const textoHoja = $('#texto-hoja');
  const rehacer = $('#rehacer');
  let editado = false;
  let ultimoGenerado = '';
  function enlaces(t) {
    const url = `https://wa.me/${WA}?text=${encodeURIComponent(t.trim())}`;
    $$('[data-wa]').forEach(a => { a.href = url; });
  }
  const ajusta = t => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; };
  function pinta() {
    const g = genera();
    if (!editado) { texto.value = g; textoHoja.value = g; }
    else if (g !== ultimoGenerado) {
      const nuevas = ORDEN.filter(k => st.piezas.has(k) && k !== 'otra').map(k => (k === 'revision' ? '' : '· ') + PIEZAS[k].frase).filter(f => !texto.value.includes(f));
      if (nuevas.length) { texto.value = texto.value.replace(/\s*$/, '') + '\n' + nuevas.join('\n'); textoHoja.value = texto.value; }
      rehacer.hidden = false;
    }
    ajusta(texto);
    ultimoGenerado = g;
    enlaces(texto.value);
    // marcas visibles en todas partes
    $$('[data-pieza]').forEach(el => {
      const on = st.piezas.has(el.dataset.pieza);
      if (el.matches('.marca, .chip')) el.setAttribute('aria-pressed', on);
      if (el.matches('.punto')) el.classList.toggle('marcado', on);
    });
    $$('#chips-tipo .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === st.tipo));
    $$('#chips-dias .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.dia === st.dia));
    const x = dias.find(d => d.iso === st.dia);
    $$('.chip', cajaFranja).forEach((b, i) => { b.disabled = !!x && !x.franjas[i]; b.setAttribute('aria-pressed', b.dataset.franja === st.franja); });
    notaDia.hidden = !(x && !x.franjas[0]);
    if (!notaDia.hidden) notaDia.textContent = 'Hoy ya solo queda la tarde, de 17 a 19 h.';
    // resumen
    const ps = ORDEN.filter(k => st.piezas.has(k));
    $$('[data-cierre]').forEach(el => { el.textContent = ps.length ? 'Mándanoslo por WhatsApp' : 'Cuéntanos qué le pasa'; });
    $$('[data-lista]').forEach(ul => { ul.innerHTML = ps.map(k => `<li><svg aria-hidden="true"><use href="#i-ok"/></svg>${PIEZAS[k].nombre}</li>`).join(''); });
    const n = ps.length + (st.tipo ? 1 : 0) + (st.dia ? 1 : 0) + (st.nombre ? 1 : 0);
    $('#barra-estado').textContent = editado ? texto.value.replace(/\s+/g, ' ').replace(/^Hola Óscar\.\s*/, '').slice(0, 60) : n ? ps.map(k => PIEZAS[k].nombre).concat(st.dia ? [st.dia === 'otro' ? 'día por ver' : (x.hoy ? 'hoy' : x.manana ? 'mañana' : DIAS_C[x.w] + ' ' + x.n)] : []).join(' · ') || 'Listo para enviar' : '';
  }
  function cambiaTexto(origen) {
    editado = origen.value.trim() !== ultimoGenerado.trim();
    (origen === texto ? textoHoja : texto).value = origen.value;
    ajusta(texto); if (!hoja.hidden) ajusta(textoHoja);
    rehacer.hidden = !editado;
    enlaces(origen.value);
    if (editado) $('#barra-estado').textContent = origen.value.replace(/\s+/g, ' ').replace(/^Hola Óscar\.\s*/, '').slice(0, 60);
  }
  texto.addEventListener('input', () => cambiaTexto(texto));
  textoHoja.addEventListener('input', () => cambiaTexto(textoHoja));
  $('#rehacer-btn').addEventListener('click', () => { editado = false; rehacer.hidden = true; pinta(); texto.focus(); });

  /* ---- controles: cada uno toca solo su dato ---- */
  document.addEventListener('click', e => {
    const m = e.target.closest('.marca, #chips-piezas .chip');
    if (m) { const k = m.dataset.pieza; st.piezas.has(k) ? st.piezas.delete(k) : st.piezas.add(k); pinta(); if (k === 'otra' && st.piezas.has('otra')) { texto.focus(); texto.setSelectionRange(texto.value.length, texto.value.length); } return; }
    const t = e.target.closest('#chips-tipo .chip');
    if (t) { st.tipo = st.tipo === t.dataset.tipo ? '' : t.dataset.tipo; pinta(); return; }
    const d = e.target.closest('#chips-dias .chip');
    if (d) {
      st.dia = st.dia === d.dataset.dia ? '' : d.dataset.dia;
      const x = dias.find(z => z.iso === st.dia);
      pinta(); return;
    }
    const f = e.target.closest('#chips-franja .chip');
    if (f && !f.disabled) { st.franja = st.franja === f.dataset.franja ? '' : f.dataset.franja; pinta(); }
  });
  $('#nombre').addEventListener('input', e => { st.nombre = e.target.value.trim().replace(/\s+/g, ' ').replace(/[.!?¡¿]+$/, ''); pinta(); });

  /* ---- copiar (icono en la esquina) ---- */
  $$('#copiar, [data-copiar]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(texto.value); } catch { texto.select(); document.execCommand('copy'); }
    b.classList.add('hecho'); b.setAttribute('aria-label', 'Copiado');
    setTimeout(() => { b.classList.remove('hecho'); b.setAttribute('aria-label', 'Copiar el mensaje'); }, 1600);
  }));

  pinta();

  /* ================= barra de móvil + hoja con el mensaje ================= */
  const barra = $('#barra');
  const hoja = $('#hoja');
  const movil = matchMedia('(max-width: 959px)');
  const tapan = new Set();
  const ioBarra = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? tapan.add(e.target) : tapan.delete(e.target));
    muestraBarra();
  }, { rootMargin: '0px 0px -2px 0px' });
  $$('[data-tapa]').forEach(el => ioBarra.observe(el));
  function muestraBarra() {
    const ver = movil.matches && !tapan.size && hoja.hidden;
    document.body.classList.toggle('con-barra', ver);
    barra.hidden = false;
    barra.classList.toggle('visible', ver);
    barra.inert = !ver;
  }
  movil.addEventListener('change', muestraBarra);
  const abrir = () => {
    textoHoja.value = texto.value; hoja.hidden = false; ajusta(textoHoja); document.body.classList.add('con-hoja');
    $('#barra-ver').setAttribute('aria-expanded', 'true'); muestraBarra();
    requestAnimationFrame(() => hoja.classList.add('abierta')); textoHoja.focus({ preventScroll: true });
  };
  const cerrar = () => {
    hoja.classList.remove('abierta'); document.body.classList.remove('con-hoja');
    $('#barra-ver').setAttribute('aria-expanded', 'false');
    setTimeout(() => { hoja.hidden = true; muestraBarra(); $('#barra-ver').focus({ preventScroll: true }); }, reducido.matches ? 0 : 220);
  };
  $('#barra-ver').addEventListener('click', abrir);
  $('#hoja-cerrar').addEventListener('click', cerrar);
  $('#hoja-ir').addEventListener('click', () => cerrar());
  hoja.addEventListener('click', e => { if (e.target === hoja) cerrar(); });
  hoja.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrar();
    if (e.key === 'Tab') { // foco atrapado en la hoja
      const f = $$('button, a, textarea', hoja).filter(x => !x.disabled);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ================= abierto ahora ================= */
  (function () {
    const a = madrid();
    const hh = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    let txt, si = false;
    // cerrado: cuándo abre (hoy más tarde, mañana o el próximo día laborable)
    const proximo = () => {
      const d = new Date(a.fecha); const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      for (let k = 1; k < 30; k++) { d.setUTCDate(d.getUTCDate() + 1); if (abreDia(d)) return `Cerrado · abre ${k === 1 ? 'mañana' : 'el ' + DIAS[d.getUTCDay()]} a las ${hh(HORARIO[0][0])}`; }
      return 'Cerrado';
    };
    if (!abreDia(a.fecha)) txt = proximo();
    else {
      const tramo = HORARIO.find(([x, y]) => a.min >= x && a.min < y);
      const sig = HORARIO.find(([x]) => a.min < x);
      if (tramo) { txt = `Abierto ahora · hasta las ${hh(tramo[1])}`; si = true; }
      else txt = sig ? `Cerrado ahora · abre a las ${hh(sig[0])}` : proximo();
    }
    $$('[data-abierto]').forEach(el => { el.textContent = txt; el.classList.toggle('si', si); });
  })();

  /* ---- cabecera ---- */
  const borde = () => cabecera.classList.toggle('con-borde', scrollY > 8);
  addEventListener('scroll', borde, { passive: true }); borde();
  // el WhatsApp de la cabecera aparece al bajar, cuando el titular sale de la vista (sin el JS, siempre visible)
  const cta = $('.portada h1');
  if (cta && 'IntersectionObserver' in window) new IntersectionObserver(es => cabecera.classList.toggle('con-wa', !es[0].isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(cta);
  else cabecera.classList.add('con-wa');
})();

/* indicador de desplazamiento: se va en cuanto se baja un poco (y deja de ser enfocable) */
;(() => { const d = document.querySelector('.desliza'); if (!d) return; const ver = () => d.classList.toggle('fuera', scrollY > 40); addEventListener('scroll', ver, { passive: true }); ver(); })();
