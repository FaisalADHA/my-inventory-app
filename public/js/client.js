// public/js/client.js
const API_URL = "/api";

// --- EVENT LISTENERS ---
document.addEventListener("DOMContentLoaded", () => {
  const btnLogin = document.getElementById("btn-login");
  if (btnLogin)
    btnLogin.addEventListener("click", (e) => {
      e.preventDefault();
      prosesLogin();
    });

  const btnReg = document.getElementById("btn-kirim-otp");
  if (btnReg) {
    btnReg.innerText = "Daftar Akun";
    btnReg.addEventListener("click", (e) => {
      e.preventDefault();
      verifikasiDanDaftar();
    });
  }
  startRealTimeClock();
});

// --- AUTH (Login/Register/Logout) ---
async function prosesLogin() {
  const userIdInput = document.getElementById("login-user-id").value;
  const passwordInput = document.getElementById("login-password").value;
  if (!userIdInput || !passwordInput) {
    alert("Isi lengkap!");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userIdInput, password: passwordInput }),
    });
    const result = await response.json();
    if (result.success) {
      localStorage.setItem("user_active", JSON.stringify(result.user));
      updateUIProfile(result.user);
      window.switchSection("dashboard-section");
    } else {
      alert(result.message);
    }
  } catch (err) {
    alert("Gagal koneksi");
  }
}

function updateUIProfile(user) {
  const uEl = document.getElementById("sidebar-username");
  const aEl = document.getElementById("avatar-initial");
  if (uEl) uEl.innerText = user.user_id;
  if (aEl) aEl.innerText = user.user_id.charAt(0).toUpperCase();
}

async function verifikasiDanDaftar() {
  const userId = document.getElementById("reg-user-id").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  if (!userId || !password) return alert("Lengkapi data");

  try {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, email, password }),
    });
    const result = await response.json();
    if (result.success) {
      alert("Berhasil! Login sekarang.");
      window.showLogin();
    } else {
      alert(result.message);
    }
  } catch (e) {
    alert("Error: " + e.message);
  }
}

window.logout = () => {
  localStorage.removeItem("user_active");
  window.switchSection("login-section");
};

// --- CRUD BARANG (UPDATED FIELDS) ---

// 1. READ
window.loadBarang = async () => {
  const tbody = document.getElementById("tabel-barang-body");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12" class="text-center">Loading...</td></tr>`;

  try {
    const res = await fetch(`${API_URL}/barang`);
    const data = await res.json();

    window.barangDataList = data; // Simpan global untuk Search & Edit
    renderTable(data); // Panggil fungsi render terpisah
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="12" class="text-center text-danger">Gagal memuat</td></tr>`;
  }
};

// 2. FUNGSI RENDER TABEL (Dipisah agar bisa dipakai Search)
// File: public/js/client.js

// UPDATE DI FILE: public/js/client.js

// FILE: public/js/client.js

// 1. UPDATE FUNGSI RENDER TABLE (Agar menghitung data Device Name juga)
function renderTable(data) {
  const tbody = document.getElementById("tabel-barang-body");
  if (!tbody) return; // Mencegah error jika elemen tidak ada
  tbody.innerHTML = "";

  // Reset Chart jika data kosong
  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="12" class="text-center">Data Kosong.</td></tr>`;
    if (window.renderChart) window.renderChart({});
    if (window.renderDeviceChart) window.renderDeviceChart({}); // Reset chart device
    updateInfoCards(0, 0);
    return;
  }

  let no = 1;
  let conditionStats = {}; // Untuk Chart Kanan (Pie)
  let deviceStats = {}; // Untuk Chart Kiri (Bar)
  let totalQty = 0;
  let totalValue = 0;

  data.forEach((item) => {
    // A. Hitung Statistik Kondisi
    const cond = item.condition || "Unknown";
    conditionStats[cond] = (conditionStats[cond] || 0) + (Number(item.qty) || 0);

    // B. Hitung Statistik Device Name (Baru)
    const devName = item.device_name || "Tanpa Nama";
    deviceStats[devName] = (deviceStats[devName] || 0) + (Number(item.qty) || 0);

    // C. Hitung Total Info Card
    totalQty += Number(item.qty) || 0;
    totalValue += (Number(item.value) || 0) * (Number(item.qty) || 0);

    // D. Render Tabel (Sama seperti sebelumnya)
    const valFormat = item.value ? parseInt(item.value).toLocaleString("id-ID") : "0";
    let badgeColor = "bg-secondary";
    if (cond === "Good") badgeColor = "bg-success";
    if (cond === "Damaged") badgeColor = "bg-danger";
    if (cond === "Replace") badgeColor = "bg-warning text-dark";

    const row = `
            <tr>
                <td>${no++}</td>
                <td class="fw-bold text-primary">${item.device_name || "-"}</td>
                <td>${item.user_name || "-"}</td>
                <td>${item.sn || "-"}</td>
                <td>${item.asset_id || "-"}</td>
                <td>${item.dept || "-"}</td>
                <td>${item.receive_date || "-"}</td>
                <td><span class="badge ${badgeColor}">${cond}</span></td>
                <td>Rp ${valFormat}</td>
                <td>${item.qty || 0}</td>
                <td><small class="text-muted">${item.remark || "-"}</small></td>
                <td class="text-center">
                    <div class="d-flex justify-content-center gap-2">
                        <button class="btn btn-sm btn-warning text-white shadow-sm" onclick="bukaModalEdit('${item.id}')" title="Edit"><i class="fas fa-pen"></i></button>
                        <button class="btn btn-sm btn-danger shadow-sm" onclick="hapusBarang('${item.id}', '${item.device_name}')" title="Hapus"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `;
    tbody.innerHTML += row;
  });

  // Panggil Render Chart
  if (window.renderChart) window.renderChart(conditionStats); // Chart Kanan
  if (window.renderDeviceChart) window.renderDeviceChart(deviceStats); // Chart Kiri (Baru)
  updateInfoCards(totalQty, totalValue);
}

// Helper Update Info Card
function updateInfoCards(qty, val) {
  const elQty = document.getElementById("total-asset-count");
  const elVal = document.getElementById("total-asset-value");
  if (elQty) elQty.innerText = qty;
  if (elVal) elVal.innerText = "Rp " + val.toLocaleString("id-ID");
}

// 2. TAMBAHKAN FUNGSI RENDER DEVICE CHART (BARU)
window.renderDeviceChart = (dataObj) => {
  const ctx = document.getElementById("deviceChart");
  if (!ctx) return;

  if (window.myDeviceChart) window.myDeviceChart.destroy();

  // Warna-warni Skydash
  const colors = ["#4B49AC", "#98BDFF", "#7DA0FA", "#7978E9", "#F3797E"];

  window.myDeviceChart = new Chart(ctx, {
    type: "bar", // Grafik Batang
    data: {
      labels: Object.keys(dataObj),
      datasets: [
        {
          label: "Jumlah Unit",
          data: Object.values(dataObj),
          backgroundColor: "#4B49AC",
          borderRadius: 5,
          barPercentage: 0.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, grid: { display: true, drawBorder: false } },
        x: { grid: { display: false } },
      },
      plugins: {
        legend: { display: false }, // Sembunyikan legenda agar bersih
      },
    },
  });
};

// 3. FUNGSI SEARCH (REALTIME)
window.searchBarang = () => {
  const query = document.getElementById("search-input").value.toLowerCase();
  const allData = window.barangDataList || [];

  // Filter data berdasarkan Device, User, SN, ID, atau Dept
  const filtered = allData.filter((item) => {
    return (
      (item.device_name && item.device_name.toLowerCase().includes(query)) ||
      (item.user_name && item.user_name.toLowerCase().includes(query)) ||
      (item.sn && item.sn.toLowerCase().includes(query)) ||
      (item.asset_id && item.asset_id.toLowerCase().includes(query)) ||
      (item.dept && item.dept.toLowerCase().includes(query))
    );
  });

  renderTable(filtered); // Render ulang tabel dengan data hasil filter
};

// 4. CREATE
window.simpanBarang = async () => {
  const data = {
    device_name: document.getElementById("add-device-name").value,
    user_name: document.getElementById("add-user").value,
    sn: document.getElementById("add-sn").value,
    asset_id: document.getElementById("add-id").value,
    dept: document.getElementById("add-dept").value,
    receive_date: document.getElementById("add-receive-date").value,
    condition: document.getElementById("add-condition").value,
    value: Number(document.getElementById("add-value").value),
    qty: Number(document.getElementById("add-qty").value),
    remark: document.getElementById("add-remark").value,
  };

  if (!data.device_name) {
    alert("Nama Device Wajib!");
    return;
  }

  try {
    await fetch(`${API_URL}/barang`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    alert("Disimpan!");
    document.getElementById("form-tambah-barang").reset();
    bootstrap.Modal.getInstance(document.getElementById("modalTambahBarang")).hide();
    window.loadBarang();
  } catch (e) {
    alert("Error: " + e.message);
  }
};

// 5. EDIT (PRE-FILL & UPDATE)
window.bukaModalEdit = (id) => {
  const item = window.barangDataList.find((i) => i.id === id);
  if (!item) return;

  // Isi Form Edit
  document.getElementById("edit-doc-id").value = id;
  document.getElementById("edit-device-name").value = item.device_name || "";
  document.getElementById("edit-user").value = item.user_name || "";
  document.getElementById("edit-sn").value = item.sn || "";
  document.getElementById("edit-id").value = item.asset_id || "";
  document.getElementById("edit-dept").value = item.dept || "";
  document.getElementById("edit-receive-date").value = item.receive_date || "";
  document.getElementById("edit-condition").value = item.condition || "Good";
  document.getElementById("edit-value").value = item.value || "";
  document.getElementById("edit-qty").value = item.qty || "";
  document.getElementById("edit-remark").value = item.remark || "";

  new bootstrap.Modal(document.getElementById("modalEditBarang")).show();
};

window.updateBarang = async () => {
  const id = document.getElementById("edit-doc-id").value;
  const data = {
    device_name: document.getElementById("edit-device-name").value,
    user_name: document.getElementById("edit-user").value,
    sn: document.getElementById("edit-sn").value,
    asset_id: document.getElementById("edit-id").value,
    dept: document.getElementById("edit-dept").value,
    receive_date: document.getElementById("edit-receive-date").value,
    condition: document.getElementById("edit-condition").value,
    value: Number(document.getElementById("edit-value").value),
    qty: Number(document.getElementById("edit-qty").value),
    remark: document.getElementById("edit-remark").value,
  };

  try {
    await fetch(`${API_URL}/barang/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    alert("Diupdate!");
    bootstrap.Modal.getInstance(document.getElementById("modalEditBarang")).hide();
    window.loadBarang();
  } catch (e) {
    alert("Error: " + e.message);
  }
};

// 6. DELETE & RESET
window.hapusBarang = async (id, name) => {
  if (!confirm(`Hapus ${name}?`)) return;
  try {
    await fetch(`${API_URL}/barang/${id}`, { method: "DELETE" });
    window.loadBarang();
  } catch (e) {
    alert("Gagal");
  }
};

window.hapusSemuaDataBarang = async () => {
  if (!confirm("Yakin hapus SEMUA?")) return;
  try {
    await fetch(`${API_URL}/barang`, { method: "DELETE" });
    window.loadBarang();
  } catch (e) {
    alert("Gagal");
  }
};

// 7. EXPORT CSV (Updated Columns)
window.exportDataBarang = () => {
  const data = window.barangDataList;
  if (!data || data.length === 0) return alert("Data kosong");

  let csv = "No,Device Name,User,SN,ID,Dept,Receive Date,Condition,Value,Qty,Remark\n";
  data.forEach((item, index) => {
    csv += `${index + 1},"${item.device_name}","${item.user_name}","${item.sn}","${item.asset_id}","${item.dept}","${item.receive_date}","${item.condition}","${item.value}","${item.qty}","${item.remark}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "data_barang.csv";
  a.click();
};

// 8. IMPORT CSV (Mapping Columns)
window.prosesImportBarang = (input) => {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    const rows = e.target.result.split("\n").slice(1); // Skip header
    for (let row of rows) {
      const cols = row.split(","); // Sederhana (perlu library CSV parser jika ada koma dalam teks)
      if (cols.length < 2) continue;

      // Mapping urutan kolom CSV (Sesuaikan jika urutan di CSV beda)
      // Asumsi: DeviceName, User, SN, ID, Dept, Date, Condition, Value, Qty, Remark
      const data = {
        device_name: cols[1]?.replace(/"/g, "") || "",
        user_name: cols[2]?.replace(/"/g, "") || "",
        sn: cols[3]?.replace(/"/g, "") || "",
        asset_id: cols[4]?.replace(/"/g, "") || "",
        dept: cols[5]?.replace(/"/g, "") || "",
        receive_date: cols[6]?.replace(/"/g, "") || "",
        condition: cols[7]?.replace(/"/g, "") || "Good",
        value: Number(cols[8]?.replace(/"/g, "")) || 0,
        qty: Number(cols[9]?.replace(/"/g, "")) || 0,
        remark: cols[10]?.replace(/"/g, "") || "",
      };

      await fetch(`${API_URL}/barang`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    }
    alert("Import Selesai");
    window.loadBarang();
  };
  reader.readAsText(file);
};

// --- UTILS (Navigasi, Chart, Profile) ---
// (Copy fungsi navigasi switchSection, showLogin, dll dari file sebelumnya agar tetap jalan)
// ... (Pastikan fungsi loadUserProfile, requestOTP, dll dari step sebelumnya juga ada di sini) ...

window.switchSection = (id) => {
  document.getElementById("auth-wrapper").classList.add("hidden");
  document.getElementById("dashboard-section").classList.add("hidden");

  if (id === "dashboard-section") {
    document.getElementById("dashboard-section").classList.remove("hidden");
    window.bukaDashboard();
  } else {
    document.getElementById("auth-wrapper").classList.remove("hidden");
    document.getElementById("login-section").classList.add("hidden");
    document.getElementById("signup-section").classList.add("hidden");
    document.getElementById(id).classList.remove("hidden");
  }
};
window.showLogin = () => window.switchSection("login-section");
window.showSignUp = () => window.switchSection("signup-section");

window.bukaDashboard = () => {
  hideAll();
  document.getElementById("content-home").classList.remove("hidden");
  window.loadBarang();
};
window.bukaDataBarang = () => {
  hideAll();
  document.getElementById("content-barang").classList.remove("hidden");
  window.loadBarang();
};
window.bukaProfile = () => {
  hideAll();
  document.getElementById("content-profile").classList.remove("hidden");
  loadUserProfile();
}; // Pastikan fungsi loadUserProfile ada
window.bukaPengaturan = () => {
  hideAll();
  document.getElementById("content-settings").classList.remove("hidden");
};

function hideAll() {
  ["content-home", "content-barang", "content-profile", "content-settings"].forEach((id) => document.getElementById(id).classList.add("hidden"));
}

window.renderChart = (dataObj) => {
  const ctx = document.getElementById("dashboardChart");
  if (!ctx) return;
  if (window.myDashboardChart) window.myDashboardChart.destroy();
  window.myDashboardChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: Object.keys(dataObj),
      datasets: [{ data: Object.values(dataObj), backgroundColor: ["#57B657", "#FF4747", "#FFC100"] }],
    },
    options: { responsive: true, maintainAspectRatio: false },
  });
};

function startRealTimeClock() {
  setInterval(() => {
    const el = document.getElementById("display-login-time");
    if (el) {
      const now = new Date();
      el.innerText = `${now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} ${now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    }
  }, 1000);
}

// (Fungsi loadUserProfile, requestOTP, dll dari jawaban sebelumnya WAJIB dicopy ke sini juga agar profil tetap jalan)
// ... Paste kode Logic Profile disini ...
// --- 4. LOGIKA PROFILE USER (Database Connected) ---

// Load Data Profile saat menu diklik
async function loadUserProfile() {
  // Ambil data user yang tersimpan di LocalStorage saat login
  const activeUser = JSON.parse(localStorage.getItem("user_active"));

  if (!activeUser || !activeUser.docId) {
    console.error("DocId tidak ditemukan, silakan login ulang.");
    return;
  }

  try {
    // Fetch data terbaru dari Database Firestore via Backend
    const res = await fetch(`${API_URL}/profile/${activeUser.docId}`);
    const result = await res.json();

    if (result.success) {
      const data = result.data;

      // Isi Form
      document.getElementById("profile-display-name").innerText = data.user_id;
      document.getElementById("profile-avatar-big").innerText = data.user_id.charAt(0).toUpperCase();

      // User ID Readonly
      document.getElementById("profile-user-id").value = data.user_id;

      // Email (Bisa diedit)
      document.getElementById("profile-email").value = data.email || "";

      // Tanggal Join
      const dateJoin = data.created_at ? new Date(data.created_at).toLocaleDateString() : "-";
      document.getElementById("profile-join-date").innerText = dateJoin;
    }
  } catch (err) {
    console.error("Gagal load profile", err);
  }
}

// Update Email
async function updateEmailUser() {
  const activeUser = JSON.parse(localStorage.getItem("user_active"));
  const newEmail = document.getElementById("profile-email").value;

  if (!newEmail || !newEmail.includes("@")) {
    alert("Email tidak valid!");
    return;
  }

  try {
    const res = await fetch(`${API_URL}/update-email`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docId: activeUser.docId,
        email: newEmail,
      }),
    });
    const result = await res.json();
    alert(result.message);
  } catch (err) {
    alert("Gagal update email: " + err.message);
  }
}

// Ganti Password
async function gantiPasswordUser() {
  const activeUser = JSON.parse(localStorage.getItem("user_active"));
  const oldPass = document.getElementById("profile-pass-old").value;
  const newPass = document.getElementById("profile-pass-new").value;

  if (!oldPass || !newPass) {
    alert("Isi password lama dan baru!");
    return;
  }

  try {
    const res = await fetch(`${API_URL}/change-password`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docId: activeUser.docId,
        oldPassword: oldPass,
        newPassword: newPass,
      }),
    });

    const result = await res.json();

    if (result.success) {
      alert("Password Berhasil Diganti! Silakan Login Ulang.");
      logout();
    } else {
      alert("Gagal: " + result.message);
    }
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// Hapus Akun Permanen
async function hapusAkunPermanen() {
  if (!confirm("⚠️ PERINGATAN KERAS:\nApakah Anda yakin ingin MENGHAPUS AKUN INI PERMANEN?\n\nSemua data profil akan hilang. Data barang tetap aman.")) return;

  const activeUser = JSON.parse(localStorage.getItem("user_active"));

  try {
    const res = await fetch(`${API_URL}/delete-account/${activeUser.docId}`, {
      method: "DELETE",
    });

    const result = await res.json();
    if (result.success) {
      alert("Akun telah dihapus. Sampai jumpa.");
      logout();
    }
  } catch (err) {
    alert("Gagal hapus akun: " + err.message);
  }
}

// --- JANGAN LUPA UPDATE FUNGSI NAVIGASI ---
// Pastikan window.bukaProfile memanggil loadUserProfile()
window.bukaProfile = () => {
  hideAll();
  document.getElementById("content-profile").classList.remove("hidden");
  loadUserProfile(); // <--- PENTING!
};
