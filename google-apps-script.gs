/*
 * BACKEND PARA GOOGLE SHEETS + GOOGLE DRIVE
 * 1. Abra una hoja nueva en Google Sheets.
 * 2. Extensiones > Apps Script.
 * 3. Pegue este código y guarde.
 * 4. Ejecute setup() una sola vez y autorice los permisos.
 * 5. En el registro de ejecución aparecerán los enlaces privados de la hoja y carpeta.
 * 6. Implementar > Nueva implementación > Aplicación web.
 *    Ejecutar como: Yo. Quién tiene acceso: Cualquier persona.
 * 7. Copie la URL terminada en /exec y colóquela en script.js en GOOGLE_SCRIPT_URL.
 *
 * La hoja y la carpeta se crean en el Drive de quien ejecuta setup().
 * Mantenga privados la hoja y la carpeta. No comparta datos personales públicamente.
 */

function setup() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty("SPREADSHEET_ID");
  let folderId = props.getProperty("UPLOAD_FOLDER_ID");

  if (!spreadsheetId) {
    const ss = SpreadsheetApp.create("Registro de vehículos - Respuestas");
    spreadsheetId = ss.getId();
    props.setProperty("SPREADSHEET_ID", spreadsheetId);
    const sheet = ss.getSheets()[0];
    sheet.setName("Registros");
    sheet.appendRow([
      "Fecha", "Nombre", "Cédula", "Teléfono", "Matrícula", "Placa",
      "Marca", "Modelo", "Año", "Color", "Observaciones",
      "Foto cédula", "Foto matrícula", "Foto seguro",
      "Foto frontal", "Foto trasera", "Foto lateral"
    ]);
    sheet.setFrozenRows(1);
  }

  if (!folderId) {
    const folder = DriveApp.createFolder("Registro de vehículos - Fotografías");
    folderId = folder.getId();
    props.setProperty("UPLOAD_FOLDER_ID", folderId);
  }

  Logger.log("HOJA PRIVADA: " + SpreadsheetApp.openById(spreadsheetId).getUrl());
  Logger.log("CARPETA PRIVADA: " + DriveApp.getFolderById(folderId).getUrl());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const payload = JSON.parse(e.postData.contents || "{}");
    const props = PropertiesService.getScriptProperties();
    const spreadsheetId = props.getProperty("SPREADSHEET_ID");
    const folderId = props.getProperty("UPLOAD_FOLDER_ID");
    if (!spreadsheetId || !folderId) {
      throw new Error("Primero debe ejecutar setup() desde el editor de Apps Script.");
    }

    const folder = DriveApp.getFolderById(folderId);
    const photoLinks = {};
    const photos = payload.fotos || {};
    Object.keys(photos).forEach(function(key) {
      const photo = photos[key];
      if (!photo || !photo.data) return;
      const bytes = Utilities.base64Decode(photo.data);
      const safeName = String(photo.name || key).replace(/[\\/:*?"<>|]/g, "_");
      const blob = Utilities.newBlob(bytes, photo.mimeType || "image/jpeg", new Date().getTime() + "_" + safeName);
      const file = folder.createFile(blob);
      photoLinks[key] = file.getUrl();
    });

    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName("Registros");
    sheet.appendRow([
      new Date(payload.fecha || new Date()),
      payload.nombre || "", payload.cedula || "", payload.telefono || "",
      payload.matricula || "", payload.placa || "", payload.marca || "",
      payload.modelo || "", payload.anio || "", payload.color || "",
      payload.observaciones || "", photoLinks.fotoCedula || "",
      photoLinks.fotoMatricula || "", photoLinks.fotoSeguro || "",
      photoLinks.fotoFrontal || "", photoLinks.fotoTrasera || "",
      photoLinks.fotoLateral || ""
    ]);
    return ContentService.createTextOutput(JSON.stringify({ok:true}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    console.error(error);
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(error)}))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}