// -------------------- STORAGE LOADING (fixed) --------------------
const STORAGE_KEY = "albumOfTheDay";
const OLD_STORAGE_KEY = "albumTracker";

let albums = [];

function migrateStorage() {
  const oldData = localStorage.getItem(OLD_STORAGE_KEY);
  const newData = localStorage.getItem(STORAGE_KEY);
  if (oldData && !newData) {
    localStorage.setItem(STORAGE_KEY, oldData);
    localStorage.removeItem(OLD_STORAGE_KEY);
  }
}

function loadAlbums() {
  migrateStorage();
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    albums = JSON.parse(stored);
  }
}

function saveAlbums() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
}

// -------------------- UI ELEMENTS --------------------
const addBtn = document.getElementById("add-btn");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modal-title");
const saveBtn = document.getElementById("save-btn");
const cancelBtn = document.getElementById("cancel-btn");
const albumContainer = document.getElementById("album-container");
const navTabs = document.getElementById("nav-tabs");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const backToTopBtn = document.getElementById("back-to-top");

const albumNameInput = document.getElementById("album-name");
const artistNameInput = document.getElementById("artist-name");
const albumCoverInput = document.getElementById("album-cover");
const releaseYearInput = document.getElementById("release-year");
const listenDateInput = document.getElementById("listen-date");
const albumRatingInput = document.getElementById("album-rating");
const ratingDisplay = document.getElementById("rating-display");
const albumNotesInput = document.getElementById("album-notes");

const detailModal = document.getElementById("detail-modal");
const closeDetailBtn = document.getElementById("close-detail");
const editBtn = document.getElementById("edit-btn");
const deleteBtn = document.getElementById("delete-btn");
const detailCover = document.getElementById("detail-cover");
const detailAlbum = document.getElementById("detail-album");
const detailArtist = document.getElementById("detail-artist");
const detailDate = document.getElementById("detail-date");
const detailRating = document.getElementById("detail-rating");
const detailNotesText = document.getElementById("detail-notes-text");

const statsModal = document.getElementById("stats-modal");
const closeStatsBtn = document.getElementById("close-stats");
const statsTitle = document.getElementById("stats-title");
const statsBody = document.getElementById("stats-body");

let editingId = null;
let currentViewingId = null;
let activeTab = "all";

// -------------------- BACK TO TOP FUNCTIONALITY --------------------
let lastScrollY = 0;
let scrollThreshold = 300;
let isScrollingUp = false;

function handleScroll() {
  const currentScrollY = window.scrollY;
  
  if (currentScrollY > scrollThreshold) {
    if (currentScrollY < lastScrollY) {
      isScrollingUp = true;
      backToTopBtn.classList.remove("hidden");
      backToTopBtn.classList.add("visible");
    } else {
      isScrollingUp = false;
      backToTopBtn.classList.remove("visible");
    }
  } else {
    backToTopBtn.classList.remove("visible");
    backToTopBtn.classList.add("hidden");
  }
  
  lastScrollY = currentScrollY;
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

window.addEventListener("scroll", handleScroll, { passive: true });
backToTopBtn.addEventListener("click", scrollToTop);

// -------------------- UTILITIES --------------------
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function formatDateShort(dateStr) {
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "long" });
  return `${day} ${month}`;
}

function formatDateWithYear(dateStr) {
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function getYear(dateStr) {
  return new Date(dateStr).getFullYear();
}

function getYears() {
  const years = new Set();
  albums.forEach(album => years.add(getYear(album.date)));
  return Array.from(years).sort((a, b) => b - a);
}

function filterAlbums(albumList, searchTerm) {
  if (!searchTerm) return albumList;
  const term = searchTerm.toLowerCase();
  return albumList.filter(album => {
    return (
      album.name.toLowerCase().includes(term) ||
      album.artist.toLowerCase().includes(term) ||
      album.date.includes(term) ||
      album.rating.includes(term)
    );
  });
}

function sortAlbums(albumList, sortMode) {
  const sorted = [...albumList];
  switch (sortMode) {
    case "date-asc":
      sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case "date-desc":
      sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case "rating-desc":
      sorted.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating));
      break;
    case "rating-asc":
      sorted.sort((a, b) => parseFloat(a.rating) - parseFloat(b.rating));
      break;
  }
  return sorted;
}

// -------------------- NAV TABS --------------------
function renderNavTabs() {
  const years = getYears();
  let html = `<button class="nav-tab ${activeTab === "all" ? "active" : ""}" data-tab="all">All Albums</button>`;
  years.forEach(year => {
    html += `<button class="nav-tab ${activeTab === String(year) ? "active" : ""}" data-tab="${year}">${year}</button>`;
  });
  navTabs.innerHTML = html;

  navTabs.querySelectorAll(".nav-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      activeTab = tab.dataset.tab;
      sortSelect.value = "date-asc";
      searchInput.value = "";
      renderNavTabs();
      renderAlbums();
    });
  });
}

// -------------------- RENDER ALBUM LIST --------------------
function renderAlbums() {
  const searchTerm = searchInput.value.trim();
  const sortMode = sortSelect.value;

  if (albums.length === 0) {
    albumContainer.innerHTML = `
      <div class="empty-state">
        <h2>No albums yet</h2>
        <p>Start logging your music journey by adding your first album.</p>
        <button id="empty-add-btn" class="btn-primary" style="padding: 14px 30px;">+ Add Your First Album</button>
      </div>
    `;
    document.getElementById("empty-add-btn").addEventListener("click", openAddModal);
    return;
  }

  if (activeTab === "all") {
    renderAllAlbumsView(searchTerm, sortMode);
  } else {
    renderYearView(activeTab, searchTerm, sortMode);
  }
}

function renderAllAlbumsView(searchTerm, sortMode) {
  let filteredAlbums = filterAlbums(albums, searchTerm);
  filteredAlbums = sortAlbums(filteredAlbums, sortMode);

  if (filteredAlbums.length === 0) {
    albumContainer.innerHTML = `
      <div class="no-results">
        <h3>No albums found</h3>
        <p>Try a different search term</p>
      </div>
    `;
    return;
  }

  albumContainer.innerHTML = `
    <div class="view-header">
      <div class="view-header-left">
        <h2 class="view-title">All Albums</h2>
        <span class="view-count">${filteredAlbums.length} album${filteredAlbums.length !== 1 ? "s" : ""}</span>
      </div>
      <button class="stats-btn" data-year="all">Statistics</button>
    </div>
    <div class="albums-grid"></div>
  `;

  const grid = albumContainer.querySelector(".albums-grid");
  filteredAlbums.forEach(album => grid.appendChild(createAlbumCard(album, true)));

  attachStatsListeners();
}

function renderYearView(yearStr, searchTerm, sortMode) {
  const year = parseInt(yearStr);
  let yearAlbums = albums.filter(album => getYear(album.date) === year);
  yearAlbums = filterAlbums(yearAlbums, searchTerm);
  yearAlbums = sortAlbums(yearAlbums, sortMode);

  if (yearAlbums.length === 0) {
    albumContainer.innerHTML = `
      <div class="view-header">
        <h2 class="view-title">${year}</h2>
      </div>
      <div class="no-results">
        <h3>No albums found</h3>
        <p>${searchTerm ? "Try a different search term" : "No albums logged for this year"}</p>
      </div>
    `;
    return;
  }

  albumContainer.innerHTML = `
    <div class="view-header">
      <div class="view-header-left">
        <h2 class="view-title">${year}</h2>
        <span class="view-count">${yearAlbums.length} albums</span>
      </div>
      <button class="stats-btn" data-year="${year}">Statistics</button>
    </div>
    <div class="albums-grid"></div>
  `;

  const grid = albumContainer.querySelector(".albums-grid");
  yearAlbums.forEach(album => grid.appendChild(createAlbumCard(album, false)));

  attachStatsListeners();
}

function attachStatsListeners() {
  albumContainer.querySelectorAll(".stats-btn").forEach(btn => {
    btn.addEventListener("click", () => openStatsModal(btn.dataset.year));
  });
}

// -------------------- ALBUM CARD --------------------
function createAlbumCard(album, showYearInDate) {
  const card = document.createElement("div");
  card.className = "album-card";
  card.dataset.id = album.id;

  const dateDisplay = showYearInDate ? formatDateWithYear(album.date) : formatDateShort(album.date);

  card.innerHTML = `
    <img class="album-cover" src="${album.cover || fallbackSvg}" alt="${album.name}" onerror="this.src='${fallbackSvg}'" />
    <div class="album-info">
      <div class="album-name">${album.name}</div>
      <div class="album-artist">${album.artist}</div>
      <div class="album-meta">
        <span class="album-date">${dateDisplay}</span>
        <span class="album-rating">${album.rating}</span>
      </div>
    </div>
  `;

  card.addEventListener("click", () => openDetailModal(album.id));
  return card;
}

const fallbackSvg = `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"%3E%3Crect fill="%2327272a" width="200" height="200"/%3E%3Ctext fill="%2371717a" x="100" y="105" text-anchor="middle" font-size="40"%3E🎵%3C/text%3E%3C/svg%3E`;

// -------------------- MODALS --------------------
function openAddModal() {
  editingId = null;
  modalTitle.textContent = "Add Album";
  albumNameInput.value = "";
  artistNameInput.value = "";
  albumCoverInput.value = "";
  releaseYearInput.value = "";
  listenDateInput.value = new Date().toISOString().split("T")[0];
  albumRatingInput.value = 50;
  ratingDisplay.textContent = "5.0";
  albumNotesInput.value = "";
  modal.classList.remove("hidden");
}

function openEditModal(album) {
  editingId = album.id;
  modalTitle.textContent = "Edit Album";
  albumNameInput.value = album.name;
  artistNameInput.value = album.artist;
  albumCoverInput.value = album.cover;
  releaseYearInput.value = album.releaseYear || "";
  listenDateInput.value = album.date;
  albumRatingInput.value = parseFloat(album.rating) * 10;
  ratingDisplay.textContent = album.rating;
  albumNotesInput.value = album.notes;
  detailModal.classList.add("hidden");
  modal.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
  editingId = null;
}

// -------------------- DETAIL MODAL --------------------
function openDetailModal(id) {
  const album = albums.find(a => a.id === id);
  if (!album) return;

  currentViewingId = id;

  detailCover.src = album.cover || fallbackSvg;
  detailAlbum.textContent = album.name;
  detailArtist.textContent = album.artist;
  detailDate.textContent = formatDate(album.date);
  detailRating.textContent = album.rating + "/10";
  
  let notesContent = "";
  if (album.releaseYear) {
    notesContent += `Released: ${album.releaseYear}\n\n`;
  }
  if (album.notes) {
    notesContent += album.notes;
  }
  if (!notesContent) {
    notesContent = "No additional information.";
  }
  detailNotesText.textContent = notesContent;

  detailModal.classList.remove("hidden");
}

function closeDetailModal() {
  detailModal.classList.add("hidden");
  currentViewingId = null;
}

// -------------------- STATS --------------------
function calculateYearAverages() {
  const yearData = {};
  albums.forEach(album => {
    const year = getYear(album.date);
    if (!yearData[year]) yearData[year] = { total: 0, count: 0 };
    yearData[year].total += parseFloat(album.rating);
    yearData[year].count++;
  });

  return Object.keys(yearData).map(year => ({
    year: parseInt(year),
    average: yearData[year].total / yearData[year].count,
    count: yearData[year].count
  }));
}

function getYearWithMostAlbums(albumList) {
  const yearCounts = {};
  albumList.forEach(album => {
    const year = getYear(album.date);
    yearCounts[year] = (yearCounts[year] || 0) + 1;
  });
  
  let maxYear = null;
  let maxCount = 0;
  for (const [year, count] of Object.entries(yearCounts)) {
    if (count > maxCount) {
      maxCount = count;
      maxYear = year;
    }
  }
  return { year: maxYear, count: maxCount };
}

function openStatsModal(yearStr) {
  if (yearStr === "all") {
    statsTitle.textContent = "All Albums Statistics";

    if (albums.length === 0) {
      statsBody.innerHTML = `<p>No albums logged yet.</p>`;
    } else {
      const totalRating = albums.reduce((sum, a) => sum + parseFloat(a.rating), 0);
      const avgRating = (totalRating / albums.length).toFixed(1);
      const yearAverages = calculateYearAverages().sort((a, b) => b.average - a.average);
      const mostAlbumsYear = getYearWithMostAlbums(albums);

      statsBody.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Average Rating</div>
            <div class="stat-value">${avgRating}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Albums Logged</div>
            <div class="stat-value">${albums.length}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Most Albums</div>
            <div class="stat-value">${mostAlbumsYear.year} (${mostAlbumsYear.count})</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Best Year</div>
            <div class="stat-value">${yearAverages[0].year} (${yearAverages[0].average.toFixed(1)})</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Worst Year</div>
            <div class="stat-value">${yearAverages[yearAverages.length - 1].year} (${yearAverages[yearAverages.length - 1].average.toFixed(1)})</div>
          </div>
        </div>
      `;
    }
  } else {
    const year = parseInt(yearStr);
    const yearAlbums = albums.filter(a => getYear(a.date) === year);
    statsTitle.textContent = `${year} Statistics`;

    if (yearAlbums.length === 0) {
      statsBody.innerHTML = `<p>No albums logged for ${year}.</p>`;
    } else {
      const totalRating = yearAlbums.reduce((s, a) => s + parseFloat(a.rating), 0);
      const avgRating = (totalRating / yearAlbums.length).toFixed(1);
      const mostAlbumsYear = getYearWithMostAlbums(yearAlbums);

      statsBody.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Average Rating</div>
            <div class="stat-value">${avgRating}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Albums Logged</div>
            <div class="stat-value">${yearAlbums.length}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Most Albums</div>
            <div class="stat-value">${mostAlbumsYear.year} (${mostAlbumsYear.count})</div>
          </div>
        </div>
      `;
    }
  }

  statsModal.classList.remove("hidden");
}

function closeStatsModal() {
  statsModal.classList.add("hidden");
}

// -------------------- SAVE / DELETE --------------------
function saveAlbum() {
  const name = albumNameInput.value.trim();
  const artist = artistNameInput.value.trim();
  const cover = albumCoverInput.value.trim();
  const releaseYear = releaseYearInput.value.trim();
  const date = listenDateInput.value;
  const ratingValue = (albumRatingInput.value / 10).toFixed(1);
  const notes = albumNotesInput.value.trim();

  if (!name || !artist || !date) {
    alert("Please fill in album name, artist name, and date.");
    return;
  }

  if (editingId) {
    const index = albums.findIndex(a => a.id === editingId);
    if (index !== -1) {
      albums[index] = {
        ...albums[index],
        name,
        artist,
        cover,
        releaseYear,
        date,
        rating: ratingValue,
        notes
      };
    }
  } else {
    albums.push({
      id: generateId(),
      name,
      artist,
      cover,
      releaseYear,
      date,
      rating: ratingValue,
      notes
    });
  }

  saveAlbums();
  renderNavTabs();
  renderAlbums();
  closeModal();
}

function deleteAlbum() {
  if (!currentViewingId) return;

  if (confirm("Delete this album?")) {
    albums = albums.filter(a => a.id !== currentViewingId);
    saveAlbums();
    renderNavTabs();
    renderAlbums();
    closeDetailModal();
  }
}

// -------------------- EVENT LISTENERS --------------------
let searchTimeout;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => renderAlbums(), 300);
});

sortSelect.addEventListener("change", () => renderAlbums());

albumRatingInput.addEventListener("input", () => {
  ratingDisplay.textContent = (albumRatingInput.value / 10).toFixed(1);
});

addBtn.addEventListener("click", openAddModal);
cancelBtn.addEventListener("click", closeModal);
saveBtn.addEventListener("click", saveAlbum);

document.querySelector("#modal .modal-overlay").addEventListener("click", closeModal);

closeDetailBtn.addEventListener("click", closeDetailModal);
document.querySelector("#detail-modal .modal-overlay").addEventListener("click", closeDetailModal);

editBtn.addEventListener("click", () => {
  const album = albums.find(a => a.id === currentViewingId);
  if (album) openEditModal(album);
});

deleteBtn.addEventListener("click", deleteAlbum);

closeStatsBtn.addEventListener("click", closeStatsModal);
document.querySelector("#stats-modal .modal-overlay").addEventListener("click", closeStatsModal);

// -------------------- INITIALIZE --------------------
loadAlbums();
renderNavTabs();
renderAlbums();
