/* ================================================================
   BARPATH Motion Intelligence — Analysis pipeline & video assets
   Pre-Analysis Mode : la vidéo est analysée image par image avant
   lecture, les données sont stockées puis rejouées en synchronisation
   avec le timestamp média (requestVideoFrameCallback si disponible).
   ================================================================ */
const MA = { VERSION: 'pipeline-1.0' };
MA.engines = () => ({ pipeline: MA.VERSION, pose: POSE.VERSION, bar: BTC.VERSION, signal: SIG.VERSION, biomech: BIO.VERSION, scoring: SCORE.VERSION, knowledge: KB.VERSION, coach: COACH.VERSION, app: APP_VERSION });
MA.CONTEXTS = () => [['training', L('Entraînement', 'Training')], ['competition', L('Compétition', 'Competition')], ['test', L('Test', 'Test')], ['pr', L('Record personnel', 'Personal record')], ['drill', L('Éducatif / série technique', 'Drill / technical set')], ['warmup', L('Échauffement', 'Warm-up')], ['opengym', 'Open Gym'], ['external', L('Vidéo extérieure', 'External video')]];
MA.RESULTS = () => [['', L('Inconnu', 'Unknown')], ['success', L('Réussie', 'Made')], ['unstable', L('Réussie mais instable', 'Made, unstable')], ['invalid', L('Non valide en compétition', 'No-lift (comp)')], ['fail', L('Échouée', 'Missed')]];
MA.CAMERAS = () => [['', L('À déterminer', 'To determine')], ['side', L('Profil (90°)', 'Side view (90°)')], ['front', L('Face', 'Front view')], ['rear', L('Dos', 'Rear view')], ['three-quarter', L('Trois quarts', 'Three-quarter')], ['multi', L('Multi-angle', 'Multi-angle')]];
MA.USAGE = () => [['learning', L('Analyse et apprentissage individuel', 'Analysis and individual learning')], ['history', L('Analyse et historique (hors référentiel)', 'Analysis and history (not in reference)')], ['analysis', L('Analyse uniquement', 'Analysis only')], ['reference', L('Référence technique', 'Technical reference')], ['excluded', L('Exclue de l\'apprentissage', 'Excluded from learning')]];
MA.SOURCES = () => [['iphone', 'iPhone'], ['pixel', 'Google Pixel'], ['android', 'Android'], ['camera', L('Caméra', 'Camera')], ['messaging', L('Messagerie (WhatsApp…)', 'Messaging (WhatsApp…)')], ['other', L('Autre', 'Other')]];
MA.STATUS = () => ({ imported: ['Imported', ''], incomplete: ['Metadata Incomplete', 'amber'], ready: ['Ready for Analysis', 'blue'], processing: ['Processing', 'violet'], completed: ['Analysis Completed', 'mint'], review: ['Manual Review Required', 'coral'], validated: ['Coach Validated', 'mint'], eligible: ['Learning Eligible', 'teal'], excluded: ['Learning Excluded', ''], reference: ['Reference Lift', 'navy'], nomedia: [L('Média source supprimé', 'Source media deleted'), ''] });
MA.statusOf = function (v) {
  const a = MI.latestAnalysis(v.id); const pend = BP.S.motion.analyses.find(x => x.videoId === v.id && ['processing', 'paused', 'interrupted'].includes(x.status));
  const st = []; if (!v.hasMedia) st.push('nomedia'); if (pend) st.push('processing');
  if (!v.movement) st.push('incomplete'); else if (!a && v.hasMedia && !pend) st.push('ready');
  if (a) { st.push('completed'); if (a.reviewRequired) st.push('review'); if (a.coachReview && a.coachReview.status === 'validated') st.push('validated'); st.push(MI.eligible(a).ok ? 'eligible' : 'excluded'); }
  if (v.reference) st.push('reference'); return st.length ? st : ['imported'];
};
/* ---------------- Import ---------------- */
MA.sourceGuess = m => { const t = ((m.deviceMake || '') + ' ' + (m.deviceModel || '') + ' ' + (m.name || '')).toLowerCase(); if (/apple|iphone/.test(t)) return 'iphone'; if (/pixel|google/.test(t)) return 'pixel'; if (/whatsapp|wa0|-wa\d/.test(t)) return 'messaging'; if (/samsung|android|xiaomi|oneplus/.test(t)) return 'android'; return null; };
MA.probeFile = async function (file) { const meta = await VIO.probe(file); try { meta.fingerprint = await VIO.fingerprint(file); } catch (e) { meta.fingerprint = file.size + ':' + file.name; } meta.duplicateOf = (BP.S.motion.videos.find(v => v.fingerprint === meta.fingerprint) || {}).id || null; meta.sourceGuess = MA.sourceGuess(meta); return meta; };
MA.saveVideo = async function (file, meta, fields) {
  const id = uid('vid'); await saveVideoBlob(id, file);
  if (meta.thumb) await idbPut('thumbs', id, meta.thumb); if (meta.frameTimes) await idbPut('motion', 'ft:' + id, meta.frameTimes);
  const v = Object.assign({ id, athleteId: ath().id, fileName: meta.name, size: meta.size, mime: meta.mime, fingerprint: meta.fingerprint, importedAt: new Date().toISOString(), lastModified: meta.lastModified, fileCreation: meta.creationTime || null, fileCreationSource: meta.creationSource || null, device: [meta.deviceMake, meta.deviceModel].filter(Boolean).join(' ') || null,
    duration: meta.duration, width: meta.vw || meta.width, height: meta.vh || meta.height, fps: meta.fps, fpsSource: meta.fpsSource, frameCount: meta.frameTimes ? meta.frameTimes.length : null, frameTimesEstimated: !!meta.frameTimesEstimated, codec: meta.codec || null, container: meta.container || null, rotation: meta.rotation || 0, vfr: !!meta.vfr, slowFactor: 1,
    mode: 'free', link: null, movement: null, load: null, realDate: null, realDatePrecision: 'unknown', reps: null, result: null, attempt: null, camera: null, context: 'training', comp: null, category: null, bw: null, comment: '', objective: '', shotQuality: null, usage: 'learning', shareCoach: true, private: false, source: meta.sourceGuess || null, collections: [], reference: false, hasMedia: true, rpe: null, cueUsed: '', coachComment: '', tags: [] }, fields || {});
  BP.S.motion.videos.push(v); commit(L('Vidéo importée : ', 'Video imported: ') + (v.fileName || id)); return v;
};
MA.thumb = id => idbGet('thumbs', id).catch(() => null);
MA.frameTimes = async v => { let ft = null; try { ft = await idbGet('motion', 'ft:' + v.id); } catch (e) { } if (!ft && v.fps && v.duration) { ft = Array.from({ length: Math.floor(v.duration * v.fps) }, (_, i) => i / v.fps); } return ft || []; };
MA.deleteVideo = async function (vid, { keepAnalytics = true } = {}) {
  await deleteVideoBlob(vid).catch(() => { }); await idbDel('thumbs', vid).catch(() => { }); const v = BP.S.motion.videos.find(x => x.id === vid); if (!v) return;
  if (keepAnalytics) { v.hasMedia = false; v.mediaDeletedAt = new Date().toISOString(); }
  else { for (const a of BP.S.motion.analyses.filter(a => a.videoId === vid)) await idbDel('motion', 'raw:' + a.id).catch(() => { }); BP.S.motion.analyses = BP.S.motion.analyses.filter(a => a.videoId !== vid); BP.S.motion.videos = BP.S.motion.videos.filter(x => x.id !== vid); await idbDel('motion', 'ft:' + vid).catch(() => { }); BP.S.logs.forEach(l => (l.entries || []).forEach(e => (e.sets || []).forEach(s => { if (s.videoId === vid) s.videoId = null; }))); }
  commit(keepAnalytics ? L('Fichier vidéo supprimé (données analytiques conservées)', 'Video file deleted (analytics kept)') : L('Vidéo et analyses supprimées — référentiel recalculé', 'Video and analyses deleted — reference recomputed'));
};
// Training-linked context (no duplicate performance: the video only points to the existing set)
MA.linkContext = function (link) {
  const lg = BP.S.logs.find(l => l.id === link.logId); if (!lg) return {}; const en = lg.entries[link.entryIdx]; const st = en ? en.sets[link.setIdx] : null; const ses = BP.S.sessions.find(s => s.id === lg.sessionId); const rd = BP.S.readiness.find(r => r.athleteId === lg.athleteId && r.date === lg.date); const m = macroOf(lg.athleteId); const wk = m ? weekOfDate(lg.date, m) : null;
  const mv = en ? (BIO.EX_MAP[en.exId] || null) : null;
  return { movement: mv, load: st ? st.load : null, realDate: lg.date, realDatePrecision: 'day', reps: st ? (st.attempted || 1) : null, result: st ? ({ clean: 'success', unstable: 'unstable', invalid: 'invalid', fail: 'fail' }[st.status] || null) : null, rpe: st ? st.rpe : null, context: 'training', mode: 'linked', link: Object.assign({ sessionId: lg.sessionId, setN: st ? st.n : null }, link),
    phase: wk ? m.weeks[wk - 1].phase : null, week: wk, objective: ses ? ses.objective : '', fatigue: rd ? rd.fatigue : null, sleepH: rd ? rd.sleepH : null, cueUsed: ses && ses.cues ? ses.cues[0] : '', coachComment: lg.coachComment || '', exName: en ? en.name : '' };
};
MA.attachToSet = function (v, link) { const lg = BP.S.logs.find(l => l.id === link.logId); const st = lg && lg.entries[link.entryIdx] && lg.entries[link.entryIdx].sets[link.setIdx]; if (st) st.videoId = v.id; Object.assign(v, MA.linkContext(link)); commit(L('Vidéo associée à la série (sans créer de nouvelle performance)', 'Video linked to the set (no new performance created)')); };
/* ---------------- Bar tracking worker ---------------- */
MA.BASE = (() => { try { const sc = document.currentScript && document.currentScript.src; return sc ? sc.replace(/analysis\.js(\?.*)?$/, '') : 'js/motion/'; } catch (e) { return 'js/motion/'; } })();
MA.worker = function () {
  if (MA._w) return MA._w;
  const pend = new Map(); let seq = 0; let tracker = null, bg = null; let w = null; let state = 'local';
  const local = m => { // main-thread fallback (identical algorithm)
    if (m.type === 'init') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); tracker = new BTC.Tracker(g, m.w, m.h, m.x, m.y, m.r); tracker.t = m.t; bg = m.bg ? { T: BTC.prep(BTC.patch(g, m.w, m.h, m.bg.x, m.bg.y, m.bg.s, m.bg.s)), s: m.bg.s, x: m.bg.x, y: m.bg.y } : null; return { ok: true }; }
    if (m.type === 'step') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); const r = tracker.step(g, m.w, m.h, m.t, m.opts || {}); let cam = null; if (bg) { const s = BTC.search(g, m.w, m.h, bg.T, bg.s, bg.s, bg.x, bg.y, Math.max(4, Math.round(bg.s * .4)), 1); cam = { dx: s.x - bg.x, dy: s.y - bg.y, score: s.score }; } return { ok: true, res: r, cam }; }
    if (m.type === 'hough') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); return { ok: true, res: BTC.hough(g, m.w, m.h, m.rmin, m.rmax, m.roi) }; }
    return { ok: true }; };
  // start the worker and verify it answers before routing frames to it (otherwise: main-thread fallback)
  const ready = new Promise(res => { try { w = new Worker(MA.BASE + 'bartrack.worker.js'); } catch (e) { w = null; res(false); return; }
    const to = setTimeout(() => { res(false); }, 4000);
    w.onmessage = e => { if (e.data && e.data.pong) { clearTimeout(to); res(true); return; } const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id); e.data.ok ? p.res(e.data) : p.rej(new Error(e.data.error)); };
    w.onerror = e => { clearTimeout(to); res(false); pend.forEach(p => p.rej(new Error('worker error'))); pend.clear(); };
    w.postMessage({ type: 'ping', id: 0 }); }).then(ok => { state = ok ? 'worker' : 'local'; if (!ok && w) { try { w.terminate(); } catch (e) { } w = null; } return ok; });
  const api = { ready, get inWorker() { return state === 'worker'; },
    call: async (m, transfer) => { await ready; if (state !== 'worker') { const r = local(m); if (!r.ok) throw new Error(r.error); return r; }
      return new Promise((res, rej) => { const id = ++seq; m.id = id; pend.set(id, { res, rej }); w.postMessage(m, transfer || []); }); } };
  return (MA._w = api);
};
MA.frameRGBA = function (src, W0, H0, s) { const c = MA._cv || (MA._cv = document.createElement('canvas')); const W = Math.max(8, Math.round(W0 * s)), H = Math.max(8, Math.round(H0 * s)); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H); return { rgba: g.getImageData(0, 0, W, H).data.buffer, w: W, h: H }; };
// Automatic disc detection (Hough) — candidates with confidence, to be confirmed by the user
MA.cropRGBA = function (src, x, y, w, h, s) { const c = MA._cc || (MA._cc = document.createElement('canvas')); const W = Math.max(8, Math.round(w * s)), H = Math.max(8, Math.round(h * s)); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, W, H); g.drawImage(src, x, y, w, h, 0, 0, W, H); return { rgba: g.getImageData(0, 0, W, H).data.buffer, w: W, h: H }; };
MA.detectDisc = async function (v, roi) { const VW = v.videoWidth, VH = v.videoHeight; const s = Math.min(1, 480 / Math.max(VW, VH)); const f = MA.frameRGBA(v, VW, VH, s); const minDim = Math.min(f.w, f.h); const rmin = Math.max(6, Math.round(minDim * 0.05)), rmax = Math.round(minDim * 0.3);
  const r = await MA.worker().call({ type: 'hough', rgba: f.rgba, w: f.w, h: f.h, rmin, rmax, roi: roi ? { x: roi.x * s, y: roi.y * s, w: roi.w * s, h: roi.h * s } : null }, [f.rgba]);
  const coarse = (r.res || []).slice(0, 4).map(c => ({ x: (c.x + 0.5) / s, y: (c.y + 0.5) / s, r: c.r / s, score: c.score }));
  // refinement at native resolution in a window around each candidate: edge fit (sub-pixel centre and radius)
  const out = []; for (const c of coarse) { const half = c.r * 1.5; const x0 = Math.max(0, Math.floor(c.x - half)), y0 = Math.max(0, Math.floor(c.y - half)), w = Math.min(VW - x0, Math.ceil(2 * half)), h = Math.min(VH - y0, Math.ceil(2 * half)); const s2 = Math.min(1, 320 / Math.max(w, h));
    try { const f2 = MA.cropRGBA(v, x0, y0, w, h, s2); const g = BTC.gray(new Uint8ClampedArray(f2.rgba), f2.w, f2.h); const rf = BTC.refineCircle(g, f2.w, f2.h, (c.x - x0) * s2 - 0.5, (c.y - y0) * s2 - 0.5, c.r * s2);
      const nx = (rf.x + 0.5) / s2 + x0, ny = (rf.y + 0.5) / s2 + y0, nr = rf.r / s2; if (Math.hypot(nx - c.x, ny - c.y) < c.r * 0.2 && Math.abs(nr - c.r) < c.r * 0.15) out.push({ x: nx, y: ny, r: nr, score: c.score, refined: true }); else out.push(c); } catch (e) { out.push(c); } }
  return out.sort((a, b) => b.score - a.score); };
/* ---------------- Analysis session ---------------- */
MA.create = function (v, opts = {}) {
  const a = ath(); const lift = BIO.liftRef(v.movement); const pr = MI.prAt(a, lift, v.realDate);
  const A = { id: uid('ana'), videoId: v.id, athleteId: v.athleteId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), engines: MA.engines(), status: 'setup', mode: opts.mode || BP.S.motion.settings.defaultMode,
    movement: v.movement, load: v.load ?? null, prRef: pr ? Object.assign({ lift }, pr) : null, relInt: v.load && pr && pr.value ? v.load / pr.value : null,
    meta: { camera: v.camera || null, context: v.context, result: v.result }, video: { width: v.width, height: v.height, fps: v.fps, fpsSource: v.fpsSource, frameCount: v.frameCount, duration: v.duration, slowFactor: v.slowFactor || 1, vfr: v.vfr },
    range: opts.range || { t0: 0, t1: v.duration }, calib: opts.calib || { method: 'none', discDiameterM: BP.S.motion.settings.discDiameter, facing: 1, verticalDeg: 0, camComp: false }, overrides: { events: {} }, history: [], progress: null };
  return A;
};
MA.save = A => { A.updatedAt = new Date().toISOString(); const i = BP.S.motion.analyses.findIndex(x => x.id === A.id); if (i < 0) BP.S.motion.analyses.push(A); else BP.S.motion.analyses[i] = A; commit(); };
MA.calibQuality = c => { if (c.pxPerM && c.method === 'distance') return c.refPx > 300 ? .9 : c.refPx > 150 ? .7 : .45; if (!c.discPx) return 0; const r = c.discPx; return r >= 40 ? 1 : r >= 25 ? .8 : r >= 15 ? .5 : .25; };
MA.applyCalib = c => { if (c.method === 'disc' && c.discPx && c.discDiameterM) c.pxPerM = (2 * c.discPx) / c.discDiameterM; else if (c.method === 'distance' && c.refPx && c.refDistM) c.pxPerM = c.refPx / c.refDistM; else if (c.method !== 'distance') c.pxPerM = c.discDiameterM && c.discPx ? (2 * c.discPx) / c.discDiameterM : null; if (c.method === 'none') c.pxPerM = null; c.quality = MA.calibQuality(c); return c; };
MA.run = async function (A, { onProgress = () => { }, signal = { aborted: false } } = {}) {
  const v = BP.S.motion.videos.find(x => x.id === A.videoId); const blob = await getVideoBlob(A.videoId); if (!blob) throw new Error(L('Fichier vidéo introuvable sur cet appareil.', 'Video file not found on this device.'));
  const ft = await MA.frameTimes(v); if (!ft.length) throw new Error(L('Timestamps des images indisponibles.', 'Frame timestamps unavailable.'));
  const vid = await VIO.load(blob); const fps = v.fps || SIG.medianDt(ft) ** -1; const c = A.calib; const DW = vid.videoWidth, DH = vid.videoHeight;
  const i0 = VIO.frameIndexAt(ft, A.range.t0 || 0), i1 = VIO.frameIndexAt(ft, A.range.t1 ?? v.duration);
  const barStep = Math.max(1, Math.ceil(fps / (A.mode === 'advanced' ? 240 : 120))); const poseEvery = Math.max(1, Math.round((fps / barStep) / (A.mode === 'advanced' ? 240 : 30)));
  const idx = []; for (let i = i0; i <= i1; i += barStep) idx.push(i);
  A.analysisFps = fps / barStep; A.status = 'processing'; A.reviewRequired = false;
  let raw = null; try { raw = await idbGet('motion', 'raw:' + A.id); } catch (e) { }
  const resume = raw && raw.idx && raw.idx.length === idx.length && raw.next > 0 && raw.next < idx.length;
  if (!resume) raw = { idx, t: idx.map(i => ft[i]), bar: { x: [], y: [], score: [], status: [] }, cam: { dx: [], dy: [] }, pose: [], next: 0, manualBar: {}, manualPose: {} };
  const stage = (st, p, extra) => onProgress({ stage: st, p, extra });
  let usePose = CAPS.poseAvailable && A.usePose !== false; if (usePose) { stage('pose-init', 0); try { await POSE.init(A.mode === 'advanced' ? 1 : 0); POSE.reset(); } catch (e) { usePose = false; A.poseError = e.message; } }
  A.hasPoseEngine = usePose; A.poseFps = usePose ? A.analysisFps / poseEvery : null;
  const hasBar = c.discPx && c.discX != null; const rTrack = hasBar ? c.discPx * 0.5 : 20; // track the inner half of the plate (rigid with the bar, little background)
  const s = hasBar ? Math.min(1, Math.max(0.12, 24 / rTrack)) : 0.5; const W = MA.worker();
  const poseCanvas = document.createElement('canvas'); const roi = c.roi && c.roi.w > 20 ? c.roi : null;
  const pScale = Math.min(1, 640 / Math.max(roi ? roi.w : DW, roi ? roi.h : DH)); poseCanvas.width = Math.round((roi ? roi.w : DW) * pScale); poseCanvas.height = Math.round((roi ? roi.h : DH) * pScale); const pg = poseCanvas.getContext('2d');
  let start = resume ? raw.next : 0; const slow = A.video.slowFactor || 1;
  const bgPatch = (f, bx, by) => { const corners = [[.12, .12], [.88, .12], [.12, .88], [.88, .88]].map(([u, w2]) => ({ x: u * f.w, y: w2 * f.h })); const far = corners.filter(p => !roi || !(p.x / s > roi.x && p.x / s < roi.x + roi.w && p.y / s > roi.y && p.y / s < roi.y + roi.h)).sort((q, r) => Math.hypot(r.x - bx * s, r.y - by * s) - Math.hypot(q.x - bx * s, q.y - by * s))[0]; return far ? { x: far.x, y: far.y, s: Math.max(15, Math.round(c.discPx * s * 1.6)) } : null; };
  const initAt = async (k, bx, by) => { await VIO.seek(vid, ft[idx[k]] + 0.25 / fps); const f = MA.frameRGBA(vid, DW, DH, s); await W.call({ type: 'init', rgba: f.rgba, w: f.w, h: f.h, x: bx * s - 0.5, y: by * s - 0.5, r: rTrack * s, t: ft[idx[k]] / slow, bg: bgPatch(f, bx, by) }, [f.rgba]); };
  const putBar = (k, r, sc) => { raw.bar.x[k] = r.res.x == null ? null : (r.res.x + 0.5) / s; raw.bar.y[k] = r.res.y == null ? null : (r.res.y + 0.5) / s; raw.bar.score[k] = r.res.score; raw.bar.status[k] = r.res.status; raw.cam.dx[k] = r.cam ? r.cam.dx / s : null; raw.cam.dy[k] = r.cam ? r.cam.dy / s : null; };
  if (hasBar) { let bx = c.discX, by = c.discY, k0 = start;
    if (resume) { for (let k = start - 1; k >= 0; k--) if (raw.bar.x[k] != null) { bx = raw.bar.x[k]; by = raw.bar.y[k]; k0 = k; break; } }
    else { const ks = VIO.frameIndexAt(ft, c.startT ?? A.range.t0 ?? 0); k0 = Math.max(0, idx.findIndex(i => i >= ks)); }
    await initAt(k0, bx, by);
    if (!resume && k0 > 0) { // backward tracking from the marked frame to the window start (seek-based, usually short)
      stage('bar-back', 0); for (let k = k0; k >= 0; k--) { if (signal.aborted) break; await VIO.seek(vid, ft[idx[k]] + 0.25 / fps); const fr = MA.frameRGBA(vid, DW, DH, s); const r = await W.call({ type: 'step', rgba: fr.rgba, w: fr.w, h: fr.h, t: -ft[idx[k]] / slow, opts: {} }, [fr.rgba]); if (k < k0) { putBar(k, r); raw.cam.dx[k] = null; raw.cam.dy[k] = null; } if (k % 5 === 0) stage('bar-back', (k0 - k) / Math.max(1, k0)); }
      await initAt(k0, bx, by); start = k0; } }
  const t0 = performance.now(); let lastSave = 0;
  const processK = async (k, src, mt) => { const i = idx[k]; raw.t[k] = ft[i];
    if (!src) { if (hasBar) { raw.bar.x[k] = null; raw.bar.y[k] = null; raw.bar.score[k] = null; raw.bar.status[k] = 'missing'; raw.cam.dx[k] = null; raw.cam.dy[k] = null; } raw.pose[k] = null; return; }
    if (hasBar) { const fr = MA.frameRGBA(src, DW, DH, s); putBar(k, await W.call({ type: 'step', rgba: fr.rgba, w: fr.w, h: fr.h, t: ft[i] / slow, opts: {} }, [fr.rgba])); }
    if (usePose && (k - start) % poseEvery === 0) { if (roi) pg.drawImage(src, roi.x, roi.y, roi.w, roi.h, 0, 0, poseCanvas.width, poseCanvas.height); else pg.drawImage(src, 0, 0, poseCanvas.width, poseCanvas.height); try { raw.pose[k] = await POSE.detect(poseCanvas, Math.round(ft[i] * 1000) + 1, roi || { x: 0, y: 0, w: DW, h: DH }); } catch (e) { raw.pose[k] = null; } } else raw.pose[k] = null;
    if (k % 3 === 0) { const el = (performance.now() - t0) / 1000; const done = (k - start + 1) / Math.max(1, idx.length - start); stage('frames', (k + 1) / idx.length, { k: k + 1, n: idx.length, eta: done > 0.03 ? el / done - el : null, mediaTime: mt, method: A.captureMethod }); }
    if (k - lastSave >= 60) { raw.next = k + 1; lastSave = k; A.progress = { next: k + 1, total: idx.length }; await idbPut('motion', 'raw:' + A.id, raw).catch(() => { }); } };
  // Frame source, best first: WebCodecs sequential decoding (no seek) > playback + rVFC > seek per frame
  let next = start; const onFrame = async (k, src, mt, missed) => { for (const j of missed) await processK(j, null, null); await processK(k, src, mt); next = k + 1; };
  if (next < idx.length && A.forceCapture !== 'seek' && A.forceCapture !== 'playback') { let info = null; try { info = await MP4.samples(blob); } catch (e) { }
    if (info && info.codec) { A.captureMethod = 'webcodecs'; const r = await MA.decodeCapture(blob, info, { ft, idx, from: next, signal, dispW: DW, dispH: DH, rotation: v.rotation || 0, onFrame }); if (!r) A.captureMethod = null; else if (r.error) A.captureError = r.error; } }
  if (next < idx.length && !signal.aborted && vid.requestVideoFrameCallback && A.forceCapture !== 'seek') { A.captureMethod = (A.captureMethod ? A.captureMethod + '+' : '') + 'playback-rvfc'; await MA.playCapture(vid, { ft, fps, idx, from: next, signal, onFrame: async (k, mt, missed, snap) => { for (const j of missed) { await VIO.seek(vid, ft[idx[j]] + 0.25 / fps); await processK(j, vid, null); } await processK(k, snap, mt); next = k + 1; } }); }
  if (next < idx.length && !signal.aborted) { A.captureMethod = (A.captureMethod ? A.captureMethod + '+' : '') + 'seek'; for (let k = next; k < idx.length; k++) { if (signal.aborted) break; const mt = await VIO.seek(vid, ft[idx[k]] + 0.25 / fps); await processK(k, vid, mt); next = k + 1; } }
  if (signal.aborted) { raw.next = next; await idbPut('motion', 'raw:' + A.id, raw); A.status = 'interrupted'; A.progress = { next, total: idx.length }; MA.save(A); VIO.release(vid); return { cancelled: true }; }
  raw.next = idx.length; VIO.release(vid); A.processingSec = (performance.now() - t0) / 1000; await idbPut('motion', 'raw:' + A.id, raw);
  stage('compute', 0); await MA.finalize(A, raw, onProgress); return { ok: true };
};
/* Sequential decoding with WebCodecs from the MP4 sample table. Frames are drawn (with the container rotation)
   into a display-sized canvas and handed to onFrame in presentation order. Returns null if unsupported. */
MA.decodeCapture = async function (blob, info, { ft, idx, from, signal, dispW, dispH, rotation, onFrame }) {
  if (typeof VideoDecoder === 'undefined' || typeof EncodedVideoChunk === 'undefined') return null;
  const cfg = { codec: info.codec, description: info.description, codedWidth: info.width, codedHeight: info.height };
  try { const sup = await VideoDecoder.isConfigSupported(cfg); if (!sup || !sup.supported) return null; } catch (e) { return null; }
  const S = info.samples; if (!S.length) return null; const want = new Map(); for (let k = from; k < idx.length; k++) want.set(idx[k], k);
  const tStart = ft[idx[from]], tEnd = ft[idx[idx.length - 1]];
  let ks = 0; for (let i = 0; i < S.length; i++) { if (S[i].key && S[i].t <= tStart + 1e-6) ks = i; }
  const disp = document.createElement('canvas'); disp.width = dispW; disp.height = dispH; const dg = disp.getContext('2d');
  const rot = ((Math.round(rotation / 90) * 90) % 360 + 360) % 360;
  const draw = f => { dg.setTransform(1, 0, 0, 1, 0, 0); if (rot === 90) { dg.translate(dispW, 0); dg.rotate(Math.PI / 2); dg.drawImage(f, 0, 0, dispH, dispW); } else if (rot === 180) { dg.translate(dispW, dispH); dg.rotate(Math.PI); dg.drawImage(f, 0, 0, dispW, dispH); } else if (rot === 270) { dg.translate(0, dispH); dg.rotate(-Math.PI / 2); dg.drawImage(f, 0, 0, dispH, dispW); } else dg.drawImage(f, 0, 0, dispW, dispH); dg.setTransform(1, 0, 0, 1, 0, 0); };
  const q = []; let err = null; const dec = new VideoDecoder({ output: f => q.push(f), error: e => { err = String(e && e.message || e); } });
  try { dec.configure(cfg); } catch (e) { return null; }
  let next = from; let win = { a: -1, b: -1, buf: null };
  const read = async smp => { if (smp.offset < win.a || smp.offset + smp.size > win.b) { const a = smp.offset, b = Math.min(blob.size, a + Math.max(smp.size, 8 * 1048576)); win = { a, b, buf: new Uint8Array(await blob.slice(a, b).arrayBuffer()) }; } return win.buf.subarray(smp.offset - win.a, smp.offset - win.a + smp.size); };
  const pump = async () => { while (q.length) { const f = q.shift(); if (signal.aborted) { f.close(); continue; } const fi = VIO.frameIndexAt(ft, f.timestamp / 1e6); const k = want.get(fi);
      if (k != null && k >= next) { draw(f); f.close(); const missed = []; for (let j = next; j < k; j++) missed.push(j); await onFrame(k, disp, f.timestamp / 1e6, missed); next = k + 1; } else f.close(); } };
  try {
    for (let i = ks; i < S.length; i++) { if (signal.aborted || err) break; const smp = S[i];
      const data = await read(smp); dec.decode(new EncodedVideoChunk({ type: smp.key ? 'key' : 'delta', timestamp: Math.round(smp.t * 1e6), data }));
      await pump(); let spins = 0; while ((dec.decodeQueueSize > 6 || q.length > 3) && !err) { await new Promise(r => setTimeout(r, 1)); await pump(); if (++spins > 4000) { err = 'decoder stalled'; break; } }
      if (next >= idx.length) break; if (smp.t > tEnd + 1.0 && smp.key) break; }
    if (!err && !signal.aborted) { await dec.flush(); await pump(); }
  } catch (e) { err = String(e && e.message || e); }
  q.forEach(f => f.close()); try { dec.close(); } catch (e) { }
  return { ok: next >= idx.length, next, error: err };
};
/* Play the video and stop on each presented frame (rVFC). onFrame(k, mediaTime, missedKs) is awaited while paused.
   Returns false if playback stalls (the caller then finishes the remaining frames by seeking). */
MA.playCapture = function (vid, { ft, fps, idx, from, signal, onFrame }) {
  return new Promise(async resolve => {
    const kOf = new Map(idx.map((fi, k) => [fi, k])); let expect = from; let done = false; let wd = null; const snap = document.createElement('canvas'); snap.width = vid.videoWidth; snap.height = vid.videoHeight; const snapG = snap.getContext('2d');
    const finish = ok => { if (done) return; done = true; clearTimeout(wd); try { vid.pause(); } catch (e) { } resolve(ok); };
    const arm = () => { clearTimeout(wd); wd = setTimeout(() => finish(false), 3000); };
    const end = ft[idx[idx.length - 1]];
    const tick = async (now, md) => { if (done) return; if (signal.aborted) return finish(true);
      const fi = VIO.frameIndexAt(ft, md.mediaTime); const k = kOf.get(fi);
      if (k != null && k >= expect) { snapG.drawImage(vid, 0, 0, snap.width, snap.height); vid.pause(); clearTimeout(wd); const missed = []; for (let j = expect; j < k; j++) missed.push(j); // copy the presented frame synchronously, inside the callback
        try { await onFrame(k, md.mediaTime, missed, snap); } catch (e) { console.warn(e); return finish(false); } expect = k + 1;
        if (expect >= idx.length || md.mediaTime >= end - 0.25 / fps) return finish(true);
        if (missed.length) { await VIO.seek(vid, ft[idx[k]] + 0.25 / fps); }
        arm(); vid.requestVideoFrameCallback(tick); try { await vid.play(); } catch (e) { finish(false); } return; }
      if (md.mediaTime >= end + 0.5 / fps || vid.ended) return finish(expect >= idx.length);
      arm(); vid.requestVideoFrameCallback(tick); };
    try { await VIO.seek(vid, Math.max(0, ft[idx[from]] - 0.5 / fps)); vid.playbackRate = 1; vid.onended = () => setTimeout(() => finish(expect >= idx.length), 200);
      arm(); vid.requestVideoFrameCallback(tick); await vid.play(); } catch (e) { finish(false); }
  });
};
MA.loadRaw = id => idbGet('motion', 'raw:' + id);
MA.finalize = async function (A, raw, onProgress = () => { }) {
  const stage = (s, p) => onProgress({ stage: s, p }); stage('calib', 1); A.calib = MA.applyCalib(A.calib);
  if (A.calib.facingMode !== 'manual') { const f = MA.detectFacing(raw); if (f) { A.calib.facing = f.facing; A.calib.facingAuto = f; } }
  stage('segment', .5); const out = BIO.compute(A, raw); const S = out.S; stage('biomech', 1);
  const view = (A.meta && A.meta.camera) || (S.view && S.view.view) || null; const dq = SCORE.dqs(A, S, raw);
  const reps = out.reps.map((rep, ri) => { const bl = MI.scoringBaseline(A, rep.kind); const sc = SCORE.rep(A, S, rep, bl); const metrics = {}; for (const [k, m] of Object.entries(rep.metrics)) { const cf = BIO.confidence(A, S, rep, k); metrics[k] = { v: m.v, t: m.t, i: m.i, conf: cf.level, confScore: cf.score, confReasons: cf.reasons, ref: m.ref || null }; }
    return { kind: rep.kind, w: rep.w, ev: rep.ev, evT: Object.fromEntries(Object.entries(rep.ev).filter(([, i]) => i != null).map(([k, i]) => [k, S.t[i]])), src: rep.src, metrics, score: sc, result: ri === 0 || A.meta.result ? (A.meta.result || null) : null }; });
  stage('analysis', 1);
  const cls = MA.classify(S, A); const warnings = [];
  if (!raw.bar || !raw.bar.x.some(v => v != null)) warnings.push(L('Aucun tracking de barre : métriques de barre non évaluables.', 'No bar tracking: bar metrics not assessable.'));
  if (!S.pose) warnings.push(A.hasPoseEngine ? L('Aucun athlète détecté par le moteur de pose : vérifiez le cadrage (athlète entier visible) ou tracez la zone athlète.', 'No athlete detected by the pose engine: check framing (whole athlete visible) or draw the athlete zone.') : L('Pose non analysée (moteur indisponible ou désactivé).', 'Pose not analysed (engine unavailable or disabled).'));
  if (S.pose && S.pose.swaps) warnings.push(L(`${S.pose.swaps} inversion(s) gauche/droite corrigée(s).`, `${S.pose.swaps} left/right swap(s) corrected.`));
  const lost = S.barStatus.filter(f => f === 'missing').length; if (lost / S.n > 0.1) warnings.push(L(`Tracking de barre interrompu sur ${Math.round(lost / S.n * 100)} % des images (non interpolé au-delà de 60 ms).`, `Bar tracking interrupted on ${Math.round(lost / S.n * 100)}% of frames (no interpolation beyond 60 ms).`));
  if (A.mode === 'quick' && S.pose && A.poseFps && A.analysisFps > A.poseFps * 1.5) warnings.push(L(`Pose échantillonnée à ${Math.round(A.poseFps)} Hz puis interpolée (analyse rapide).`, `Pose sampled at ${Math.round(A.poseFps)} Hz then interpolated (quick analysis).`));
  if (cls && cls.movement && A.movement && cls.movement !== A.movement && cls.confidence >= .6) warnings.push(L(`Classification heuristique : le mouvement ressemble à « ${(BIO.move(cls.movement) || {}).name} » (confiance ${Math.round(cls.confidence * 100)} %). À confirmer.`, `Heuristic classification: movement looks like "${(BIO.move(cls.movement) || {}).name}" (confidence ${Math.round(cls.confidence * 100)}%). Please confirm.`));
  if (!reps.length) warnings.push(L('Aucune répétition détectée dans la fenêtre analysée.', 'No repetition detected in the analysed window.'));
  // plausibility of the metric scale (a wrong plate circle makes every distance and velocity wrong)
  let calibSuspect = false; if (S.unit === 'm') reps.forEach(r => { const m = id => r.metrics[id] ? r.metrics[id].v : null; const out = (v, a, b) => v != null && (v < a || v > b);
    if (out(m('sq_depth'), 0.12, 1.0) || out(m('bar_h_max'), 0.3, 1.9) || out(m('dip_depth'), 0.02, 0.35) || out(m('bar_vy_max'), 0.1, 3.6) || out(m('sq_mcv'), 0.05, 2.5)) calibSuspect = true; });
  if (calibSuspect) warnings.unshift(L('Échelle douteuse : les distances et vitesses mesurées ne sont pas réalistes. Vérifiez que le cercle épouse bien le bord du disque de 450 mm (curseur « Taille du cercle »), puis relancez.', 'Implausible scale: measured distances and velocities are unrealistic. Check that the circle follows the edge of the 450 mm plate ("Circle size" slider), then rerun.'));
  A.result = { reps, calibSuspect, dqs: dq.dqs, dqsParts: dq.parts, unit: S.unit, view, viewAuto: S.view, side: S.side, fps: S.fps, origFps: A.video.fps, hasPose: !!S.pose, classification: cls, warnings, filter: S.filter, poseFilter: S.pose ? S.pose.filter : null, n: S.n };
  A.reviewRequired = !reps.length || (dq.dqs != null && dq.dqs < 40) || reps.every(r => r.score.mqs == null) || (cls && A.movement && cls.movement !== A.movement && cls.confidence >= .6);
  A.status = 'completed'; A.progress = null; A.engines = MA.engines(); stage('report', .5); A.report = COACH.report(A); stage('report', 1);
  MA.save(A); MA.syncVideo(A); return A;
};
// Facing direction from pose: the nose is in front of the ears (x positive = athlete's front)
MA.detectFacing = function (raw) { if (!raw.pose || !raw.pose.some(Boolean)) return null; let pos = 0, neg = 0;
  raw.pose.forEach(lm => { if (!lm) return; const nv = lm[3], le = lm[7 * 4 + 3], re = lm[8 * 4 + 3]; if (nv < .5 || Math.max(le, re) < .5) return; const ex = le >= re ? lm[7 * 4] : lm[8 * 4]; const d = lm[0] - ex; if (Math.abs(d) < 2) return; d > 0 ? pos++ : neg++; });
  const n = pos + neg; if (n < 5) return null; const r = Math.max(pos, neg) / n; return r >= .7 ? { facing: pos > neg ? 1 : -1, confidence: r, n } : null; };
MA.syncVideo = A => { const v = MI.videoOf(A); if (!v) return; if (!v.camera && A.result && A.result.viewAuto && A.result.viewAuto.view && A.result.viewAuto.confidence >= .6) v.cameraAuto = A.result.viewAuto.view; v.lastAnalysis = A.id; v.lastMQS = (A.result.reps[COACH.repMain(A)] || {}).score ? A.result.reps[COACH.repMain(A)].score.mqs : null; v.lastDQS = A.result.dqs; commit(); };
MA.recompute = async function (A, reason) { const raw = await MA.loadRaw(A.id); if (!raw) throw new Error(L('Données brutes introuvables : relancez l\'analyse.', 'Raw data not found: rerun the analysis.')); const prev = A.result ? { at: A.updatedAt, engines: A.engines, mqs: (A.result.reps[0] || {}).score ? A.result.reps[0].score.mqs : null, dqs: A.result.dqs, reason } : null; if (prev) { A.history = A.history || []; A.history.unshift(prev); if (A.history.length > 20) A.history.length = 20; } const v = MI.videoOf(A); if (v) { A.movement = v.movement; A.load = v.load; const lift = BIO.liftRef(v.movement); const pr = MI.prAt(ath(), lift, v.realDate); A.prRef = pr ? Object.assign({ lift }, pr) : null; A.relInt = v.load && pr && pr.value ? v.load / pr.value : null; A.meta = { camera: v.camera || null, context: v.context, result: v.result }; A.video.slowFactor = v.slowFactor || 1; } await MA.finalize(A, raw); return A; };
// Heuristic movement classification (explicit rules, confidence shown, confirmation requested)
MA.classify = function (S, A) {
  if (!S.pose || !S.h.some(v => v != null)) return null; const n = S.n; const pp = (nm, i) => BIO.pp(S, A, BIO.sideName(S, nm), i);
  const first = BIO.firstWhere(0, n - 1, i => S.h[i] != null && pp('knee', i) && pp('shoulder', i)); if (first < 0) return null; const top = BIO.argmax(S.h, 0, n - 1);
  const kn = pp('knee', first), hp = pp('hip', first), sh = pp('shoulder', first), nose = BIO.pp(S, A, 'nose', top) || pp('shoulder', top), shTop = pp('shoulder', top);
  const startLvl = S.h[first] < kn[1] ? 'floor' : S.h[first] < hp[1] + (sh[1] - hp[1]) * .5 ? 'hang' : 'rack'; const endLvl = nose && S.h[top] > nose[1] ? 'overhead' : shTop && Math.abs(S.h[top] - shTop[1]) < Math.abs(sh[1] - hp[1]) * .4 ? 'rack' : 'low';
  const reps = BIO.reps(S); const r0 = reps[0]; let deep = null, split = null; if (r0) { const lo = BIO.argmin(S.h, r0.peak, r0.b); const hpL = pp('hip', lo), knL = pp('knee', lo); if (hpL && knL) deep = hpL[1] <= knL[1] + Math.abs(sh[1] - hp[1]) * .25; const la = BIO.pp(S, A, 'left_ankle', top), ra = BIO.pp(S, A, 'right_ankle', top); if (la && ra) split = Math.abs(la[0] - ra[0]) > Math.abs(sh[1] - hp[1]) * .8; }
  const C = []; const add = (m, c) => C.push({ movement: m, confidence: c });
  if (startLvl === 'floor' && endLvl === 'overhead') { add(deep === false ? 'power_snatch' : 'snatch', deep == null ? .55 : .75); }
  else if (startLvl === 'hang' && endLvl === 'overhead') add('hang_snatch', .6);
  else if ((startLvl === 'floor' || startLvl === 'hang') && endLvl === 'rack') add(deep === false ? 'power_clean' : 'clean', .65);
  else if (startLvl === 'rack' && endLvl === 'overhead') add(split ? 'split_jerk' : deep ? 'squat_jerk' : 'push_press', split != null ? .65 : .45);
  else if (startLvl === 'rack' && endLvl !== 'overhead') add('front_squat', .4);
  else if (startLvl === 'floor' && endLvl === 'low') add('snatch_pull', .4);
  return C.length ? Object.assign({ start: startLvl, end: endLvl, deep, split, note: L('Classification heuristique à partir des positions relatives barre / corps (pas un modèle entraîné).', 'Heuristic classification from relative bar/body positions (not a trained model).') }, C[0]) : null;
};
/* ---------------- Batch queue (historical import) ---------------- */
MA.batch = { running: false, paused: false, cancel: false, current: null, listeners: new Set() };
MA.batchEmit = () => MA.batch.listeners.forEach(f => { try { f(); } catch (e) { } });
MA.enqueue = ids => { const q = BP.S.motion.queue; ids.forEach(id => { if (!q.some(x => x.videoId === id && x.status !== 'done' && x.status !== 'error')) q.push({ videoId: id, status: 'queued', addedAt: new Date().toISOString() }); }); commit(); MA.batchEmit(); };
MA.runQueue = async function (mode) {
  if (MA.batch.running) return; MA.batch.running = true; MA.batch.cancel = false; MA.batchEmit();
  try { while (!MA.batch.cancel) { if (MA.batch.paused) { await new Promise(r => setTimeout(r, 400)); continue; } const item = BP.S.motion.queue.find(x => x.status === 'queued' || x.status === 'interrupted'); if (!item) break;
      const v = BP.S.motion.videos.find(x => x.id === item.videoId); if (!v || !v.hasMedia) { item.status = 'error'; item.error = L('Média absent', 'Media missing'); commit(); continue; }
      item.status = 'running'; MA.batch.current = item; commit(); MA.batchEmit();
      try { let A = item.analysisId ? BP.S.motion.analyses.find(a => a.id === item.analysisId) : null;
        if (!A) { A = MA.create(v, { mode: mode || 'quick', range: { t0: 0, t1: Math.min(v.duration, 30) } }); const blob = await getVideoBlob(v.id); const vid = await VIO.load(blob); await VIO.seek(vid, Math.min(v.duration * 0.05, 0.3)); let cands = await MA.detectDisc(vid); if (cands.length > 1 && typeof SA !== 'undefined') { try { cands = await SA.motionRank(vid, cands, Math.min(v.duration * 0.05, 0.3)); } catch (e) { } } VIO.release(vid);
          if (cands[0] && cands[0].score >= 0.45) { Object.assign(A.calib, { method: 'disc', discX: cands[0].x, discY: cands[0].y, discPx: cands[0].r, startT: Math.min(v.duration * 0.05, 0.3), auto: true, autoScore: cands[0].score }); MA.applyCalib(A.calib); } else { A.calib.method = 'none'; A.batchNote = L('Disque non détecté automatiquement : tracking de barre à placer manuellement.', 'Disc not detected automatically: bar tracking needs manual placement.'); }
          if (!v.movement) A.movement = null; MA.save(A); item.analysisId = A.id; }
        const ctl = { aborted: false }; MA.batch.ctl = ctl; const res = await MA.run(A, { signal: ctl, onProgress: p => { item.progress = p; MA.batchEmit(); } });
        if (res.cancelled) { item.status = 'interrupted'; } else { if (!A.movement && A.result && A.result.classification) { A.reviewRequired = true; } if (A.calib.auto || A.calib.method === 'none') A.reviewRequired = true; MA.save(A); item.status = 'done'; }
      } catch (e) { item.status = 'error'; item.error = e.message; }
      commit(); MA.batchEmit(); } }
  finally { MA.batch.running = false; MA.batch.current = null; MA.batchEmit(); }
};
MA.pauseQueue = () => { MA.batch.paused = !MA.batch.paused; MA.batchEmit(); };
MA.cancelQueue = () => { MA.batch.cancel = true; if (MA.batch.ctl) MA.batch.ctl.aborted = true; MA.batchEmit(); };
if (typeof window !== 'undefined') window.MA = MA;
