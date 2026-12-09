/**
 * ARQ.A — panel de contenidos (Google Apps Script)
 * Guarda en esta planilla los enlaces y videos nuevos que se agregan desde el botón editor del sitio,
 * y se los entrega al sitio cuando alguien lo abre.
 *
 * Instalación: ver INSTALAR.md. Resumen:
 *   1. Pega este código en Extensiones › Apps Script de la planilla.
 *   2. Ejecuta la función `configurar` una vez (crea las hojas y te pide la clave de edición en el registro).
 *   3. Implementar › Nueva implementación › Aplicación web · Ejecutar como: yo · Acceso: cualquier persona.
 *   4. Copia la URL que termina en /exec y pégala en config.js del sitio (API).
 */

const CLAVE_INICIAL = 'CAMBIA-ESTA-CLAVE';   // escribe aquí tu clave ANTES de ejecutar `configurar`

const HOJAS = {
  Enlaces: ['titulo', 'tipo', 'url', 'personas', 'fragmentos', 'conceptos', 'nota', 'fecha'],
  Fragmentos: ['id', 'titulo', 'persona', 'cargo', 'tema', 'otros_temas', 'conceptos', 'video', 'descripcion', 'duracion', 'dialoga', 'fecha']
};
const ENCABEZADOS = {
  Enlaces: ['Título', 'Tipo', 'URL', 'Personas (todas sus entrevistas)', 'Fragmentos (F###, separados por coma)', 'Conceptos', 'Nota', 'Fecha'],
  Fragmentos: ['ID (F###)', 'Título', 'Persona', 'Cargo (si es persona nueva)', 'Tema principal', 'Otros temas (separados por ;)', 'Conceptos', 'Video (Vimeo/YouTube)', 'Descripción / transcripción', 'Duración (s)', 'Dialoga con (F###)', 'Fecha']
};
const TIPOS = ['Sitio web', 'Paper', 'Estudio', 'Documento', 'Libro', 'Video', 'Prensa', 'Otro'];
const PERSONAS = ["Ana Sugranyes", "Cazú Zegers", "Fernando Pérez Oyarzún", "Isabel García Pérez de Arce", "Lake Sagaris", "Luis Darmendrail", "Nicolás Méndez", "Olga Segovia", "Paula Velasco", "Pía Montealegre", "Pola Mora", "Soledad Larraín", "Verónica Arcos", "Soledad Zárate"];
const TEMAS = ["Pioneras", "Archivo, historia y memoria", "Formarse como arquitecta", "Ejercer: obra, encargos y concursos", "Autoría y trabajo colectivo", "Visibilizar: medios, premios y referentes", "Cuidados y vida cotidiana", "Moverse por la ciudad", "Violencias y seguridad", "Disidencias e interseccionalidad", "Habitar: vivienda, barrio y hábitat popular", "Urbanismo feminista y derecho a la ciudad"];
const CONCEPTOS = ["cuidados", "division sexual trabajo", "ciudad cuidado", "proximidad", "viajes cuidado", "interseccionalidad", "derecho ciudad", "urbanismo feminista", "violencia genero", "violencia vial", "acoso", "masculinidades", "toque de queda", "habitat popular", "asentamiento popular", "tenencia segura", "participacion", "sociedad civil", "barrio", "urbanismo tactico", "disidencias", "autoexclusion", "mercantilizacion", "vivienda heteronormada", "pioneras", "reconstruccion", "invisibilizacion", "procedencia", "restitucion", "fuentes", "autoria compartida", "socias silentes", "obra proceso", "referentes", "sindrome impostora", "cultura sacrificio", "concursos", "talleres terror", "maternidad carrera", "obra y maestros", "paridad", "profesionalizacion", "feminizacion", "territorio paisaje", "fabricacion digital", "revuelta feminista", "comunidad", "patrimonio afectivo", "colectivo", "fondo archivo", "editorial"];
const SEMILLA_ENLACES = [
  ['La situación del derecho a la vivienda para personas LGBT+ en Chile (SciELO, 2023)', 'Paper', 'https://www.scielo.cl/scielo.php?script=sci_arttext&pid=S0717-50512023000200157', '', 'F043', '', '', ''],
  ['Eli Andrade y Miguel Lawner: «La vivienda no es un sueño, es un derecho» (BioBioChileTV, 2022)', 'Prensa', 'https://www.biobiochile.cl/biobiotv/cultura/entrevistas/2022/10/01/eli-andrade-y-miguel-lawner-la-vivienda-no-es-un-sueno-es-un-derecho.shtml', '', 'F003', '', '', '']
];

/* ---------- instalación ---------- */
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HOJAS).forEach(nombre => {
    let h = ss.getSheetByName(nombre);
    if (!h) h = ss.insertSheet(nombre);
    if (h.getLastRow() === 0) {
      h.getRange(1, 1, 1, ENCABEZADOS[nombre].length).setValues([ENCABEZADOS[nombre]]).setFontWeight('bold').setBackground('#15161a').setFontColor('#eceae4');
      h.setFrozenRows(1);
    }
  });
  const e = ss.getSheetByName('Enlaces'), f = ss.getSheetByName('Fragmentos');
  const lista = (vals) => SpreadsheetApp.newDataValidation().requireValueInList(vals, true).setAllowInvalid(true).build();
  e.getRange('B2:B').setDataValidation(lista(TIPOS));
  e.getRange('D2:D').setDataValidation(lista(PERSONAS));
  e.getRange('F2:F').setDataValidation(lista(CONCEPTOS.slice(0, 500)));
  f.getRange('C2:C').setDataValidation(lista(PERSONAS));
  f.getRange('E2:E').setDataValidation(lista(TEMAS));
  f.getRange('F2:F').setDataValidation(lista(TEMAS));
  f.getRange('G2:G').setDataValidation(lista(CONCEPTOS.slice(0, 500)));
  if (e.getLastRow() === 1) e.getRange(2, 1, SEMILLA_ENLACES.length, 8).setValues(SEMILLA_ENLACES.map(r => { r[7] = new Date(); return r }));
  const hoja1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (hoja1 && hoja1.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(hoja1);
  if (CLAVE_INICIAL && CLAVE_INICIAL !== 'CAMBIA-ESTA-CLAVE') PropertiesService.getScriptProperties().setProperty('CLAVE', CLAVE_INICIAL);
  Logger.log(PropertiesService.getScriptProperties().getProperty('CLAVE') ? 'Listo: hojas creadas y clave guardada.' : 'Hojas creadas. FALTA LA CLAVE: escríbela en CLAVE_INICIAL y vuelve a ejecutar configurar.');
}

/* ---------- lectura pública: el sitio pide los datos ---------- */
function doGet(e) {
  const accion = (e && e.parameter && e.parameter.accion) || 'datos';
  if (accion !== 'datos') return json({ ok: false, error: 'acción desconocida' });
  const cache = CacheService.getScriptCache(), c = cache.get('datos');
  if (c) return ContentService.createTextOutput(c).setMimeType(ContentService.MimeType.JSON);
  const out = JSON.stringify({ ok: true, enlaces: leer('Enlaces'), fragmentos: leer('Fragmentos') });
  if (out.length < 90000) cache.put('datos', out, 60);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}
function leer(nombre) {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!h || h.getLastRow() < 2) return [];
  const campos = HOJAS[nombre];
  return h.getRange(2, 1, h.getLastRow() - 1, campos.length).getValues()
    .filter(r => r.some(v => v !== '' && v !== null))
    .map(r => { const o = {}; campos.forEach((k, i) => { if (k !== 'fecha') o[k] = r[i] instanceof Date ? r[i].toISOString() : String(r[i]).trim() }); return o });
}

/* ---------- escritura con clave: el botón editor ---------- */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents) } catch (err) { return json({ ok: false, error: 'Datos ilegibles' }) }
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!clave) return json({ ok: false, error: 'La planilla no tiene clave configurada' });
  if (String(d.clave || '') !== clave) { Utilities.sleep(1200); return json({ ok: false, error: 'Clave incorrecta' }) }
  if (d.accion === 'meta') return json(leerMeta(String(d.url || '')));
  if (d.accion === 'agregar') return json(agregar(d.fila || {}));
  return json({ ok: false, error: 'acción desconocida' });
}
function agregar(fila) {
  const nombre = fila.hoja === 'Fragmentos' ? 'Fragmentos' : 'Enlaces';
  const url = nombre === 'Enlaces' ? fila.url : fila.video;
  if (!/^https?:\/\/\S+$/i.test(String(url || ''))) return { ok: false, error: 'Enlace no válido' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
    const limpio = v => { v = String(v == null ? '' : v).slice(0, 5000); return /^[=+\-@]/.test(v) ? "'" + v : v };
    h.appendRow(HOJAS[nombre].map(k => k === 'fecha' ? new Date() : limpio(fila[k])));
    CacheService.getScriptCache().remove('datos');
  } finally { lock.releaseLock() }
  return { ok: true };
}

/* lee título, descripción y duración de un enlace */
function leerMeta(url) {
  if (!/^https?:\/\/\S+$/i.test(url)) return { ok: false, error: 'Enlace no válido' };
  const pedir = u => UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (ARQ.A)' } });
  try {
    if (/vimeo\.com/i.test(url)) {
      const r = pedir('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(url));
      if (r.getResponseCode() === 200) { const j = JSON.parse(r.getContentText()); return { ok: true, titulo: j.title || '', descripcion: j.description || '', duracion: j.duration || '', autor: j.author_name || '', sitio: 'Vimeo' } }
    }
    if (/youtu\.?be/i.test(url)) {
      const r = pedir('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url));
      if (r.getResponseCode() === 200) { const j = JSON.parse(r.getContentText()); return { ok: true, titulo: j.title || '', descripcion: '', autor: j.author_name || '', sitio: 'YouTube' } }
    }
    const r = pedir(url), tipo = String(r.getHeaders()['Content-Type'] || r.getHeaders()['content-type'] || '');
    if (/pdf/i.test(tipo)) return { ok: true, titulo: decodeURIComponent(url.split('/').pop().split('?')[0]).replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '), descripcion: '' };
    const html = r.getContentText().slice(0, 300000);
    const m = re => { const x = html.match(re); return x ? x[1] : '' };
    const des = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    const meta = p => m(new RegExp('<meta[^>]+(?:property|name)=["\']' + p + '["\'][^>]+content=["\']([^"\']*)', 'i')) || m(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' + p + '["\']', 'i'));
    return { ok: true, titulo: des(meta('og:title') || meta('citation_title') || m(/<title[^>]*>([^<]*)/i)), descripcion: des(meta('og:description') || meta('description')).slice(0, 600),
      autor: des(meta('citation_author') || meta('author')), sitio: des(meta('og:site_name')) };
  } catch (err) { return { ok: false, error: 'No se pudo leer la página' } }
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
