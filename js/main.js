const API_BASE =
  "https://68ca2394430c4476c34855cd.mockapi.io/api/v1/healthData";

// IDs de dispositivos / usuarioId: 1,2,3
const DEVICE_IDS = [1, 2, 3];

// Polling interval (ms)
const POLL_INTERVAL = 5000;

document.addEventListener("DOMContentLoaded", () => {
  // init switches
  document.querySelectorAll(".device-switch").forEach((s) => {
    s.addEventListener("change", async (ev) => {
      const input = ev.target;
      const deviceId = Number(input.dataset.deviceId);
      const status = input.checked ? "on" : "off";
      await handleDeviceToggle(deviceId, status);
    });
  });

  // manual form
  const manualForm = document.getElementById("manual-form");
  manualForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await handleManualSubmit();
  });

  // first load
  refreshAll();

  // start polling
  setInterval(refreshAll, POLL_INTERVAL);
});

/* ---- Helpers ---- */
async function refreshAll() {
  try {
    const allRecords = await fetchAllRecords();
    renderTable(allRecords);
    updateDeviceCards(allRecords);
  } catch (err) {
    console.error("Error refrescando datos:", err);
  }
}

async function fetchAllRecords() {
  const res = await fetch(API_BASE);
  if (!res.ok) throw new Error("Error fetching records: " + res.status);
  const data = await res.json();
  // Ordenar por date (ISO string) descendente - más reciente primero
  data.sort((a, b) => {
    const dateA = new Date(a.date || a.fecha || 0);
    const dateB = new Date(b.date || b.fecha || 0);
    return dateB.getTime() - dateA.getTime();
  });
  return data;
}

/* ---- Actualiza tarjetas con todos los valores ---- */
function updateDeviceCards(allRecords) {
  DEVICE_IDS.forEach((id) => {
    const latest = allRecords.find((r) => r.usuarioID === `Reloj ${id}`);
    const statusEl = document.getElementById(`status-${id}`);
    const fechaEl = document.getElementById(`fecha-${id}`);
    const switchEl = document.querySelector(`[data-device-id="${id}"]`);

    if (!latest) {
      statusEl.textContent = "—";
      statusEl.className = "badge bg-secondary";
      fechaEl.textContent = "—";
      document.getElementById(`ritmo-${id}`).textContent = "—";
      document.getElementById(`oxigeno-${id}`).textContent = "—";
      document.getElementById(`pasos-${id}`).textContent = "—";
      document.getElementById(`calorias-${id}`).textContent = "—";
      switchEl.checked = false;
    } else {
      const status = latest.status ?? "—";
      statusEl.textContent = status;
      statusEl.className =
        "badge " +
        (status === "on"
          ? "bg-success"
          : status === "off"
          ? "bg-danger"
          : "bg-secondary");

      // Actualizar el switch para reflejar el estado actual
      switchEl.checked = status === "on";

      document.getElementById(`ritmo-${id}`).textContent =
        latest.ritmoCardiaco ?? "—";
      document.getElementById(`oxigeno-${id}`).textContent =
        latest.oxigeno ?? "—";
      document.getElementById(`pasos-${id}`).textContent = latest.pasos ?? "—";
      document.getElementById(`calorias-${id}`).textContent =
        latest.calorias ?? "—";

      // Usar date (ISO) o fecha como fallback
      const fechaValue = latest.date || latest.fecha;
      const fechaObj = new Date(fechaValue);
      fechaEl.textContent = isNaN(fechaObj.getTime())
        ? "—"
        : fechaObj.toLocaleString("es-MX", {
            timeZone: "America/Mexico_City",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          });
    }
  });
}

/* ---- Renderiza tabla de últimos registros ---- */
function renderTable(allRecords) {
  const tableBody = document.getElementById("records-body");
  tableBody.innerHTML = "";

  allRecords.slice(0, 10).forEach((item) => {
    // Usar date (ISO) o fecha como fallback
    const fechaValue = item.date || item.fecha;
    const fechaObj = new Date(fechaValue);
    const fecha = isNaN(fechaObj.getTime())
      ? "—"
      : fechaObj.toLocaleString("es-MX", {
          timeZone: "America/Mexico_City",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });

    tableBody.innerHTML += `
      <tr>
        <td>${item.id}</td>
        <td>${item.usuarioID ?? "—"}</td>
        <td>${item.status ?? "—"}</td>
        <td>${item.ritmoCardiaco ?? "—"}</td>
        <td>${item.oxigeno ?? "—"}</td>
        <td>${item.pasos ?? "—"}</td>
        <td>${item.calorias ?? "—"}</td>
        <td>${fecha}</td>
      </tr>
    `;
  });
}

/* ---- Cuando el usuario cambia un switch ---- */
async function handleDeviceToggle(deviceId, status) {
  let payload = generateReadingForDevice(deviceId, status);
  payload.status = status;
  payload.usuarioID = `Reloj ${deviceId}`;
  // Usar fecha actual correcta en zona de México
  payload.date = generateCorrectMexicoDate();
  payload.fecha = Math.floor(Date.now() / 1000); // timestamp unix para compatibilidad

  try {
    await postRecord(payload);
    // Esperar un poco antes de refrescar para que el servidor procese
    setTimeout(async () => {
      await refreshAll();
    }, 500);
  } catch (err) {
    console.error("Error al postear toggle:", err);
    alert("Error al enviar el cambio de estado. Revisa la consola.");
  }
}

/* ---- Envío manual ---- */
async function handleManualSubmit() {
  const deviceId = Number(document.getElementById("deviceSelect").value);
  const status = document.getElementById("statusInput").value;
  const ritmo = Number(document.getElementById("ritmoInput").value) || null;
  const oxigeno = Number(document.getElementById("oxigenoInput").value) || null;
  const pasos = Number(document.getElementById("pasosInput").value) || null;

  const payload = {
    usuarioID: `Reloj ${deviceId}`,
    status,
    date: generateCorrectMexicoDate(),
    fecha: Math.floor(Date.now() / 1000), // timestamp unix para compatibilidad
  };

  if (ritmo) payload.ritmoCardiaco = ritmo;
  if (oxigeno) payload.oxigeno = oxigeno;
  if (pasos) {
    payload.pasos = pasos;
    payload.calorias = estimateCaloriesFromSteps(pasos);
  }

  try {
    await postRecord(payload);
    document.getElementById("manual-feedback").innerHTML =
      '<div class="alert alert-success py-1">Registro agregado correctamente.</div>';

    // Limpiar formulario
    document.getElementById("ritmoInput").value = "";
    document.getElementById("oxigenoInput").value = "";
    document.getElementById("pasosInput").value = "";

    // Esperar un poco antes de refrescar para que el servidor procese
    setTimeout(async () => {
      await refreshAll();
    }, 500);
  } catch (err) {
    console.error("Error agregando registro manual:", err);
    document.getElementById("manual-feedback").innerHTML =
      '<div class="alert alert-danger py-1">Error al agregar registro.</div>';
  }
}

/* ---- API helpers ---- */
async function postRecord(obj) {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  });
  if (!res.ok) throw new Error("Error en POST: " + res.status);
  return await res.json();
}

/* ---- Utilities ---- */
function generateCorrectMexicoDate() {
  // Crear fecha actual y convertir a zona de México
  const now = new Date();

  // Crear fecha en zona de México usando Intl
  const mexicoDate = new Date(
    now.toLocaleString("en-US", {
      timeZone: "America/Mexico_City",
    })
  );

  // Retornar en formato ISO
  return mexicoDate.toISOString();
}

// Mantener función anterior como fallback (aunque no la usemos)
function generateMexicoDateISO() {
  return generateCorrectMexicoDate();
}

function generateReadingForDevice(deviceId, status) {
  if (status === "off") {
    return { ritmoCardiaco: null, oxigeno: null, pasos: null, calorias: null };
  }

  const ritmo = randomInt(60, 110);
  const ox = randomInt(90, 99);
  const steps = randomInt(10, 500);
  const calorias = estimateCaloriesFromSteps(steps);

  return { ritmoCardiaco: ritmo, oxigeno: ox, pasos: steps, calorias };
}

function estimateCaloriesFromSteps(steps) {
  return Math.round((steps || 0) * 0.04);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
