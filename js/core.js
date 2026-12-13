/* ================================================================
   BARPATH — Core: utilities, i18n, dates, icons, logo, storage
   ================================================================ */
'use strict';
const BP = window.BP = {};
const APP_VERSION = '2.0.0';
const SCHEMA_VERSION = 2;

/* ---------- DOM helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = v => { if (v === '' || v === null || v === undefined) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const sum = a => a.reduce((s, x) => s + (Number(x) || 0), 0);
const avg = a => { const f = a.filter(x => x !== null && x !== undefined && Number.isFinite(Number(x))); return f.length ? sum(f) / f.length : null; };
const safeDiv = (a, b) => (b ? a / b : null);
const fmtN = (v, d = 0) => (v === null || v === undefined || !Number.isFinite(v)) ? '—' : Number(v).toLocaleString(BP.lang === 'en' ? 'en-GB' : 'fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtKg = (v, d) => (v === null || v === undefined) ? '—' : fmtN(v, d ?? (v % 1 ? 1 : 0));
const fmtPct = (v, d = 0) => (v === null || v === undefined || !Number.isFinite(v)) ? '—' : fmtN(v * 100, d) + ' %';
const deepClone = o => JSON.parse(JSON.stringify(o));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- i18n : every UI string is a FR/EN pair ---------- */
BP.lang = (localStorage.getItem('bp_lang') || 'fr');
const L = (fr, en) => (BP.lang === 'en' && en !== undefined) ? en : fr;

/* ---------- Dates (local ISO yyyy-mm-dd) ---------- */
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1, 12); };
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const dow = iso => (parseISO(iso).getDay() + 6) % 7; // Monday = 0
const mondayOf = iso => addDays(iso, -dow(iso));
const DAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dayName = i => (BP.lang === 'en' ? DAYS_EN : DAYS_FR)[i];
const dayShort = i => dayName(i).slice(0, 3);
const fmtDate = (iso, opt = { day: 'numeric', month: 'short' }) => iso ? parseISO(iso).toLocaleDateString(BP.lang === 'en' ? 'en-GB' : 'fr-FR', opt) : '—';
const fmtDateLong = iso => fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString(BP.lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' });

/* ---------- Icons (stroke, 24 grid) ---------- */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M12 7v10M9 10l3-3 3 3"/>',
  core: '<path d="M12 3v18M7 7h10M6 12h12M7 17h10"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.8 4 7.2 4c2 0 3.5 1.1 4.8 2.8C13.3 5.1 14.8 4 16.8 4c3.4 0 5.6 3.4 4.4 6.7C19.5 15.4 12 20 12 20z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3"/>',
  review: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  export: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  move: '<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3z"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 21h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>',
  pen: '<path d="M3 21c3-1 5-3 7-6l7-7a2 2 0 0 0-3-3l-7 7c-3 2-5 4-6 7z"/>',
  ruler: '<path d="M12 3v18"/><path d="M8 6h4M9 10h3M8 14h4M9 18h3"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14.5c2.4 0 4 1.6 4.8 4.5"/>',
};
const icon = (n, cls = '') => `<svg viewBox="0 0 24 24" class="i ${cls}" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- Logo (original vector — olympic barbell) ---------- */
// viewBox 0 0 120 64 ; symmetric loaded barbell with sleeves & collars
function logoSymbol({ blue = '#4263EB', navy = '#142039', light = '#628BFF', mono = null } = {}) {
  const B = mono || blue, N = mono || navy, Lg = mono || light;
  return `<rect x="3" y="30" width="114" height="4" rx="2" fill="${N}"/>
  <rect x="3" y="28.5" width="11" height="7" rx="2" fill="${N}"/><rect x="106" y="28.5" width="11" height="7" rx="2" fill="${N}"/>
  <rect x="14" y="21" width="5" height="22" rx="1.8" fill="${Lg}"/><rect x="101" y="21" width="5" height="22" rx="1.8" fill="${Lg}"/>
  <rect x="19.5" y="13" width="6.5" height="38" rx="2.2" fill="${N}"/><rect x="94" y="13" width="6.5" height="38" rx="2.2" fill="${N}"/>
  <rect x="26.5" y="5" width="8.5" height="54" rx="2.8" fill="${B}"/><rect x="85" y="5" width="8.5" height="54" rx="2.8" fill="${B}"/>
  <rect x="35.5" y="25" width="4" height="14" rx="1.5" fill="${N}"/><rect x="80.5" y="25" width="4" height="14" rx="1.5" fill="${N}"/>`;
}
const logoSVG = (opts = {}) => `<svg viewBox="0 0 120 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="BARPATH">${logoSymbol(opts)}</svg>`;
function logoHorizontalSVG({ dark = false, mono = false } = {}) {
  const txt = dark ? '#FFFFFF' : '#142039';
  const o = mono ? { mono: txt } : dark ? { navy: '#DCE7FA', blue: '#628BFF', light: '#A9BEFF' } : {};
  return `<svg viewBox="0 0 420 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="BARPATH"><g>${logoSymbol(o)}</g><text x="138" y="43" font-family="Inter,Manrope,-apple-system,Segoe UI,Arial,sans-serif" font-size="34" font-weight="800" letter-spacing="6" fill="${txt}">BARPATH</text></svg>`;
}
// Square app icon (no rounded corners: the OS applies its own mask)
function appIconSVG(size = 1024) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F1F5FC"/><stop offset="1" stop-color="#D9E5FA"/></linearGradient>
  <radialGradient id="gl" cx=".3" cy=".22" r=".8"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
  <filter id="sh" x="-40%" y="-120%" width="180%" height="340%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#2946C7" flood-opacity=".18"/></filter></defs>
  <rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#gl)"/>
  <g filter="url(#sh)" transform="translate(152 320) scale(6)">${logoSymbol({ blue: '#4263EB', navy: '#142039', light: '#628BFF' })}</g></svg>`;
}

/* ---------- Toasts ---------- */
function toast(msg, kind = 'ok', ms = 2600) {
  let w = $('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; w.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
}

/* ================================================================
   STORAGE — IndexedDB (structured data + videos) / localStorage (prefs)
   ================================================================ */
const DB_NAME = 'barpath', DB_VER = 2;
let _db = null;
function idbOpen() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('IndexedDB unavailable'));
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => { const db = r.result; for (const st of ['kv', 'videos', 'motion', 'thumbs']) if (!db.objectStoreNames.contains(st)) db.createObjectStore(st); };
    r.onsuccess = () => { _db = r.result; res(_db); };
    r.onerror = () => rej(r.error);
  });
}
function idbReq(store, mode, fn) {
  return new Promise((res, rej) => {
    if (!_db) return rej(new Error('DB not open'));
    const tx = _db.transaction(store, mode); const st = tx.objectStore(store); const rq = fn(st);
    tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
  });
}
const idbGet = (store, k) => idbReq(store, 'readonly', s => s.get(k));
const idbPut = (store, k, v) => idbReq(store, 'readwrite', s => s.put(v, k));
const idbDel = (store, k) => idbReq(store, 'readwrite', s => s.delete(k));
const idbKeys = store => idbReq(store, 'readonly', s => s.getAllKeys());

BP.storage = { mode: 'idb', ok: true, lastSaved: null, error: null };
async function loadState() {
  try { await idbOpen(); const s = await idbGet('kv', 'state'); return s || null; }
  catch (e) {
    BP.storage.mode = 'local'; console.warn('IDB fallback', e);
    try { const raw = localStorage.getItem('bp_state'); return raw ? JSON.parse(raw) : null; } catch (e2) { BP.storage.ok = false; BP.storage.error = String(e2); return null; }
  }
}
async function persist() {
  const S = BP.S; if (!S) return;
  S.meta.lastSaved = new Date().toISOString();
  try {
    if (BP.storage.mode === 'idb') await idbPut('kv', 'state', S);
    else localStorage.setItem('bp_state', JSON.stringify(S));
    BP.storage.ok = true; BP.storage.error = null; BP.storage.lastSaved = S.meta.lastSaved;
  } catch (e) {
    BP.storage.ok = false; BP.storage.error = String(e && e.message || e);
    toast(L('Erreur de sauvegarde : ', 'Save error: ') + BP.storage.error, 'err', 5000);
  }
  BP.ui && BP.ui.updateSaveIndicator && BP.ui.updateSaveIndicator();
}
const persistSoon = debounce(persist, 350);
function commit(msg) { if (msg) logChange(msg); persistSoon(); }
function logChange(msg) {
  const S = BP.S; S.changes = S.changes || [];
  S.changes.unshift({ id: uid('chg'), ts: new Date().toISOString(), msg, athleteId: S.activeAthleteId });
  if (S.changes.length > 600) S.changes.length = 600;
}
// Video blobs
async function saveVideoBlob(id, blob) { if (BP.storage.mode !== 'idb') throw new Error(L('Stockage vidéo indisponible (IndexedDB requis)', 'Video storage unavailable (IndexedDB required)')); await idbPut('videos', id, blob); }
const getVideoBlob = id => (BP.storage.mode === 'idb' ? idbGet('videos', id) : Promise.resolve(null));
const deleteVideoBlob = id => (BP.storage.mode === 'idb' ? idbDel('videos', id) : Promise.resolve());

/* ---------- File helpers ---------- */
function downloadBlob(blob, name) {
  const a = document.createElement('a'); const url = URL.createObjectURL(blob);
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
function readFileAs(file, how = 'text') {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); how === 'text' ? r.readAsText(file) : how === 'dataurl' ? r.readAsDataURL(file) : r.readAsArrayBuffer(file); });
}
function pickFile(accept) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
}
async function resizeImage(file, max = 320) {
  const url = await readFileAs(file, 'dataurl');
  return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .86)); }; img.onerror = () => res(null); img.src = url; });
}

Object.assign(BP, { idbGet, idbPut, idbDel, $, $$, esc, uid, clamp, num, sum, avg, safeDiv, fmtN, fmtKg, fmtPct, deepClone, debounce, L, toISO, parseISO, todayISO, addDays, diffDays, dow, mondayOf, dayName, dayShort, fmtDate, fmtDateLong, monthName, icon, IC, logoSVG, logoSymbol, logoHorizontalSVG, appIconSVG, toast, loadState, persist, persistSoon, commit, logChange, saveVideoBlob, getVideoBlob, deleteVideoBlob, idbKeys, downloadBlob, readFileAs, pickFile, resizeImage, APP_VERSION, SCHEMA_VERSION });
