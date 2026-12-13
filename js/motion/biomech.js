/* ================================================================
   BARPATH Motion Intelligence — ENGINE 03 Biomechanical computation
   + ENGINE 04 Movement phase recognition
   Conventions (voir docs/CALCULS.md) :
   · Axe vertical h : positif vers le haut, origine = position de la barre
     au début de la répétition (départ).
   · Axe horizontal x : positif vers l'AVANT de l'athlète (sens du regard),
     négatif vers l'athlète / l'arrière.
   · Unités métriques uniquement après calibration valide ; sinon
     unités normalisées « D » (diamètres de disque) et px.
   ================================================================ */
const BIO = { VERSION: 'biomech-1.0', G: 9.81 };
BIO.MOVES = [
  ['snatch', 'Snatch', 'floor', 'overhead', 1], ['clean', 'Clean', 'floor', 'rack', 2], ['split_jerk', 'Split Jerk', 'jerk', 'overhead', 3], ['cj', 'Clean & Jerk', 'cj', 'overhead', 4], ['push_press', 'Push Press', 'press', 'overhead', 5], ['front_squat', 'Front Squat', 'squat', null, 6], ['back_squat', 'Back Squat', 'squat', null, 7],
  ['power_snatch', 'Power Snatch', 'floor', 'overhead'], ['hang_snatch', 'Hang Snatch', 'floor', 'overhead'], ['high_hang_snatch', 'High Hang Snatch', 'floor', 'overhead'], ['pp_snatch', 'Power Position Snatch', 'floor', 'overhead'], ['nofoot_snatch', 'No Foot Snatch', 'floor', 'overhead'], ['tall_snatch', 'Tall Snatch', 'floor', 'overhead'],
  ['snatch_balance', 'Snatch Balance', 'jerk', 'overhead'], ['ohs', 'Overhead Squat', 'squat', null], ['power_clean', 'Power Clean', 'floor', 'rack'], ['hang_clean', 'Hang Clean', 'floor', 'rack'], ['tall_clean', 'Tall Clean', 'floor', 'rack'],
  ['power_jerk', 'Power Jerk', 'jerk', 'overhead'], ['squat_jerk', 'Squat Jerk', 'jerk', 'overhead'], ['push_jerk', 'Push Jerk', 'jerk', 'overhead'], ['paused_jerk', 'Paused Jerk', 'jerk', 'overhead'], ['jerk_balance', 'Jerk Balance', 'jerk', 'overhead'], ['tall_jerk', 'Tall Jerk', 'jerk', 'overhead'], ['jerk_dip', 'Jerk Dip', 'dip', null],
  ['snatch_pull', 'Snatch Pull', 'pull', null], ['clean_pull', 'Clean Pull', 'pull', null], ['deadlift', 'Deadlift', 'pull', null], ['press', 'Press', 'press', 'overhead'],
].map(([id, name, fam, catchPos, prio]) => ({ id, name, fam, catchPos, prio: prio || 99 }));
BIO.move = id => BIO.MOVES.find(m => m.id === id) || null;
BIO.EX_MAP = { snatch: 'snatch', power_snatch: 'power_snatch', hang_snatch: 'hang_snatch', pp_snatch: 'pp_snatch', pp_snatch_paused: 'pp_snatch', nofoot_snatch: 'nofoot_snatch', tall_snatch: 'tall_snatch', snatch_balance: 'snatch_balance', snatch_balance_paused: 'snatch_balance', ohs: 'ohs', paused_ohs: 'ohs', clean: 'clean', power_clean: 'power_clean', hang_clean: 'hang_clean', cj: 'cj', clean_2jerks: 'cj', jerk_rack: 'split_jerk', paused_split_jerk: 'paused_jerk', tall_jerk: 'tall_jerk', jerk_balance: 'jerk_balance', tempo_jerk_dip: 'jerk_dip', push_press: 'push_press', front_squat: 'front_squat', back_squat: 'back_squat', snatch_pull: 'snatch_pull', clean_pull: 'clean_pull' };
BIO.liftRef = id => ({ snatch: 'snatch', power_snatch: 'snatch', hang_snatch: 'snatch', high_hang_snatch: 'snatch', pp_snatch: 'snatch', nofoot_snatch: 'snatch', tall_snatch: 'snatch', snatch_balance: 'snatch', ohs: 'snatch', snatch_pull: 'snatch', clean: 'clean', power_clean: 'clean', hang_clean: 'clean', tall_clean: 'clean', clean_pull: 'clean', cj: 'cj', split_jerk: 'jerk', power_jerk: 'jerk', squat_jerk: 'jerk', push_jerk: 'jerk', paused_jerk: 'jerk', jerk_balance: 'jerk', tall_jerk: 'jerk', jerk_dip: 'jerk', push_press: 'jerk', front_squat: 'frontSquat', back_squat: 'backSquat' }[id] || null);
BIO.EVENTS = () => ({ setup: L('Position de départ', 'Setup'), liftoff: L('Décollage', 'Lift-off'), kneePass: L('Passage des genoux', 'Knee pass'), contact: L('Contact barre / bassin (apparent)', 'Bar–hip contact (apparent)'), transitionEnd: L('Début du second tirage', 'Second pull start'), peakV: L('Vitesse verticale maximale', 'Peak vertical velocity'), peakH: L('Hauteur maximale', 'Peak height'), catch: L('Réception', 'Catch'), lockout: L('Verrouillage des coudes', 'Elbow lockout'), stab: L('Stabilisation', 'Stabilised'), recoveryEnd: L('Fin de remontée', 'Recovery end'), dipStart: L('Début du dip', 'Dip start'), dipBottom: L('Bas du dip', 'Dip bottom'), descentStart: L('Début de descente', 'Descent start'), bottom: L('Position basse', 'Bottom'), top: L('Retour en haut', 'Top'), splitRecovery: L('Replacement des pieds', 'Feet recovery') });
BIO.PHASES = { floor: [['setup', 'liftoff', 'Setup'], ['liftoff', 'kneePass', 'First Pull'], ['kneePass', 'transitionEnd', 'Transition'], ['transitionEnd', 'peakV', 'Second Pull'], ['peakV', 'catch', 'Turnover / Pull Under'], ['catch', 'stab', 'Catch'], ['stab', 'recoveryEnd', 'Stabilization / Recovery']],
  jerk: [['setup', 'dipStart', 'Setup / Rack'], ['dipStart', 'dipBottom', 'Dip'], ['dipBottom', 'peakV', 'Drive'], ['peakV', 'catch', 'Push Under'], ['catch', 'stab', 'Split Catch / Lockout'], ['stab', 'splitRecovery', 'Stabilization / Recovery']],
  press: [['setup', 'dipStart', 'Setup'], ['dipStart', 'dipBottom', 'Dip'], ['dipBottom', 'peakV', 'Drive'], ['peakV', 'lockout', 'Press-out'], ['lockout', 'stab', 'Lockout']],
  squat: [['setup', 'descentStart', 'Setup'], ['descentStart', 'bottom', 'Descent'], ['bottom', 'top', 'Ascent']],
  pull: [['setup', 'liftoff', 'Setup'], ['liftoff', 'kneePass', 'First Pull'], ['kneePass', 'transitionEnd', 'Transition'], ['transitionEnd', 'peakV', 'Second Pull'], ['peakV', 'peakH', 'Finish']],
  dip: [['setup', 'dipStart', 'Setup'], ['dipStart', 'dipBottom', 'Dip'], ['dipBottom', 'peakV', 'Drive']] };
BIO.PHASE_COLORS = { Setup: '#94A3B8', 'Setup / Rack': '#94A3B8', 'First Pull': '#4263EB', Transition: '#0EA5B7', 'Second Pull': '#8057E8', 'Turnover / Pull Under': '#F4A340', Catch: '#00B894', 'Split Catch / Lockout': '#00B894', 'Stabilization / Recovery': '#64748B', Dip: '#4263EB', Drive: '#8057E8', 'Push Under': '#F4A340', 'Press-out': '#F4A340', Lockout: '#00B894', Descent: '#4263EB', Ascent: '#8057E8', Finish: '#F4A340' };

/* ---------- Build time series from raw tracking data ---------- */
BIO.series = function (A, raw) {
  const slow = A.video.slowFactor || 1; const t = raw.t.map(v => v == null ? null : v / slow); const n = t.length; const c = A.calib || {};
  const rot = (c.verticalDeg || 0) * Math.PI / 180, cosr = Math.cos(rot), sinr = Math.sin(rot); const facing = c.facing || 1;
  const bx = [], by = [], bs = raw.bar ? raw.bar.score.slice() : new Array(n).fill(null);
  for (let i = 0; i < n; i++) { let x = raw.bar ? raw.bar.x[i] : null, y = raw.bar ? raw.bar.y[i] : null; const man = raw.manualBar && raw.manualBar[i]; if (man) { x = man[0]; y = man[1]; bs[i] = 1; }
    if (x != null && raw.cam && raw.cam.dx[i] != null && c.camComp) { x -= raw.cam.dx[i]; y -= raw.cam.dy[i]; }
    if (x != null) { const xr = x * cosr + y * sinr, yr = -x * sinr + y * cosr; x = xr; y = yr; } bx.push(x); by.push(y); }
  const unit = c.pxPerM ? 'm' : (c.discPx ? 'D' : 'px'); const k = c.pxPerM ? 1 / c.pxPerM : (c.discPx ? 1 / (2 * c.discPx) : 1);
  const fbx = SIG.fillGaps(t, bx, 0.06), fby = SIG.fillGaps(t, by, 0.06); const dt = SIG.medianDt(t);
  const hv = SIG.halfWin(dt, 0.08, 2, 12), ha = SIG.halfWin(dt, 0.12, 3, 16);
  const X = fbx.y.map(v => v == null ? null : facing * v * k), Y = fby.y.map(v => v == null ? null : -v * k);
  const px = SIG.localPoly(t, X, hv), py = SIG.localPoly(t, Y, hv), ax = SIG.localPoly(t, X, ha), ay = SIG.localPoly(t, Y, ha);
  const v = px.d1.map((vx, i) => vx == null || py.d1[i] == null ? null : Math.hypot(vx, py.d1[i]));
  let pose = null, side = null, view = null;
  if (raw.pose && raw.pose.some(Boolean)) { pose = POSE.process(Array.from({ length: n }, (_, i) => { const lm = raw.pose[i]; return { t: t[i], lm: lm ? lm.slice() : null, manual: raw.manualPose && raw.manualPose[i] }; })); side = POSE.side(pose.series); view = POSE.view(pose.series, 0, n - 1); }
  return { t, n, dt, fps: 1 / dt, unit, k, facing, barStatus: fbx.flag, barScore: bs, xRaw: X, yRaw: Y, x: px.s, h: py.s, vx: px.d1, vy: py.d1, v, axc: ax.d2, ayc: ay.d2, pose, side, view, filter: { method: 'local-poly-2 (Savitzky-Golay généralisé, timestamps réels)', halfWinVel: hv, halfWinAcc: ha, windowVelSec: +(hv * 2 * dt).toFixed(3), windowAccSec: +(ha * 2 * dt).toFixed(3), maxGapBar: 0.06 } };
};
// pose point converted to analysis units (same frame as bar: x forward, h up)
BIO.pp = function (S, A, name, i) { if (!S.pose) return null; const p = POSE.pt(S.pose.series, name, i); if (!p) return null; const c = A.calib || {}; const rot = (c.verticalDeg || 0) * Math.PI / 180; const xr = p[0] * Math.cos(rot) + p[1] * Math.sin(rot), yr = -p[0] * Math.sin(rot) + p[1] * Math.cos(rot); return [S.facing * xr * S.k, -yr * S.k]; };
BIO.sideName = (S, part) => (S.side ? S.side.side : 'left') + '_' + part;
BIO.angles = function (S, A, i) {
  const P = part => BIO.pp(S, A, BIO.sideName(S, part), i); const sh = P('shoulder'), el = P('elbow'), wr = P('wrist'), hp = P('hip'), kn = P('knee'), an = P('ankle'), toe = P('foot_index');
  const up = pt => pt && [pt[0], pt[1]]; const vert = (a, b) => { if (!a || !b) return null; const dx = b[0] - a[0], dy = b[1] - a[1]; const n = Math.hypot(dx, dy); return n ? Math.acos(Math.max(-1, Math.min(1, dy / n))) * 180 / Math.PI : null; };
  return { knee: SIG.angle3(up(hp), up(kn), up(an)), hip: SIG.angle3(up(sh), up(hp), up(kn)), ankle: SIG.angle3(up(kn), up(an), up(toe)), elbow: SIG.angle3(up(sh), up(el), up(wr)), shoulder: SIG.angle3(up(hp), up(sh), up(el)), trunk: vert(hp, sh), forearm: vert(el, wr) };
};

/* ---------- ENGINE 04 : repetition & phase detection ---------- */
BIO.argmax = (a, i0, i1) => { let b = -1, bv = -Infinity; for (let i = i0; i <= i1; i++) if (a[i] != null && a[i] > bv) { bv = a[i]; b = i; } return b; };
BIO.argmin = (a, i0, i1) => { let b = -1, bv = Infinity; for (let i = i0; i <= i1; i++) if (a[i] != null && a[i] < bv) { bv = a[i]; b = i; } return b; };
BIO.thr = S => ({ m: { lift: 0.015, still: 0.05, stab: 0.02 }, D: { lift: 0.033, still: 0.11, stab: 0.045 }, px: { lift: 6, still: 20, stab: 8 } }[S.unit]);
// Rep windows from height peaks with prominence (works for floor, hang, jerk, squat after inversion)
BIO.reps = function (S, invert = false) {
  const h = S.h.map(v => v == null ? null : (invert ? -v : v)); const vals = h.filter(v => v != null); if (vals.length < 5) return [];
  const range = Math.max(...vals) - Math.min(...vals); const prom = Math.max(range * 0.3, BIO.thr(S).still * 2);
  const peaks = []; const n = h.length; let i = 0;
  while (i < n) { if (h[i] == null) { i++; continue; } let j = i; // local max plateau
    const isMax = (h[i - 1] == null || h[i] >= h[i - 1]) && (h[i + 1] == null || h[i] >= h[i + 1]); if (isMax) { let l = i, lmin = h[i]; while (l > 0 && (h[l - 1] == null || h[l - 1] <= h[i])) { l--; if (h[l] != null) lmin = Math.min(lmin, h[l]); } let r = i, rmin = h[i]; while (r < n - 1 && (h[r + 1] == null || h[r + 1] <= h[i])) { r++; if (h[r] != null) rmin = Math.min(rmin, h[r]); }
      if (h[i] - Math.max(lmin, rmin) >= prom || (h[i] - lmin >= prom && r === n - 1)) peaks.push(i); } i = j + 1; }
  const uniq = peaks.filter((p, k) => !k || p - peaks[k - 1] > 3);
  return uniq.map((p, k) => { const a = k ? BIO.argmin(h, uniq[k - 1], p) : 0; const b = k < uniq.length - 1 ? BIO.argmin(h, p, uniq[k + 1]) : n - 1; return { a, b, peak: p }; });
};
BIO.firstWhere = (i0, i1, f) => { for (let i = i0; i <= i1; i++) if (f(i)) return i; return -1; };
BIO.stillFor = (S, i, sec, tol) => { const t0 = S.t[i]; for (let j = i; j < S.n && S.t[j] - t0 <= sec; j++) { if (S.h[j] == null || S.x[j] == null) return false; if (Math.abs(S.h[j] - S.h[i]) > tol || Math.abs(S.x[j] - S.x[i]) > tol) return false; } return S.t[S.n - 1] - t0 >= sec * 0.8; };
BIO.VT = S => ({ m: { small: 0.02, est: 0.05, move: 0.05 }, D: { small: 0.045, est: 0.11, move: 0.11 }, px: { small: 10, est: 25, move: 25 } }[S.unit]);
// first apex (vy crosses + → −) after index i once the bar has risen by minRise
BIO.apex = (S, i0, b, h0, minRise) => { for (let i = i0 + 1; i <= b; i++) if (S.vy[i - 1] != null && S.vy[i] != null && S.vy[i - 1] > 0 && S.vy[i] <= 0 && S.h[i] - h0 >= minRise) return i; return BIO.argmax(S.h, i0, b); };
BIO.detectFloor = function (S, A, w) {
  const T = BIO.thr(S), V = BIO.VT(S), ev = {}, src = {}; const { a, b } = w; const ia = BIO.firstWhere(a, b, i => S.h[i] != null); const h0 = S.h[ia];
  // lift-off: first frame where the bar has risen above the start height by the threshold, backtracked to the start of upward motion
  let lo = BIO.firstWhere(ia, b, i => S.h[i] != null && S.h[i] - h0 > T.lift); if (lo < 0) lo = ia; while (lo > ia && S.vy[lo - 1] != null && S.vy[lo - 1] > V.small) lo--; ev.liftoff = lo; ev.setup = ia;
  const rise = Math.max(...S.h.slice(lo, b + 1).filter(v => v != null)) - h0;
  ev.peakH = BIO.apex(S, lo, b, h0, rise * 0.25); ev.peakV = BIO.argmax(S.vy, ev.liftoff, ev.peakH);
  // knee pass: bar height reaches knee height (pose) — otherwise first local minimum of vy (documented fallback, Garhammer 1985)
  let kp = -1; if (S.pose) { kp = BIO.firstWhere(ev.liftoff, ev.peakV, i => { const k = BIO.pp(S, A, BIO.sideName(S, 'knee'), i); return k && S.h[i] != null && S.h[i] >= k[1]; }); if (kp === ev.liftoff) kp = -1; }
  if (kp >= 0) src.kneePass = 'pose'; else { for (let i = ev.liftoff + 2; i < ev.peakV - 1; i++) if (S.vy[i] != null && S.vy[i - 1] != null && S.vy[i + 1] != null && S.vy[i] < S.vy[i - 1] && S.vy[i] <= S.vy[i + 1]) { kp = i; break; } if (kp >= 0) src.kneePass = 'estimated'; }
  ev.kneePass = kp >= 0 ? kp : null;
  if (ev.kneePass != null) { const m = BIO.argmin(S.vy, ev.kneePass, ev.peakV); ev.transitionEnd = m > ev.kneePass && m < ev.peakV ? m : ev.kneePass; src.transitionEnd = src.kneePass; }
  // apparent bar–hip contact: minimum horizontal bar–hip distance during the second pull (pose)
  if (S.pose && ev.transitionEnd != null) { let best = null, bi = null; for (let i = ev.transitionEnd; i <= ev.peakH; i++) { const hp = BIO.pp(S, A, BIO.sideName(S, 'hip'), i); if (!hp || S.x[i] == null) continue; const d = Math.abs(S.x[i] - hp[0]); if (best == null || d < best) { best = d; bi = i; } } if (bi != null) { ev.contact = bi; src.contact = 'pose'; } }
  // catch: the bar stops descending after the apex (vy crosses back to ≥ 0) within 1 s
  let ct = -1; const lim = Math.min(b, ev.peakH + Math.round(1 / S.dt));
  for (let i = ev.peakH + 1; i <= lim; i++) if (S.vy[i - 1] != null && S.vy[i] != null && S.vy[i - 1] < -V.small && S.vy[i] >= 0) { ct = i; break; }
  if (ct < 0) { ct = BIO.firstWhere(ev.peakH + 1, lim, i => S.vy[i] != null && Math.abs(S.vy[i]) < V.est); src.catch = 'estimated'; }
  ev.catch = ct >= 0 ? ct : ev.peakH;
  BIO.postCatch(S, A, ev, src, b, T); return { ev, src };
};
BIO.postCatch = function (S, A, ev, src, b, T) {
  // stabilisation: first frame after catch where the bar stays within tolerance for 0.3 s
  const st = BIO.firstWhere(ev.catch, b, i => BIO.stillFor(S, i, 0.3, T.stab)); ev.stab = st >= 0 ? st : null; if (st < 0) src.stab = 'not-reached';
  // recovery (rise from squat catch)
  // recovery: first standing plateau after the bar has risen from the catch position
  const rc = BIO.firstWhere(ev.catch + 1, b, i => S.h[i] != null && S.h[i] - S.h[ev.catch] > T.still * 1.5 && BIO.stillFor(S, i, 0.2, T.stab * 1.5)); if (rc >= 0) ev.recoveryEnd = rc;
  // elbow lockout from pose (≥ 165° held 0.1 s)
  if (S.pose) { const lk = BIO.firstWhere(ev.peakV ?? ev.catch, b, i => { const a1 = BIO.angles(S, A, i).elbow; if (a1 == null || a1 < 165) return false; const t0 = S.t[i]; for (let j = i; j < S.n && S.t[j] - t0 < 0.1; j++) { const a2 = BIO.angles(S, A, j).elbow; if (a2 != null && a2 < 160) return false; } return true; }); if (lk >= 0) { ev.lockout = lk; src.lockout = 'pose'; } }
};
BIO.detectJerk = function (S, A, w, { press = false } = {}) {
  const T = BIO.thr(S), ev = {}, src = {}; const { a, b } = w; const top = BIO.argmax(S.h, a, b); const vThr = S.unit === 'm' ? -0.1 : -0.22;
  // dip: lowest bar position before the overhead position, then the start of the sustained descent
  let dB = BIO.argmin(S.h, a, top); if (dB < 0) dB = a; const peak = BIO.apex(S, dB, b, S.h[dB], (S.h[top] - S.h[dB]) * 0.5); let dS = dB; while (dS > a && S.vy[dS - 1] != null && S.vy[dS - 1] < vThr * 0.3) dS--; ev.dipStart = dS; ev.dipBottom = dB; ev.setup = Math.max(a, dS - Math.round(0.3 / S.dt));
  ev.peakV = BIO.argmax(S.vy, dB, peak); ev.peakH = peak;
  if (press) { if (S.pose) { const lk = BIO.firstWhere(ev.peakV, b, i => (BIO.angles(S, A, i).elbow || 0) >= 165); if (lk >= 0) { ev.lockout = lk; src.lockout = 'pose'; } } ev.catch = ev.lockout ?? peak; }
  else { let ct = -1; for (let i = peak + 1; i < Math.min(b, peak + Math.round(0.8 / S.dt)); i++) if (S.vy[i - 1] != null && S.vy[i] != null && S.vy[i - 1] < 0 && S.vy[i] >= 0) { ct = i; break; } ev.catch = ct >= 0 ? ct : peak; if (ct < 0) src.catch = 'estimated'; }
  BIO.postCatch(S, A, ev, src, b, T); delete ev.recoveryEnd;
  // feet recovery from split (pose): ankle distance returns below 40 % of split length
  if (S.pose && !press) { const ad = i => { const l = BIO.pp(S, A, 'left_ankle', i), r = BIO.pp(S, A, 'right_ankle', i); return l && r ? Math.abs(l[0] - r[0]) : null; }; const sl = ad(ev.stab ?? ev.catch); if (sl != null) { const r = BIO.firstWhere((ev.stab ?? ev.catch) + 1, b, i => { const d = ad(i); return d != null && d < sl * 0.4; }); if (r >= 0) { ev.splitRecovery = r; src.splitRecovery = 'pose'; } } }
  return { ev, src };
};
BIO.detectSquat = function (S, A, w) { const ev = {}, src = {}; const { a, b } = w; ev.bottom = BIO.argmin(S.h, a, b); const vT = S.unit === 'm' ? -0.05 : -0.11; let d = ev.bottom; while (d > a && S.vy[d - 1] != null && S.vy[d - 1] < vT) d--; ev.descentStart = d; ev.setup = a; const hTop = S.h[d]; const tp = BIO.firstWhere(ev.bottom, b, i => S.h[i] != null && S.h[i] >= hTop - (hTop - S.h[ev.bottom]) * 0.05); ev.top = tp >= 0 ? tp : b; ev.peakV = BIO.argmax(S.vy, ev.bottom, ev.top); return { ev, src }; };
BIO.detectPull = function (S, A, w) { const r = BIO.detectFloor(S, A, w); ['catch', 'stab', 'recoveryEnd', 'lockout'].forEach(k => delete r.ev[k]); return r; };
BIO.detectAll = function (S, A) {
  const mv = BIO.move(A.movement) || { fam: 'floor' }; const fam = mv.fam; const reps = [];
  if (fam === 'squat') BIO.reps(S, true).forEach(w => reps.push(Object.assign({ kind: 'squat', w }, BIO.detectSquat(S, A, w))));
  else if (fam === 'cj') { const ws = BIO.reps(S); if (ws.length) { const cw = ws[0]; reps.push(Object.assign({ kind: 'clean', w: cw }, BIO.detectFloor(S, A, cw))); const rest = { a: (reps[0].ev.recoveryEnd ?? reps[0].ev.stab ?? cw.b), b: S.n - 1 }; if (rest.b - rest.a > 10) { const pk = BIO.argmax(S.h, rest.a, rest.b); if (pk > rest.a && S.h[pk] - S.h[rest.a] > BIO.thr(S).still * 2) reps.push(Object.assign({ kind: 'jerk', w: rest }, BIO.detectJerk(S, A, rest))); } } }
  else BIO.reps(S).forEach(w => { const kind = fam === 'jerk' ? 'jerk' : fam === 'press' ? 'press' : fam === 'pull' ? 'pull' : fam === 'dip' ? 'dip' : 'floor';
    const r = kind === 'jerk' || kind === 'dip' ? BIO.detectJerk(S, A, w) : kind === 'press' ? BIO.detectJerk(S, A, w, { press: true }) : kind === 'pull' ? BIO.detectPull(S, A, w) : BIO.detectFloor(S, A, w); reps.push(Object.assign({ kind, w }, r)); });
  // coach overrides
  const ov = A.overrides && A.overrides.events || {}; reps.forEach((r, i) => { const o = ov[i] || {}; for (const [k, v] of Object.entries(o)) { if (v == null) delete r.ev[k]; else { r.ev[k] = v; r.src[k] = 'coach'; } } });
  return reps;
};
BIO.phasesOf = (rep) => { const fam = rep.kind === 'clean' ? 'floor' : rep.kind; const def = BIO.PHASES[fam] || BIO.PHASES.floor; return def.map(([s, e, name]) => ({ name, i0: rep.ev[s], i1: rep.ev[e] })).filter(p => p.i0 != null && p.i1 != null && p.i1 >= p.i0); };
BIO.phaseAt = (rep, i) => { const p = BIO.phasesOf(rep).find(x => i >= x.i0 && i <= x.i1); return p ? p.name : null; };

/* ---------- Metric registry (docs/CALCULS.md) ---------- */
const MR = (id, fr, en, unit, phase, def, formula, src, req = {}) => ({ id, fr, en, unit, phase, def, formula, src, req });
BIO.REGISTRY = [
  MR('bar_h_max', 'Hauteur maximale de la barre', 'Peak bar height', 'L', 'Turnover', 'Hauteur maximale atteinte par le centre du disque, relative à la position de départ.', 'max h(t)', 'bar', { len: 1 }),
  MR('bar_drop', 'Drop distance', 'Drop distance', 'L', 'Catch', 'Descente de la barre entre la hauteur maximale et la réception.', 'h(peakH) − h(catch)', 'bar', { len: 1 }),
  MR('bar_vy_max', 'Vitesse verticale maximale', 'Peak vertical velocity', 'L/s', 'Second Pull', 'Pic de vitesse verticale de la barre.', 'max vy, vy = dh/dt', 'bar', { len: 1, vel: 1 }),
  MR('bar_v_max', 'Vitesse résultante maximale', 'Peak resultant velocity', 'L/s', 'Second Pull', 'Pic de la norme de la vitesse.', 'max √(vx²+vy²)', 'bar', { len: 1, vel: 1 }),
  MR('bar_vy_mean', 'Vitesse verticale moyenne (décollage → pic)', 'Mean vertical velocity (lift-off → peak)', 'L/s', 'Pull', 'Moyenne temporelle de vy entre décollage et vitesse maximale.', '∫vy dt / Δt', 'bar', { len: 1, vel: 1 }),
  MR('bar_v_dip', 'Baisse de vitesse pendant la transition', 'Velocity decrease during transition', '%', 'Transition', 'Diminution relative de la vitesse verticale entre le pic du 1er tirage et le début du second tirage (Kipp & Harris, 2015).', '(max vy[1er tirage] − vy(transitionEnd)) / max vy[1er tirage] × 100', 'bar', { vel: 1 }),
  MR('bar_ay_max', 'Accélération verticale maximale', 'Peak vertical acceleration', 'L/s²', 'Second Pull', 'Pic d\'accélération verticale pendant le tirage.', 'max ay, ay = dvy/dt', 'bar', { len: 1, acc: 1 }),
  MR('bar_x_first', 'Déplacement horizontal au 1er tirage', 'Horizontal displacement, first pull', 'L', 'First Pull', 'x(passage des genoux) − x(décollage). Négatif = vers l\'athlète.', 'x(kneePass) − x(liftoff)', 'bar', { len: 1 }),
  MR('bar_x_fwd', 'Projection horizontale avant (second tirage)', 'Forward excursion (second pull)', 'L', 'Second Pull', 'Excursion maximale vers l\'avant après le début du second tirage (ou le contact apparent), jusqu\'à la hauteur maximale.', 'max x(t) − x(ref), t ∈ [ref, peakH]', 'bar', { len: 1 }),
  MR('bar_vx_fwd', 'Vitesse horizontale avant max (second tirage)', 'Peak forward horizontal velocity', 'L/s', 'Second Pull', 'Pic de vitesse horizontale vers l\'avant pendant le second tirage.', 'max vx, t ∈ [ref, peakH]', 'bar', { len: 1, vel: 1 }),
  MR('bar_x_catch', 'Position horizontale à la réception', 'Horizontal position at catch', 'L', 'Catch', 'x(réception) − x(décollage). Négatif = barre réceptionnée en arrière du départ.', 'x(catch) − x(liftoff)', 'bar', { len: 1 }),
  MR('bar_x_range', 'Amplitude horizontale totale', 'Total horizontal range', 'L', 'Pull', 'max x − min x entre décollage et réception.', 'max x − min x', 'bar', { len: 1 }),
  MR('bar_mf_start', 'Barre / milieu du pied au départ', 'Bar to midfoot at start', 'L', 'Setup', 'Distance horizontale barre – milieu du pied (talon/pointe, côté visible). Positif = barre devant.', 'x_bar − x_midfoot', 'bar+pose', { len: 1, pose: 1, side: 1 }),
  MR('bar_mf_catch', 'Barre / milieu du pied à la réception', 'Bar to midfoot at catch', 'L', 'Catch', 'Distance horizontale barre – milieu des appuis à la réception.', 'x_bar − x_midfoot', 'bar+pose', { len: 1, pose: 1, side: 1 }),
  MR('bar_hip_contact', 'Distance barre / bassin au contact', 'Bar to hip at contact', 'L', 'Second Pull', 'Distance horizontale minimale barre – hanche pendant le second tirage (contact apparent).', 'min |x_bar − x_hip|', 'bar+pose', { len: 1, pose: 1, side: 1 }),
  MR('hip_dx_second', 'Déplacement horizontal du bassin (second tirage)', 'Hip horizontal displacement (second pull)', 'L', 'Second Pull', 'Déplacement de la hanche entre le début du second tirage et la vitesse max. Positif = vers l\'avant.', 'x_hip(peakV) − x_hip(transitionEnd)', 'pose', { len: 1, pose: 1, side: 1 }),
  MR('sh_bar_knee', 'Épaules / barre au passage des genoux', 'Shoulders vs bar at knee pass', 'L', 'First Pull', 'Position horizontale des épaules par rapport à la barre. Positif = épaules devant.', 'x_shoulder − x_bar', 'bar+pose', { len: 1, pose: 1, side: 1 }),
  MR('knee_start', 'Angle du genou au départ', 'Knee angle at start', '°', 'Setup', 'Angle hanche–genou–cheville (plan de l\'image).', 'θ = arccos(BA·BC / |BA||BC|)', 'pose', { pose: 1, side: 1 }),
  MR('hip_start', 'Angle de hanche au départ', 'Hip angle at start', '°', 'Setup', 'Angle épaule–hanche–genou.', 'θ(épaule, hanche, genou)', 'pose', { pose: 1, side: 1 }),
  MR('trunk_start', 'Inclinaison du tronc au départ', 'Trunk inclination at start', '°', 'Setup', 'Angle du segment hanche→épaule par rapport à la verticale.', 'angle(hanche→épaule, verticale)', 'pose', { pose: 1, side: 1 }),
  MR('trunk_knee', 'Inclinaison du tronc au passage des genoux', 'Trunk inclination at knee pass', '°', 'First Pull', 'Angle tronc / verticale.', 'angle(hanche→épaule, verticale)', 'pose', { pose: 1, side: 1 }),
  MR('knee_ext', 'Angle du genou à la vitesse max', 'Knee angle at peak velocity', '°', 'Second Pull', 'Extension du genou au pic de vitesse.', 'θ(hanche, genou, cheville)', 'pose', { pose: 1, side: 1 }),
  MR('hip_ext', 'Angle de hanche à la vitesse max', 'Hip angle at peak velocity', '°', 'Second Pull', 'Extension de hanche au pic de vitesse.', 'θ(épaule, hanche, genou)', 'pose', { pose: 1, side: 1 }),
  MR('knee_av_max', 'Vitesse angulaire max du genou (extension)', 'Peak knee extension angular velocity', '°/s', 'Second Pull', 'Dérivée temporelle de l\'angle du genou.', 'max dθ/dt', 'pose', { pose: 1, side: 1, vel: 1 }),
  MR('hip_av_max', 'Vitesse angulaire max de la hanche (extension)', 'Peak hip extension angular velocity', '°/s', 'Second Pull', 'Dérivée temporelle de l\'angle de hanche.', 'max dθ/dt', 'pose', { pose: 1, side: 1, vel: 1 }),
  MR('knee_catch', 'Angle du genou à la réception', 'Knee angle at catch', '°', 'Catch', 'Flexion du genou à la réception (genou avant en fente).', 'θ(hanche, genou, cheville)', 'pose', { pose: 1, side: 1 }),
  MR('trunk_catch', 'Inclinaison du tronc à la réception', 'Trunk inclination at catch', '°', 'Catch', 'Angle tronc / verticale à la réception.', 'angle(hanche→épaule, verticale)', 'pose', { pose: 1, side: 1 }),
  MR('elbow_catch', 'Angle du coude à la réception', 'Elbow angle at catch', '°', 'Catch', 'Angle épaule–coude–poignet. 180° = bras tendu.', 'θ(épaule, coude, poignet)', 'pose', { pose: 1, side: 1 }),
  MR('shoulder_catch', 'Angle bras / tronc à la réception', 'Arm–trunk angle at catch', '°', 'Catch', 'Angle hanche–épaule–coude.', 'θ(hanche, épaule, coude)', 'pose', { pose: 1, side: 1 }),
  MR('t_first', 'Durée du 1er tirage', 'First pull duration', 's', 'First Pull', 'Décollage → passage des genoux.', 't(kneePass) − t(liftoff)', 'bar', { time: 1 }),
  MR('t_transition', 'Durée de la transition', 'Transition duration', 's', 'Transition', 'Passage des genoux → début du second tirage.', 't(transitionEnd) − t(kneePass)', 'bar', { time: 1 }),
  MR('t_second', 'Durée du second tirage', 'Second pull duration', 's', 'Second Pull', 'Début du second tirage → vitesse max.', 't(peakV) − t(transitionEnd)', 'bar', { time: 1 }),
  MR('t_to_vmax', 'Temps avant vitesse maximale', 'Time to peak velocity', 's', 'Pull', 'Décollage → vitesse verticale maximale.', 't(peakV) − t(liftoff)', 'bar', { time: 1 }),
  MR('t_under', 'Temps de passage sous la barre', 'Pull-under time', 's', 'Turnover', 'Vitesse max → réception.', 't(catch) − t(peakV)', 'bar', { time: 1 }),
  MR('t_lockout', 'Temps de verrouillage (après réception)', 'Lockout time (after catch)', 's', 'Catch', 'Délai entre réception et coudes ≥ 165°. Négatif = verrouillé avant l\'arrêt de la barre.', 't(lockout) − t(catch)', 'pose', { time: 1, pose: 1, side: 1 }),
  MR('t_stab', 'Temps de stabilisation', 'Stabilisation time', 's', 'Stabilization', 'Réception → barre immobile (tolérance) pendant 0,3 s.', 't(stab) − t(catch)', 'bar', { time: 1 }),
  MR('t_total', 'Durée totale du mouvement', 'Total movement duration', 's', '—', 'Décollage (ou début du dip) → stabilisation (ou dernière phase).', 't(fin) − t(début)', 'bar', { time: 1 }),
  MR('stab_osc', 'Oscillation de la barre après réception', 'Bar oscillation after catch', 'L', 'Stabilization', 'Écart-type de la position (x, h) sur 0,5 s après la réception.', '√(sd(x)² + sd(h)²)', 'bar', { len: 1 }),
  MR('stab_corr', 'Déplacement correctif après réception', 'Corrective displacement after catch', 'L', 'Stabilization', 'Excursion horizontale max sur 1 s après la réception.', 'max |x(t) − x(catch)|', 'bar', { len: 1 }),
  MR('dip_depth', 'Profondeur du dip', 'Dip depth', 'L', 'Dip', 'h(début du dip) − h(bas du dip).', 'Δh', 'bar', { len: 1 }),
  MR('dip_dur', 'Durée du dip', 'Dip duration', 's', 'Dip', 'Début → bas du dip.', 'Δt', 'bar', { time: 1 }),
  MR('dip_vmin', 'Vitesse de descente max du dip', 'Peak dip velocity', 'L/s', 'Dip', 'Vitesse verticale minimale (descente).', 'min vy', 'bar', { len: 1, vel: 1 }),
  MR('dip_dx', 'Déplacement horizontal de la barre pendant le dip', 'Bar horizontal displacement during dip', 'L', 'Dip', 'x(bas du dip) − x(début). Positif = vers l\'avant.', 'Δx', 'bar', { len: 1 }),
  MR('drive_dx', 'Déplacement horizontal pendant le drive', 'Horizontal displacement during drive', 'L', 'Drive', 'x(vitesse max) − x(bas du dip).', 'Δx', 'bar', { len: 1 }),
  MR('dip_trunk', 'Variation d\'inclinaison du tronc pendant le dip', 'Trunk inclination change in dip', '°', 'Dip', 'Tronc/verticale au bas du dip − au début.', 'Δangle', 'pose', { pose: 1, side: 1 }),
  MR('dip_hip_dx', 'Déplacement horizontal du bassin pendant le dip', 'Hip horizontal displacement in dip', 'L', 'Dip', 'x_hanche(bas) − x_hanche(début). Négatif = bassin vers l\'arrière.', 'Δx_hip', 'pose', { len: 1, pose: 1, side: 1 }),
  MR('t_dip_to_v', 'Bas du dip → vitesse max', 'Dip bottom → peak velocity', 's', 'Drive', 'Durée de la poussée.', 'Δt', 'bar', { time: 1 }),
  MR('split_len', 'Longueur de fente', 'Split length', 'L', 'Split Catch', 'Distance horizontale entre chevilles avant et arrière, à la stabilisation.', '|x_ankleA − x_ankleR|', 'pose', { len: 1, pose: 1 }),
  MR('front_knee', 'Angle du genou avant (fente)', 'Front knee angle (split)', '°', 'Split Catch', 'Genou de la jambe avant à la réception.', 'θ(hanche, genou, cheville)', 'pose', { pose: 1 }),
  MR('sq_depth', 'Amplitude du squat', 'Squat depth (bar travel)', 'L', 'Descent', 'h(début) − h(bas).', 'Δh', 'bar', { len: 1 }),
  MR('sq_mcv', 'Vitesse moyenne concentrique', 'Mean concentric velocity', 'L/s', 'Ascent', 'Moyenne de vy entre la position basse et le retour en haut.', '∫vy dt / Δt', 'bar', { len: 1, vel: 1 }),
  MR('sq_t_desc', 'Durée de la descente', 'Descent duration', 's', 'Descent', '', 'Δt', 'bar', { time: 1 }),
  MR('sq_t_asc', 'Durée de la remontée', 'Ascent duration', 's', 'Ascent', '', 'Δt', 'bar', { time: 1 }),
  MR('knee_bottom', 'Angle du genou en position basse', 'Knee angle at bottom', '°', 'Descent', '', 'θ(hanche, genou, cheville)', 'pose', { pose: 1, side: 1 }),
  MR('F_peak', 'Force verticale estimée max (barre)', 'Peak estimated vertical force on bar', 'N', 'Second Pull', 'Estimation de la force résultante verticale exercée sur la barre (plan analysé) : ce n\'est pas une mesure des forces de réaction au sol.', 'Fy = m (ay + g)', 'bar+load', { len: 1, acc: 1, metric: 1, load: 1 }),
  MR('P_peak', 'Puissance mécanique estimée max (barre)', 'Peak estimated bar power', 'W', 'Second Pull', 'Puissance appliquée à la barre, pas la puissance musculaire totale.', 'P = Fx·vx + Fy·vy', 'bar+load', { len: 1, acc: 1, metric: 1, load: 1 }),
  MR('P_mean', 'Puissance moyenne estimée (décollage → pic)', 'Mean estimated bar power', 'W', 'Pull', '', '∫P dt / Δt', 'bar+load', { len: 1, acc: 1, metric: 1, load: 1 }),
  MR('W_pull', 'Travail mécanique estimé (décollage → hauteur max)', 'Estimated mechanical work', 'J', 'Pull', '', '∫P dt', 'bar+load', { len: 1, acc: 1, metric: 1, load: 1 }),
  MR('E_pot', 'Variation d\'énergie potentielle', 'Potential energy change', 'J', 'Pull', '', 'm g Δh', 'bar+load', { len: 1, metric: 1, load: 1 }),
  MR('E_kin_max', 'Énergie cinétique de translation max', 'Peak translational kinetic energy', 'J', 'Pull', '', '½ m v²', 'bar+load', { len: 1, vel: 1, metric: 1, load: 1 }),
];
BIO.reg = id => BIO.REGISTRY.find(r => r.id === id);
BIO.unitLabel = (u, S) => u.replace('L', S ? (S.unit === 'm' ? 'm' : S.unit === 'D' ? 'D' : 'px') : 'm');

/* ---------- Metric computation per repetition ---------- */
BIO.compute = function (A, raw) {
  const S = BIO.series(A, raw); const reps = BIO.detectAll(S, A); const mass = A.load ? A.load : null; const g = BIO.G;
  const view = (A.meta && A.meta.camera) || (S.view && S.view.view) || null;
  reps.forEach((rep, ri) => {
    const e = rep.ev; const M = {}; const set = (id, v, i, extra = {}) => { if (v == null || !Number.isFinite(v)) return; M[id] = Object.assign({ v, i: i ?? null, t: i != null ? S.t[i] : null }, extra); };
    const T = i => i != null ? S.t[i] : null; const dur = (a, b) => (e[a] != null && e[b] != null) ? S.t[e[b]] - S.t[e[a]] : null;
    const ang = i => i != null ? BIO.angles(S, A, i) : {};
    if (rep.kind === 'floor' || rep.kind === 'clean' || rep.kind === 'pull') {
      const h0 = S.h[e.liftoff] ?? 0, x0 = S.x[e.liftoff] ?? 0;
      set('bar_h_max', S.h[e.peakH] - h0, e.peakH); if (e.catch != null && rep.kind !== 'pull') set('bar_drop', S.h[e.peakH] - S.h[e.catch], e.catch);
      set('bar_vy_max', S.vy[e.peakV], e.peakV); set('bar_v_max', Math.max(...S.v.slice(e.liftoff, e.peakH + 1).filter(v => v != null)), BIO.argmax(S.v, e.liftoff, e.peakH));
      if (e.peakV > e.liftoff) set('bar_vy_mean', SIG.trapz(S.t, S.vy, e.liftoff, e.peakV) / (S.t[e.peakV] - S.t[e.liftoff]), e.peakV);
      const ai = BIO.argmax(S.ayc, e.transitionEnd ?? e.liftoff, e.peakV); if (ai >= 0) set('bar_ay_max', S.ayc[ai], ai);
      if (e.kneePass != null) set('bar_x_first', S.x[e.kneePass] - x0, e.kneePass);
      if (e.transitionEnd != null && e.kneePass != null) { const vm = Math.max(...S.vy.slice(e.liftoff, e.kneePass + 1).filter(v => v != null)); if (vm > 0) set('bar_v_dip', e.transitionEnd > e.kneePass ? Math.max(0, (vm - S.vy[e.transitionEnd]) / vm * 100) : 0, e.transitionEnd); }
      const ref = e.contact ?? e.transitionEnd; if (ref != null) { const mi = BIO.argmax(S.x, ref, e.peakH); if (mi >= 0) set('bar_x_fwd', Math.max(0, S.x[mi] - S.x[ref]), mi, { ref: e.contact != null ? 'contact' : 'transitionEnd' }); const vi = BIO.argmax(S.vx, ref, e.peakH); if (vi >= 0) set('bar_vx_fwd', S.vx[vi], vi); }
      if (e.catch != null && rep.kind !== 'pull') { set('bar_x_catch', S.x[e.catch] - x0, e.catch); const xs = S.x.slice(e.liftoff, e.catch + 1).filter(v => v != null); if (xs.length) set('bar_x_range', Math.max(...xs) - Math.min(...xs), e.catch); }
      set('t_first', dur('liftoff', 'kneePass'), e.kneePass); set('t_transition', dur('kneePass', 'transitionEnd'), e.transitionEnd); set('t_second', dur('transitionEnd', 'peakV'), e.peakV); set('t_to_vmax', dur('liftoff', 'peakV'), e.peakV);
      if (rep.kind !== 'pull') { set('t_under', dur('peakV', 'catch'), e.catch); if (e.lockout != null) set('t_lockout', S.t[e.lockout] - S.t[e.catch], e.lockout); if (e.stab != null) set('t_stab', dur('catch', 'stab'), e.stab); set('t_total', S.t[e.stab ?? e.recoveryEnd ?? e.catch] - S.t[e.liftoff], e.stab ?? e.catch); }
      BIO.stability(S, e, set);
      if (S.pose) { const a0 = ang(e.liftoff); set('knee_start', a0.knee, e.liftoff); set('hip_start', a0.hip, e.liftoff); set('trunk_start', a0.trunk, e.liftoff);
        if (e.kneePass != null) { set('trunk_knee', ang(e.kneePass).trunk, e.kneePass); const sh = BIO.pp(S, A, BIO.sideName(S, 'shoulder'), e.kneePass); if (sh && S.x[e.kneePass] != null) set('sh_bar_knee', sh[0] - S.x[e.kneePass], e.kneePass); }
        const av = ang(e.peakV); set('knee_ext', av.knee, e.peakV); set('hip_ext', av.hip, e.peakV);
        BIO.angVel(S, A, e.transitionEnd ?? e.liftoff, e.peakH, set);
        const mf = i => { const he = BIO.pp(S, A, BIO.sideName(S, 'heel'), i), to = BIO.pp(S, A, BIO.sideName(S, 'foot_index'), i); return he && to ? (he[0] + to[0]) / 2 : null; };
        const m0 = mf(e.liftoff); if (m0 != null && S.x[e.liftoff] != null) set('bar_mf_start', S.x[e.liftoff] - m0, e.liftoff);
        if (e.contact != null) { const hp = BIO.pp(S, A, BIO.sideName(S, 'hip'), e.contact); if (hp) set('bar_hip_contact', Math.abs(S.x[e.contact] - hp[0]), e.contact); }
        if (e.transitionEnd != null) { const h1 = BIO.pp(S, A, BIO.sideName(S, 'hip'), e.transitionEnd), h2 = BIO.pp(S, A, BIO.sideName(S, 'hip'), e.peakV); if (h1 && h2) set('hip_dx_second', h2[0] - h1[0], e.peakV); }
        if (e.catch != null && rep.kind !== 'pull') { const ac = ang(e.catch); set('knee_catch', ac.knee, e.catch); set('trunk_catch', ac.trunk, e.catch); if (rep.kind !== 'clean') { set('elbow_catch', ac.elbow, e.catch); set('shoulder_catch', ac.shoulder, e.catch); } const mc = mf(e.catch); if (mc != null && S.x[e.catch] != null) set('bar_mf_catch', S.x[e.catch] - mc, e.catch); } }
      if (mass && S.unit === 'm') BIO.kinetics(S, e.liftoff, e.peakH, e.peakV, mass, set);
    } else if (rep.kind === 'jerk' || rep.kind === 'press' || rep.kind === 'dip') {
      set('dip_depth', S.h[e.dipStart] - S.h[e.dipBottom], e.dipBottom); set('dip_dur', dur('dipStart', 'dipBottom'), e.dipBottom); const vm = BIO.argmin(S.vy, e.dipStart, e.dipBottom); if (vm >= 0) set('dip_vmin', S.vy[vm], vm);
      set('dip_dx', S.x[e.dipBottom] - S.x[e.dipStart], e.dipBottom); set('drive_dx', S.x[e.peakV] - S.x[e.dipBottom], e.peakV); set('bar_vy_max', S.vy[e.peakV], e.peakV); set('t_dip_to_v', dur('dipBottom', 'peakV'), e.peakV);
      const ai = BIO.argmax(S.ayc, e.dipBottom, e.peakV); if (ai >= 0) set('bar_ay_max', S.ayc[ai], ai);
      if (rep.kind !== 'dip') { set('bar_h_max', S.h[e.peakH] - S.h[e.dipStart], e.peakH); set('t_under', dur('peakV', 'catch'), e.catch); if (e.lockout != null && e.catch != null) set('t_lockout', S.t[e.lockout] - S.t[e.catch], e.lockout); if (e.stab != null) set('t_stab', dur('catch', 'stab'), e.stab); set('bar_x_catch', S.x[e.catch] - S.x[e.dipStart], e.catch); set('t_total', S.t[e.stab ?? e.catch] - S.t[e.dipStart], e.stab ?? e.catch); BIO.stability(S, e, set); }
      if (S.pose) { const a1 = ang(e.dipStart), a2 = ang(e.dipBottom); if (a1.trunk != null && a2.trunk != null) set('dip_trunk', a2.trunk - a1.trunk, e.dipBottom); const h1 = BIO.pp(S, A, BIO.sideName(S, 'hip'), e.dipStart), h2 = BIO.pp(S, A, BIO.sideName(S, 'hip'), e.dipBottom); if (h1 && h2) set('dip_hip_dx', h2[0] - h1[0], e.dipBottom);
        if (rep.kind !== 'dip' && e.catch != null) { const ac = ang(e.catch); set('elbow_catch', ac.elbow, e.catch); set('trunk_catch', ac.trunk, e.catch); const si = e.stab ?? e.catch; const la = BIO.pp(S, A, 'left_ankle', si), ra = BIO.pp(S, A, 'right_ankle', si);
          if (la && ra && rep.kind === 'jerk') { set('split_len', Math.abs(la[0] - ra[0]), si); const front = la[0] > ra[0] ? 'left' : 'right'; const hp = BIO.pp(S, A, front + '_hip', si), kn = BIO.pp(S, A, front + '_knee', si), an = BIO.pp(S, A, front + '_ankle', si); set('front_knee', SIG.angle3(hp, kn, an), si); const mfx = (la[0] + ra[0]) / 2; if (S.x[si] != null) set('bar_mf_catch', S.x[si] - mfx, si); } } }
      if (mass && S.unit === 'm') BIO.kinetics(S, e.dipBottom, e.peakH, e.peakV, mass, set);
    } else if (rep.kind === 'squat') {
      set('sq_depth', S.h[e.descentStart] - S.h[e.bottom], e.bottom); set('sq_t_desc', dur('descentStart', 'bottom'), e.bottom); set('sq_t_asc', dur('bottom', 'top'), e.top);
      if (e.top > e.bottom) set('sq_mcv', SIG.trapz(S.t, S.vy, e.bottom, e.top) / (S.t[e.top] - S.t[e.bottom]), e.top); set('bar_vy_max', S.vy[e.peakV], e.peakV);
      if (S.pose) { const ab = ang(e.bottom); set('knee_bottom', ab.knee, e.bottom); set('trunk_catch', ab.trunk, e.bottom); }
    }
    rep.metrics = M;
  });
  return { S, reps, view };
};
BIO.stability = function (S, e, set) { if (e.catch == null) return; const t0 = S.t[e.catch]; const xs = [], hs = []; let corr = 0, ci = e.catch; for (let i = e.catch; i < S.n && S.t[i] - t0 <= 1.0; i++) { if (S.x[i] == null) continue; if (S.t[i] - t0 <= 0.5) { xs.push(S.x[i]); hs.push(S.h[i]); } const d = Math.abs(S.x[i] - S.x[e.catch]); if (d > corr) { corr = d; ci = i; } } if (xs.length > 4) set('stab_osc', Math.hypot(SIG.sd(xs) || 0, SIG.sd(hs) || 0), e.catch); if (S.t[S.n - 1] - t0 >= 0.6) set('stab_corr', corr, ci); };
BIO.angVel = function (S, A, i0, i1, set) { if (i0 == null || i1 == null) return; const kn = [], hp = []; for (let i = 0; i < S.n; i++) { const a = (i >= i0 - 10 && i <= i1 + 10) ? BIO.angles(S, A, i) : {}; kn.push(a.knee ?? null); hp.push(a.hip ?? null); } const hw = SIG.halfWin(S.dt, 0.1, 2, 10); const dk = SIG.localPoly(S.t, kn, hw).d1, dh = SIG.localPoly(S.t, hp, hw).d1; const k = BIO.argmax(dk, i0, i1), h = BIO.argmax(dh, i0, i1); if (k >= 0) set('knee_av_max', dk[k], k); if (h >= 0) set('hip_av_max', dh[h], h); };
BIO.kinetics = function (S, i0, i1, ip, m, set) {
  const g = BIO.G; const P = [], Fy = []; for (let i = 0; i < S.n; i++) { if (i < i0 || i > i1 || S.ayc[i] == null || S.axc[i] == null || S.vy[i] == null || S.vx[i] == null) { P.push(null); Fy.push(null); continue; } const fy = m * (S.ayc[i] + g), fx = m * S.axc[i]; Fy.push(fy); P.push(fx * S.vx[i] + fy * S.vy[i]); }
  const fi = BIO.argmax(Fy, i0, i1), pi = BIO.argmax(P, i0, i1); if (fi >= 0) set('F_peak', Fy[fi], fi); if (pi >= 0) set('P_peak', P[pi], pi);
  if (ip > i0) set('P_mean', SIG.trapz(S.t, P, i0, ip) / (S.t[ip] - S.t[i0]), ip); set('W_pull', SIG.trapz(S.t, P, i0, i1), i1);
  set('E_pot', m * g * (S.h[i1] - S.h[i0]), i1); const vi = BIO.argmax(S.v, i0, i1); if (vi >= 0) set('E_kin_max', 0.5 * m * S.v[vi] ** 2, vi);
  S.power = P; S.forceY = Fy;
};

/* ---------- Measurement confidence (per metric) ---------- */
BIO.confidence = function (A, S, rep, id) {
  const r = BIO.reg(id); const m = rep.metrics[id]; if (!r || !m) return { level: 'na', score: 0, reasons: [] }; const q = r.req; const reasons = []; let s = 1;
  const i0 = rep.w.a, i1 = rep.w.b; const lvl = x => x >= .75 ? 'high' : x >= .5 ? 'medium' : x > 0 ? 'low' : 'na';
  if (r.src.includes('bar')) { const sc = S.barScore.slice(i0, i1 + 1).filter(v => v != null); const lost = S.barStatus.slice(i0, i1 + 1).filter(f => f !== 'measured').length / Math.max(1, i1 - i0 + 1); const ms = SIG.mean(sc) || 0; const bq = Math.min(1, Math.max(0, (ms - 0.5) / 0.4)) * (1 - Math.min(.8, lost * 2)); if (bq < .75) reasons.push(L('suivi de barre imparfait', 'imperfect bar tracking')); s = Math.min(s, bq); }
  if (q.pose || r.src.includes('pose')) { if (!S.pose) return { level: 'na', score: 0, reasons: [L('pose non analysée', 'pose not analysed')] }; const sd = S.side && S.side.side; const vs = ['shoulder', 'hip', 'knee', 'ankle', 'elbow', 'wrist'].map(p => S.pose.series[sd + '_' + p]).filter(Boolean).map(se => SIG.mean(se.vis.slice(i0, i1 + 1)) || 0); const pv = SIG.mean(vs) || 0; const pq = Math.min(1, Math.max(0, (pv - 0.4) / 0.5)); if (pq < .75) reasons.push(L('visibilité des articulations limitée', 'limited joint visibility')); s = Math.min(s, pq); }
  if (q.len && S.unit !== 'm') { reasons.push(L('pas de calibration métrique (unités normalisées)', 'no metric calibration (normalised units)')); s = Math.min(s, .7); }
  if (q.len && A.calib && A.calib.quality != null) { if (A.calib.quality < .5) reasons.push(L('calibration de faible précision', 'low-precision calibration')); s = Math.min(s, .3 + .7 * A.calib.quality); }
  const fps = S.fps; if (q.vel) { const f = fps >= 50 ? 1 : fps >= 25 ? .6 : .3; if (f < 1) reasons.push(L(`fréquence ${Math.round(fps)} i/s pour une vitesse`, `${Math.round(fps)} fps for a velocity`)); s = Math.min(s, f); }
  if (q.acc) { const f = fps >= 100 ? 1 : fps >= 50 ? .6 : 0; if (f === 0) return { level: 'na', score: 0, reasons: [L('fréquence trop faible pour une accélération fiable (≥ 50 i/s requis)', 'frame rate too low for a reliable acceleration (≥ 50 fps required)')] }; if (f < 1) reasons.push(L('accélération : sensible au bruit', 'acceleration: noise-sensitive')); s = Math.min(s, f); }
  if (q.time) { const f = fps >= 50 ? 1 : fps >= 25 ? .75 : .4; if (f < 1) reasons.push(L(`résolution temporelle ${Math.round(1000 / fps)} ms`, `${Math.round(1000 / fps)} ms temporal resolution`)); s = Math.min(s, f); }
  const view = (A.meta && A.meta.camera) || (S.view && S.view.view); if (q.side || r.src === 'bar' || q.len) { if (view === 'front' || view === 'rear') { return { level: 'na', score: 0, reasons: [L('angle de vue incompatible (mesure sagittale depuis une vue de face/dos)', 'incompatible camera view (sagittal measure from front/rear view)')] }; } if (view === 'three-quarter') { reasons.push(L('vue de trois quarts : déformation de perspective', 'three-quarter view: perspective distortion')); s = Math.min(s, .45); } }
  const evSrc = Object.values(rep.src || {}); if (evSrc.includes('estimated') && ['t_first', 't_transition', 'bar_x_first'].includes(id)) { reasons.push(L('événement estimé sans pose', 'event estimated without pose')); s = Math.min(s, .55); }
  return { level: lvl(s), score: Math.round(s * 100) / 100, reasons };
};
if (typeof window !== 'undefined') window.BIO = BIO;
