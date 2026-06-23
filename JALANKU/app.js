/* =========================================================
   LAPOR MEDAN — Shared App Logic
   Penyimpanan data: localStorage (tanpa server/backend)
   ========================================================= */

const STORAGE_KEY = "laporMedan_reports_v1";
const AUTH_KEY = "laporMedan_petugas_auth_v1";
const ANNOUNCEMENTS_KEY = "laporMedan_announcements_v1";
const MY_TICKETS_KEY = "laporMedan_my_tickets_v1";
const READ_NOTIFS_KEY = "laporMedan_read_notifs_v1";

/* ---------------------------------------------------------
   Data kecamatan Kota Medan
   --------------------------------------------------------- */
const KECAMATAN_MEDAN = [
  "Medan Kota", "Medan Baru", "Medan Polonia", "Medan Maimun",
  "Medan Petisah", "Medan Timur", "Medan Barat", "Medan Helvetia",
  "Medan Sunggal", "Medan Selayang", "Medan Tuntungan", "Medan Johor",
  "Medan Amplas", "Medan Denai", "Medan Area", "Medan Tembung",
  "Medan Perjuangan", "Medan Deli", "Medan Labuhan", "Medan Marelan",
  "Medan Belawan",
];

/* ---------------------------------------------------------
   Kategori kerusakan
   --------------------------------------------------------- */
const KATEGORI_LAPORAN = [
  { id: "jalan", label: "Jalan Berlubang", icon: "road" },
  { id: "lampu", label: "Lampu Jalan", icon: "lamp" },
  { id: "drainase", label: "Drainase / Got", icon: "drain" },
  { id: "trotoar", label: "Trotoar", icon: "sidewalk" },
  { id: "lainnya", label: "Lainnya", icon: "other" },
];

/* ---------------------------------------------------------
   Akun petugas demo (hardcoded, untuk simulasi/prototipe)
   --------------------------------------------------------- */
const PETUGAS_ACCOUNTS = [
  { username: "petugas", password: "medan123" },
];

/* ---------------------------------------------------------
   Storage helpers
   --------------------------------------------------------- */
function getReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Gagal membaca data laporan:", e);
    return [];
  }
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function addReport(report) {
  const reports = getReports();
  reports.unshift(report);
  saveReports(reports);
  return report;
}

function updateReport(id, changes) {
  const reports = getReports();
  const idx = reports.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  reports[idx] = { ...reports[idx], ...changes };
  saveReports(reports);
  return reports[idx];
}

function getReportById(id) {
  return getReports().find((r) => r.id === id) || null;
}

function generateTicketId() {
  const reports = getReports();
  const num = reports.length + 1;
  const padded = String(num).padStart(4, "0");
  const year = new Date().getFullYear();
  return `MDN-${year}-${padded}`;
}

/* ---------------------------------------------------------
   Auth helpers (petugas)
   --------------------------------------------------------- */
function isPetugasLoggedIn() {
  return sessionStorage.getItem(AUTH_KEY) === "true";
}

function loginPetugas(username, password) {
  const found = PETUGAS_ACCOUNTS.find(
    (acc) => acc.username === username && acc.password === password
  );
  if (found) {
    sessionStorage.setItem(AUTH_KEY, "true");
    sessionStorage.setItem(AUTH_KEY + "_user", username);
    return true;
  }
  return false;
}

function logoutPetugas() {
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY + "_user");
}

function requireAuth() {
  if (!isPetugasLoggedIn()) {
    window.location.href = "login-petugas.html";
  }
}

/* ---------------------------------------------------------
   Tiket milik warga (disimpan di browser warga tersebut,
   supaya notifikasi update status bisa dicocokkan)
   --------------------------------------------------------- */
function getMyTickets() {
  try {
    const raw = localStorage.getItem(MY_TICKETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function addMyTicket(ticketId) {
  const tickets = getMyTickets();
  if (!tickets.includes(ticketId)) {
    tickets.push(ticketId);
    localStorage.setItem(MY_TICKETS_KEY, JSON.stringify(tickets));
  }
}

/* ---------------------------------------------------------
   Pengumuman dari petugas ke semua warga
   --------------------------------------------------------- */
function getAnnouncements() {
  try {
    const raw = localStorage.getItem(ANNOUNCEMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function addAnnouncement(text) {
  const list = getAnnouncements();
  const item = {
    id: "ANN-" + Date.now(),
    text,
    createdAt: new Date().toISOString(),
  };
  list.unshift(item);
  localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(list));
  return item;
}

/* ---------------------------------------------------------
   Notifikasi gabungan (status laporan milik warga ini +
   pengumuman umum dari petugas), diurutkan terbaru dulu
   --------------------------------------------------------- */
function getReadNotifIds() {
  try {
    const raw = localStorage.getItem(READ_NOTIFS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function markNotifsRead(ids) {
  const read = new Set(getReadNotifIds());
  ids.forEach((id) => read.add(id));
  localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(Array.from(read)));
}

function getNotifications() {
  const myTickets = getMyTickets();
  const allReports = getReports();
  const readIds = new Set(getReadNotifIds());

  const statusNotifs = allReports
    .filter((r) => myTickets.includes(r.id) && r.status !== "baru")
    .map((r) => {
      const id = `status-${r.id}-${r.status}-${r.updatedAt}`;
      let text = "";
      if (r.status === "diproses") text = `Laporan ${r.id} sedang diproses petugas.`;
      else if (r.status === "selesai") text = `Laporan ${r.id} telah ditandai selesai.`;
      else if (r.status === "ditolak") text = `Laporan ${r.id} ditolak. ${r.catatan || ""}`;
      return {
        id,
        type: "status",
        text,
        date: r.updatedAt,
        read: readIds.has(id),
      };
    });

  const announcementNotifs = getAnnouncements().map((a) => ({
    id: a.id,
    type: "announcement",
    text: a.text,
    date: a.createdAt,
    read: readIds.has(a.id),
  }));

  return [...statusNotifs, ...announcementNotifs].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
}

/* ---------------------------------------------------------
   Format helpers
   --------------------------------------------------------- */
function formatTanggal(isoString) {
  const d = new Date(isoString);
  const bulan = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const jam = String(d.getHours()).padStart(2, "0");
  const menit = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}, ${jam}:${menit}`;
}

function kategoriLabel(id) {
  const k = KATEGORI_LAPORAN.find((k) => k.id === id);
  return k ? k.label : id;
}

function statusLabel(status) {
  const map = {
    baru: "Baru",
    diproses: "Diproses",
    selesai: "Selesai",
    ditolak: "Ditolak",
  };
  return map[status] || status;
}

function statusBadgeClass(status) {
  return `badge badge-${status}`;
}

/* ---------------------------------------------------------
   Toast notification
   --------------------------------------------------------- */
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <span class="toast-text"></span>
    `;
    document.body.appendChild(toast);
  }
  toast.querySelector(".toast-text").textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

/* ---------------------------------------------------------
   Icon library (inline SVG strings, dipakai di beberapa halaman)
   --------------------------------------------------------- */
const ICONS = {
  road: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20L10 4h4l6 16" /><path d="M12 9v2M12 14v2" stroke-dasharray="2 2"/></svg>`,
  lamp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2v6M9 8h6l1.5 5h-9L9 8z" /><path d="M9 20h6M12 13v7" /></svg>`,
  drain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="6" width="16" height="12" rx="2" /><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" stroke-linecap="round" stroke-width="2"/></svg>`,
  sidewalk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20l4-16M10 20l4-16M16 20l4-16" /></svg>`,
  other: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" stroke-linecap="round"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg>`,
  empty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7h18M3 12h18M3 17h12" stroke-linecap="round"/></svg>`,
};

function iconSvg(name) {
  return ICONS[name] || ICONS.other;
}

function timeAgo(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} jam lalu`;
  const day = Math.floor(hour / 24);
  return `${day} hari lalu`;
}

/* ---------------------------------------------------------
   Navbar warga (dipasang di home.html, lapor.html,
   daftar-laporan.html, about.html — TIDAK di halaman petugas)
   --------------------------------------------------------- */
function buildNavbar(activePage) {
  const mount = document.getElementById("navbarMount");
  if (!mount) return;

  mount.innerHTML = `
    <header class="navbar">
      <div class="navbar-inner">
        <a class="navbar-brand" href="home.html">
          <img src="logo.png" alt="Logo JALANKU" class="navbar-logo" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <span class="navbar-logo-fallback" style="display:none;">JK</span>
          <span class="navbar-brand-text">
            <span class="navbar-title">JALANKU</span>
            <span class="navbar-tagline">Jaringan Aspirasi Layanan Infrastruktur Kota Medan</span>
          </span>
        </a>

        <nav class="navbar-menu" id="navbarMenu">
          <a href="home.html" class="navbar-link ${activePage === "home" ? "active" : ""}">Home</a>
          <a href="about.html" class="navbar-link ${activePage === "about" ? "active" : ""}">About Us</a>
          <a href="lapor.html" class="navbar-link ${activePage === "lapor" ? "active" : ""}">Buat Laporan</a>
          <a href="daftar-laporan.html" class="navbar-link ${activePage === "daftar" ? "active" : ""}">Daftar Laporan</a>
        </nav>

        <div class="navbar-actions">
          <div class="notif-wrap">
            <button class="notif-btn" id="notifBtn" aria-label="Notifikasi">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 1 0-12 0c0 3.5-1 5-2 7h16c-1-2-2-3.5-2-7Z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>
              <span class="notif-dot" id="notifDot" style="display:none;"></span>
            </button>
            <div class="notif-panel" id="notifPanel">
              <div class="notif-panel-head">Notifikasi</div>
              <div class="notif-list" id="notifList"></div>
            </div>
          </div>
          <button class="navbar-burger" id="navbarBurger" aria-label="Menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
        </div>
      </div>
    </header>
  `;

  initNavbarBehavior();
}

function initNavbarBehavior() {
  const burger = document.getElementById("navbarBurger");
  const menu = document.getElementById("navbarMenu");
  if (burger && menu) {
    burger.addEventListener("click", () => menu.classList.toggle("open"));
  }

  const notifBtn = document.getElementById("notifBtn");
  const notifPanel = document.getElementById("notifPanel");
  const notifList = document.getElementById("notifList");
  const notifDot = document.getElementById("notifDot");
  if (!notifBtn) return;

  function renderNotifs() {
    const notifs = getNotifications();
    const unread = notifs.filter((n) => !n.read);
    notifDot.style.display = unread.length > 0 ? "block" : "none";

    if (notifs.length === 0) {
      notifList.innerHTML = `<div class="notif-empty">Belum ada notifikasi.</div>`;
      return;
    }

    notifList.innerHTML = notifs
      .map((n) => `
        <div class="notif-item ${n.read ? "" : "unread"}">
          <span class="notif-item-icon ${n.type}">
            ${n.type === "announcement"
              ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l18-7-7 18-2-8-9-3z"/></svg>'
              : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 6L9 17l-5-5"/></svg>'}
          </span>
          <div class="notif-item-body">
            <p>${n.text}</p>
            <span class="notif-item-time">${timeAgo(n.date)}</span>
          </div>
        </div>
      `)
      .join("");
  }

  notifBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle("open");
    if (notifPanel.classList.contains("open")) {
      const ids = getNotifications().map((n) => n.id);
      markNotifsRead(ids);
      renderNotifs();
    }
  });

  document.addEventListener("click", (e) => {
    if (!notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPanel.classList.remove("open");
    }
  });

  renderNotifs();
}


function seedDemoDataIfEmpty() {
  const existing = getReports();
  if (existing.length > 0) return;

  const now = Date.now();
  const demo = [
    {
      id: "MDN-2026-0001",
      kategori: "jalan",
      kecamatan: "Medan Helvetia",
      alamat: "Jl. Gatot Subroto, depan SPBU",
      deskripsi: "Lubang besar di tengah jalan, cukup dalam dan membahayakan pengendara motor terutama malam hari.",
      nama: "Budi Santoso",
      kontak: "081234500011",
      foto: [],
      status: "diproses",
      catatan: "Sudah ditinjau tim lapangan, menunggu penjadwalan perbaikan.",
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 2).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
    },
    {
      id: "MDN-2026-0002",
      kategori: "lampu",
      kecamatan: "Medan Kota",
      alamat: "Jl. Pandu, simpang tiga",
      deskripsi: "Lampu jalan mati sudah 3 hari, area sangat gelap saat malam.",
      nama: "Siti Rahma",
      kontak: "081298765432",
      foto: [],
      status: "baru",
      catatan: "",
      createdAt: new Date(now - 1000 * 60 * 60 * 10).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 10).toISOString(),
    },
    {
      id: "MDN-2026-0003",
      kategori: "drainase",
      kecamatan: "Medan Johor",
      alamat: "Jl. Karya Wisata",
      deskripsi: "Got tersumbat sampah, air meluap ke jalan saat hujan.",
      nama: "Andi Pratama",
      kontak: "081311122233",
      foto: [],
      status: "selesai",
      catatan: "Sudah dibersihkan oleh petugas kebersihan tanggal 18 Juni.",
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 6).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 24 * 1).toISOString(),
    },
  ];

  saveReports(demo);
}

function seedAnnouncementsIfEmpty() {
  const existing = getAnnouncements();
  if (existing.length > 0) return;
  const now = Date.now();
  const demo = [
    {
      id: "ANN-seed-1",
      text: "Perbaikan jalan di kawasan Medan Helvetia akan dilakukan minggu ini. Mohon warga berhati-hati saat melintas.",
      createdAt: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
    },
  ];
  localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(demo));
}
