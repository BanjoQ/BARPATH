/* ================================================================
   BARPATH Motion Intelligence — Technical Scoring Engine
   Trois indicateurs distincts et jamais confondus :
   · Motion Quality Score (technique, /100)
   · Data Quality Score (qualité d'acquisition et de mesure, /100)
   · Analysis Coverage (part des critères réellement évaluables)
   Les tolérances génériques sont des HYPOTHÈSES DE COACHING modifiables,
   pas des barèmes scientifiquement validés.
   ================================================================ */
const SCORE = { VERSION: 'scoring-1.0' };
const crit = (metric, ref, o = {}) => Object.assign({ metric, ref }, o);
// ref: {type:'max'|'min'|'abs'|'range', good, mod} (metres / degrees / seconds) or 'baseline'
SCORE.DEFAULTS = () => ({
  floor_overhead: [
    { id: 'setup', name: 'Setup & First Pull', w: 10, crits: [crit('bar_x_first', { type: 'range', good: [-0.08, 0.01], mod: [-0.12, 0.03] }), crit('bar_mf_start', { type: 'abs', good: 0.04, mod: 0.08 }), crit('trunk_start', 'baseline')] },
    { id: 'transition', name: 'Transition', w: 10, crits: [crit('bar_v_dip', { type: 'max', good: 15, mod: 30 }), crit('t_transition', 'baseline')] },
    { id: 'second', name: 'Second Pull & Extension', w: 20, crits: [crit('bar_vy_max', 'baseline', { better: 'higher' }), crit('knee_ext', { type: 'min', good: 165, mod: 155 }), crit('hip_ext', { type: 'min', good: 170, mod: 160 }), crit('hip_dx_second', 'baseline')] },
    { id: 'barpath', name: 'Bar Path Efficiency', w: 15, crits: [crit('bar_x_fwd', { type: 'max', good: 0.03, mod: 0.06 }), crit('bar_vx_fwd', 'baseline', { better: 'lower' })] },
    { id: 'under', name: 'Pull Under & Timing', w: 15, crits: [crit('t_under', 'baseline', { better: 'lower' }), crit('bar_drop', 'baseline', { fallback: { type: 'max', good: 0.12, mod: 0.2 } })] },
    { id: 'catch', name: 'Catch & Lockout', w: 20, crits: [crit('elbow_catch', { type: 'min', good: 170, mod: 160 }), crit('t_lockout', { type: 'max', good: 0.05, mod: 0.15 }), crit('bar_mf_catch', { type: 'abs', good: 0.05, mod: 0.10 }), crit('bar_x_catch', { type: 'range', good: [-0.20, 0.02], mod: [-0.28, 0.05] })] },
    { id: 'stab', name: 'Stabilization', w: 10, crits: [crit('t_stab', { type: 'max', good: 0.4, mod: 0.8 }), crit('stab_corr', { type: 'max', good: 0.03, mod: 0.06 })] }],
  floor_rack: [
    { id: 'setup', name: 'Setup & First Pull', w: 10, crits: [crit('bar_x_first', { type: 'range', good: [-0.08, 0.01], mod: [-0.12, 0.03] }), crit('bar_mf_start', { type: 'abs', good: 0.04, mod: 0.08 })] },
    { id: 'transition', name: 'Transition', w: 10, crits: [crit('bar_v_dip', { type: 'max', good: 15, mod: 30 }), crit('t_transition', 'baseline')] },
    { id: 'second', name: 'Second Pull & Extension', w: 25, crits: [crit('bar_vy_max', 'baseline', { better: 'higher' }), crit('knee_ext', { type: 'min', good: 165, mod: 155 }), crit('hip_ext', { type: 'min', good: 170, mod: 160 })] },
    { id: 'barpath', name: 'Bar Path Efficiency', w: 15, crits: [crit('bar_x_fwd', { type: 'max', good: 0.03, mod: 0.06 })] },
    { id: 'under', name: 'Turnover & Timing', w: 15, crits: [crit('t_under', 'baseline', { better: 'lower' }), crit('bar_drop', 'baseline', { fallback: { type: 'max', good: 0.12, mod: 0.2 } })] },
    { id: 'catch', name: 'Rack Reception', w: 15, crits: [crit('bar_mf_catch', { type: 'abs', good: 0.05, mod: 0.10 }), crit('bar_x_catch', { type: 'range', good: [-0.20, 0.02], mod: [-0.28, 0.05] })] },
    { id: 'stab', name: 'Stabilization', w: 10, crits: [crit('t_stab', { type: 'max', good: 0.4, mod: 0.8 }), crit('stab_corr', { type: 'max', good: 0.03, mod: 0.06 })] }],
  jerk: [
    { id: 'setup', name: 'Setup', w: 5, crits: [crit('trunk_catch', 'baseline')] },
    { id: 'dip', name: 'Dip Mechanics', w: 20, crits: [crit('dip_trunk', { type: 'abs', good: 3, mod: 7 }), crit('dip_dx', { type: 'abs', good: 0.015, mod: 0.03 }), crit('dip_depth', 'baseline', { fallback: { type: 'range', good: [0.07, 0.15], mod: [0.05, 0.19] } }), crit('dip_hip_dx', 'baseline')] },
    { id: 'drive', name: 'Drive Mechanics', w: 25, crits: [crit('drive_dx', { type: 'abs', good: 0.02, mod: 0.04 }), crit('bar_vy_max', 'baseline', { better: 'higher' }), crit('t_dip_to_v', 'baseline')] },
    { id: 'pushunder', name: 'Push Under & Timing', w: 20, crits: [crit('t_under', 'baseline', { better: 'lower' }), crit('bar_x_catch', { type: 'abs', good: 0.03, mod: 0.06 })] },
    { id: 'lockout', name: 'Lockout', w: 15, crits: [crit('elbow_catch', { type: 'min', good: 170, mod: 160 }), crit('t_lockout', { type: 'max', good: 0.05, mod: 0.15 })] },
    { id: 'split', name: 'Split Position', w: 10, crits: [crit('split_len', 'baseline'), crit('front_knee', 'baseline', { fallback: { type: 'range', good: [80, 110], mod: [70, 120] } }), crit('bar_mf_catch', { type: 'abs', good: 0.04, mod: 0.08 })] },
    { id: 'stab', name: 'Stabilization', w: 5, crits: [crit('t_stab', { type: 'max', good: 0.4, mod: 0.8 }), crit('stab_corr', { type: 'max', good: 0.03, mod: 0.06 })] }],
  press: [
    { id: 'dip', name: 'Dip Mechanics', w: 30, crits: [crit('dip_trunk', { type: 'abs', good: 3, mod: 7 }), crit('dip_dx', { type: 'abs', good: 0.015, mod: 0.03 }), crit('dip_depth', 'baseline', { fallback: { type: 'range', good: [0.07, 0.15], mod: [0.05, 0.19] } })] },
    { id: 'drive', name: 'Drive Mechanics', w: 40, crits: [crit('drive_dx', { type: 'abs', good: 0.02, mod: 0.04 }), crit('bar_vy_max', 'baseline', { better: 'higher' })] },
    { id: 'lockout', name: 'Lockout', w: 30, crits: [crit('elbow_catch', { type: 'min', good: 170, mod: 160 }), crit('stab_corr', { type: 'max', good: 0.03, mod: 0.06 })] }],
  squat: [
    { id: 'depth', name: 'Depth & Position', w: 40, crits: [crit('sq_depth', 'baseline'), crit('knee_bottom', 'baseline', { fallback: { type: 'max', good: 90, mod: 105 } }), crit('trunk_catch', 'baseline', { fallback: { type: 'max', good: 45, mod: 60 } })] },
    { id: 'velocity', name: 'Concentric Velocity', w: 60, crits: [crit('sq_mcv', 'baseline', { better: 'higher' }), crit('sq_t_asc', 'baseline', { better: 'lower' })] }],
  pull: [
    { id: 'first', name: 'First Pull', w: 30, crits: [crit('bar_x_first', { type: 'range', good: [-0.08, 0.01], mod: [-0.12, 0.03] }), crit('bar_mf_start', { type: 'abs', good: 0.04, mod: 0.08 })] },
    { id: 'transition', name: 'Transition', w: 20, crits: [crit('bar_v_dip', { type: 'max', good: 15, mod: 30 })] },
    { id: 'second', name: 'Second Pull', w: 50, crits: [crit('bar_vy_max', 'baseline', { better: 'higher' }), crit('bar_x_fwd', { type: 'max', good: 0.03, mod: 0.06 }), crit('knee_ext', { type: 'min', good: 165, mod: 155 }), crit('hip_ext', { type: 'min', good: 170, mod: 160 })] }],
});
// Only the coach's weight overrides are stored (defaults stay versioned in code): {key: {dimId: weight}}
SCORE.config = () => { const st = BP.S.motion.settings; const D = SCORE.DEFAULTS(); const W = st.scoreWeights || {}; for (const [k, dims] of Object.entries(D)) dims.forEach(d => { if (W[k] && W[k][d.id] != null) d.w = W[k][d.id]; }); return D; };
SCORE.keyFor = (move, kind) => { const mv = BIO.move(move) || {}; if (kind === 'jerk' || kind === 'dip') return 'jerk'; if (kind === 'press') return 'press'; if (kind === 'squat') return 'squat'; if (kind === 'pull') return 'pull'; return mv.catchPos === 'rack' || kind === 'clean' ? 'floor_rack' : 'floor_overhead'; };
const LEN = new Set(['L']);
SCORE.convertTol = (ref, unit, metricId) => { const r = BIO.reg(metricId); if (!r || !r.unit.startsWith('L') || unit === 'm') return ref; if (unit === 'px') return null; const k = 1 / 0.45; // D units: tolerance converted assuming a 450 mm disc (flagged)
  const cv = v => Array.isArray(v) ? v.map(x => x * k) : v * k; return Object.assign({}, ref, { good: cv(ref.good), mod: cv(ref.mod), converted: true }); };
SCORE.evalRef = function (v, ref) {
  const lin = (d, a, b) => d <= a ? 100 : d <= b ? 100 - 50 * (d - a) / (b - a) : Math.max(0, 50 - 50 * (d - b) / Math.max(1e-9, b - a));
  if (ref.type === 'max') return lin(v, ref.good, ref.mod); if (ref.type === 'min') return lin(-v, -ref.good, -ref.mod); if (ref.type === 'abs') return lin(Math.abs(v), ref.good, ref.mod);
  if (ref.type === 'range') { const [g0, g1] = ref.good, [m0, m1] = ref.mod; if (v >= g0 && v <= g1) return 100; if (v < g0) return lin(g0 - v + 0, 0, g0 - m0); return lin(v - g1, 0, m1 - g1); }
  return null;
};
SCORE.status = s => s == null ? 'na' : s >= 80 ? 'ok' : s >= 50 ? 'moderate' : 'significant';
SCORE.STATUS = () => ({ ok: [L('Conforme au référentiel', 'Within reference'), 'mint'], moderate: [L('Écart modéré', 'Moderate deviation'), 'amber'], significant: [L('Écart significatif', 'Significant deviation'), 'coral'], na: [L('Non évaluable', 'Not assessable'), ''] });
SCORE.rep = function (A, S, rep, baselines) {
  const key = SCORE.keyFor(A.movement, rep.kind); const dims = SCORE.config()[key] || []; const target = (BP.S.motion.targets[A.movement] || {});
  let tw = 0, sw = 0, covW = 0, totW = 0; const dimsOut = [], checklist = [];
  for (const d of dims) { let ds = 0, dn = 0; const per = d.w / Math.max(1, d.crits.length);
    for (const c of d.crits) { totW += per; const m = rep.metrics[c.metric]; const conf = m ? BIO.confidence(A, S, rep, c.metric) : { level: 'na', reasons: [L('mesure absente', 'measure missing')] }; let ref = null, refLabel = '', score = null, dev = null;
      if (m && conf.level !== 'na') {
        const tg = target[c.metric]; const bl = baselines && baselines[c.metric];
        if (tg && (tg.lo != null || tg.hi != null)) { ref = { type: 'range', good: [tg.lo ?? -Infinity, tg.hi ?? Infinity], mod: [(tg.lo ?? -Infinity) - Math.abs((tg.hi ?? tg.lo) - (tg.lo ?? tg.hi)) * .5 - 1e-9, (tg.hi ?? Infinity) + Math.abs((tg.hi ?? tg.lo) - (tg.lo ?? tg.hi)) * .5 + 1e-9] }; refLabel = L('Cible technique du coach', 'Coach technical target'); score = SCORE.evalRef(m.v, ref); }
        else if (bl && bl.n >= 5 && bl.unit === S.unit) { const spread = Math.max((bl.q3 - bl.q1) / 1.349, Math.abs(bl.median) * 0.03, 1e-6); const z = (m.v - bl.median) / spread; const zz = c.better === 'higher' ? Math.max(0, -z) : c.better === 'lower' ? Math.max(0, z) : Math.abs(z); score = zz <= 1 ? 100 : zz <= 2 ? 100 - 50 * (zz - 1) : Math.max(0, 50 - 50 * (zz - 2)); dev = m.v - bl.median; ref = bl; refLabel = L(`Référentiel individuel (n = ${bl.n}, ${bl.label})`, `Individual reference (n = ${bl.n}, ${bl.label})`); }
        else if (c.ref !== 'baseline' || c.fallback) { ref = SCORE.convertTol(c.ref !== 'baseline' ? c.ref : c.fallback, S.unit, c.metric); if (ref) { score = SCORE.evalRef(m.v, ref); refLabel = L('Tolérance générale (hypothèse de coaching)', 'General tolerance (coaching hypothesis)') + (ref.converted ? L(' — convertie en D (disque 450 mm supposé)', ' — converted to D (450 mm disc assumed)') : ''); } }
      }
      const st = SCORE.status(score); checklist.push({ dim: d.name, metric: c.metric, value: m ? m.v : null, i: m ? m.i : null, t: m ? m.t : null, ref, refLabel, dev, score: score == null ? null : Math.round(score), status: st, conf });
      if (score != null) { ds += score; dn++; covW += per; } }
    const dsc = dn ? ds / dn : null; dimsOut.push({ id: d.id, name: d.name, w: d.w, score: dsc == null ? null : Math.round(dsc), n: dn, of: d.crits.length }); if (dsc != null) { tw += d.w; sw += dsc * d.w; } }
  const coverage = totW ? covW / totW : 0; const mqs = coverage >= 0.5 && tw ? Math.round(sw / tw) : null;
  return { key, mqs, coverage: Math.round(coverage * 100) / 100, dims: dimsOut, checklist, reason: mqs == null ? L(`Couverture insuffisante (${Math.round(coverage * 100)} % des critères évaluables, minimum 50 %) : pas de score global.`, `Insufficient coverage (${Math.round(coverage * 100)}% of criteria assessable, minimum 50%): no global score.`) : null };
};
// Data Quality Score — acquisition & measurement reliability (independent of technique)
SCORE.dqs = function (A, S, raw) {
  const parts = []; const add = (k, l, v, w, note) => { if (v == null) return; parts.push({ k, l, v: Math.max(0, Math.min(1, v)), w, note }); };
  const minDim = Math.min(A.video.width || 0, A.video.height || 0); add('res', L('Résolution', 'Resolution'), minDim ? minDim / 720 : null, 1, `${A.video.width}×${A.video.height}`);
  const fps = S.fps; add('fps', L('Fréquence d\'images analysée', 'Analysed frame rate'), fps >= 100 ? 1 : fps >= 50 ? .85 : fps >= 30 ? .6 : .3, 1.5, `${Math.round(fps)} i/s`);
  const sc = S.barScore.filter(v => v != null); if (sc.length) add('bar', L('Tracking de barre', 'Bar tracking'), ((SIG.mean(sc) - .5) / .4) * (1 - S.barStatus.filter(f => f === 'missing').length / S.n), 2, `NCC moyen ${SIG.mean(sc).toFixed(2)}`);
  if (S.pose) { const vis = POSE.KEY.map(i => S.pose.series[POSE.NAMES[i]]).filter(Boolean).map(s => SIG.mean(s.vis) || 0); add('pose', L('Visibilité des articulations', 'Joint visibility'), (SIG.mean(vis) - .3) / .6, 1.5, `${Math.round(SIG.mean(vis) * 100)} %`); const miss = POSE.KEY.map(i => S.pose.series[POSE.NAMES[i]]).filter(Boolean).map(s => s.status.filter(x => x === 'missing' || x === 'low' || x === 'outlier').length / S.n); add('occl', L('Occlusions / données manquantes', 'Occlusion / missing data'), 1 - (SIG.mean(miss) || 0) * 1.5, 1, `${Math.round((SIG.mean(miss) || 0) * 100)} % ${L('points absents', 'points missing')}`); }
  const c = A.calib || {}; add('calib', L('Calibration', 'Calibration'), c.pxPerM ? (c.quality ?? .5) : .3, 1.5, c.pxPerM ? `${Math.round(c.pxPerM)} px/m` : L('aucune', 'none'));
  if (raw.cam && raw.cam.dx.some(v => v != null)) { const sh = raw.cam.dx.map((v, i) => v == null ? null : Math.hypot(v, raw.cam.dy[i])).filter(v => v != null); const r = (c.discPx || 40); const med = SIG.quantile(sh, .9) / r; add('stab', L('Stabilité de la caméra', 'Camera stability'), med < .05 ? 1 : med < .15 ? .7 : med < .3 ? .4 : .15, 1, `${L('dérive', 'drift')} ${(med * 100).toFixed(0)} % ${L('du rayon du disque', 'of disc radius')}`); }
  const view = (A.meta && A.meta.camera) || (S.view && S.view.view); add('view', L('Angle de prise de vue', 'Camera view'), view === 'side' ? 1 : view === 'three-quarter' ? .55 : view ? .45 : .6, 1, view || L('non déterminé', 'unknown'));
  // motion blur proxy: tracking score drop around peak velocity
  if (sc.length > 10) { const v = S.v.map((x, i) => [x, S.barScore[i]]).filter(p => p[0] != null && p[1] != null).sort((a, b) => b[0] - a[0]); const fast = SIG.mean(v.slice(0, Math.max(3, Math.round(v.length * .1))).map(p => p[1])), all = SIG.mean(v.map(p => p[1])); add('blur', L('Flou de mouvement (proxy)', 'Motion blur (proxy)'), 1 - Math.max(0, all - fast) * 3, .7, `Δ NCC ${(all - fast).toFixed(2)}`); }
  const tot = parts.reduce((s, p) => s + p.w, 0); const dqs = tot ? Math.round(parts.reduce((s, p) => s + p.v * p.w, 0) / tot * 100) : null;
  return { dqs, parts };
};
if (typeof window !== 'undefined') window.SCORE = SCORE;
