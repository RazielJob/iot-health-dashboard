const API_URL = "https://68ca2394430c4476c34855cd.mockapi.io/api/v1/healthData";

// ==================== Cargar datos ====================
async function cargarDatos() {
  try {
    const response = await fetch(API_URL);
    const data = await response.json();

    // Ordenar por fecha descendente (más reciente primero)
    data.sort((a, b) => {
      const dateA = new Date(a.date || a.fecha || 0);
      const dateB = new Date(b.date || b.fecha || 0);
      return dateB.getTime() - dateA.getTime();
    });

    // Actualizar tabla con los 10 más recientes
    const tableBody = document.querySelector("#dataTable tbody");
    tableBody.innerHTML = "";
    data.slice(0, 10).forEach((item) => {
      // Usar date (ISO) o fecha como fallback
      const fechaValue = item.date || item.fecha;
      const fechaObj = new Date(fechaValue);
      const fechaStr = isNaN(fechaObj.getTime())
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

      const row = `
        <tr>
          <td>${item.id}</td>
          <td>${item.usuarioID ?? "—"}</td>
          <td>${item.ritmoCardiaco ?? "—"}</td>
          <td>${item.oxigeno ?? "—"}</td>
          <td>${item.pasos ?? "—"}</td>
          <td>${item.calorias ?? "—"}</td>
          <td>
            <span class="badge ${
              item.status === "on" ? "bg-success" : "bg-danger"
            }">
              ${item.status ?? "—"}
            </span>
          </td>
          <td>${fechaStr}</td>
        </tr>
      `;
      tableBody.innerHTML += row;
    });

    // Actualizar gráficas con los últimos 10 registros
    // Para las gráficas, usamos orden cronológico (más antiguo primero)
    const chartData = data.slice(0, 10).reverse();
    actualizarGraficas(chartData);
  } catch (err) {
    console.error("Error cargando datos:", err);
    // Mostrar mensaje de error en la tabla
    const tableBody = document.querySelector("#dataTable tbody");
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-danger">
          Error al cargar datos: ${err.message}
        </td>
      </tr>
    `;
  }
}

// ==================== Gráficas ====================
let chartRitmo, chartOxigeno, chartPasos, chartCalorias;

function crearGraficas() {
  const ctxRitmo = document.getElementById("chartRitmo").getContext("2d");
  const ctxOxigeno = document.getElementById("chartOxigeno").getContext("2d");
  const ctxPasos = document.getElementById("chartPasos").getContext("2d");
  const ctxCalorias = document.getElementById("chartCalorias").getContext("2d");

  const chartConfig = {
    type: "line",
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          display: true,
          title: {
            display: true,
            text: "Tiempo",
          },
        },
        y: {
          display: true,
          beginAtZero: true,
        },
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
        },
      },
    },
  };

  chartRitmo = new Chart(ctxRitmo, {
    ...chartConfig,
    data: {
      labels: [],
      datasets: [
        {
          label: "Ritmo Cardíaco (bpm)",
          data: [],
          borderColor: "rgba(220, 53, 69, 1)",
          backgroundColor: "rgba(220, 53, 69, 0.1)",
          fill: true,
          tension: 0.4,
        },
      ],
    },
  });

  chartOxigeno = new Chart(ctxOxigeno, {
    ...chartConfig,
    data: {
      labels: [],
      datasets: [
        {
          label: "Oxígeno (%)",
          data: [],
          borderColor: "rgba(13, 110, 253, 1)",
          backgroundColor: "rgba(13, 110, 253, 0.1)",
          fill: true,
          tension: 0.4,
        },
      ],
    },
  });

  chartPasos = new Chart(ctxPasos, {
    ...chartConfig,
    data: {
      labels: [],
      datasets: [
        {
          label: "Pasos",
          data: [],
          borderColor: "rgba(25, 135, 84, 1)",
          backgroundColor: "rgba(25, 135, 84, 0.1)",
          fill: true,
          tension: 0.4,
        },
      ],
    },
  });

  chartCalorias = new Chart(ctxCalorias, {
    ...chartConfig,
    data: {
      labels: [],
      datasets: [
        {
          label: "Calorías",
          data: [],
          borderColor: "rgba(255, 193, 7, 1)",
          backgroundColor: "rgba(255, 193, 7, 0.1)",
          fill: true,
          tension: 0.4,
        },
      ],
    },
  });
}

function actualizarGraficas(data) {
  // Filtrar datos válidos y crear etiquetas
  const datosValidos = data.filter((item) => {
    const fechaValue = item.date || item.fecha;
    const fecha = new Date(fechaValue);
    return !isNaN(fecha.getTime());
  });

  const labels = datosValidos.map((item) => {
    const fechaValue = item.date || item.fecha;
    const fecha = new Date(fechaValue);
    return fecha.toLocaleTimeString("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  });

  // Actualizar gráfica de ritmo cardíaco
  chartRitmo.data.labels = labels;
  chartRitmo.data.datasets[0].data = datosValidos.map(
    (item) => item.ritmoCardiaco ?? 0
  );
  chartRitmo.update("none"); // Sin animación para mejor performance

  // Actualizar gráfica de oxígeno
  chartOxigeno.data.labels = labels;
  chartOxigeno.data.datasets[0].data = datosValidos.map(
    (item) => item.oxigeno ?? 0
  );
  chartOxigeno.update("none");

  // Actualizar gráfica de pasos
  chartPasos.data.labels = labels;
  chartPasos.data.datasets[0].data = datosValidos.map(
    (item) => item.pasos ?? 0
  );
  chartPasos.update("none");

  // Actualizar gráfica de calorías
  chartCalorias.data.labels = labels;
  chartCalorias.data.datasets[0].data = datosValidos.map(
    (item) => item.calorias ?? 0
  );
  chartCalorias.update("none");
}

// ==================== Indicador de estado de conexión ====================
function mostrarEstadoConexion(conectado) {
  // Crear o actualizar indicador de conexión
  let indicador = document.getElementById("conexion-status");
  if (!indicador) {
    indicador = document.createElement("div");
    indicador.id = "conexion-status";
    indicador.className = "position-fixed top-0 end-0 m-3";
    indicador.style.zIndex = "1050";
    document.body.appendChild(indicador);
  }

  if (conectado) {
    indicador.innerHTML = `
      <div class="badge bg-success">
        <i class="bi bi-wifi"></i> Conectado
      </div>
    `;
  } else {
    indicador.innerHTML = `
      <div class="badge bg-danger">
        <i class="bi bi-wifi-off"></i> Sin conexión
      </div>
    `;
  }
}

// ==================== Inicialización ====================
window.onload = () => {
  console.log("Iniciando aplicación de monitoreo...");

  // Crear gráficas
  crearGraficas();

  // Cargar datos iniciales
  cargarDatos()
    .then(() => {
      mostrarEstadoConexion(true);
    })
    .catch(() => {
      mostrarEstadoConexion(false);
    });

  // Configurar refresco automático cada 2 segundos
  setInterval(() => {
    cargarDatos()
      .then(() => {
        mostrarEstadoConexion(true);
      })
      .catch(() => {
        mostrarEstadoConexion(false);
      });
  }, 2000);

  console.log("Monitoreo iniciado correctamente");
};
