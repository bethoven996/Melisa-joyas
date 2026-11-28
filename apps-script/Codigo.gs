/**
 * ═══════════════════════════════════════════════════════════════════════
 * Conexión planilla ⇄ tienda
 * ═══════════════════════════════════════════════════════════════════════
 * Se pega en la planilla: Extensiones → Apps Script → reemplazar todo por este código.
 * Configuración (Configuración del proyecto → Propiedades del script):
 *    API_URL  = https://TU-SITIO.netlify.app/api/planilla
 *    SECRETO  = el mismo valor que PLANILLA_SECRETO en Netlify
 * Después: menú "Tienda" → "Instalar conexión" (una sola vez) y publicarlo como app web
 * (ver README, sección "Conectar la planilla").
 *
 * Qué hace:
 *  - Cada vez que ella edita una fila, manda esa fila a la web (precio, stock, producto nuevo...).
 *  - Si cambia el margen o borra filas, manda la hoja entera.
 *  - Cuando hay una venta en el panel, la web le pide que escriba el nuevo stock (doPost).
 */

// Pestañas que son de productos (tienen que coincidir con lib/mapeo-planilla.mjs)
var HOJAS = ['AROS PLATA', 'PULSERAS', 'ANILLOS ACERO', 'CADENITAS', 'GARGANTILLAS', 'DIJES'];

// ───────────────────────── Menú ─────────────────────────
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Tienda')
    .addItem('Sincronizar todo con la web', 'sincronizarTodoConAviso')
    .addSeparator()
    .addItem('Instalar conexión (una sola vez)', 'instalar')
    .addToUi();
}

function instalar() {
  var ui = SpreadsheetApp.getUi();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('API_URL') || !props.getProperty('SECRETO')) {
    ui.alert('Falta configurar API_URL y SECRETO en Configuración del proyecto → Propiedades del script.');
    return;
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  var ss = SpreadsheetApp.getActive();
  ScriptApp.newTrigger('alEditar').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('alCambiar').forSpreadsheet(ss).onChange().create();
  var r = sincronizarTodo();
  ui.alert('Conexión instalada.\n\nPrimera sincronización: ' + (r.ok ? 'OK' : 'ERROR — ' + r.error));
}

function sincronizarTodoConAviso() {
  var r = sincronizarTodo();
  SpreadsheetApp.getActive().toast(r.ok ? 'Web actualizada' : 'Error: ' + r.error, 'Tienda', 5);
}

// ───────────────────────── Planilla → web ─────────────────────────
function alEditar(e) {
  var hoja = e.range.getSheet();
  var nombre = nombreHoja(hoja);
  if (HOJAS.indexOf(nombre) < 0) return;

  var tabla = leerTabla(hoja);
  if (!tabla) return;

  var desde = e.range.getRow();
  var hasta = e.range.getLastRow();
  var tocaMargen = tabla.margenCol >= 0 && desde <= 2 && hasta >= 2 &&
    e.range.getColumn() <= tabla.margenCol + 1 && e.range.getLastColumn() >= tabla.margenCol + 1;

  // Cambió el margen o los encabezados: todos los precios cambian → hoja entera
  if (tocaMargen || desde === 1) {
    enviar({ hojas: [paqueteHoja(nombre, tabla, 2, tabla.datos.length)] });
    return;
  }
  enviar({ hojas: [paqueteHoja(nombre, tabla, desde, hasta)] });
}

function alCambiar(e) {
  // Borrar filas no dispara onEdit: se manda todo y la web oculta lo que ya no está
  if (e && e.changeType === 'REMOVE_ROW') sincronizarTodo();
}

function sincronizarTodo() {
  var ss = SpreadsheetApp.getActive();
  var hojas = [];
  HOJAS.forEach(function (n) {
    var hoja = buscarHoja(ss, n);
    if (!hoja) return;
    var tabla = leerTabla(hoja);
    if (tabla) hojas.push(paqueteHoja(n, tabla, 2, tabla.datos.length));
  });
  return enviar({ hojas: hojas, completa: true });
}

// ───────────────────────── Web → planilla (stock) ─────────────────────────
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'JSON inválido' });
  }
  if (!body.secreto || body.secreto !== PropertiesService.getScriptProperties().getProperty('SECRETO')) {
    return json({ ok: false, error: 'No autorizado' });
  }

  if (body.accion === 'sincronizar') return json(sincronizarTodo());
  if (body.accion !== 'stock') return json({ ok: false, error: 'Acción desconocida' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var pedidos = {};
    (body.items || []).forEach(function (i) { pedidos[String(i.codigo).trim()] = i.stock; });

    var actualizados = [];
    var ss = SpreadsheetApp.getActive();
    HOJAS.forEach(function (n) {
      var hoja = buscarHoja(ss, n);
      if (!hoja) return;
      var tabla = leerTabla(hoja);
      if (!tabla || tabla.col.stock < 0) return;
      for (var f = 1; f < tabla.datos.length; f++) {
        var codigo = String(tabla.datos[f][tabla.col.codigo]).trim();
        if (codigo && Object.prototype.hasOwnProperty.call(pedidos, codigo)) {
          var stock = pedidos[codigo];
          hoja.getRange(f + 1, tabla.col.stock + 1).setValue(stock === null ? '' : stock);
          actualizados.push(codigo);
        }
      }
    });
    SpreadsheetApp.flush();
    return json({ ok: true, actualizados: actualizados });
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────── Ayudantes ─────────────────────────
function nombreHoja(hoja) {
  return String(hoja.getName()).trim().toUpperCase();
}

function buscarHoja(ss, nombre) {
  var hojas = ss.getSheets();
  for (var i = 0; i < hojas.length; i++) {
    if (nombreHoja(hojas[i]) === nombre) return hojas[i];
  }
  return null;
}

function normalizar(h) {
  return String(h || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .trim().toLowerCase().replace(/\s+/g, '_');
}

/** Lee la hoja: encabezados normalizados, posición de cada columna y el margen (celda debajo de "Margen..."). */
function leerTabla(hoja) {
  var datos = hoja.getDataRange().getValues();
  if (datos.length < 1) return null;
  var enc = datos[0].map(normalizar);
  var col = {
    codigo: enc.indexOf('codigo'),
    stock: enc.indexOf('stock')
  };
  if (col.codigo < 0) return null;

  var margenCol = -1;
  for (var i = 0; i < enc.length; i++) {
    if (enc[i].indexOf('margen') === 0) { margenCol = i; break; }
  }
  var margen = margenCol >= 0 && datos.length > 1 ? Number(datos[1][margenCol]) : NaN;

  return { enc: enc, datos: datos, col: col, margenCol: margenCol, margen: isNaN(margen) ? 1 : margen };
}

/** Filas [desde..hasta] (números de fila de la planilla) como objetos {codigo, descripcion, ...}. */
function paqueteHoja(nombre, tabla, desde, hasta) {
  var filas = [];
  for (var f = Math.max(desde, 2); f <= Math.min(hasta, tabla.datos.length); f++) {
    var fila = tabla.datos[f - 1];
    if (!String(fila[tabla.col.codigo]).trim()) continue;
    var o = {};
    tabla.enc.forEach(function (h, i) {
      if (h && i !== tabla.margenCol) o[h] = fila[i];
    });
    filas.push(o);
  }
  return { hoja: nombre, margen: tabla.margen, filas: filas };
}

function enviar(payload) {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('API_URL');
  if (!url) return { ok: false, error: 'Falta API_URL' };
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-tienda-secreto': props.getProperty('SECRETO') },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var codigo = res.getResponseCode();
  if (codigo !== 200) {
    var error = 'La web respondió ' + codigo + ': ' + res.getContentText().slice(0, 200);
    console.error(error);
    try { SpreadsheetApp.getActive().toast(error, 'Tienda: no se pudo actualizar', 8); } catch (err) {}
    return { ok: false, error: error };
  }
  return { ok: true, resultado: JSON.parse(res.getContentText()).resultado };
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
