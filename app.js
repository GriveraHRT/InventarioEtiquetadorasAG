const API_URL = "https://script.google.com/macros/s/AKfycbzr6cjfsys1bZ2J-H4JrY4WA4geV9JNDNWoBWrlYIJ2NgNNnTAl9NvqYe40vgHdC0eDWQ/exec";

// Global State
let appData = {
  devices: [],
  locations: [],
  logs: [],
  options: { modelos: [], tiposConexion: [] }
};
let currentDevice = null;
let isAdmin = false;

// DOM Elements
const loader = document.getElementById("loader");
const accordionContainer = document.getElementById("accordion-container");

// Modals
const deviceModal = document.getElementById("deviceModal");
const logModal = document.getElementById("logModal");
const editModal = document.getElementById("editModal");
const loginModal = document.getElementById("loginModal");

// Buttons & Forms
const adminLoginBtn = document.getElementById("adminLoginBtn");
const adminIcon = document.getElementById("adminIcon");
const editDeviceBtn = document.getElementById("editDeviceBtn");
const uploadPhotoBtn = document.getElementById("uploadPhotoBtn");
const photoInput = document.getElementById("photoInput");
const addLogBtn = document.getElementById("addLogBtn");

const logForm = document.getElementById("logForm");
const editForm = document.getElementById("editForm");
const loginForm = document.getElementById("loginForm");

// Initialization
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  fetchData();
});

function setupEventListeners() {
  // Theme Toggle
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeIcon = document.getElementById("themeIcon");
  
  const currentTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-mode');
    themeIcon.textContent = 'light_mode';
  }

  themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });

  // Close buttons for all modals
  document.querySelectorAll(".modal-close").forEach(btn => {
    btn.addEventListener("click", () => {
      btn.closest(".modal-overlay").classList.add("hidden");
    });
  });

  // Admin Login
  adminLoginBtn.addEventListener("click", () => {
    if (isAdmin) {
      // Logout
      isAdmin = false;
      adminIcon.textContent = "admin_panel_settings";
      adminIcon.style.color = "white";
      alert("Sesión de administrador cerrada");
      updateAdminUI();
    } else {
      loginModal.classList.remove("hidden");
    }
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("adminPassword").value;
    if (pass === "HRT123") {
      isAdmin = true;
      adminIcon.textContent = "verified_user";
      adminIcon.style.color = "#00e676"; // Green check
      loginModal.classList.add("hidden");
      document.getElementById("adminPassword").value = "";
      updateAdminUI();
    } else {
      alert("Contraseña incorrecta");
    }
  });

  // Photo Upload
  uploadPhotoBtn.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", handlePhotoUpload);

  // Forms
  addLogBtn.addEventListener("click", () => {
    document.getElementById("logDeviceId").value = currentDevice.ID;
    logModal.classList.remove("hidden");
  });

  editDeviceBtn.addEventListener("click", openEditModal);

  logForm.addEventListener("submit", handleLogSubmit);
  editForm.addEventListener("submit", handleEditSubmit);
}

function updateAdminUI() {
  if (currentDevice) {
    if (isAdmin) {
      editDeviceBtn.classList.remove("hidden");
      uploadPhotoBtn.classList.remove("hidden");
    } else {
      editDeviceBtn.classList.add("hidden");
      uploadPhotoBtn.classList.add("hidden");
    }
  }
}

// Data Fetching
async function fetchData() {
  try {
    const response = await fetch(`${API_URL}?action=getData`);
    const json = await response.json();
    if (json.status === "success") {
      appData = json.data;
      renderAccordion();
      loader.classList.add("hidden");
      accordionContainer.classList.remove("hidden");
    } else {
      throw new Error(json.message);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
    loader.innerHTML = `<p style="color:red">Error al cargar datos. <button onclick="location.reload()">Reintentar</button></p>`;
  }
}

// Rendering
function renderAccordion() {
  accordionContainer.innerHTML = "";
  
  // Group devices by Piso, then Area, then Sub-area
  const hierarchy = {};
  
  // Initialize hierarchy based on locations
  appData.locations.forEach(loc => {
    const piso = loc["Piso"];
    const area = loc["Área"];
    const sub = loc["Sub-área"];
    
    if (!hierarchy[piso]) hierarchy[piso] = {};
    if (!hierarchy[piso][area]) hierarchy[piso][area] = [];
    
    // Find device for this specific sub-area
    const device = appData.devices.find(d => {
      // Logic assumes location string matches exactly, or device ID corresponds.
      // Based on our setup: "Piso - Área - Sub-área"
      const locString = `${piso} - ${area} - ${sub}`;
      return d["Ubicación"] === locString || d["Nombre Práctico"].includes(sub);
    });
    
    if (device) {
      hierarchy[piso][area].push(device);
    }
  });

  // Build DOM
  Object.keys(hierarchy).forEach(piso => {
    const floorCard = document.createElement("div");
    floorCard.className = "floor-card";
    
    const header = document.createElement("div");
    header.className = "floor-header";
    header.innerHTML = `<span>${piso}</span> <span class="material-icons-round expand-icon">expand_more</span>`;
    
    const body = document.createElement("div");
    body.className = "floor-body";
    
    Object.keys(hierarchy[piso]).forEach(area => {
      const devices = hierarchy[piso][area];
      if (devices.length > 0) {
        const areaSection = document.createElement("div");
        areaSection.className = "area-section";
        
        const areaTitle = document.createElement("h4");
        areaTitle.className = "area-title";
        areaTitle.textContent = area;
        areaSection.appendChild(areaTitle);
        
        const deviceList = document.createElement("div");
        deviceList.className = "device-list";
        
        devices.forEach(dev => {
          const item = document.createElement("div");
          item.className = "device-item";
          item.innerHTML = `<span class="material-icons-round device-icon">print</span><span class="device-name">${dev["Nombre Práctico"]}</span>`;
          item.addEventListener("click", () => openDeviceModal(dev));
          deviceList.appendChild(item);
        });
        
        areaSection.appendChild(deviceList);
        body.appendChild(areaSection);
      }
    });
    
    floorCard.appendChild(header);
    floorCard.appendChild(body);
    
    // Toggle logic
    header.addEventListener("click", () => {
      floorCard.classList.toggle("active");
    });
    
    if (body.children.length > 0) {
      accordionContainer.appendChild(floorCard);
    }
  });
}

function openDeviceModal(device) {
  currentDevice = device;
  
  // Set basic data
  document.getElementById("modalDeviceTitle").textContent = device["Nombre Práctico"];
  document.getElementById("deviceId").textContent = device["ID"];
  document.getElementById("deviceRealName").textContent = device["Nombre Real/Asignado"] || "-";
  document.getElementById("deviceSerial").textContent = device["Número de Serie"] || "-";
  document.getElementById("deviceModel").textContent = device["Modelo"] || "-";
  document.getElementById("deviceConnection").textContent = device["Tipo de Conexión"] || "-";
  document.getElementById("deviceIp").textContent = device["Dirección IP"] || "-";
  document.getElementById("deviceLocation").textContent = device["Ubicación"] || "-";
  document.getElementById("deviceStatus").textContent = device["Comentario de Estado"] || "-";
  
  // Status badge coloring
  const statusEl = document.getElementById("deviceStatus");
  statusEl.className = "detail-value status-badge";
  if (device["Comentario de Estado"].toLowerCase().includes("ok") || device["Comentario de Estado"].toLowerCase().includes("operativo")) {
    statusEl.classList.add("status-ok");
  } else {
    statusEl.classList.add("status-error");
  }

  // Handle Photo
  const imgEl = document.getElementById("deviceImage");
  const noImg = document.getElementById("noImagePlaceholder");
  
  if (device["Foto URL"]) {
    imgEl.src = device["Foto URL"];
    imgEl.classList.remove("hidden");
    noImg.classList.add("hidden");
  } else {
    imgEl.classList.add("hidden");
    noImg.classList.remove("hidden");
  }

  updateAdminUI();
  renderLogs(device["ID"]);
  
  deviceModal.classList.remove("hidden");
}

function renderLogs(deviceId) {
  const container = document.getElementById("deviceLogs");
  container.innerHTML = "";
  
  const deviceLogs = appData.logs.filter(log => log["ID Dispositivo"] === deviceId);
  
  if (deviceLogs.length === 0) {
    container.innerHTML = "<p style='color:var(--text-light); text-align:center;'>No hay registros aún.</p>";
    return;
  }
  
  // Sort descending by date
  deviceLogs.reverse().forEach(log => {
    const item = document.createElement("div");
    item.className = "log-item";
    
    // Parse date safely
    let dateStr = log["Fecha y Hora"];
    try {
      const d = new Date(dateStr);
      dateStr = d.toLocaleString();
    } catch(e){}

    item.innerHTML = `
      <div class="log-header">
        <span>${dateStr}</span>
        <span class="log-initials">${log["Iniciales Profesional"]}</span>
      </div>
      <div class="log-comment">${log["Incidencia/Mantenimiento"]}</div>
    `;
    container.appendChild(item);
  });
}

function openEditModal() {
  if (!currentDevice) return;
  
  // Populate selects
  const modelSelect = document.getElementById("editModel");
  const connSelect = document.getElementById("editConnection");
  
  modelSelect.innerHTML = appData.options.modelos.map(m => `<option value="${m}">${m}</option>`).join("");
  connSelect.innerHTML = appData.options.tiposConexion.map(c => `<option value="${c}">${c}</option>`).join("");
  
  // Set values
  document.getElementById("editId").value = currentDevice["ID"];
  document.getElementById("editNombrePractico").value = currentDevice["Nombre Práctico"];
  document.getElementById("editNombreReal").value = currentDevice["Nombre Real/Asignado"];
  document.getElementById("editSerial").value = currentDevice["Número de Serie"];
  document.getElementById("editModel").value = currentDevice["Modelo"];
  document.getElementById("editConnection").value = currentDevice["Tipo de Conexión"];
  document.getElementById("editIp").value = currentDevice["Dirección IP"];
  document.getElementById("editLocation").value = currentDevice["Ubicación"];
  document.getElementById("editStatus").value = currentDevice["Comentario de Estado"];
  
  editModal.classList.remove("hidden");
}

// Async Actions
async function handleLogSubmit(e) {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button');
  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";

  const payload = {
    action: "addLog",
    deviceId: document.getElementById("logDeviceId").value,
    initials: document.getElementById("logInitials").value.toUpperCase(),
    comment: document.getElementById("logComment").value
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (result.status === "success") {
      // Update local state and UI
      appData.logs.push({
        "Fecha y Hora": result.data.timestamp,
        "ID Dispositivo": payload.deviceId,
        "Iniciales Profesional": payload.initials,
        "Incidencia/Mantenimiento": payload.comment
      });
      renderLogs(payload.deviceId);
      logModal.classList.add("hidden");
      logForm.reset();
    } else {
      alert("Error: " + result.message);
    }
  } catch (error) {
    console.error(error);
    alert("Error al enviar registro.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Guardar Registro";
  }
}

async function handleEditSubmit(e) {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button');
  submitBtn.disabled = true;
  submitBtn.textContent = "Actualizando...";

  const deviceData = {
    "ID": document.getElementById("editId").value,
    "Nombre Práctico": document.getElementById("editNombrePractico").value,
    "Nombre Real/Asignado": document.getElementById("editNombreReal").value,
    "Número de Serie": document.getElementById("editSerial").value,
    "Modelo": document.getElementById("editModel").value,
    "Tipo de Conexión": document.getElementById("editConnection").value,
    "Dirección IP": document.getElementById("editIp").value,
    "Ubicación": document.getElementById("editLocation").value,
    "Comentario de Estado": document.getElementById("editStatus").value
  };

  const payload = { action: "updateDevice", device: deviceData };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (result.status === "success") {
      // Update local state
      const idx = appData.devices.findIndex(d => d.ID === deviceData.ID);
      if (idx !== -1) {
        appData.devices[idx] = { ...appData.devices[idx], ...deviceData };
        currentDevice = appData.devices[idx];
      }
      openDeviceModal(currentDevice); // refresh details view
      renderAccordion(); // refresh list name
      editModal.classList.add("hidden");
    } else {
      alert("Error: " + result.message);
    }
  } catch (error) {
    console.error(error);
    alert("Error al actualizar.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Actualizar Datos";
  }
}

function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  if (file.size > 2 * 1024 * 1024) {
    alert("La imagen es muy grande. Máximo 2MB.");
    return;
  }

  const reader = new FileReader();
  reader.onload = async function(event) {
    const base64Str = event.target.result;
    uploadPhotoBtn.disabled = true;
    uploadPhotoBtn.innerHTML = `<span class="material-icons-round">hourglass_empty</span> Subiendo...`;

    const payload = {
      action: "uploadPhoto",
      deviceId: currentDevice.ID,
      filename: `Foto_${currentDevice.ID}_${Date.now()}.jpg`,
      base64: base64Str
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (result.status === "success") {
        // Update local state
        currentDevice["Foto URL"] = result.data.fileUrl;
        const idx = appData.devices.findIndex(d => d.ID === currentDevice.ID);
        if (idx !== -1) appData.devices[idx]["Foto URL"] = result.data.fileUrl;
        
        // Update UI
        document.getElementById("deviceImage").src = result.data.fileUrl;
        document.getElementById("deviceImage").classList.remove("hidden");
        document.getElementById("noImagePlaceholder").classList.add("hidden");
      } else {
        alert("Error al subir foto: " + result.message);
      }
    } catch (error) {
      console.error(error);
      alert("Error de red al subir la foto.");
    } finally {
      uploadPhotoBtn.disabled = false;
      uploadPhotoBtn.innerHTML = `<span class="material-icons-round">add_a_photo</span> Subir Foto`;
      photoInput.value = "";
    }
  };
  reader.readAsDataURL(file);
}
