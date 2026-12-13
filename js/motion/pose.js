/* ================================================================
   BARPATH Motion Intelligence — ENGINE 01 · Human Pose Estimation
   Modèle : MediaPipe Pose (BlazePose GHUM, 33 points), exécuté
   localement (WebAssembly + WebGL). Licence Apache 2.0.
   Lite (modelComplexity 0) pour l'analyse rapide, Full (1) pour
   l'analyse approfondie. Aucune image ne quitte l'appareil.
   ================================================================ */
const POSE = { VERSION: 'mediapipe-pose-0.5.1675469404', model: null, loading: null, complexity: null };
POSE.NAMES = ['nose', 'left_eye_inner', 'left_eye', 'left_eye_outer', 'right_eye_inner', 'right_eye', 'right_eye_outer', 'left_ear', 'right_ear', 'mouth_left', 'mouth_right', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist', 'left_pinky', 'right_pinky', 'left_index', 'right_index', 'left_thumb', 'right_thumb', 'left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle', 'left_heel', 'right_heel', 'left_foot_index', 'right_foot_index'];
POSE.LABEL = () => ({ nose: L('Nez', 'Nose'), left_ear: L('Oreille G', 'Left ear'), right_ear: L('Oreille D', 'Right ear'), left_shoulder: L('Épaule G', 'Left shoulder'), right_shoulder: L('Épaule D', 'Right shoulder'), left_elbow: L('Coude G', 'Left elbow'), right_elbow: L('Coude D', 'Right elbow'), left_wrist: L('Poignet G', 'Left wrist'), right_wrist: L('Poignet D', 'Right wrist'), left_index: L('Main G', 'Left hand'), right_index: L('Main D', 'Right hand'), left_hip: L('Hanche G', 'Left hip'), right_hip: L('Hanche D', 'Right hip'), left_knee: L('Genou G', 'Left knee'), right_knee: L('Genou D', 'Right knee'), left_ankle: L('Cheville G', 'Left ankle'), right_ankle: L('Cheville D', 'Right ankle'), left_heel: L('Talon G', 'Left heel'), right_heel: L('Talon D', 'Right heel'), left_foot_index: L('Pointe G', 'Left toe'), right_foot_index: L('Pointe D', 'Right toe') });
POSE.IDX = Object.fromEntries(POSE.NAMES.map((n, i) => [n, i]));
POSE.PAIRS = [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]];
POSE.SKELETON = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [0, 11], [0, 12], [15, 19], [16, 20]];
POSE.KEY = [0, 7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]; // landmarks used by BARPATH
POSE.base = () => (document.querySelector('meta[name=bp-vendor]') || {}).content || 'vendor/mediapipe/pose/';
POSE.loadScript = () => new Promise((res, rej) => { if (window.Pose) return res(); const s = document.createElement('script'); s.src = POSE.base() + 'pose.js'; s.onload = () => window.Pose ? res() : rej(new Error('Pose global missing')); s.onerror = () => rej(new Error(L('Impossible de charger le moteur de pose (vendor/mediapipe/pose).', 'Cannot load the pose engine (vendor/mediapipe/pose).'))); document.head.appendChild(s); });
POSE.init = async function (complexity = 0) {
  if (POSE.model && POSE.complexity === complexity) return POSE.model;
  if (POSE.model) { try { await POSE.model.close(); } catch (e) { } POSE.model = null; }
  await POSE.loadScript(); const base = POSE.base();
  const m = new window.Pose({ locateFile: f => base + f });
  m.setOptions({ modelComplexity: complexity, smoothLandmarks: false, enableSegmentation: false, smoothSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5, selfieMode: false });
  POSE._res = null; m.onResults(r => { POSE._res = r; });
  await m.initialize(); POSE.model = m; POSE.complexity = complexity; return m;
};
POSE.reset = () => { try { POSE.model && POSE.model.reset(); } catch (e) { } };
// Run on a canvas (already cropped to the athlete ROI). Returns 33×[x,y,z,vis] in source pixel coords, or null.
POSE.detect = async function (canvas, tMs, roi) {
  POSE._res = null; await POSE.model.send({ image: canvas }, tMs); const r = POSE._res; if (!r || !r.poseLandmarks) return null;
  const out = new Array(33 * 4); const sx = roi ? roi.w : canvas.width, sy = roi ? roi.h : canvas.height, ox = roi ? roi.x : 0, oy = roi ? roi.y : 0;
  r.poseLandmarks.forEach((p, i) => { out[i * 4] = ox + p.x * sx; out[i * 4 + 1] = oy + p.y * sy; out[i * 4 + 2] = p.z; out[i * 4 + 3] = p.visibility ?? 0; });
  return out;
};
/* Post-processing : correction des inversions G/D, rejet des sauts aberrants, interpolation limitée, filtrage.
   frames: [{t, lm:Array(132)|null}]  → series per landmark: {x,y,vis,status, xf,yf} */
POSE.process = function (frames, { maxGap = 0.1, visMin = 0.35, smoothSec = 0.05 } = {}) {
  const n = frames.length, t = frames.map(f => f.t); const swapFlags = new Array(n).fill(false);
  // 1. left/right swap correction relative to the previous valid frame
  let prev = null; for (let i = 0; i < n; i++) { const lm = frames[i].lm; if (!lm) continue; if (prev) { let keep = 0, swap = 0; for (const [a, b] of POSE.PAIRS.slice(5)) { const d = (p, q) => Math.hypot(lm[p * 4] - prev[q * 4], lm[p * 4 + 1] - prev[q * 4 + 1]); keep += d(a, a) + d(b, b); swap += d(a, b) + d(b, a); }
      if (swap < keep * 0.6) { for (const [a, b] of POSE.PAIRS) for (let k = 0; k < 4; k++) { const tmp = lm[a * 4 + k]; lm[a * 4 + k] = lm[b * 4 + k]; lm[b * 4 + k] = tmp; } swapFlags[i] = true; } } prev = lm; }
  const series = {}; const dt = SIG.medianDt(t); const hw = SIG.halfWin(dt, smoothSec * 2, 1, 6);
  for (const idx of POSE.KEY) { const x = [], y = [], vis = [], status = [];
    for (let i = 0; i < n; i++) { const lm = frames[i].lm; const m = frames[i].manual && frames[i].manual[idx];
      if (m) { x.push(m[0]); y.push(m[1]); vis.push(1); status.push('manual'); continue; }
      if (!lm) { x.push(null); y.push(null); vis.push(0); status.push('missing'); continue; } const v = lm[idx * 4 + 3];
      if (v < visMin) { x.push(null); y.push(null); vis.push(v); status.push('low'); } else { x.push(lm[idx * 4]); y.push(lm[idx * 4 + 1]); vis.push(v); status.push(swapFlags[i] ? 'swap-corrected' : 'measured'); } }
    const dx = SIG.despike(x), dy = SIG.despike(y); const xs = dx.y.map((v, i) => v == null || dy.y[i] == null ? null : v), ys = dy.y.map((v, i) => v == null || dx.y[i] == null ? null : v);
    xs.forEach((v, i) => { if (v == null && x[i] != null) status[i] = 'outlier'; });
    const fx = SIG.fillGaps(t, xs, maxGap), fy = SIG.fillGaps(t, ys, maxGap); fx.flag.forEach((f, i) => { if (f === 'interpolated') status[i] = 'interpolated'; });
    const sx = SIG.localPoly(t, fx.y, hw).s, sy = SIG.localPoly(t, fy.y, hw).s;
    series[POSE.NAMES[idx]] = { x: fx.y, y: fy.y, xf: sx.map((v, i) => v ?? fx.y[i]), yf: sy.map((v, i) => v ?? fy.y[i]), vis, status };
  }
  return { series, swaps: swapFlags.filter(Boolean).length, filter: { method: 'local-poly-2', halfWindow: hw, smoothSec, maxGap, visMin } };
};
POSE.pt = (series, name, i, filtered = true) => { const s = series && series[name]; if (!s) return null; const x = filtered ? s.xf[i] : s.x[i], y = filtered ? s.yf[i] : s.y[i]; return x == null || y == null ? null : [x, y]; };
POSE.mid = (a, b) => a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : null;
// Side facing the camera = side with best mean visibility over the window
POSE.side = function (series, i0 = 0, i1) { const m = side => { const ks = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'].map(k => side + '_' + k); let s = 0, c = 0; for (const k of ks) { const v = series[k] ? series[k].vis : []; for (let i = i0; i <= (i1 ?? v.length - 1); i++) if (v[i] != null) { s += v[i]; c++; } } return c ? s / c : 0; }; const l = m('left'), r = m('right'); return { side: l >= r ? 'left' : 'right', left: l, right: r }; };
// Camera view estimate from shoulder/hip width vs torso length (side view → shoulders overlap)
POSE.view = function (series, i0, i1) {
  const ratios = []; for (let i = i0; i <= i1; i++) { const ls = POSE.pt(series, 'left_shoulder', i), rs = POSE.pt(series, 'right_shoulder', i), lh = POSE.pt(series, 'left_hip', i), rh = POSE.pt(series, 'right_hip', i); if (!ls || !rs || !lh || !rh) continue; const torso = Math.hypot(...POSE.mid(ls, rs).map((v, k) => v - POSE.mid(lh, rh)[k])); if (torso < 1) continue; ratios.push(Math.abs(ls[0] - rs[0]) / torso); }
  const r = SIG.median(ratios); if (r == null) return { view: null, confidence: 0 };
  const view = r < 0.3 ? 'side' : r > 0.6 ? 'front' : 'three-quarter'; const conf = r < 0.3 ? 1 - r / 0.3 * .5 : r > 0.6 ? Math.min(1, .5 + (r - .6)) : .5;
  return { view, ratio: r, confidence: Math.round(conf * 100) / 100, n: ratios.length };
};
if (typeof window !== 'undefined') window.POSE = POSE;
