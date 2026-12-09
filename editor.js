/* ARQ.A — editor de contenidos
   Se carga solo en modo editor. Pegas un enlace, el sistema propone tipo, título y vínculos
   (personas, fragmentos, conceptos, temas), tú corriges y se guarda en la planilla vía Apps Script. */
(function () {
  const A = window.ARQA, CFG = A.CFG, norm = A.norm;
  const DB = () => A.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TIPOS = ['Sitio web', 'Paper', 'Estudio', 'Documento', 'Libro', 'Video', 'Prensa', 'Otro'];
  const STOP = new Set(('para como pero porque cuando donde desde hasta entre sobre tambien todo toda todos todas este esta estos estas ese esa esos esas aquel cual cuales quien muy mucho mucha muchos muchas otro otra otros otras sido siendo tiene tienen tener hace hacer hacia mismo misma solo sola cada nada algo alguien ellos ellas nosotros usted ustedes entonces bueno digamos tambien porque ademas aunque mientras durante segun contra sino cosa cosas forma parte tema temas https http www com html pdf index php video youtube vimeo watch chile chilena chileno').split(' '));
  const toks = s => norm(s).replace(/[^a-z0-9ñ ]/g, ' ').split(' ').filter(w => w.length > 3 && !STOP.has(w));

  /* índice de fragmentos para las sugerencias */
  let IDX = null;
  function indice() {
    const fr = DB().fragmentos, df = {};
    const docs = fr.map(f => {
      const t = [...toks(f.ti), ...toks(f.ti), ...toks(f.x), ...f.c.flatMap(c => toks(c)), ...f.r.flatMap(r => toks(r))];
      const s = new Set(t); s.forEach(w => df[w] = (df[w] || 0) + 1); return { f, s };
    });
    const N = fr.length, idf = w => Math.log(1 + N / (df[w] || N));
    IDX = { docs, idf };
  }
  function sugerir(texto) {
    if (!IDX) indice();
    const q = new Set(toks(texto)), nt = ' ' + norm(texto) + ' ', db = DB();
    const personas = Object.entries(db.personas).filter(([k, p]) => {
      const partes = norm(p.nombre).split(' ').filter(w => w.length > 3);
      const ap = partes.slice(1);
      return nt.includes(' ' + norm(p.nombre) + ' ') || (ap.length && ap.some(w => nt.includes(' ' + w + ' ')) && partes.some(w => nt.includes(w)));
    }).map(([k]) => k);
    const conceptos = Object.keys(db.conceptos).filter(c => {
      const ws = norm(c).split(' ').filter(w => w.length > 3);
      return ws.length && ws.every(w => nt.includes(w));
    });
    const frs = IDX.docs.map(({ f, s }) => {
      let sc = 0; q.forEach(w => { if (s.has(w)) sc += IDX.idf(w) });
      conceptos.forEach(c => { if (f.c.includes(c)) sc += 2 });
      personas.forEach(p => { if (f.p == p) sc += 1.5 });
      return { id: f.id, sc };
    }).filter(x => x.sc > 3.5).sort((a, b) => b.sc - a.sc).slice(0, 8).map(x => x.id);
    const cuenta = {};
    frs.forEach((id, i) => { const f = db.fragmentos.find(g => g.id == id);[f.t, ...f.ts].forEach(t => cuenta[t] = (cuenta[t] || 0) + (8 - i)) });
    const temas = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 3);
    return { personas, conceptos, frs, temas };
  }
  function tipoDe(url) {
    const u = String(url).toLowerCase();
    if (/vimeo\.com|youtu\.?be/.test(u)) return 'Video';
    if (/\.pdf(\?|#|$)/.test(u)) return 'Documento';
    if (/doi\.org|scielo|redalyc|dialnet|jstor|researchgate|academia\.edu|revistas?\.|journal|scholar|\/article|\/articulo/.test(u)) return 'Paper';
    if (/biobiochile|latercera|emol|elmostrador|ciperchile|eldesconcierto|theclinic|cooperativa|elpais|bbc|cnn|24horas|t13|biobio|diario|news|noticia/.test(u)) return 'Prensa';
    return 'Sitio web';
  }
  const esVimeo = u => /vimeo\.com/i.test(u);

  /* comunicación con Apps Script: POST como texto plano (sin preflight CORS) */
  function api(datos) {
    if (!CFG.API) return Promise.reject(new Error('El editor todavía no está conectado a la planilla (falta la dirección API en config.js).'));
    return fetch(CFG.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })
      .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || 'Error al guardar'); return j });
  }
  const clave = () => { try { return sessionStorage.getItem('arqa-clave') || '' } catch (e) { return '' } };

  /* interfaz */
  const css = `
  .ed{position:fixed;left:0;top:0;bottom:0;width:min(440px,100vw);z-index:20;background:#15161a;border-right:1px solid #2a2b30;overflow-y:auto;padding:20px 22px 30px;color:#eceae4;font:14px/1.45 Archivo,system-ui,sans-serif;box-shadow:8px 0 30px rgba(0,0,0,.5)}
  .ed h2{font-size:22px;margin:0 0 4px;font-weight:800}.ed .sub{color:#8d8b86;font-size:13px;margin:0 0 14px}
  .ed label{display:block;font:600 12px "Archivo Narrow",sans-serif;color:#8d8b86;margin:14px 0 5px}
  .ed input[type=text],.ed input[type=url],.ed input[type=password],.ed select,.ed textarea{width:100%;background:#0d0e10;border:1px solid #2a2b30;border-radius:8px;color:#eceae4;padding:9px 10px;font:inherit}
  .ed textarea{min-height:80px;resize:vertical}
  .ed input:focus,.ed select:focus,.ed textarea:focus{outline:2px solid #eceae4;outline-offset:1px}
  .ed .fila{display:flex;gap:8px}.ed .fila>*{flex:1}.ed .fila>button{flex:none}
  .ed button{font:inherit;color:inherit;cursor:pointer;border:1px solid #2a2b30;background:none;border-radius:999px;padding:8px 14px;min-height:38px}
  .ed button.main{background:#eceae4;color:#0d0e10;border-color:#eceae4;font-weight:600}
  .ed button:disabled{opacity:.5;cursor:default}
  .ed .x{position:absolute;right:14px;top:14px;width:36px;height:36px;padding:0;font-size:18px}
  .ed .modo{display:flex;border:1px solid #2a2b30;border-radius:999px;overflow:hidden}
  .ed .modo button{flex:1;border:0;border-radius:0}.ed .modo button[aria-pressed=true]{background:#eceae4;color:#0d0e10}
  .ed .chips{display:flex;flex-wrap:wrap;gap:6px}
  .ed .chip{display:inline-flex;align-items:center;gap:6px;border:1px solid #2a2b30;border-radius:999px;padding:4px 10px;font-size:13px;cursor:pointer;user-select:none}
  .ed .chip input{margin:0;accent-color:#eceae4}.ed .chip.sug{border-color:#8d8b86}
  .ed .fr{display:flex;gap:8px;align-items:flex-start;border-top:1px solid #2a2b30;padding:7px 0;cursor:pointer;font-size:13.5px}
  .ed .fr input{margin-top:3px;accent-color:#eceae4}.ed .fr small{display:block;color:#8d8b86;font-size:12px}
  .ed .msg{margin-top:12px;font-size:13px;min-height:1.4em}.ed .msg.err{color:#f05a87}.ed .msg.ok{color:#2fc08a}
  .ed .nota{color:#8d8b86;font-size:12.5px;margin-top:6px}
  .ed .pie{margin-top:22px;padding-top:12px;border-top:1px solid #2a2b30;font-size:12.5px;color:#8d8b86}
  .ed .pie a{color:#eceae4}
  .ed .hid{display:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  let root = null, modo = 'enlace', sug = { personas: [], conceptos: [], frs: [], temas: [] }, meta = {};
  const marcados = { personas: new Set(), conceptos: new Set(), frs: new Set(), temas: new Set(), dialoga: new Set() };

  function abrir() {
    if (root) { root.classList.remove('hid'); return }
    root = document.createElement('aside'); root.className = 'ed'; root.setAttribute('aria-label', 'Agregar contenido');
    document.body.appendChild(root); pintar();
  }
  function cerrar() { root.classList.add('hid') }
  function reiniciar() { modo = 'enlace'; sug = { personas: [], conceptos: [], frs: [], temas: [] }; meta = {}; Object.values(marcados).forEach(s => s.clear()); pintar() }

  function pintar() {
    const db = DB();
    const personasOpts = Object.entries(db.personas).map(([k, p]) => `<option value="${esc(k)}">${esc(p.nombre)}</option>`).join('');
    const temasOpts = Object.entries(db.temas).map(([k, t]) => `<option value="${k}">${esc(t.nombre)}</option>`).join('');
    root.innerHTML = `<button class="x" data-a="cerrar" aria-label="Cerrar">×</button>
    <h2>Agregar al archivo</h2><p class="sub">Pega un enlace. El sistema propone cómo vincularlo; tú decides.</p>
    <label for="ed-url">Enlace</label>
    <div class="fila"><input type="url" id="ed-url" placeholder="https://…" value="${esc(meta.url || '')}"><button class="main" data-a="analizar">Analizar</button></div>
    <label>¿Qué es?</label>
    <div class="modo"><button data-modo="enlace" aria-pressed="${modo == 'enlace'}">Enlace para videos</button><button data-modo="video" aria-pressed="${modo == 'video'}">Video nuevo (nodo)</button></div>
    <p class="nota">${modo == 'enlace' ? 'Aparece en «Para saber más» de los videos que elijas. No crea nodos.' : 'Crea un fragmento nuevo en el universo, unido a sus temas, su voz y lo que dialoga con él.'}</p>
    <label for="ed-ti">Título</label><input type="text" id="ed-ti" value="${esc(meta.titulo || '')}">
    <div class="${modo == 'enlace' ? '' : 'hid'}"><label for="ed-tipo">Tipo</label><select id="ed-tipo">${TIPOS.map(t => `<option${t == (meta.tipo || '') ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
    <label for="ed-desc">${modo == 'video' ? 'Descripción o transcripción (ayuda a vincularlo)' : 'Nota breve (opcional, se muestra bajo el enlace)'}</label>
    <textarea id="ed-desc">${esc(meta.descripcion || '')}</textarea>
    <label for="ed-kw">Palabras clave (separadas por coma)</label><input type="text" id="ed-kw" value="${esc(meta.kw || '')}" placeholder="vivienda, disidencias, cooperativa…">
    <p class="nota">Las sugerencias se recalculan con el título, la descripción y las palabras clave.</p>
    <div id="ed-vin"></div>
    <div class="${modo == 'video' ? '' : 'hid'}">
      <label for="ed-p">Voz (persona)</label><select id="ed-p"><option value="">Elegir…</option>${personasOpts}<option value="__nueva">Otra persona…</option></select>
      <div id="ed-pn" class="hid"><div class="fila"><input type="text" id="ed-pnom" placeholder="Nombre"><input type="text" id="ed-pcar" placeholder="Cargo"></div></div>
      <label for="ed-t">Tema principal</label><select id="ed-t"><option value="">Elegir…</option>${temasOpts}</select>
    </div>
    <label for="ed-clave">Clave de edición</label><input type="password" id="ed-clave" autocomplete="current-password" value="${esc(clave())}">
    <div class="fila" style="margin-top:16px"><button class="main" data-a="guardar">Guardar</button><button data-a="limpiar">Limpiar</button></div>
    <div class="msg" id="ed-msg" role="status"></div>
    <div class="pie">Lo que guardas queda en la planilla de contenidos${CFG.PLANILLA ? ` (<a href="${esc(CFG.PLANILLA)}" target="_blank" rel="noopener">abrir planilla</a>)` : ''}, donde también puedes corregirlo o borrarlo. Para quitar este botón de tu navegador, entra al sitio con <b>?salir</b>.</div>`;
    const sel = root.querySelector('#ed-p'); if (meta.persona) sel.value = meta.persona;
    const tsel = root.querySelector('#ed-t'); if (meta.tema) tsel.value = meta.tema;
    vinculos();
  }

  function leerForm() {
    const g = id => root.querySelector(id);
    meta.url = g('#ed-url').value.trim(); meta.titulo = g('#ed-ti').value.trim(); meta.descripcion = g('#ed-desc').value.trim(); meta.kw = g('#ed-kw').value.trim();
    meta.tipo = g('#ed-tipo').value; meta.persona = g('#ed-p').value; meta.tema = g('#ed-t').value;
    meta.pnom = g('#ed-pnom').value.trim(); meta.pcar = g('#ed-pcar').value.trim();
  }
  function recalcular(auto) {
    leerForm();
    const texto = [meta.titulo, meta.descripcion, meta.kw, meta.extra || ''].join(' ');
    const nuevo = sugerir(texto);
    if (auto) {
      nuevo.personas.forEach(p => { if (!sug.personas.includes(p)) marcados.personas.add(p) });
      nuevo.conceptos.forEach(c => { if (!sug.conceptos.includes(c)) marcados.conceptos.add(c) });
      if (modo == 'enlace') nuevo.frs.slice(0, 3).forEach(f => { if (!sug.frs.includes(f)) marcados.frs.add(f) });
      if (modo == 'video') {
        nuevo.frs.slice(0, 3).forEach(f => { if (!sug.frs.includes(f)) marcados.dialoga.add(f) });
        if (!meta.tema && nuevo.temas[0]) { meta.tema = nuevo.temas[0]; root.querySelector('#ed-t').value = meta.tema }
        nuevo.temas.slice(1).forEach(t => marcados.temas.add(t));
        if (!meta.persona && nuevo.personas.length == 1) { meta.persona = nuevo.personas[0]; root.querySelector('#ed-p').value = meta.persona }
      }
    }
    sug = nuevo; vinculos();
  }

  function chip(grupo, k, txt, esSug) {
    return `<label class="chip${esSug ? ' sug' : ''}"><input type="checkbox" data-g="${grupo}" value="${esc(k)}"${marcados[grupo].has(k) ? ' checked' : ''}>${esc(txt)}</label>`;
  }
  function vinculos() {
    const db = DB(), box = root.querySelector('#ed-vin'); if (!box) return;
    const fr = id => db.fragmentos.find(f => f.id == id);
    const listaFr = (grupo, ids) => ids.map(fr).filter(Boolean).map(f => `<label class="fr"><input type="checkbox" data-g="${grupo}" value="${f.id}"${marcados[grupo].has(f.id) ? ' checked' : ''}><span>${esc(f.id)} · ${esc(f.ti)}<small>${esc(db.personas[f.p].nombre)}${sug.frs.includes(f.id) ? ' · sugerido' : ''}</small></span></label>`).join('');
    const personasTodas = Object.entries(db.personas);
    const frsMostrados = [...new Set([...sug.frs, ...marcados.frs, ...marcados.dialoga])];
    const concMostr = [...new Set([...sug.conceptos, ...marcados.conceptos])];
    if (modo == 'enlace') {
      box.innerHTML = `<label>Personas: aparece en todos sus videos</label>
      <div class="chips">${personasTodas.map(([k, p]) => chip('personas', k, p.nombre, sug.personas.includes(k))).join('')}</div>
      <label>Videos puntuales</label>${frsMostrados.length ? listaFr('frs', frsMostrados) : '<p class="nota">Sin sugerencias todavía. Busca un video abajo.</p>'}
      ${buscador('frs')}
      <label>Conceptos: aparece en todos los videos con ese concepto</label>
      <div class="chips">${concMostr.length ? concMostr.map(c => chip('conceptos', c, c.replace(/_/g, ' '), sug.conceptos.includes(c))).join('') : '<span class="nota">Ninguno sugerido.</span>'}</div>
      ${buscador('conceptos')}`;
    } else {
      box.innerHTML = `<label>Otros temas</label>
      <div class="chips">${Object.entries(db.temas).map(([k, t]) => chip('temas', k, t.nombre, sug.temas.includes(k))).join('')}</div>
      <label>Conceptos</label>
      <div class="chips">${concMostr.length ? concMostr.map(c => chip('conceptos', c, c.replace(/_/g, ' '), sug.conceptos.includes(c))).join('') : '<span class="nota">Ninguno sugerido.</span>'}</div>
      ${buscador('conceptos')}
      <label>Dialoga con (hilos en el universo)</label>${frsMostrados.length ? listaFr('dialoga', frsMostrados) : '<p class="nota">Sin sugerencias todavía.</p>'}
      ${buscador('dialoga')}`;
    }
  }
  function buscador(grupo) {
    const ph = grupo == 'conceptos' ? 'Agregar concepto (existente o nuevo)…' : 'Buscar video por título, persona o F###…';
    return `<div class="fila" style="margin-top:6px"><input type="text" data-buscar="${grupo}" placeholder="${ph}" list="ed-dl-${grupo}"><button data-a="sumar" data-g="${grupo}">Agregar</button></div>
    <datalist id="ed-dl-${grupo}">${grupo == 'conceptos' ? Object.keys(DB().conceptos).map(c => `<option value="${esc(c.replace(/_/g, ' '))}">`).join('') : DB().fragmentos.map(f => `<option value="${f.id} · ${esc(f.ti)}">`).join('')}</datalist>`;
  }

  function analizar() {
    leerForm();
    const msg = root.querySelector('#ed-msg');
    if (!A.okUrl(meta.url)) { msg.className = 'msg err'; msg.textContent = 'Pega un enlace que empiece con https://'; return }
    meta.tipo = tipoDe(meta.url);
    if (esVimeo(meta.url) && modo == 'enlace') modo = 'video';
    msg.className = 'msg'; msg.textContent = 'Leyendo la página…';
    const k = root.querySelector('#ed-clave').value;
    api({ accion: 'meta', clave: k, url: meta.url }).then(j => {
      if (!meta.titulo && j.titulo) meta.titulo = j.titulo;
      if (!meta.descripcion && j.descripcion) meta.descripcion = j.descripcion;
      if (j.duracion) meta.duracion = j.duracion;
      meta.extra = (j.autor || '') + ' ' + (j.sitio || '');
      try { sessionStorage.setItem('arqa-clave', k) } catch (e) { }
      pintar(); recalcular(true);
      const m2 = root.querySelector('#ed-msg'); m2.className = 'msg ok'; m2.textContent = 'Listo. Revisa las sugerencias y guarda.';
    }).catch(e => {
      pintar(); recalcular(true);
      const m2 = root.querySelector('#ed-msg'); m2.className = 'msg err'; m2.textContent = 'No se pudo leer la página (' + e.message + '). Escribe el título a mano.';
    });
  }

  function sumar(grupo) {
    const inp = root.querySelector(`[data-buscar="${grupo}"]`), v = inp.value.trim(); if (!v) return;
    if (grupo == 'conceptos') {
      const n = norm(v), k = Object.keys(DB().conceptos).find(c => norm(c) == n) || n.replace(/ /g, '_');
      marcados.conceptos.add(k); if (!sug.conceptos.includes(k)) sug.conceptos.push(k);
    } else {
      const id = (v.match(/F\d{3,}/i) || [])[0]?.toUpperCase();
      const f = id ? DB().fragmentos.find(g => g.id == id) : DB().fragmentos.find(g => norm(g.ti).includes(norm(v)) || norm(DB().personas[g.p].nombre).includes(norm(v)));
      if (!f) { root.querySelector('#ed-msg').textContent = 'No encontré ese video.'; return }
      marcados[grupo].add(f.id); if (!sug.frs.includes(f.id)) sug.frs.push(f.id);
    }
    inp.value = ''; vinculos();
  }

  function guardar() {
    leerForm();
    const msg = root.querySelector('#ed-msg'), db = DB();
    const err = t => { msg.className = 'msg err'; msg.textContent = t };
    if (!A.okUrl(meta.url)) return err('Falta un enlace válido (https://…).');
    if (!meta.titulo) return err('Falta el título.');
    const k = root.querySelector('#ed-clave').value; if (!k) return err('Escribe la clave de edición.');
    const nombre = p => db.personas[p]?.nombre || p;
    let fila;
    if (modo == 'enlace') {
      if (!marcados.personas.size && !marcados.frs.size && !marcados.conceptos.size) return err('Vincúlalo al menos a una persona, un video o un concepto.');
      fila = { hoja: 'Enlaces', titulo: meta.titulo, tipo: meta.tipo || tipoDe(meta.url), url: meta.url,
        personas: [...marcados.personas].map(nombre).join(', '), fragmentos: [...marcados.frs].join(', '),
        conceptos: [...marcados.conceptos].map(c => c.replace(/_/g, ' ')).join(', '), nota: meta.descripcion.slice(0, 300) };
    } else {
      let persona = meta.persona, cargo = '';
      if (persona == '__nueva') { if (!meta.pnom) return err('Escribe el nombre de la persona.'); persona = meta.pnom; cargo = meta.pcar }
      else if (!persona) return err('Elige la voz (persona) del video.');
      else persona = nombre(persona);
      if (!meta.tema) return err('Elige el tema principal.');
      const max = Math.max(0, ...db.fragmentos.map(f => +(f.id.match(/\d+/) || [0])[0]));
      fila = { hoja: 'Fragmentos', id: 'F' + String(max + 1).padStart(3, '0'), titulo: meta.titulo, persona, cargo,
        tema: db.temas[meta.tema].nombre, otros_temas: [...marcados.temas].filter(t => t != meta.tema).map(t => db.temas[t].nombre).join('; '),
        conceptos: [...marcados.conceptos].map(c => c.replace(/_/g, ' ')).join(', '), video: meta.url, descripcion: meta.descripcion,
        duracion: meta.duracion || '', dialoga: [...marcados.dialoga].join(', ') };
    }
    msg.className = 'msg'; msg.textContent = 'Guardando…';
    root.querySelectorAll('button').forEach(b => b.disabled = true);
    api({ accion: 'agregar', clave: k, fila }).then(() => {
      try { sessionStorage.setItem('arqa-clave', k) } catch (e) { }
      msg.className = 'msg ok'; msg.textContent = 'Guardado en la planilla. Recargando el archivo…';
      setTimeout(() => location.reload(), 1200);
    }).catch(e => { root.querySelectorAll('button').forEach(b => b.disabled = false); err(e.message) });
  }

  let tdeb;
  document.addEventListener('click', e => {
    if (!root || !root.contains(e.target)) return;
    const b = e.target.closest('[data-a],[data-modo]'); if (!b) return;
    if (b.dataset.modo) { leerForm(); modo = b.dataset.modo; pintar(); recalcular(true); return }
    const a = b.dataset.a;
    if (a == 'cerrar') cerrar(); if (a == 'analizar') analizar(); if (a == 'guardar') guardar();
    if (a == 'limpiar') reiniciar(); if (a == 'sumar') sumar(b.dataset.g);
  });
  document.addEventListener('change', e => {
    if (!root || !root.contains(e.target)) return;
    const c = e.target.closest('input[data-g]'); if (c) { c.checked ? marcados[c.dataset.g].add(c.value) : marcados[c.dataset.g].delete(c.value); return }
    if (e.target.id == 'ed-p') { root.querySelector('#ed-pn').classList.toggle('hid', e.target.value != '__nueva') }
  });
  document.addEventListener('input', e => {
    if (!root || !root.contains(e.target)) return;
    if (['ed-ti', 'ed-desc', 'ed-kw'].includes(e.target.id)) { clearTimeout(tdeb); tdeb = setTimeout(() => recalcular(false), 500) }
  });
  document.addEventListener('keydown', e => {
    if (!root || !root.contains(e.target)) return;
    if (e.key == 'Enter' && e.target.id == 'ed-url') { e.preventDefault(); analizar() }
    if (e.key == 'Enter' && e.target.dataset.buscar) { e.preventDefault(); sumar(e.target.dataset.buscar) }
    if (e.key == 'Escape') cerrar();
  });

  window.ARQA_EDITOR = { abrir, sugerir, tipoDe };
})();
