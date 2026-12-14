/*
 * CONFIGURACIÓN:
 * Pegue aquí la URL de implementación de Google Apps Script (termina en /exec).
 * Por seguridad, no coloque aquí contraseñas ni claves privadas.
 */
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzOlWaMkjvfbSTkFEykndJOxWRudQOwv-HgUDWmeJ4ut-wWOQ7Vjuzxfuepf8Qkdzgx/exec";

const form = document.getElementById("vehicleForm");
const mensaje = document.getElementById("mensaje");
const submitBtn = document.getElementById("submitBtn");
const excelBtn = document.getElementById("excelBtn");
const clearBtn = document.getElementById("clearBtn");
const localCount = document.getElementById("localCount");
const STORAGE_KEY = "registrosVehiculos_v2";
const MAX_FILE_SIZE = 2 * 1024 * 1024;

function getRecords() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function updateCount() {
  localCount.textContent = "Registros guardados en este navegador: " + getRecords().length;
}
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("No se pudo leer " + file.name));
    reader.readAsDataURL(file);
  });
}
async function preparePayload() {
  const data = new FormData(form);
  const payload = {
    fecha: new Date().toISOString(),
    nombre: data.get("nombre").trim(),
    cedula: data.get("cedula").trim(),
    telefono: data.get("telefono").trim(),
    matricula: data.get("matricula").trim(),
    placa: data.get("placa").trim(),
    marca: data.get("marca").trim(),
    modelo: data.get("modelo").trim(),
    anio: data.get("anio"),
    color: data.get("color").trim(),
    observaciones: data.get("observaciones").trim(),
    fotos: {}
  };
  for (const name of ["fotoCedula","fotoMatricula","fotoSeguro","fotoFrontal","fotoTrasera","fotoLateral"]) {
    const file = data.get(name);
    if (!file || !file.size) continue;
    if (file.size > MAX_FILE_SIZE) throw new Error("El archivo " + file.name + " supera 2 MB.");
    if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Formato no permitido: " + file.name);
    payload.fotos[name] = {name:file.name,mimeType:file.type,data:await fileToBase64(file)};
  }
  return payload;
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.endsWith("/exec")) {
    mensaje.textContent = "Falta conectar Google Sheets: configure la URL de Apps Script en script.js.";
    mensaje.style.color = "#b45309";
    return;
  }
  submitBtn.disabled = true;
  submitBtn.textContent = "Enviando…";
  mensaje.textContent = "Preparando documentos…";
  mensaje.style.color = "#475569";
  try {
    const payload = await preparePayload();
    // Apps Script no permite una respuesta CORS legible desde GitHub Pages.
    // no-cors envía el registro, pero el navegador no puede verificar el resultado.
    await fetch(GOOGLE_SCRIPT_URL, {
      method:"POST",
      mode:"no-cors",
      headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify(payload)
    });
    const records = getRecords();
    records.push({...payload,fotos:Object.keys(payload.fotos)});
    localStorage.setItem(STORAGE_KEY,JSON.stringify(records));
    form.reset();
    mensaje.textContent = "Solicitud enviada. Por seguridad del navegador no podemos confirmar la recepción; revise Google Sheets antes de reenviar.";
    mensaje.style.color = "#a16207";
    updateCount();
  } catch (error) {
    mensaje.textContent = "No se pudo enviar la solicitud: " + error.message;
    mensaje.style.color = "#b91c1c";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Enviar registro";
  }
});
excelBtn.addEventListener("click", () => {
  const records = getRecords();
  if (!records.length) { alert("No hay registros locales para exportar."); return; }
  if (typeof XLSX === "undefined") { alert("No se pudo cargar el módulo de Excel. Revise su conexión."); return; }
  const rows = records.map(r => ({
    Fecha:r.fecha,Nombre:r.nombre,Cedula:r.cedula,Telefono:r.telefono,
    Matricula:r.matricula,Placa:r.placa,Marca:r.marca,Modelo:r.modelo,
    Anio:r.anio,Color:r.color,Observaciones:r.observaciones,
    FotosAdjuntas:(r.fotos || []).join(", ")
  }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(rows),"Vehiculos");
  XLSX.writeFile(book,"Registro_Vehiculos.xlsx");
});
clearBtn.addEventListener("click", () => {
  if (!confirm("¿Borrar los registros locales de este navegador? Esto no elimina los datos de Google Sheets.")) return;
  localStorage.removeItem(STORAGE_KEY);
  updateCount();
});
updateCount();
