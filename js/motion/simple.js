/* ================================================================
   BARPATH — ANALYSE VIDÉO (vue simple)
   1. Choisir une vidéo  2. Vérifier le disque  3. Analyse en direct pendant la lecture
   4. Rapport : note globale /100 + critères, à corriger, revoir avec l'analyse
   ================================================================ */
const SA = {};
SA.MOVES = () => [['snatch', L('Arraché', 'Snatch')], ['power_snatch', L('Arraché force', 'Power snatch')], ['clean', L('Épaulé', 'Clean')], ['power_clean', L('Épaulé force', 'Power clean')], ['split_jerk', L('Jeté', 'Jerk')], ['cj', L('Épaulé-jeté', 'Clean & jerk')], ['front_squat', L('Squat avant', 'Front squat')], ['back_squat', L('Squat arrière', 'Back squat')]];
SA.moveLabel = id => (SA.MOVES().find(m => m[0] === id) || [, MV.moveName(id)])[1];
SA.missing = () => ['SIG', 'MP4', 'VIO', 'BTC', 'POSE', 'BIO', 'SCORE', 'KB', 'MI', 'COACH', 'MA', 'MV', 'MX'].filter(n => { try { return new Function('return typeof ' + n)() === 'undefined'; } catch (e) { return true; } });
SA.timeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
// ---- disc detection on the current frame (main thread, no worker) ----
SA.grab = (v, x, y, w, h, s) => { const c = SA._gc || (SA._gc = document.createElement('canvas')); const W = Math.max(8, Math.round(w * s)), H = Math.max(8, Math.round(h * s)); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, x, y, w, h, 0, 0, W, H); return { g: BTC.gray(g.getImageData(0, 0, W, H).data, W, H), w: W, h: H }; };
SA.fitCircle = (v, c) => { const VW = v.videoWidth, VH = v.videoHeight; const half = c.r * 1.5; const x0 = Math.max(0, Math.floor(c.x - half)), y0 = Math.max(0, Math.floor(c.y - half)), w = Math.min(VW - x0, Math.ceil(2 * half)), h = Math.min(VH - y0, Math.ceil(2 * half)); const s = Math.min(1, 320 / Math.max(w, h));
  const f = SA.grab(v, x0, y0, w, h, s); const rf = BTC.refineCircle(f.g, f.w, f.h, (c.x - x0) * s - 0.5, (c.y - y0) * s - 0.5, c.r * s); const nx = (rf.x + 0.5) / s + x0, ny = (rf.y + 0.5) / s + y0, nr = rf.r / s;
  return Math.hypot(nx - c.x, ny - c.y) < c.r * 0.3 && Math.abs(nr - c.r) < c.r * 0.2 ? { x: nx, y: ny, r: nr } : c; };
SA.candidates = (v, near) => { const VW = v.videoWidth, VH = v.videoHeight, md = Math.min(VW, VH);
  let x0 = 0, y0 = 0, w = VW, h = VH; if (near) { const half = md * 0.3; x0 = Math.max(0, near[0] - half); y0 = Math.max(0, near[1] - half); w = Math.min(VW - x0, 2 * half); h = Math.min(VH - y0, 2 * half); }
  const s = Math.min(1, (near ? 320 : 480) / Math.max(w, h)); const f = SA.grab(v, x0, y0, w, h, s);
  const rmin = Math.max(5, Math.round(md * s * 0.035)), rmax = Math.round(md * s * (near ? 0.3 : 0.32)); let C = BTC.hough(f.g, f.w, f.h, rmin, Math.max(rmin + 2, rmax), null).map(c => ({ x: (c.x + 0.5) / s + x0, y: (c.y + 0.5) / s + y0, r: c.r / s, score: c.score }));
  // drop near-duplicates (concentric rings, hub) keeping the best
  // concentric circles (hub, label, tag inside a plate): keep the OUTER edge = the plate itself
  const out = []; C.sort((a2, b2) => b2.score - a2.score).forEach(c => { const i = out.findIndex(o => Math.hypot(o.x - c.x, o.y - c.y) < Math.max(o.r, c.r) * 0.6);
    if (i < 0) out.push(c); else if (c.r > out[i].r * 1.35 && c.score >= out[i].score * 0.5) out[i] = Object.assign({}, c, { score: Math.max(c.score, out[i].score) }); });
  return out.slice(0, 6).map(c => { try { return Object.assign(SA.fitCircle(v, c), { score: c.score }); } catch (e) { return c; } }); };
SA.detect = (v, near) => { let C = SA.candidates(v, near); if (near) C = C.filter(c => Math.hypot(c.x - near[0], c.y - near[1]) < c.r * 0.7).sort((a, b) => Math.hypot(a.x - near[0], a.y - near[1]) - Math.hypot(b.x - near[0], b.y - near[1])); return C[0] || null; };
// The plate on the barbell is the one that MOVES during the video: compare each candidate's area between the
// start frame and later frames (plates stored on a rack or on the floor stay still).
SA.motionRank = async (v, C, t0) => { if (!C.length) return C; const VW = v.videoWidth, VH = v.videoHeight; const s = Math.min(1, 240 / Math.max(VW, VH));
  const box = (f, c) => { const r = Math.max(2, c.r * s * 0.8), cx = c.x * s, cy = c.y * s; let sum0 = 0, n = 0; const out = []; for (let y = Math.max(0, Math.round(cy - r)); y < Math.min(f.h, Math.round(cy + r)); y += 2) for (let x = Math.max(0, Math.round(cx - r)); x < Math.min(f.w, Math.round(cx + r)); x += 2) { out.push(f.g[y * f.w + x]); } return out; };
  const f0 = SA.grab(v, 0, 0, VW, VH, s); const ref = C.map(c => box(f0, c)); const end = v.duration - 0.05; const times = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(q => t0 + q * (end - t0)).filter(t => t > t0 + 0.1);
  const mot = C.map(() => 0);
  for (const t of times) { try { await SA.timeout(VIO.seek(v, t), 3000, 'seek'); } catch (e) { continue; } const f = SA.grab(v, 0, 0, VW, VH, s); C.forEach((c, i) => { const b = box(f, c), a = ref[i]; let d = 0; for (let j = 0; j < Math.min(a.length, b.length); j++) d += Math.abs(a[j] - b[j]); mot[i] = Math.max(mot[i], d / Math.max(1, a.length)); }); }
  try { await SA.timeout(VIO.seek(v, t0), 3000, 'seek'); } catch (e) { }
  const mx = Math.max(...mot, 1e-6); C.forEach((c, i) => { c.motion = mot[i] / mx; c.rank = c.score * (0.15 + c.motion); });
  return C.slice().sort((a, b) => b.rank - a.rank); };
// ---- score summary from the scoring engine ----
SA.summary = (A, ri) => { const rep = A.result.reps[ri]; if (!rep || !rep.score) return null; const sc = rep.score; const ev = sc.dims.filter(d => d.score != null);
  const nScored = sc.checklist.filter(c => c.score != null).length; let note = sc.mqs, partial = false; if (note == null && ev.length && nScored >= 2) { note = Math.round(sum(ev.map(d => d.score * d.w)) / sum(ev.map(d => d.w))); partial = true; }
  const dqs = A.result.calibSuspect ? 0 : (A.result.dqs || 0); const rel = dqs >= 75 && sc.coverage >= .75 ? ['high', L('élevée', 'high')] : dqs >= 55 && sc.coverage >= .5 ? ['medium', L('moyenne', 'medium')] : ['low', L('faible', 'low')];
  const label = note == null ? '' : note >= 85 ? L('Excellent', 'Excellent') : note >= 70 ? L('Bon', 'Good') : note >= 55 ? L('Correct', 'Fair') : L('À travailler', 'Needs work');
  const waitBaseline = sc.checklist.some(c => c.value != null && c.conf && c.conf.level !== 'na' && c.score == null);
  return { note, partial, rel, label, waitBaseline, dims: sc.dims, ev: nScored, checklist: sc.checklist, coverage: sc.coverage }; };
SA.ring = (v, size = 132) => { const r = size / 2 - 9, c = 2 * Math.PI * r, p = v == null ? 0 : Math.max(0, Math.min(100, v)) / 100; const col = MV.mqsColor(v);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--mineral)" stroke-width="12"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-size="${size * .3}" font-weight="800" fill="${col}">${v == null ? '—' : v}</text><text x="50%" y="72%" text-anchor="middle" font-size="${size * .1}" fill="#64748B">/ 100</text></svg>`; };
SA.DIM_FR = { 'Bar Path Efficiency': 'Trajectoire de la barre', 'Catch & Lockout': 'Réception et verrouillage', 'Concentric Velocity': 'Vitesse de remontée', 'Depth & Position': 'Profondeur et position', 'Dip Mechanics': 'Flexion (dip)', 'Drive Mechanics': 'Impulsion (drive)', 'First Pull': 'Premier tirage', 'Lockout': 'Verrouillage', 'Pull Under & Timing': 'Passage sous la barre', 'Push Under & Timing': 'Passage sous la barre', 'Rack Reception': 'Réception en rack', 'Second Pull': 'Second tirage', 'Second Pull & Extension': 'Second tirage et extension', 'Setup': 'Départ', 'Setup & First Pull': 'Départ et premier tirage', 'Split Position': 'Fente', 'Stabilization': 'Stabilisation', 'Transition': 'Transition', 'Turnover & Timing': 'Passage sous la barre' };
SA.dim = n => BP.lang === 'en' ? n : (SA.DIM_FR[n] || n);
SA.KEYS = ['bar_vy_max', 'bar_h_max', 'bar_x_fwd', 't_under', 'bar_drop', 'dip_depth', 'drive_dx', 'split_len', 'sq_depth', 'sq_mcv', 'knee_catch'];

BP.views.analyse = {
  title: L('Analyse vidéo', 'Video analysis'), s: null,
  render(p) {
    const miss = SA.missing();
    if (miss.length) return `<div class="note warn">${L('Fichiers de l\'application manquants : ', 'Missing app files: ')}<b>${miss.join(', ')}</b>. ${L('Vérifiez que le dossier <code>js/motion/</code> a bien été déposé sur GitHub (tous les fichiers), puis rechargez la page.', 'Check that the <code>js/motion/</code> folder was fully uploaded to GitHub, then reload.')}</div>`;
    if (p.a && (!this.s || !this.s.A || this.s.A.id !== p.a)) { const A = BP.S.motion.analyses.find(x => x.id === p.a && x.result); if (A) this.s = { step: 'done', A, movement: A.movement, load: A.load, ri: Math.max(0, COACH.repMain(A)), fromHistory: true }; }
    const s = this.s; if (!s || s.step === 'pick') return this.vPick();
    return `<div class="sa-grid"><div><div class="mi-stage sa-stage" id="saStage"><video id="saV" playsinline muted preload="auto"></video><canvas id="saC"></canvas><div class="mi-hud" id="saHud"></div><div class="sa-msg" id="saMsg"></div></div><div id="saCtrl"></div></div><div id="saPanel"></div></div>`;
  },
  vPick() { const ans = MI.analyses().filter(a => a.status === 'completed' && a.result).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 6);
    return `<div class="sa-hero card"><div class="sa-hero-ic">${icon('scan')}</div><h2>${L('Analyser un mouvement', 'Analyse a lift')}</h2><p class="meta">${L('Choisissez une vidéo filmée de profil. L\'analyse se fait sur votre téléphone, rien n\'est envoyé sur Internet.', 'Pick a side-view video. Analysis runs on your phone, nothing is uploaded.')}</p>
      <label class="btn primary lg sa-pick">${icon('upload')}${L('Choisir une vidéo', 'Choose a video')}<input type="file" id="saFile" accept="video/*"></label>
      <ul class="sa-tips"><li>${L('Caméra fixe, <b>de profil</b>, athlète et disque entièrement visibles', 'Static camera, <b>side view</b>, athlete and plate fully visible')}</li><li>${L('<b>60 images/s</b> si possible', '<b>60 fps</b> if possible')}</li><li>${L('Une seule répétition par vidéo, c\'est idéal', 'One rep per video is ideal')}</li></ul></div>
      ${ans.length ? `<div class="section-h mt"><h2>${L('Analyses récentes', 'Recent analyses')}</h2></div><div class="stack">${ans.map(a => { const sm = SA.summary(a, Math.max(0, COACH.repMain(a))); return `<a class="list-btn" href="#/analyse?a=${a.id}"><span class="sa-mini" style="color:${MV.mqsColor(sm && sm.note)}">${sm && sm.note != null ? sm.note : '—'}</span><div style="flex:1;min-width:0"><b style="font-size:14px">${esc(SA.moveLabel(a.movement))}${a.load ? ' · ' + fmtKg(a.load) + ' kg' : ''}</b><small style="display:block">${esc(new Date(a.createdAt).toLocaleDateString())}${sm && sm.label ? ' · ' + esc(sm.label) : ''}</small></div>${icon('right')}</a>`; }).join('')}</div>` : ''}`; },
  mount(el) {
    const s = this.s; const fi = $('#saFile', el);
    if (fi) fi.onchange = () => { const f = fi.files && fi.files[0]; if (!f) return; this.open(f); };
    if (!s || s.step === 'pick') return;
    const v = $('#saV', el); v.muted = true; v.defaultMuted = true; v.playsInline = true; this.panel(); this.ctrl();
    const src = s.url ? Promise.resolve(s.url) : (s.A ? getVideoBlob(s.A.videoId).then(b => b ? (s.url = URL.createObjectURL(b)) : null).catch(() => null) : Promise.resolve(null));
    src.then(url => { if (!url) { this.msg(L('Vidéo d\'origine absente de cet appareil : le rapport reste disponible.', 'Original video not on this device: the report is still available.')); return; } v.src = url; v.load(); });
    let loaded = false; const to = setTimeout(() => { if (!loaded && s.url) { this.msg(L('La vidéo ne se charge pas. Format non pris en charge par ce navigateur ? (iPhone → Android : choisir « Le plus compatible » dans Réglages › Appareil photo › Formats)', 'The video does not load. Unsupported format? (iPhone → Android: choose "Most Compatible" in Settings › Camera › Formats)')); } }, 15000);
    v.addEventListener('loadedmetadata', async () => { loaded = true; clearTimeout(to); MV.fitStage($('#saStage'), v.videoWidth, v.videoHeight); s.dims = [v.videoWidth, v.videoHeight]; s.dur = v.duration;
      if (s.step === 'loading') { s.step = 'ready'; this.panel(); this.ctrl(); }
      // make the first frame decodable (iOS) then show it
      if (v.readyState < 2) { try { await v.play(); v.pause(); } catch (e) { } }
      v.currentTime = s.step === 'done' && s.P ? s.P.raw.t[0] : (s.t0 || 0.01); });
    v.addEventListener('error', () => { clearTimeout(to); this.msg(VIO.formatError(s.file || {}, v.error)); });
    v.addEventListener('seeked', () => { this.draw(); if (s.step === 'ready' && !s.disc && !s.detectTried) { s.detectTried = true; this.autoDetect(); } });
    v.addEventListener('timeupdate', () => { const r = $('#saSeek'); if (r && v.duration && s.step !== 'live') r.value = v.currentTime / v.duration * 1000; if (v.paused) this.draw(); });
    v.addEventListener('play', () => { const loop = () => { if (v.paused || this.s !== s || !document.body.contains(v)) return; this.draw(); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => loop()); else requestAnimationFrame(loop); }; if (s.step === 'done') loop(); });
    const c = $('#saC', el); let pd = null;
    c.addEventListener('pointerdown', e => { if (s.step !== 'ready') return; const p = this.toVid(e); pd = { x: e.clientX, y: e.clientY, drag: s.disc && Math.hypot(p[0] - s.disc.x, p[1] - s.disc.y) <= s.disc.r * 1.1, off: s.disc ? [s.disc.x - p[0], s.disc.y - p[1]] : [0, 0], moved: false }; if (pd.drag) { c.setPointerCapture(e.pointerId); e.preventDefault(); } });
    c.addEventListener('pointermove', e => { if (!pd || !pd.drag) return; if (Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 6) pd.moved = true; if (!pd.moved) return; e.preventDefault(); const p = this.toVid(e); s.disc.x = p[0] + pd.off[0]; s.disc.y = p[1] + pd.off[1]; s.disc.auto = false; this.draw(); });
    c.addEventListener('pointerup', e => { if (s.step !== 'ready' || !pd) return; const d = pd; pd = null; if (d.drag && d.moved) { s.t0 = $('#saV').currentTime; return; } if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; this.tapDisc(this.toVid(e)); });
    new ResizeObserver(() => this.draw()).observe($('#saStage', el));
    if (s.step === 'done' && s.A && !s.P) { MV.prep(s.A).then(P => { s.P = P; this.draw(); }); }
  },
  unmount() { const s = this.s; if (s && s.live && !s.live.stopped) this.stopLive(true); const v = $('#saV'); if (v) try { v.pause(); } catch (e) { } },
  open(file) { const old = this.s; if (old && old.url) URL.revokeObjectURL(old.url); this.s = { step: 'loading', file, url: URL.createObjectURL(file), movement: (old && old.movement) || MV.guessFromName(file.name).movement || 'snatch', load: old ? old.load : null, t0: 0.01, rate: 0.25 }; if (location.hash.includes('?')) location.hash = '#/analyse'; UI.refresh(); },
  msg(t) { const m = $('#saMsg'); if (m) { m.textContent = t || ''; m.style.display = t ? 'block' : 'none'; } },
  geom() { const v = $('#saV'), c = $('#saC'); if (!v || !c) return null; const r = c.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); const W = r.width * dpr, H = r.height * dpr; const vw = v.videoWidth || 1, vh = v.videoHeight || 1; const sc = Math.min(W / vw, H / vh); return { W, H, dpr, s: sc, ox: (W - vw * sc) / 2, oy: (H - vh * sc) / 2, r }; },
  toVid(e) { const G = this.geom(); const r = G.r; return [((e.clientX - r.left) * G.dpr - G.ox) / G.s, ((e.clientY - r.top) * G.dpr - G.oy) / G.s]; },
  /* ---------- panels ---------- */
  panel() { const s = this.s, el = $('#saPanel'); if (!el) return;
    if (s.step === 'loading') { el.innerHTML = `<div class="card"><h3>${L('Chargement de la vidéo…', 'Loading video…')}</h3><div class="progress mt-s"><i style="width:40%"></i></div></div>`; return; }
    if (s.step === 'ready') { el.innerHTML = `<div class="card"><h3>1 · ${L('Mouvement', 'Lift')}</h3><div class="sa-chips mt-s">${SA.MOVES().map(([k, l]) => `<button class="chip ${s.movement === k ? 'blue' : ''}" data-sa="move" data-m="${k}">${esc(l)}</button>`).join('')}</div>
        <label class="f mt">${L('Charge (kg, facultatif)', 'Load (kg, optional)')}<input class="input" id="saLoad" type="number" inputmode="decimal" step="0.5" value="${s.load ?? ''}" style="max-width:160px"></label></div>
      <div class="card mt"><h3>2 · ${L('Disque', 'Plate')}</h3><p class="meta">${s.disc ? L('Le cercle <b style="color:#4263EB">bleu</b> doit entourer le disque <b>de la barre</b>. Si ce n\'est pas le bon, <b>touchez le bon disque</b> sur la vidéo (les cercles blancs sont d\'autres disques trouvés).', 'The <b style="color:#4263EB">blue</b> circle must surround the plate <b>on the barbell</b>. If not, <b>tap the right plate</b> on the video (white circles are other plates found).') : L('<b>Touchez le centre du disque de la barre</b> sur la vidéo.', '<b>Tap the centre of the barbell plate</b> on the video.')}</p>
        ${s.disc ? `<label class="f mt-s">${L('Taille du cercle : ajustez pour qu\'il épouse le bord du disque', 'Circle size: adjust so it follows the plate edge')}<input type="range" id="saRad" min="${Math.round(Math.min(...(s.dims || [720, 720])) * 0.03)}" max="${Math.round(Math.min(...(s.dims || [720, 720])) * 0.4)}" step="0.5" value="${s.disc.r.toFixed(1)}"></label><div class="row mt-s" style="flex-wrap:wrap;gap:6px"><span class="meta">${L('Déplacer :', 'Move:')}</span><button class="btn icon sm" data-sa="nudge" data-dx="-1" data-dy="0" aria-label="←">←</button><button class="btn icon sm" data-sa="nudge" data-dx="0" data-dy="-1" aria-label="↑">↑</button><button class="btn icon sm" data-sa="nudge" data-dx="0" data-dy="1" aria-label="↓">↓</button><button class="btn icon sm" data-sa="nudge" data-dx="1" data-dy="0" aria-label="→">→</button><span class="meta">${L('ou faites glisser le cercle', 'or drag the circle')}</span></div>` : ''}</div>
      <button class="btn primary lg mt sa-go" data-sa="go" ${s.disc ? '' : 'disabled'}>${icon('play')}${L('Lancer l\'analyse', 'Start analysis')}</button>
      <button class="btn ghost mt sa-go" data-sa="new">${L('Choisir une autre vidéo', 'Choose another video')}</button>`; }
    else if (s.step === 'live') { el.innerHTML = `<div class="card"><div class="card-h"><h3>${L('Analyse en cours', 'Analysing')}</h3><span class="chip blue" id="saPct">0 %</span></div><div class="progress mt-s"><i id="saBar" style="width:0%"></i></div>
        <div class="mi-live mt" id="saLive"></div><p class="meta mt-s" id="saNote">${esc(s.live && s.live.note || '')}</p></div>
      <div class="row mt"><button class="btn primary" data-sa="stop">${icon('check')}${L('Terminer ici', 'Finish here')}</button><button class="btn ghost" data-sa="cancel">${L('Annuler', 'Cancel')}</button></div>`; }
    else if (s.step === 'computing') { el.innerHTML = `<div class="card"><h3>${L('Calcul du rapport…', 'Computing report…')}</h3><div class="progress mt-s"><i style="width:90%"></i></div></div>`; }
    else if (s.step === 'done') el.innerHTML = this.report();
    el.onclick = e => { const b = e.target.closest('[data-sa]'); if (b) this.act(b); };
    const ld = $('#saLoad', el); if (ld) ld.oninput = () => { s.load = num(ld.value); };
    const rd = $('#saRad', el); if (rd) rd.oninput = () => { if (s.disc) { s.disc.r = +rd.value; s.disc.auto = false; this.draw(); } };
  },
  ctrl() { const s = this.s, el = $('#saCtrl'); if (!el) return;
    if (s.step === 'ready') el.innerHTML = `<p class="meta mt-s">${L('Placez la vidéo juste avant le mouvement :', 'Move the video just before the lift:')}</p><input type="range" id="saSeek" min="0" max="1000" value="0" style="width:100%"><div class="row mt-s"><button class="btn icon sm" data-sa="step" data-d="-1">${icon('left')}</button><button class="btn icon sm" data-sa="step" data-d="1">${icon('right')}</button><button class="btn sm" data-sa="detect">${icon('sparkle')}${L('Détecter le disque', 'Detect plate')}</button></div>`;
    else if (s.step === 'done') el.innerHTML = `<div class="row mt-s" style="flex-wrap:wrap"><button class="btn primary" data-sa="replay">${icon('play')}${L('Revoir avec l\'analyse', 'Replay with analysis')}</button><div class="seg">${[0.25, 0.5, 1].map(r => `<button class="${(s.prate || 0.5) === r ? 'on' : ''}" data-sa="prate" data-r="${r}">×${r}</button>`).join('')}</div><button class="btn icon sm" data-sa="step" data-d="-1">${icon('left')}</button><button class="btn icon sm" data-sa="step" data-d="1">${icon('right')}</button></div><input type="range" id="saSeek" min="0" max="1000" value="0" style="width:100%" class="mt-s">`;
    else el.innerHTML = '';
    el.onclick = e => { const b = e.target.closest('[data-sa]'); if (b) this.act(b); };
    const r = $('#saSeek', el); if (r) { r.oninput = () => { const v = $('#saV'); if (v && v.duration) { v.pause(); v.currentTime = r.value / 1000 * v.duration; } }; r.onchange = () => { if (s.step === 'ready') { s.disc = null; s.cands = []; s.detectTried = false; this.panel(); } }; }
  },
  report() { const s = this.s, A = s.A; const R = A.result; if (!R.reps.length) return `<div class="card"><h3>${L('Aucun mouvement détecté', 'No lift detected')}</h3><p>${L('Le disque n\'a pas pu être suivi pendant le mouvement. Vérifiez que le cercle bleu entoure bien le disque au départ et que le disque reste visible.', 'The plate could not be followed during the lift. Check that the blue circle surrounds the plate at the start and that the plate stays visible.')}</p>${R.warnings.length ? `<p class="meta">${R.warnings.map(esc).join('<br>')}</p>` : ''}<button class="btn primary mt" data-sa="retry">${L('Recommencer', 'Try again')}</button> <button class="btn mt" data-sa="new">${L('Autre vidéo', 'Other video')}</button></div>`;
    const ri = Math.min(s.ri || 0, R.reps.length - 1); const sm = SA.summary(A, ri); const rep = R.reps[ri]; const rp = A.report || {}; const corr = (rp.corrections || [])[0];
    const keys = SA.KEYS.filter(k => rep.metrics[k]).slice(0, 4);
    const icn = st => st === 'ok' ? '<span class="st-ok">✓</span>' : st === 'moderate' ? '<span class="st-moderate">~</span>' : st === 'significant' ? '<span class="st-significant">✗</span>' : '<span class="st-na">·</span>';
    return `${R.reps.length > 1 ? `<div class="seg mb">${R.reps.map((r, i) => `<button class="${i === ri ? 'on' : ''}" data-sa="rep" data-i="${i}">${r.kind === 'clean' ? L('Épaulé', 'Clean') : r.kind === 'jerk' ? L('Jeté', 'Jerk') : L('Rép. ', 'Rep ') + (i + 1)}</button>`).join('')}</div>` : ''}
      <div class="card sa-score"><div>${SA.ring(sm && sm.note)}</div><div><div class="meta">${esc(SA.moveLabel(A.movement))}${A.load ? ' · ' + fmtKg(A.load) + ' kg' : ''}</div><h2 style="margin:2px 0">${sm && sm.note != null ? esc(sm.label) : L('Note non calculable', 'Score not available')}</h2>
        <div class="meta">${sm && sm.note != null ? (sm.partial ? L(`Note sur ${sm.ev} critères évalués`, `Score over ${sm.ev} assessed criteria`) : L('Note globale', 'Overall score')) : sm && sm.waitBaseline ? L('Pour ce mouvement, les critères se comparent à vos propres analyses : la note apparaîtra après 5 analyses comparables. Les mesures sont affichées ci-dessous.', 'For this lift, criteria are compared with your own analyses: the score appears after 5 comparable analyses. Measures are shown below.') : L('Trop peu de critères mesurables sur cette vidéo (disque ou athlète pas assez visibles).', 'Too few measurable criteria in this video (plate or athlete not visible enough).')}</div>
        <div class="mt-s"><span class="chip ${sm && sm.rel[0] === 'high' ? 'mint' : sm && sm.rel[0] === 'medium' ? 'amber' : 'coral'}">${L('Fiabilité ', 'Reliability ')}${sm ? sm.rel[1] : '—'}</span></div></div></div>
      ${corr ? `<div class="card mt sa-fix"><div class="meta">${L('À corriger en priorité', 'Fix first')}</div><b>${esc(corr.fault)}</b><div class="cue">« ${esc(corr.cue)} »</div></div>` : `<div class="card mt sa-fix"><b>${L('Aucun écart important détecté sur les critères mesurés.', 'No major deviation on measured criteria.')}</b></div>`}
      ${keys.length ? `<div class="sa-keys mt">${keys.map(k => `<div><small>${esc(MI.metricName(k))}</small><b>${esc(MV.fmtM(A, k, rep.metrics[k].v))}</b></div>`).join('')}</div>` : ''}
      <div class="card mt"><h3>${L('Critères', 'Criteria')}</h3><div class="sa-crit mt-s">${(sm ? sm.dims : []).map(d => { const items = sm.checklist.filter(c => c.dim === d.name); return `<details><summary><span class="sa-cname">${esc(SA.dim(d.name))}</span><span class="sa-cbar"><i style="width:${d.score ?? 0}%;background:${MV.mqsColor(d.score)}"></i></span><b style="color:${MV.mqsColor(d.score)}">${d.score != null ? Math.round(d.score) : '—'}</b></summary><div class="sa-items">${items.map(c => `<div>${icn(c.status)} <span>${esc(MI.metricName(c.metric))}</span><span class="meta">${c.value != null ? esc(MV.fmtM(A, c.metric, c.value)) + (c.score == null && c.conf && c.conf.level !== 'na' ? ' · ' + L('référence perso. en cours', 'personal reference pending') : c.conf && c.conf.level === 'na' ? ' · ' + L('peu fiable', 'unreliable') : '') : L('non mesurable', 'not measurable')}${c.ref && c.status !== 'na' ? ' · ' + L('réf. ', 'ref. ') + esc(COACH.refText(c, BIO.reg(c.metric), R.unit)) : ''}</span></div>`).join('') || `<div class="meta">—</div>`}</div></details>`; }).join('')}</div>
        <p class="meta mt-s">${L('Touchez un critère pour le détail. ✓ conforme · ~ écart modéré · ✗ écart important · non mesurable = pas assez visible sur la vidéo.', 'Tap a criterion for detail. ✓ fine · ~ moderate · ✗ significant · not measurable = not visible enough.')}</p></div>
      ${(rp.strengths || []).length ? `<div class="card mt"><h3>${L('Points forts', 'Strengths')}</h3><ul class="mt-s" style="padding-left:18px">${rp.strengths.slice(0, 3).map(x => `<li>${esc(x.text)}</li>`).join('')}</ul></div>` : ''}
      ${R.warnings.length ? `<div class="note warn mt">${R.warnings.map(esc).join('<br>')}</div>` : ''}${s.saveWarn ? `<div class="note warn mt">${esc(s.saveWarn)}</div>` : ''}
      <div class="row mt" style="flex-wrap:wrap"><button class="btn primary" data-sa="new">${icon('upload')}${L('Nouvelle vidéo', 'New video')}</button><button class="btn" data-sa="share">${icon('export')}${L('Partager le rapport', 'Share report')}</button><a class="btn ghost" href="#/motion?a=${A.id}">${L('Analyse détaillée', 'Detailed analysis')}</a></div>`; },
  /* ---------- actions ---------- */
  act(b) { const s = this.s, k = b.dataset.sa, v = $('#saV');
    if (k === 'move') { s.movement = b.dataset.m; this.panel(); }
    else if (k === 'rad' && s.disc) { s.disc.r = Math.max(4, s.disc.r * (1 + 0.04 * +b.dataset.d)); this.draw(); }
    else if (k === 'nudge' && s.disc) { const st = Math.max(1, s.disc.r * 0.04); s.disc.x += (+b.dataset.dx) * st; s.disc.y += (+b.dataset.dy) * st; this.draw(); }
    else if (k === 'detect') this.autoDetect(true);
    else if (k === 'step' && v) { v.pause(); v.currentTime = Math.max(0, v.currentTime + (+b.dataset.d) / 60); }
    else if (k === 'go') this.startLive().catch(e => { console.error(e); if (s.live) s.live.stopped = true; try { v.pause(); } catch (x) { } s.step = 'ready'; this.panel(); this.ctrl(); this.msg(L('Erreur pendant l\'analyse : ', 'Error during analysis: ') + e.message); });
    else if (k === 'stop') this.stopLive(false);
    else if (k === 'cancel') { this.stopLive(true); s.step = 'ready'; this.panel(); this.ctrl(); }
    else if (k === 'new') { if (s.url) URL.revokeObjectURL(s.url); this.s = null; location.hash = '#/analyse'; UI.refresh(); setTimeout(() => { const f = $('#saFile'); if (f) f.click(); }, 50); }
    else if (k === 'retry') { s.step = 'ready'; s.A = null; s.P = null; this.panel(); this.ctrl(); if (v && s.t0) v.currentTime = s.t0; }
    else if (k === 'rep') { s.ri = +b.dataset.i; this.panel(); }
    else if (k === 'replay' && v) { const P = s.P; if (P) v.currentTime = P.raw.t[0]; v.playbackRate = s.prate || 0.5; v.play(); }
    else if (k === 'prate') { s.prate = +b.dataset.r; if (v) v.playbackRate = s.prate; this.ctrl(); }
    else if (k === 'share') MX.report(s.A, 'portrait');
  },
  async autoDetect(manual) { const s = this.s, v = $('#saV'); if (!v || !v.videoWidth || s.detecting) return; s.detecting = true; const t0 = v.currentTime; this.msg(L('Recherche du disque de la barre…', 'Looking for the barbell plate…'));
    let C = []; try { C = SA.candidates(v).filter(c => c.score >= 0.3); if (C.length > 1) C = await SA.motionRank(v, C, t0); } catch (e) { console.warn(e); }
    s.detecting = false; this.msg(''); s.cands = C; s.t0 = t0;
    if (C.length) { s.disc = Object.assign({}, C[0], { auto: true }); } else if (manual) toast(L('Disque non trouvé automatiquement : touchez son centre sur la vidéo.', 'Plate not found automatically: tap its centre on the video.'), 'warn', 4000);
    this.panel(); this.draw(); },
  tapDisc(p) { const s = this.s, v = $('#saV'); s.t0 = v.currentTime; const cur = s.disc; const same = c => cur && Math.hypot(c.x - cur.x, c.y - cur.y) < 2;
    // 1) tap inside ANOTHER proposed circle = choose it
    const other = (s.cands || []).filter(c => !same(c) && Math.hypot(c.x - p[0], c.y - p[1]) <= c.r * 1.05).sort((a, b) => Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]))[0];
    if (other) s.disc = Object.assign({}, other, { auto: false });
    // 2) a circle already exists: the tap gives its centre (size stays, adjust it with the slider)
    else if (cur) s.disc = { x: p[0], y: p[1], r: cur.r, auto: false, score: 0 };
    // 3) first tap: look for a plate around the finger, otherwise place a default circle
    else { let d = null; try { d = SA.detect(v, p); } catch (e) { } const md = Math.min(v.videoWidth, v.videoHeight); s.disc = d && Math.hypot(d.x - p[0], d.y - p[1]) < d.r * 0.5 ? Object.assign(d, { auto: false }) : { x: p[0], y: p[1], r: md * 0.12, auto: false, score: 0 }; }
    this.panel(); this.draw(); },
  /* ---------- drawing ---------- */
  draw() { const s = this.s; if (!s) return; const v = $('#saV'), c = $('#saC'); const G = this.geom(); if (!v || !c || !G) return; if (c.width !== Math.round(G.W) || c.height !== Math.round(G.H)) { c.width = Math.round(G.W); c.height = Math.round(G.H); }
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const X = x => G.ox + x * G.s, Y = y => G.oy + y * G.s, d = G.dpr;
    if (s.step === 'ready') (s.cands || []).forEach(c => { if (s.disc && Math.hypot(c.x - s.disc.x, c.y - s.disc.y) < 2) return; g.save(); g.setLineDash([6 * d, 5 * d]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2 * d; g.beginPath(); g.arc(X(c.x), Y(c.y), c.r * G.s, 0, 7); g.stroke(); g.restore(); });
    if (s.step === 'ready' && s.disc) { g.strokeStyle = '#4263EB'; g.lineWidth = 3 * d; g.beginPath(); g.arc(X(s.disc.x), Y(s.disc.y), s.disc.r * G.s, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(s.disc.x), Y(s.disc.y), 3.5 * d, 0, 7); g.fill(); }
    if (s.step === 'live' && s.live) { const R = s.live.raw; g.lineWidth = 3 * d; g.lineJoin = 'round'; g.strokeStyle = '#628BFF'; g.beginPath(); let st = false; for (let i = 0; i < R.t.length; i++) { const x = R.bar.x[i], y = R.bar.y[i]; if (x == null) { st = false; continue; } st ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); st = true; } g.stroke();
      const n = R.t.length - 1; if (n >= 0 && R.bar.x[n] != null) { g.strokeStyle = '#fff'; g.lineWidth = 2 * d; g.beginPath(); g.arc(X(R.bar.x[n]), Y(R.bar.y[n]), s.disc.r * G.s, 0, 7); g.stroke(); }
      const lm = s.live.lastPose; if (lm) { g.strokeStyle = 'rgba(14,165,183,.95)'; g.lineWidth = 3 * d; g.lineCap = 'round'; for (const [a, b] of POSE.SKELETON) { if (lm[a * 4 + 3] < .35 || lm[b * 4 + 3] < .35) continue; g.beginPath(); g.moveTo(X(lm[a * 4]), Y(lm[a * 4 + 1])); g.lineTo(X(lm[b * 4]), Y(lm[b * 4 + 1])); g.stroke(); } } }
    if (s.step === 'done' && s.P && v.src) { const k = MV.idxAt(s.P, v.currentTime); MV.draw(g, s.P, s.A, k, { path: true, phaseColor: true, bar: true, skeleton: true, angles: true, vertical: true, events: true }, { s: G.s, ox: G.ox, oy: G.oy, dpr: d });
      const hud = $('#saHud'); if (hud) { const rep = s.A.result.reps[MV.repAt(s.P, k)]; const ph = rep ? BIO.phaseAt(rep, k) : null; const S = s.P.S; const u = s.A.result.unit; const h0 = rep ? S.h[rep.ev.liftoff ?? rep.ev.dipStart ?? rep.ev.descentStart ?? rep.w.a] : null;
        hud.innerHTML = `${ph ? `<span style="background:${BIO.PHASE_COLORS[ph]}">${esc(MV.ph(ph))}</span>` : ''}${S.vy[k] != null ? `<span>${fmtN(S.vy[k], 2)} ${u === 'm' ? 'm/s' : u + '/s'}</span>` : ''}${S.h[k] != null && h0 != null && u === 'm' ? `<span>h ${fmtN((S.h[k] - h0) * 100, 0)} cm</span>` : ''}`; } } },
  /* ---------- live analysis: the video plays slowly while every presented frame is measured ---------- */
  async startLive() { const s = this.s, v = $('#saV'); if (!s.disc || !v) return; v.pause(); s.step = 'live'; s.A = null; s.P = null; s.live = { note: L('Préparation…', 'Preparing…') }; this.panel(); this.ctrl(); $('#saHud').innerHTML = ''; MV.wakeLock(true);
    const L0 = s.live; let usePose = !!(!window.SA_NOPOSE && CAPS.poseAvailable !== false && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'));
    if (usePose) { const n = $('#saNote'); if (n) n.textContent = L('Chargement du moteur de posture…', 'Loading pose engine…'); try { await SA.timeout(POSE.init(0), 25000, 'timeout'); POSE.reset(); } catch (e) { usePose = false; L0.poseErr = e.message; } }
    if (this.s !== s || s.step !== 'live') return;
    L0.note = usePose ? '' : L('Moteur de posture indisponible : analyse de la barre uniquement.', 'Pose engine unavailable: bar analysis only.'); const n2 = $('#saNote'); if (n2) n2.textContent = L0.note;
    const DW = v.videoWidth, DH = v.videoHeight, d = s.disc; const rt = d.r * 0.5; const sc = Math.min(1, Math.max(0.12, 24 / rt)); /* track the inner half of the plate */ const W = Math.round(DW * sc), H = Math.round(DH * sc);
    const tc = document.createElement('canvas'); tc.width = W; tc.height = H; const tg = tc.getContext('2d', { willReadFrequently: true });
    const gray = () => { tg.drawImage(v, 0, 0, W, H); return BTC.gray(tg.getImageData(0, 0, W, H).data, W, H); };
    const ps = Math.min(1, 640 / Math.max(DW, DH)); const pc = document.createElement('canvas'); pc.width = Math.round(DW * ps); pc.height = Math.round(DH * ps); const pg = pc.getContext('2d');
    const t0 = v.currentTime; const tr = new BTC.Tracker(gray(), W, H, d.x * sc - 0.5, d.y * sc - 0.5, rt * sc); tr.t = t0;
    const thumbC = document.createElement('canvas'); thumbC.width = 360; thumbC.height = Math.round(360 * DH / DW); thumbC.getContext('2d').drawImage(v, 0, 0, thumbC.width, thumbC.height); L0.thumb = thumbC.toDataURL('image/jpeg', .72);
    const raw = L0.raw = { idx: [0], t: [t0], bar: { x: [d.x], y: [d.y], score: [1], status: ['measured'] }, cam: { dx: [null], dy: [null] }, pose: [null], next: 0, manualBar: {}, manualPose: {} };
    L0.usePose = usePose; L0.busy = false; L0.stopped = false; L0.started = performance.now(); L0.lastT = t0; L0.lost = 0;
    const tEnd = s.t1 || v.duration; const pxPerM = 2 * d.r / ((BP.S.motion.settings.discDiameter) || 0.45);
    // Every frame is measured: the video stops on each presented frame (requestVideoFrameCallback), the frame is copied
    // synchronously, bar + posture are computed, the overlay is drawn, then playback resumes (looks like a slow-motion replay).
    let poseEvery = 1; const poseAt = async (k, t) => { if (!usePose || k % poseEvery) return; try { const lm = await SA.timeout(POSE.detect(pc, Math.round(t * 1000) + 1, { x: 0, y: 0, w: DW, h: DH }), 4000, 'pose'); if (lm) { raw.pose[k] = lm; L0.lastPose = lm; } } catch (e) { } };
    pg.drawImage(v, 0, 0, pc.width, pc.height); await poseAt(0, t0); this.draw();
    const measure = t => { let r; try { r = tr.step(gray(), W, H, t, {}); } catch (e) { r = { x: null, y: null, score: 0, status: 'lost' }; } pg.drawImage(v, 0, 0, pc.width, pc.height);
      const k = raw.t.length; raw.idx.push(k); raw.t.push(t); raw.bar.x.push(r.x == null ? null : (r.x + 0.5) / sc); raw.bar.y.push(r.y == null ? null : (r.y + 0.5) / sc); raw.bar.score.push(r.score); raw.bar.status.push(r.status); raw.cam.dx.push(null); raw.cam.dy.push(null); raw.pose.push(null);
      L0.lost = r.status === 'lost' ? L0.lost + 1 : 0; if (k === 3) { const dts = []; for (let i = 1; i < raw.t.length; i++) dts.push(raw.t[i] - raw.t[i - 1]); const fps = 1 / SIG.median(dts); poseEvery = Math.max(1, Math.round(fps / 32)); } return k; };
    const done = () => { if (!L0.stopped) this.stopLive(false); };
    let wd = null; const arm = () => { clearTimeout(wd); wd = setTimeout(() => { if (L0.stopped) return; if (v.ended || v.currentTime >= tEnd - 0.05) return done(); L0.stalls = (L0.stalls || 0) + 1; if (L0.stalls > 3) return done(); v.requestVideoFrameCallback ? v.play().catch(() => done()) : null; arm(); }, 3000); };
    v.onended = () => setTimeout(done, 300); v.playbackRate = 0.5;
    if (v.requestVideoFrameCallback) {
      const cb = async (now, md) => { if (L0.stopped) return; const t = md.mediaTime; if (t <= L0.lastT + 1e-4) { v.requestVideoFrameCallback(cb); return; } L0.lastT = t;
        const k = measure(t); v.pause(); clearTimeout(wd); await poseAt(k, t); if (L0.stopped) return; this.draw(); this.liveInfo(k, pxPerM, tEnd, t0);
        if (t >= tEnd - 0.01 || v.ended) return done(); v.requestVideoFrameCallback(cb); arm(); try { await v.play(); } catch (e) { done(); } };
      v.requestVideoFrameCallback(cb); arm();
    } else { // no frame callbacks (old browsers): step by seeking at 30 i/s
      (async () => { let t = t0; while (!L0.stopped && t < tEnd - 0.01) { t += 1 / 30; await VIO.seek(v, t); if (L0.stopped) break; const k = measure(v.currentTime); await poseAt(k, v.currentTime); this.draw(); this.liveInfo(k, pxPerM, tEnd, t0); } done(); })(); return; }
    try { await v.play(); } catch (e) { this.msg(L('Lecture impossible : ', 'Cannot play: ') + e.message); this.stopLive(true); s.step = 'ready'; this.panel(); }
  },
  liveInfo(k, pxPerM, tEnd, t0) { const s = this.s, L0 = s.live, R = L0.raw; const pct = Math.min(100, Math.round((R.t[k] - t0) / Math.max(0.01, tEnd - t0) * 100)); const pb = $('#saBar'), pt = $('#saPct'); if (pb) pb.style.width = pct + '%'; if (pt) pt.textContent = pct + ' %';
    if (k % 2) return; const box = $('#saLive'); if (!box) return; let vy = null; const j = Math.max(0, k - 4); if (R.bar.y[k] != null && R.bar.y[j] != null && R.t[k] > R.t[j]) vy = -(R.bar.y[k] - R.bar.y[j]) / pxPerM / (R.t[k] - R.t[j]) / ((s.A && s.A.video && s.A.video.slowFactor) || 1);
    const h = R.bar.y[k] != null ? (R.bar.y[0] - R.bar.y[k]) / pxPerM : null; const cell = (l, x) => `<div><small>${l}</small><b>${x}</b></div>`;
    box.innerHTML = cell(L('Hauteur barre', 'Bar height'), h != null ? fmtN(h * 100, 0) + ' cm' : '—') + cell(L('Vitesse verticale', 'Vertical velocity'), vy != null ? fmtN(vy, 2) + ' m/s' : '—') + cell(L('Suivi du disque', 'Plate tracking'), L0.lost ? `<span class="st-significant">${L('perdu', 'lost')}</span>` : `<span class="st-ok">OK</span>`) + cell(L('Posture', 'Pose'), !L0.usePose ? '—' : L0.lastPose ? `<span class="st-ok">${L('détectée', 'detected')}</span>` : `<span class="st-moderate">${L('recherche…', 'searching…')}</span>`); },
  async stopLive(cancel) { const s = this.s, v = $('#saV'), L0 = s && s.live; if (!L0 || L0.stopped) return; L0.stopped = true; if (v) { v.pause(); v.onended = null; } MV.wakeLock(false); if (cancel) return;
    for (let i = 0; i < 40 && L0.busy; i++) await new Promise(r => setTimeout(r, 50));
    const raw = L0.raw; if (raw.t.length < 8) { s.step = 'ready'; this.panel(); this.ctrl(); toast(L('Analyse trop courte : laissez la vidéo défiler jusqu\'à la fin du mouvement.', 'Analysis too short: let the video run to the end of the lift.'), 'warn', 5000); return; }
    s.step = 'computing'; this.panel(); this.ctrl(); await new Promise(r => setTimeout(r, 30));
    try { const dts = []; for (let i = 1; i < raw.t.length; i++) { const x = raw.t[i] - raw.t[i - 1]; if (x > 1e-4) dts.push(x); } const fps = dts.length ? 1 / SIG.median(dts) : null; const DW = v.videoWidth, DH = v.videoHeight, f = s.file;
      const meta = { name: f ? f.name : 'video', size: f ? f.size : 0, mime: f ? f.type : '', duration: v.duration, vw: DW, vh: DH, width: DW, height: DH, fps, fpsSource: L('Mesurée pendant l\'analyse', 'Measured during analysis'), frameTimes: raw.t.slice(), thumb: L0.thumb, fingerprint: f ? f.size + ':' + f.name + ':' + f.lastModified : uid('fp'), lastModified: f && f.lastModified ? new Date(f.lastModified).toISOString() : null };
      let vrec = s.vrec; const fields = { movement: s.movement, load: s.load ?? null, realDate: todayISO(), realDatePrecision: 'day', context: 'training', mode: 'free', usage: 'learning' };
      if (!vrec) { try { if (!f) throw new Error('no file'); vrec = await SA.timeout(MA.saveVideo(f, meta, fields), 60000, L('enregistrement trop long', 'saving took too long')); } catch (e) { vrec = Object.assign({ id: uid('vid'), athleteId: ath().id, fileName: meta.name, size: meta.size, importedAt: new Date().toISOString(), duration: meta.duration, width: DW, height: DH, fps, slowFactor: 1, collections: [], hasMedia: false, tags: [] }, fields); BP.S.motion.videos.push(vrec); s.saveWarn = L('La vidéo n\'a pas pu être enregistrée sur l\'appareil (espace ou mode privé ?) : le rapport est conservé, la vidéo non.', 'The video could not be stored on the device (space or private mode?): the report is kept, the video is not.'); } s.vrec = vrec; }
      else Object.assign(vrec, { movement: s.movement, load: s.load ?? null });
      const A = MA.create(vrec, { mode: 'quick', range: { t0: raw.t[0], t1: raw.t[raw.t.length - 1] } }); Object.assign(A.calib, { method: 'disc', discX: s.disc.x, discY: s.disc.y, discPx: s.disc.r, discDiameterM: BP.S.motion.settings.discDiameter || 0.45, startT: raw.t[0], auto: !!s.disc.auto, autoScore: s.disc.score || null });
      A.analysisFps = fps; A.poseFps = L0.usePose ? raw.pose.filter(Boolean).length / Math.max(0.01, raw.t[raw.t.length - 1] - raw.t[0]) : null; A.hasPoseEngine = L0.usePose; A.captureMethod = 'live-playback'; A.processingSec = (performance.now() - L0.started) / 1000; A.video.fps = fps;
      try { await idbPut('motion', 'raw:' + A.id, raw); } catch (e) { }
      await MA.finalize(A, raw); s.A = A; s.ri = Math.max(0, COACH.repMain(A)); s.P = MV.prepRaw(A, raw); s.step = 'done'; s.prate = 0.5; this.panel(); this.ctrl(); v.currentTime = raw.t[0]; this.draw(); if (innerWidth < 1000) setTimeout(() => { const sc = $('.sa-score'); if (sc) sc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
      const sm = SA.summary(A, s.ri); toast(sm && sm.note != null ? L(`Analyse terminée : ${sm.note}/100`, `Analysis complete: ${sm.note}/100`) : L('Analyse terminée', 'Analysis complete'), 'ok'); }
    catch (e) { console.error(e); s.step = 'ready'; this.panel(); this.ctrl(); this.msg(L('Erreur pendant le calcul : ', 'Error during computation: ') + e.message); } },
};
// Errors are never silent: show them
window.addEventListener('unhandledrejection', e => { const m = e.reason && (e.reason.message || String(e.reason)); if (m && typeof toast === 'function') toast(L('Erreur : ', 'Error: ') + m, 'err', 6000); });
