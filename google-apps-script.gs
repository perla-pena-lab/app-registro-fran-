/*
 * CONEXION AUTOMATICA: FORMULARIO VEHICULAR -> GOOGLE SHEETS + DRIVE
 * Publicar como Aplicación web: ejecutar como propietario y acceso "Cualquier persona".
 * La primera solicitud crea la hoja y la carpeta automáticamente.
 */

const CONFIG = {
  spreadsheetName: "Registro de vehículos - Respuestas",
  sheetName: "Registros",
  folderName: "Registro de vehículos - Fotografías",
  properties: { spreadsheetId: "VEHICLE_SHEET_ID", folderId: "VEHICLE_FOLDER_ID" },
  headers: [
    "Fecha", "Nombre", "Cédula", "Teléfono", "Matrícula", "Placa",
    "Marca", "Modelo", "Año", "Color", "Observaciones",
    "Foto cédula", "Foto matrícula", "Foto seguro",
    "Foto frontal", "Foto trasera", "Foto lateral"
  ]
};

function doGet() {
  return json_({ ok: true, service: "Registro de vehículos", message: "Conexión activa. Envíe el formulario desde la página." });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    if (!e || !e.postData || !e.postData.contents) throw new Error("No se recibieron datos.");
    const payload = JSON.parse(e.postData.contents);
    const resources = getOrCreateResources_();
    const folder = DriveApp.getFolderById(resources.folderId);
    const links = {};

    Object.keys(payload.fotos || {}).forEach(function(key) {
      const photo = payload.fotos[key];
      if (!photo || !photo.data) return;
      const bytes = Utilities.base64Decode(photo.data);
      const mime = photo.mimeType || "image/jpeg";
      if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error("Formato de imagen no permitido.");
      if (bytes.length > 2 * 1024 * 1024) throw new Error("Cada fotografía debe pesar 2 MB o menos.");
      const filename = String(photo.name || key).replace(/[\\/:*?"<>|]/g, "_");
      const file = folder.createFile(Utilities.newBlob(bytes, mime, Date.now() + "_" + filename));
      links[key] = file.getUrl();
    });

    const sheet = SpreadsheetApp.openById(resources.spreadsheetId).getSheetByName(CONFIG.sheetName);
    sheet.appendRow([
      new Date(payload.fecha || Date.now()),
      payload.nombre || "", payload.cedula || "", payload.telefono || "",
      payload.matricula || "", payload.placa || "", payload.marca || "",
      payload.modelo || "", payload.anio || "", payload.color || "",
      payload.observaciones || "", links.fotoCedula || "",
      links.fotoMatricula || "", links.fotoSeguro || "",
      links.fotoFrontal || "", links.fotoTrasera || "", links.fotoLateral || ""
    ]);
    return json_({ ok: true, message: "Registro guardado", row: sheet.getLastRow() });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function getOrCreateResources_() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty(CONFIG.properties.spreadsheetId);
  let folderId = props.getProperty(CONFIG.properties.folderId);

  if (!spreadsheetId) {
    const ss = SpreadsheetApp.create(CONFIG.spreadsheetName);
    spreadsheetId = ss.getId();
    const sheet = ss.getSheets()[0];
    sheet.setName(CONFIG.sheetName);
    sheet.getRange(1, 1, 1, CONFIG.headers.length).setValues([CONFIG.headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, CONFIG.headers.length).setFontWeight("bold");
    props.setProperty(CONFIG.properties.spreadsheetId, spreadsheetId);
  }

  if (!folderId) {
    const folder = DriveApp.createFolder(CONFIG.folderName);
    folderId = folder.getId();
    props.setProperty(CONFIG.properties.folderId, folderId);
  }
  return { spreadsheetId: spreadsheetId, folderId: folderId };
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

/* Ejecute esta función desde el editor una vez para ver los enlaces creados. */
function verEnlacesPrivados() {
  const r = getOrCreateResources_();
  Logger.log("GOOGLE SHEETS: " + SpreadsheetApp.openById(r.spreadsheetId).getUrl());
  Logger.log("GOOGLE DRIVE: " + DriveApp.getFolderById(r.folderId).getUrl());
}
