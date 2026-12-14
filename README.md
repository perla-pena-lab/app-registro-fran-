<script src="https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js"></script>
<link rel="stylesheet" href="style.css">
<div class="container">
  <h1>Registro de Vehículos</h1>
  <p class="subtitle">Formulario de inscripción y actualización de datos</p>

  <form id="vehicleForm">
    <h3>Datos del propietario</h3>

    <label>Nombre completo</label>
    <input name="nombre" required placeholder="Nombre y apellidos">

    <label>Cédula</label>
    <input name="cedula" required placeholder="000-0000000-0">

    <label>Teléfono</label>
    <input name="telefono" required placeholder="809-000-0000">

    <h3>Datos del vehículo</h3>

    <label>Matrícula</label>
    <input name="matricula" required>

    <label>Placa</label>
    <input name="placa" required>

    <label>Marca</label>
    <input name="marca" required>

    <label>Modelo</label>
    <input name="modelo" required>

    <label>Año</label>
    <input name="anio" type="number" min="1900" max="2100" required>

    <label>Color</label>
    <input name="color" required>

    <h3>Documentos y fotografías</h3>

    <label>Fotografía de la cédula</label>
    <input type="file" name="fotoCedula" accept="image/*" required>

    <label>Fotografía de la matrícula</label>
    <input type="file" name="fotoMatricula" accept="image/*" required>

    <label>Fotografía del seguro</label>
    <input type="file" name="fotoSeguro" accept="image/*" required>

    <label>Fotografía frontal del vehículo</label>
    <input type="file" name="fotoFrontal" accept="image/*" required>

    <label>Fotografía trasera del vehículo</label>
    <input type="file" name="fotoTrasera" accept="image/*" required>

    <label>Fotografía lateral</label>
    <input type="file" name="fotoLateral" accept="image/*">

    <label>Observaciones</label>
    <textarea name="observaciones" placeholder="Escriba alguna observación"></textarea>

    <button type="submit">Registrar vehículo</button>
  </form>

  <div id="mensaje"></div>

  <h3>Registros guardados</h3>
  <button type="button" id="excelBtn">Exportar a Excel</button>
  <div id="listaRegistros"></div>
  <script src="https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js"></script>
<script src="script.js"></script>
</div>


 {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 25px 12px;
  background: #edf2f7;
  font-family: Arial, sans-serif;
  color: #243247;
}

.container {
  max-width: 650px;
  margin: auto;
  padding: 25px;
  background: white;
  border-radius: 14px;
  box-shadow: 0 4px 18px #00000015;
}

h1 {
  text-align: center;
  color: #075985;
  margin-bottom: 8px;
}

.subtitle {
  text-align: center;
  color: #64748b;
  margin-bottom: 25px;
}

h3 {
  margin-top: 25px;
  padding-bottom: 10px;
  border-bottom: 2px solid #e2e8f0;
  color: #075985;
}

label {
  display: block;
  margin: 15px 0 7px;
  font-weight: bold;
  font-size: 14px;
}

input, textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  font-size: 14px;
  background: white;
}

input:focus, textarea:focus {
  outline: 2px solid #38bdf8;
  border-color: #0284c7;
}

textarea {
  min-height: 85px;
  resize: vertical;
}

button {
  width: 100%;
  padding: 14px;
  margin-top: 20px;
  background: #075985;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
}

button:hover {
  background: #0369a1;
}

#excelBtn {
  background: #15803d;
}

#mensaje {
  margin-top: 15px;
  font-weight: bold;
  text-align: center;
}

.registro {
  margin-top: 12px;
  padding: 12px;
  background: #f1f5f9;
  border-radius: 8px;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.registro button {
  background: #b91c1c;
  padding: 9px;
  font-size: 13px;
  margin-top: 10px;
}

@media (max-width: 480px) {
  .container {
    padding: 17px;
  }
}

const form = document.getElementById("vehicleForm");
const mensaje = document.getElementById("mensaje");
const lista = document.getElementById("listaRegistros");

let registros = JSON.parse(
  localStorage.getItem("registrosVehiculos") || "[]"
);

function guardar() {
  localStorage.setItem(
    "registrosVehiculos",
    JSON.stringify(registros)
  );
}

function mostrarRegistros() {
  lista.innerHTML = "";

  registros.forEach((r, index) => {
    const div = document.createElement("div");
    div.className = "registro";

    const texto = document.createElement("div");
    texto.textContent =
      `Registro ${r.numero} | ${r.nombre} | Cédula: ${r.cedula} | ` +
      `Matrícula: ${r.matricula} | Placa: ${r.placa}`;

    const eliminar = document.createElement("button");
    eliminar.textContent = "Eliminar registro";

    eliminar.onclick = () => {
      if (confirm("¿Desea eliminar este registro?")) {
        registros.splice(index, 1);
        guardar();
        mostrarRegistros();
      }
    };

    div.appendChild(texto);
    div.appendChild(eliminar);
    lista.appendChild(div);
  });
}

form.addEventListener("submit", function(e) {
  e.preventDefault();

  const datos = new FormData(form);
  const registro = {
    numero: Date.now(),
    fecha: new Date().toLocaleString(),
    nombre: datos.get("nombre"),
    cedula: datos.get("cedula"),
    telefono: datos.get("telefono"),
    matricula: datos.get("matricula"),
    placa: datos.get("placa"),
    marca: datos.get("marca"),
    modelo: datos.get("modelo"),
    anio: datos.get("anio"),
    color: datos.get("color"),
    observaciones: datos.get("observaciones"),
    fotos: {}
  };

  const archivos = [
    "fotoCedula",
    "fotoMatricula",
    "fotoSeguro",
    "fotoFrontal",
    "fotoTrasera",
    "fotoLateral"
  ];

  let pendientes = archivos.filter(
    nombre => datos.get(nombre)?.size > 0
  );

  function finalizar() {
    registros.push(registro);
    guardar();
    mostrarRegistros();
    form.reset();

    mensaje.textContent = "¡Vehículo registrado correctamente!";
    mensaje.style.color = "green";
  }

  if (pendientes.length === 0) {
    finalizar();
    return;
  }

  let completados = 0;

  pendientes.forEach(nombre => {
    const archivo = datos.get(nombre);
    const lector = new FileReader();

    lector.onload = function() {
      registro.fotos[nombre] = lector.result;
      completados++;

      if (completados === pendientes.length) {
        finalizar();
      }
    };

    lector.onerror = function() {
      mensaje.textContent = "Error al leer una fotografía.";
      mensaje.style.color = "red";
    };

    lector.readAsDataURL(archivo);
  });
});

document.getElementById("excelBtn").addEventListener("click", function() {
  if (registros.length === 0) {
    alert("No hay registros para exportar.");
    return;
  }

  const datosExcel = registros.map(r => ({
    Numero: r.numero,
    Fecha: r.fecha,
    Nombre: r.nombre,
    Cedula: r.cedula,
    Telefono: r.telefono,
    Matricula: r.matricula,
    Placa: r.placa,
    Marca: r.marca,
    Modelo: r.modelo,
    Anio: r.anio,
    Color: r.color,
    Observaciones: r.observaciones,
    FotoCedula: r.fotos.fotoCedula ? "Adjunta" : "",
    FotoMatricula: r.fotos.fotoMatricula ? "Adjunta" : "",
    FotoSeguro: r.fotos.fotoSeguro ? "Adjunta" : "",
    FotoFrontal: r.fotos.fotoFrontal ? "Adjunta" : "",
    FotoTrasera: r.fotos.fotoTrasera ? "Adjunta" : "",
    FotoLateral: r.fotos.fotoLateral ? "Adjunta" : ""
  }));

  const hoja = XLSX.utils.json_to_sheet(datosExcel);
  const libro = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(libro, hoja, "Vehiculos");
  XLSX.writeFile(libro, "Registro_Vehiculos.xlsx");
});

mostrarRegistros();