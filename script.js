// Updated script with region filter

/* === CONFIG === */
const API_URL =
  "https://sheetdb.io/api/v1/gktu7o7lhr3gv";
const ITEMS_PER_PAGE_DEFAULT = 3;

/* === DOM refs === */
const body = document.body;
const navbar = document.querySelector(".navbar");

/* --- wrapper utama --- */
const mainWrap = document.createElement("div");
mainWrap.className = "main-wrap";
navbar.insertAdjacentElement("afterend", mainWrap);

/* --- controls --- */
const controls = document.createElement("div");
controls.className = "controls";
mainWrap.appendChild(controls);

/* kategori filter */
const filterSelect = document.createElement("select");
filterSelect.className = "filter";
filterSelect.innerHTML = `<option value="all">Semua Kategori</option>`;
controls.appendChild(filterSelect);

/* region filter */
const regionSelect = document.createElement("select");
regionSelect.className = "filter-region";
regionSelect.innerHTML = `<option value="all">Semua Region</option>`;
controls.appendChild(regionSelect);

/* search */
const searchInput = document.createElement("input");
searchInput.className = "search";
searchInput.placeholder = "Cari judul atau isi berita...";
controls.appendChild(searchInput);

/* per-page */
const perPageSelect = document.createElement("select");
perPageSelect.className = "per-page";
perPageSelect.innerHTML = `
  <option value="3">3 per halaman</option>
  <option value="5">5 per halaman</option>
  <option value="10">10 per halaman</option>
`;
controls.appendChild(perPageSelect);

/* kontainer berita */
const listEl = document.createElement("div");
listEl.id = "news-list";
mainWrap.appendChild(listEl);

/* pagination */
const paginationEl = document.createElement("div");
paginationEl.className = "pagination";
mainWrap.appendChild(paginationEl);

/* state */
let newsData = [];
let filteredData = [];
let currentPage = 1;
let itemsPerPage = ITEMS_PER_PAGE_DEFAULT;
let categories = new Set();
let regions = new Set();

/* event */
filterSelect.addEventListener("change", () => {
  currentPage = 1;
  applyFiltersAndRender();
});
regionSelect.addEventListener("change", () => {
  currentPage = 1;
  applyFiltersAndRender();
});
searchInput.addEventListener("input", () => {
  currentPage = 1;
  applyFiltersAndRender();
});
perPageSelect.addEventListener("change", (e) => {
  itemsPerPage = parseInt(e.target.value);
  currentPage = 1;
  render();
});

/* --- skeleton loader --- */
function showSkeleton(count = itemsPerPage) {
  listEl.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const sk = document.createElement("div");
    sk.className = "skel-card";
    sk.innerHTML = `
      <div class="skel-img skeleton"></div>
      <div class="skel-line skeleton"></div>
      <div class="skel-line short skeleton"></div>
      <div class="skel-line skeleton" style="width:80%"></div>
    `;
    listEl.appendChild(sk);
  }
}

/* date formatter */
function formatDate(dateString) {
  try {
    const d = new Date(dateString);
    if (isNaN(d)) return dateString;
    return d.toLocaleString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

/* --- load news --- */
async function loadNews() {
  showSkeleton();
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);

    const data = await res.json();
    newsData = Array.isArray(data) ? data : [];

    newsData = newsData.filter(n => n.publish === "TRUE");

    newsData.sort((a, b) => Number(b.id) - Number(a.id));

    categories = new Set(newsData.map((n) => n.category).filter(Boolean));
    regions = new Set(newsData.map((n) => n.region).filter(Boolean));

    populateFilters();
    applyFiltersAndRender();
  } catch (e) {
    console.error(e);
    listEl.innerHTML = `<div style="padding:16px;background:white;border-radius:8px;color:red;">Gagal memuat berita.</div>`;
  }
}

/* populate kategori + region */
function populateFilters() {
  [...filterSelect.querySelectorAll("option")].forEach((o) => {
    if (o.value !== "all") o.remove();
  });
  [...regionSelect.querySelectorAll("option")].forEach((o) => {
    if (o.value !== "all") o.remove();
  });

  [...categories].sort().forEach((c) => {
    const op = document.createElement("option");
    op.value = c;
    op.textContent = c;
    filterSelect.appendChild(op);
  });

  [...regions].sort().forEach((r) => {
    const op = document.createElement("option");
    op.value = r;
    op.textContent = r;
    regionSelect.appendChild(op);
  });
}

/* apply all filters */
function applyFiltersAndRender() {
  const cat = filterSelect.value;
  const reg = regionSelect.value;
  const q = searchInput.value.trim().toLowerCase();

  filteredData = newsData.filter((n) => {
    if (cat !== "all" && n.category !== cat) return false;
    if (reg !== "all" && n.region !== reg) return false;

    if (q) {
      const hay = `${n.title} ${n.content} ${n.region}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  render();
}

/* render list */
function render() {
  listEl.innerHTML = "";
  paginationEl.innerHTML = "";

  const total = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(total / itemsPerPage));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * itemsPerPage;
  const pageItems = filteredData.slice(start, start + itemsPerPage);

  if (!pageItems.length) {
    listEl.innerHTML = `<div style='padding:16px;background:white;border-radius:8px;'>Tidak ada berita.</div>`;
    return;
  }

  pageItems.forEach((item) => {

    const arrayLinks = item.photos.split(",").map(link => link.trim());
    const drive = convertDriveLink(arrayLinks[0]);
    const img = driveToImage(drive);    

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class='meta'>
        <div>${item.category || "Umum"}</div>
        <div>${item.region || "-"} • ${formatDate(item.created_date)}</div>
      </div>
      <h2 class='title'>${item.title}</h2>
      <div class='img-wrap'>
        <img src='${img}' alt='news' />
      </div>
      <div class='content'>
        <p>${item.content || ""}</p>
      </div>
      <div class="footer">
        <div class="read-btn" onclick="getNewsData(${item.id})">
            Baca Selengkapnya
        </div>
      </div>
    `;
    listEl.appendChild(card);
  });

  renderPagination(totalPages);  
}

/* pagination */
function renderPagination(totalPages) {
  if (totalPages <= 1) return;

  const prev = document.createElement("button");
  prev.className = "page-btn";
  prev.textContent = "Prev";
  prev.disabled = currentPage === 1;
  prev.addEventListener("click", () => {
    currentPage--;
    render();
  });
  paginationEl.appendChild(prev);

  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;
    btn.className = "page-btn";
    if (i === currentPage) btn.classList.add("active");
    btn.addEventListener("click", () => {
      currentPage = i;
      render();
    });
    paginationEl.appendChild(btn);
  }

  const next = document.createElement("button");
  next.className = "page-btn";
  next.textContent = "Next";
  next.disabled = currentPage === totalPages;
  next.addEventListener("click", () => {
    currentPage++;
    render();
  });
  paginationEl.appendChild(next);
}

loadNews();

function getNewsData(data) {
  window.scrollTo(0, 0);

  const item = newsData.find(n => n.id == data);

  console.log(data);
  console.log(newsData);
  console.log(item);
  
  document.querySelector(".main-wrap").innerHTML = "";

  const mainNews = document.createElement("div");
  mainNews.id = "news-main";
  mainWrap.appendChild(mainNews);

  const back = document.createElement("div");
  back.className = "back-top";
  back.innerHTML = `<div class="back-btn" onclick="goHome()">
            < Kembali ke Beranda
        </div>`;
  mainNews.appendChild(back);

  const arrayLinks = item.photos.split(",").map(link => link.trim());
  const drive = convertDriveLink(arrayLinks[0]);
  const img = driveToImage(drive);    

  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
      <h2 class='title-main'>${item.title}</h2>
      <div class='meta-main'>
        <div>Penulis : ${item.created_by}</div>
        <div>Kategori : ${item.category || "Umum"}</div>
        <div>Wilayah : ${item.region || "-"}</div>
        <div>Waktu : ${(item.created_date)}</div>
      </div>
      <div class='img-wrap-main'>
        <img src='${img}' alt='news' />
      </div>
      <div class='content'>
        <p>${item.full_content_html || ""}</p>
      </div>
    `;
  mainNews.appendChild(card);
}

function goHome() {
  mainWrap.innerHTML = "";
  mainWrap.appendChild(controls);
  mainWrap.appendChild(listEl);
  mainWrap.appendChild(paginationEl);

  applyFiltersAndRender();
}

function convertDriveLink(url) {
  if (!url) return "";

  let fileId = "";

  // Format: /file/d/FILE_ID/view
  if (url.includes("/file/d/")) {
    fileId = url.split("/file/d/")[1].split("/")[0];
  }

  // Format: open?id=FILE_ID
  else if (url.includes("open?id=")) {
    fileId = url.split("open?id=")[1].split("&")[0];
  }

  // Jika tidak cocok
  else {
    return url;
  }

  return "https://drive.google.com/uc?export=view&id=" + fileId;
}

function driveToImage(url) {
  const id = url.match(/[-\w]{25,}/);
  return id ? `https://lh3.googleusercontent.com/d/${id[0]}` : url;
}