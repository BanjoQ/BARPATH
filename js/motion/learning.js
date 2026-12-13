/* ================================================================
   BARPATH Motion Intelligence — ENGINE 06 · Athlete Learning
   Personnalisation par statistiques incrémentales, règles et mémoire
   structurée (aucun réentraînement de réseau de neurones).
   ================================================================ */
const MI = {};
MI.fmtVal = function (v, unitTpl, unit) {
  if (v == null || !Number.isFinite(v)) return '—'; const u = (unitTpl || '');
  if (u === 'L') { if (unit === 'm') return Math.abs(v) < 1 ? fmtN(v * 100, 0) + ' cm' : fmtN(v, 2) + ' m'; if (unit === 'D') return fmtN(v, 2) + ' D'; return fmtN(v, 0) + ' px'; }
  if (u === 'L/s') return unit === 'm' ? fmtN(v, 2) + ' m/s' : unit === 'D' ? fmtN(v, 2) + ' D/s' : fmtN(v, 0) + ' px/s';
  if (u === 'L/s²') return unit === 'm' ? fmtN(v, 1) + ' m/s²' : unit === 'D' ? fmtN(v, 1) + ' D/s²' : fmtN(v, 0) + ' px/s²';
  if (u === '°') return fmtN(v, 0) + '°'; if (u === '°/s') return fmtN(v, 0) + '°/s'; if (u === 's') return fmtN(v, 2) + ' s'; if (u === '%') return fmtN(v, 0) + ' %';
  if (u === 'N' || u === 'W' || u === 'J') return fmtN(Math.round(v / 5) * 5, 0) + ' ' + u; return fmtN(v, 2) + ' ' + u;
};
MI.metricName = id => { const r = BIO.reg(id); return r ? L(r.fr, r.en) : id; };
MI.videos = (aid = ath().id) => BP.S.motion.videos.filter(v => v.athleteId === aid);
MI.analyses = (aid = ath().id) => BP.S.motion.analyses.filter(a => a.athleteId === aid);
MI.videoOf = a => BP.S.motion.videos.find(v => v.id === a.videoId);
MI.latestAnalysis = vid => BP.S.motion.analyses.filter(a => a.videoId === vid && a.status === 'completed').sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0] || null;
// Historical PR at a given date (never retro-computed from the current PR without saying so)
MI.prAt = function (a, lift, date) {
  if (!lift) return null; const h = a.prHistory.filter(p => p.lift === lift).sort((x, y) => (x.date || '0000').localeCompare(y.date || '0000'));
  if (date) { const prior = h.filter(p => p.date && p.date <= date); if (prior.length) return { value: prior[prior.length - 1].value, source: 'history', date: prior[prior.length - 1].date }; }
  const undated = h.find(p => !p.date); if (undated) return { value: undated.value, source: 'declared-undated', approximate: true };
  if (a.prs[lift]) return { value: a.prs[lift], source: 'current', approximate: true };
  return null;
};
MI.zoneOf = rel => rel == null ? 'unknown' : rel < 0.5 ? 'light' : rel < 0.7 ? '50-69' : rel < 0.8 ? '70-79' : rel < 0.9 ? '80-89' : rel < 0.95 ? '90-94' : rel <= 1.0 ? '95-100' : '100+';
MI.ZONES = () => [['light', L('Technique légère (<50 %)', 'Light technique (<50%)')], ['50-69', '50–69 %'], ['70-79', '70–79 %'], ['80-89', '80–89 %'], ['90-94', '90–94 %'], ['95-100', '95–100 %'], ['100+', '> 100 %'], ['unknown', L('Intensité inconnue', 'Unknown intensity')]];
MI.zoneIdx = z => MI.ZONES().findIndex(x => x[0] === z);
// Eligibility for individual learning
MI.eligible = function (a) {
  const v = MI.videoOf(a) || {}; const reasons = [];
  if (a.status !== 'completed') reasons.push(L('analyse non terminée', 'analysis not completed'));
  if (['analysis', 'private-analysis', 'excluded'].includes(v.usage) || a.excluded) reasons.push(L('exclue de l\'apprentissage (choix d\'utilisation)', 'excluded from learning (usage setting)'));
  const minD = BP.S.motion.settings.learning.minDQS; if (a.result && a.result.dqs != null && a.result.dqs < minD) reasons.push(L(`qualité des données ${a.result.dqs} < ${minD}`, `data quality ${a.result.dqs} < ${minD}`));
  if (a.coachReview && a.coachReview.status === 'rejected') reasons.push(L('analyse rejetée par le coach', 'analysis rejected by coach'));
  return { ok: !reasons.length, reasons };
};
MI.weight = function (a) { const st = BP.S.motion.settings.learning; const v = MI.videoOf(a) || {}; const d = v.realDate || (a.createdAt || '').slice(0, 10); const age = d ? Math.max(0, diffDays(d, todayISO())) : 365;
  let w = Math.pow(0.5, age / st.recencyHalfLifeDays); w = Math.max(w, 0.25); // ancienneté : pondération, jamais exclusion
  w *= (a.result && a.result.dqs != null ? 0.5 + a.result.dqs / 200 : .75); if (a.coachReview && a.coachReview.status === 'validated') w *= st.validatedBoost; return w; };
// Flatten eligible reps into observations
MI.observations = function (aid = ath().id, { includeIneligible = false } = {}) {
  const out = [];
  for (const a of MI.analyses(aid)) { if (!a.result) continue; const el = MI.eligible(a); if (!el.ok && !includeIneligible) continue; const v = MI.videoOf(a) || {};
    a.result.reps.forEach((r, ri) => { const metrics = {}; for (const [k, m] of Object.entries(r.metrics || {})) if (m.conf && m.conf !== 'na' && m.conf !== 'low') metrics[k] = m.v;
      out.push({ aid: a.id, rep: ri, kind: r.kind, movement: r.kind === 'jerk' && a.movement === 'cj' ? 'split_jerk' : r.kind === 'clean' ? 'clean' : a.movement, zone: MI.zoneOf(a.relInt), relInt: a.relInt, load: a.load, view: a.result.view || v.camera, context: v.context || 'training', result: r.result || v.result || null, date: v.realDate || (a.createdAt || '').slice(0, 10), dateApprox: !v.realDate || v.realDatePrecision !== 'day', unit: a.result.unit, mqs: r.score ? r.score.mqs : null, dqs: a.result.dqs, w: MI.weight(a), validated: !!(a.coachReview && a.coachReview.status === 'validated'), reference: !!v.reference, metrics, eligible: el.ok }); }); }
  return out;
};
MI.HORIZONS = () => [['all', L('Toutes les données', 'All data')], ['historical', 'Historical Baseline'], ['current', 'Current Baseline'], ['performance', 'Performance Baseline'], ['competition', 'Competition Baseline']];
MI.inHorizon = (o, hz) => { const age = o.date ? diffDays(o.date, todayISO()) : 9999; if (hz === 'historical') return age > 120; if (hz === 'current') return age <= 60; if (hz === 'performance') return (o.result === 'success' || o.result === 'clean') && (o.relInt != null ? o.relInt >= 0.85 : false); if (hz === 'competition') return o.context === 'competition'; return true; };
MI.baseline = function (movement, { zone = null, view = null, horizon = 'all', unit = null, aid } = {}) {
  let obs = MI.observations(aid).filter(o => o.movement === movement && MI.inHorizon(o, horizon)); if (view) obs = obs.filter(o => !o.view || o.view === view); if (unit) obs = obs.filter(o => o.unit === unit);
  if (zone) { const zi = MI.zoneIdx(zone); obs = obs.filter(o => zone === 'unknown' ? o.zone === 'unknown' : Math.abs(MI.zoneIdx(o.zone) - zi) <= 1 && o.zone !== 'unknown'); }
  const keys = new Set(obs.flatMap(o => Object.keys(o.metrics))); const out = {}; const label = `${(BIO.move(movement) || {}).name || movement}${zone ? ' · ' + (MI.ZONES().find(z => z[0] === zone) || [, zone])[1] : ''} · ${(MI.HORIZONS().find(h => h[0] === horizon) || [, horizon])[1]}`;
  for (const k of keys) { const pts = obs.filter(o => o.metrics[k] != null); const d = SIG.describe(pts.map(o => o.metrics[k]), pts.map(o => o.w)); if (d.n) out[k] = Object.assign(d, { unit: unit || (pts[0] && pts[0].unit), label, ids: pts.map(o => o.aid) }); }
  return { metrics: out, n: obs.length, label };
};
// Reference used for scoring a new analysis: comparable data (same movement, ±1 zone, same view & unit), current first
MI.scoringBaseline = function (A, kind) {
  const mv = kind === 'jerk' && A.movement === 'cj' ? 'split_jerk' : kind === 'clean' ? 'clean' : A.movement; const pinned = BP.S.motion.baselineVersions.find(b => b.pinned && b.movement === mv && b.athleteId === A.athleteId);
  if (pinned) return Object.fromEntries(Object.entries(pinned.metrics).map(([k, v]) => [k, Object.assign({}, v, { label: L('version figée ', 'pinned version ') + fmtDate(pinned.date) })]));
  const z = MI.zoneOf(A.relInt); const ex = id => id !== A.id;
  for (const hz of ['current', 'all']) { const b = MI.baseline(mv, { zone: z, view: A.result ? A.result.view : null, horizon: hz, unit: A.calib && A.calib.pxPerM ? 'm' : null, aid: A.athleteId }); const m = {}; for (const [k, d] of Object.entries(b.metrics)) { const ids = d.ids.filter(ex); if (ids.length >= 5) m[k] = d; } if (Object.keys(m).length) return m; }
  return {};
};
/* ---------- Pattern recognition (explicit statistics, minimum samples) ---------- */
MI.PATTERN_METRICS = ['bar_x_fwd', 'bar_vy_max', 't_stab', 'stab_corr', 'bar_drop', 't_under', 't_lockout', 'dip_trunk', 'drive_dx', 'bar_mf_catch', 'bar_v_dip'];
MI.patterns = function (aid = ath().id) {
  const obs = MI.observations(aid); const out = []; const moves = [...new Set(obs.map(o => o.movement))]; const rd = BP.S.readiness.filter(r => r.athleteId === aid);
  for (const mv of moves) { const O = obs.filter(o => o.movement === mv);
    for (const k of MI.PATTERN_METRICS) { const P = O.filter(o => o.metrics[k] != null);
      // 1. relation with relative intensity
      const withI = P.filter(o => o.relInt != null); if (withI.length >= 8) { const rho = SIG.spearman(withI.map(o => o.relInt), withI.map(o => o.metrics[k])); const zones = new Set(withI.map(o => o.zone)).size; if (rho != null && Math.abs(rho) >= 0.5 && zones >= 2) out.push({ key: `int:${mv}:${k}`, type: 'intensity', movement: mv, metric: k, rho, n: withI.length, period: [SIG.sorted(withI.map(o => +new Date(o.date)))[0], SIG.sorted(withI.map(o => +new Date(o.date))).slice(-1)[0]], text: L(`${MI.metricName(k)} ${rho > 0 ? 'augmente' : 'diminue'} avec l'intensité relative (${(BIO.move(mv) || {}).name || mv}).`, `${MI.metricName(k)} ${rho > 0 ? 'increases' : 'decreases'} with relative intensity (${(BIO.move(mv) || {}).name || mv}).`), stat: `ρ de Spearman = ${rho.toFixed(2)}, n = ${withI.length}, ${zones} zones`, confidence: Math.abs(rho) >= .7 && withI.length >= 15 ? 'high' : 'medium', confounders: [L('conditions de prise de vue', 'camera conditions'), L('fatigue de la séance', 'session fatigue'), L('période de préparation', 'training phase')] }); }
      // 2. success vs failure
      const ok = P.filter(o => o.result === 'success' || o.result === 'clean'), ko = P.filter(o => o.result === 'fail' || o.result === 'nolift'); if (ok.length >= 4 && ko.length >= 4) { const d = SIG.cliff(ko.map(o => o.metrics[k]), ok.map(o => o.metrics[k])); if (d != null && Math.abs(d) >= 0.47) out.push({ key: `res:${mv}:${k}`, type: 'result', movement: mv, metric: k, delta: d, n: ok.length + ko.length, text: L(`${MI.metricName(k)} est ${d > 0 ? 'plus élevé(e)' : 'plus faible'} sur les barres échouées que sur les barres réussies.`, `${MI.metricName(k)} is ${d > 0 ? 'higher' : 'lower'} on missed lifts than on made lifts.`), stat: `δ de Cliff = ${d.toFixed(2)} (${ok.length} réussies, ${ko.length} échouées)`, confidence: Math.abs(d) >= .6 && ok.length + ko.length >= 16 ? 'high' : 'medium', confounders: [L('charges différentes entre réussites et échecs', 'different loads between makes and misses')] }); }
      // 3. readiness fatigue association
      const withF = P.map(o => { const r = rd.find(x => x.date === o.date); return r && r.fatigue != null ? [r.fatigue, o.metrics[k]] : null; }).filter(Boolean); if (withF.length >= 8) { const rho = SIG.spearman(withF.map(x => x[0]), withF.map(x => x[1])); if (rho != null && Math.abs(rho) >= 0.5) out.push({ key: `fat:${mv}:${k}`, type: 'fatigue', movement: mv, metric: k, rho, n: withF.length, text: L(`${MI.metricName(k)} varie avec la fatigue déclarée.`, `${MI.metricName(k)} varies with reported fatigue.`), stat: `ρ = ${rho.toFixed(2)}, n = ${withF.length}`, confidence: 'medium', confounders: [L('donnée subjective', 'subjective data'), L('intensité de la séance', 'session intensity')] }); }
    }
    // 4. degradation across reps within the same video
    const multi = {}; O.forEach(o => { (multi[o.aid] = multi[o.aid] || []).push(o); }); const sets = Object.values(multi).filter(s => s.length >= 3);
    if (sets.length >= 3) for (const k of ['bar_vy_max', 'bar_x_fwd', 't_lockout']) { const deltas = sets.map(s => { const a = s[0].metrics[k], b = s[s.length - 1].metrics[k]; return a != null && b != null ? b - a : null; }).filter(v => v != null); if (deltas.length >= 3) { const med = SIG.median(deltas); const same = deltas.filter(d => Math.sign(d) === Math.sign(med)).length / deltas.length; if (same >= .75 && med !== 0) out.push({ key: `rep:${mv}:${k}`, type: 'reps', movement: mv, metric: k, n: deltas.length, text: L(`${MI.metricName(k)} ${med > 0 ? 'augmente' : 'diminue'} au fil des répétitions d'une même série.`, `${MI.metricName(k)} ${med > 0 ? 'increases' : 'decreases'} across reps of a set.`), stat: L(`médiane Δ = ${MI.fmtVal(med, BIO.reg(k).unit, 'm')}, ${Math.round(same * 100)} % des séries`, `median Δ = ${MI.fmtVal(med, BIO.reg(k).unit, 'm')}, ${Math.round(same * 100)}% of sets`), confidence: deltas.length >= 6 ? 'high' : 'medium', confounders: [L('nombre de répétitions variable', 'variable rep count')] }); } }
  }
  const saved = BP.S.motion.patterns; out.forEach(p => { const s = saved.find(x => x.key === p.key); p.status = s ? s.status : 'proposed'; p.note = s ? s.note : ''; });
  return out;
};
/* ---------- Maturity (not based on video count alone) ---------- */
MI.maturity = function (aid = ath().id) {
  const obs = MI.observations(aid); const all = MI.analyses(aid).filter(a => a.status === 'completed'); const val = all.filter(a => a.coachReview && a.coachReview.status === 'validated').length;
  const zones = new Set(obs.filter(o => o.zone !== 'unknown').map(o => o.zone)).size; const fails = obs.filter(o => o.result === 'fail' || o.result === 'nolift').length; const pats = MI.patterns(aid).filter(p => p.status !== 'rejected');
  const ints = BP.S.motion.interventions.filter(i => i.athleteId === aid); const evaluated = ints.filter(i => (i.followUps || []).length >= 1).length, intValid = ints.filter(i => i.status === 'validated' || i.status === 'improved').length;
  const dates = obs.map(o => o.date).filter(Boolean).sort(); const span = dates.length ? diffDays(dates[0], dates[dates.length - 1]) : 0;
  const crit = [
    { lvl: 2, t: L('≥ 5 tentatives exploitables (qualité suffisante)', '≥ 5 usable attempts (sufficient quality)'), ok: obs.length >= 5 }, { lvl: 2, t: L('≥ 1 analyse validée par le coach', '≥ 1 coach-validated analysis'), ok: val >= 1 },
    { lvl: 3, t: L('≥ 15 tentatives exploitables', '≥ 15 usable attempts'), ok: obs.length >= 15 }, { lvl: 3, t: L('≥ 2 zones d\'intensité représentées', '≥ 2 intensity zones'), ok: zones >= 2 }, { lvl: 3, t: L('Barres échouées représentées (≥ 3)', 'Missed lifts represented (≥ 3)'), ok: fails >= 3 }, { lvl: 3, t: L('≥ 1 pattern statistique non rejeté', '≥ 1 statistical pattern not rejected'), ok: pats.length >= 1 },
    { lvl: 4, t: L('≥ 2 interventions avec suivi mesuré', '≥ 2 interventions with measured follow-up'), ok: evaluated >= 2 },
    { lvl: 5, t: L('≥ 40 tentatives exploitables', '≥ 40 usable attempts'), ok: obs.length >= 40 }, { lvl: 5, t: L('Données sur ≥ 6 mois', 'Data over ≥ 6 months'), ok: span >= 180 }, { lvl: 5, t: L('≥ 3 interventions validées', '≥ 3 validated interventions'), ok: intValid >= 3 }];
  let level = 1; for (const L2 of [2, 3, 4, 5]) { if (crit.filter(c => c.lvl === L2).every(c => c.ok)) level = L2; else break; }
  const names = { 1: 'GENERAL ANALYSIS', 2: 'PERSONAL BASELINE', 3: 'PATTERN RECOGNITION', 4: 'CORRECTION RESPONSE', 5: 'ADVANCED ATHLETE INTELLIGENCE' };
  return { level, name: names[level], crit, counts: { obs: obs.length, analyses: all.length, validated: val, zones, fails, patterns: pats.length, interventions: ints.length, evaluated, span } };
};
/* ---------- Data coverage & missing-data recommendations (from real coverage) ---------- */
MI.coverage = function (aid = ath().id) {
  const obs = MI.observations(aid, { includeIneligible: true }); const moves = ['snatch', 'clean', 'split_jerk', 'cj', ...new Set(obs.map(o => o.movement))].filter((v, i, a) => a.indexOf(v) === i);
  const zones = MI.ZONES().map(z => z[0]); const grid = moves.map(m => zones.map(z => obs.filter(o => o.movement === m && o.zone === z && o.eligible).length));
  const rec = []; const el = obs.filter(o => o.eligible);
  const heavy = (m) => el.filter(o => o.movement === m && ['90-94', '95-100', '100+'].includes(o.zone)).length;
  if (heavy('split_jerk') + heavy('cj') < 5) rec.push(L('Davantage de vidéos de jetés lourds (≥ 90 %) sont nécessaires.', 'More heavy jerk videos (≥ 90%) are needed.'));
  if (heavy('snatch') < 5) rec.push(L('Le référentiel manque de vidéos d\'arraché comparables à 90 % et plus.', 'The reference lacks comparable snatch videos at 90% and above.'));
  const side = el.filter(o => o.view === 'side').length; if (el.length && side / el.length < 0.6) rec.push(L('Les vidéos de profil sont insuffisantes pour comparer les trajectoires de façon fiable.', 'Side-view videos are insufficient to compare bar paths reliably.'));
  const metric = el.filter(o => o.unit === 'm').length; if (el.length && metric / el.length < 0.5) rec.push(L('Une part importante des vidéos n\'est pas calibrée : les angles et trajectoires relatives sont exploitables, mais pas les vitesses métriques.', 'Many videos are not calibrated: angles and relative paths are usable, but not metric velocities.'));
  const fails = el.filter(o => o.result === 'fail' || o.result === 'nolift').length; if (el.length >= 5 && fails / el.length < 0.1) rec.push(L('Les tentatives échouées sont insuffisamment représentées pour comparer réussites et échecs.', 'Missed attempts are under-represented to compare makes and misses.'));
  const comp = el.filter(o => o.context === 'competition').length; if (comp < 3) rec.push(L('Peu de vidéos de compétition : le Competition Baseline n\'est pas encore exploitable.', 'Few competition videos: the Competition Baseline is not usable yet.'));
  const unknownI = el.filter(o => o.zone === 'unknown').length; if (el.length && unknownI / el.length > 0.3) rec.push(L('Beaucoup de vidéos sans charge ou PR historique connus : l\'analyse par intensité reste limitée.', 'Many videos have no known load or historical PR: intensity-based analysis stays limited.'));
  if (!el.length) rec.push(L('Aucune tentative exploitable : importez et analysez des vidéos de profil, idéalement à 60 i/s ou plus.', 'No usable attempt: import and analyse side-view videos, ideally at 60 fps or more.'));
  const metricsAvail = {}; for (const o of el) for (const k of Object.keys(o.metrics)) metricsAvail[k] = (metricsAvail[k] || 0) + 1;
  return { moves, zones, grid, rec, metricsAvail, total: obs.length, eligible: el.length };
};
/* ---------- Athlete Motion Memory — "What BARPATH knows about this athlete" ---------- */
MI.memory = function (aid = ath().id) {
  const auto = []; const obs = MI.observations(aid);
  const byMove = {}; obs.forEach(o => (byMove[o.movement] = byMove[o.movement] || []).push(o));
  for (const [mv, O] of Object.entries(byMove)) { if (O.length < 5) continue; const unit = O[0].unit; for (const k of ['bar_vy_max', 'bar_x_fwd', 't_under', 't_stab', 'bar_drop', 'dip_trunk']) { const vals = O.filter(o => o.unit === unit).map(o => o.metrics[k]).filter(v => v != null); if (vals.length < 5) continue; const d = SIG.describe(vals); auto.push({ key: `base:${mv}:${k}`, kind: 'established', text: L(`${(BIO.move(mv) || {}).name || mv} — ${MI.metricName(k)} habituel(le) : ${MI.fmtVal(d.median, BIO.reg(k).unit, unit)} (IQR ${MI.fmtVal(d.q1, BIO.reg(k).unit, unit)} – ${MI.fmtVal(d.q3, BIO.reg(k).unit, unit)}).`, `${(BIO.move(mv) || {}).name || mv} — usual ${MI.metricName(k)}: ${MI.fmtVal(d.median, BIO.reg(k).unit, unit)} (IQR ${MI.fmtVal(d.q1, BIO.reg(k).unit, unit)} – ${MI.fmtVal(d.q3, BIO.reg(k).unit, unit)}).`), n: vals.length, confidence: vals.length >= 15 ? 'high' : 'medium', sources: [...new Set(O.map(o => o.aid))].slice(0, 20) }); } }
  // recurring rule triggers
  const trig = {}; MI.analyses(aid).filter(a => a.report && MI.eligible(a).ok).forEach(a => (a.report.triggered || []).forEach(t => { (trig[t] = trig[t] || []).push(a.id); }));
  const nA = MI.analyses(aid).filter(a => a.report && MI.eligible(a).ok).length;
  for (const [rid, ids] of Object.entries(trig)) { const r = KB.RULES.find(x => x.id === rid); if (!r || ids.length < 3) continue; auto.push({ key: `trend:${rid}`, kind: 'trend', text: L(`Tendance récurrente : ${r.phase} — règle ${rid} déclenchée sur ${ids.length}/${nA} analyses.`, `Recurring trend: ${r.phase} — rule ${rid} triggered on ${ids.length}/${nA} analyses.`), n: ids.length, confidence: ids.length / Math.max(1, nA) >= .5 && ids.length >= 5 ? 'high' : 'medium', sources: ids }); }
  MI.patterns(aid).filter(p => p.status !== 'rejected').forEach(p => auto.push({ key: `pat:${p.key}`, kind: p.status === 'validated' ? 'established' : 'trend', text: p.text + ' (' + p.stat + ')', n: p.n, confidence: p.confidence, sources: [] }));
  BP.S.motion.interventions.filter(i => i.athleteId === aid && i.status).forEach(i => { if (['improved', 'validated'].includes(i.status)) auto.push({ key: `int:${i.id}`, kind: 'established', text: L(`Correction efficace : « ${i.cue || i.problem} » (${MI.metricName(i.metric)}).`, `Effective correction: "${i.cue || i.problem}" (${MI.metricName(i.metric)}).`), n: (i.followUps || []).length, confidence: 'medium', sources: (i.followUps || []).map(f => f.aid) }); if (['no-improvement', 'worse'].includes(i.status)) auto.push({ key: `int:${i.id}`, kind: 'rejected', text: L(`Correction peu efficace pour cet athlète : « ${i.cue || i.problem} ».`, `Correction not effective for this athlete: "${i.cue || i.problem}".`), n: (i.followUps || []).length, confidence: 'medium', sources: [] }); });
  (ath().limiters || []).filter(l => l.hypothesis || l.status === 'hypothesis').forEach(l => auto.push({ key: `hyp:${l.id}`, kind: 'hypothesis', text: L(`Hypothèse à évaluer : ${l.title}.`, `Hypothesis to assess: ${l.title}.`), n: 0, confidence: 'low', sources: [] }));
  MI.coverage(aid).rec.slice(0, 3).forEach((r, i) => auto.push({ key: `q:${i}:${r.slice(0, 20)}`, kind: 'question', text: r, n: 0, confidence: '—', sources: [] }));
  // merge with coach edits (validated / edited / deleted)
  const saved = BP.S.motion.memory.filter(m => m.athleteId === aid); const out = [];
  for (const it of auto) { const s = saved.find(x => x.key === it.key); if (s && s.status === 'deleted') continue; out.push(Object.assign({}, it, s ? { text: s.text || it.text, status: s.status, edited: !!s.text, updated: s.updated } : { status: 'auto', updated: new Date().toISOString() })); }
  saved.filter(s => s.manual && s.status !== 'deleted').forEach(s => out.push(Object.assign({ kind: 'established', n: 0, confidence: 'coach', sources: [] }, s)));
  return out;
};
/* ---------- Correction effectiveness ---------- */
MI.followUp = function (iv) {
  const aid = iv.athleteId; const after = MI.analyses(aid).filter(a => a.result && a.createdAt > iv.createdAt && MI.eligible(a).ok);
  const fu = []; for (const a of after) { const mv = a.movement; if (iv.movement && mv !== iv.movement && !(iv.movement === 'split_jerk' && mv === 'cj')) continue; if (iv.zone && iv.zone !== 'unknown' && Math.abs(MI.zoneIdx(MI.zoneOf(a.relInt)) - MI.zoneIdx(iv.zone)) > 1) continue; if (iv.unit && a.result.unit !== iv.unit) continue;
    const vals = a.result.reps.map(r => r.metrics[iv.metric]).filter(m => m && m.conf !== 'na' && m.conf !== 'low').map(m => m.v); if (!vals.length) continue; const cur = SIG.median(vals); fu.push({ aid: a.id, date: (MI.videoOf(a) || {}).realDate || a.createdAt.slice(0, 10), value: cur, abs: cur - iv.initial, rel: iv.initial ? (cur - iv.initial) / Math.abs(iv.initial) : null }); }
  const better = d => iv.direction === 'decrease' ? d < 0 : d > 0; const noise = iv.noise || Math.abs(iv.initial) * 0.1 || 0.01;
  let auto = 'new'; if (fu.length) { const sig = fu.filter(f => Math.abs(f.abs) > noise); const good = sig.filter(f => better(f.abs)).length, bad = sig.filter(f => !better(f.abs)).length; auto = fu.length < 2 ? 'evaluating' : good >= 2 && good > bad * 2 ? 'improved' : bad >= 2 && bad > good * 2 ? 'worse' : sig.length === 0 ? 'no-improvement' : 'inconclusive'; }
  return { followUps: fu, auto };
};
MI.IV_STATUS = () => ({ new: [L('Nouvelle intervention', 'New intervention'), ''], evaluating: [L('En cours d\'évaluation', 'Being evaluated'), 'blue'], improved: [L('Amélioration observée', 'Improvement observed'), 'mint'], inconclusive: [L('Résultat non concluant', 'Inconclusive'), 'amber'], 'no-improvement': [L('Absence d\'amélioration', 'No improvement'), 'amber'], worse: [L('Dégradation observée', 'Degradation observed'), 'coral'], validated: [L('Validée par le coach', 'Coach validated'), 'mint'], abandoned: [L('Abandonnée', 'Abandoned'), ''] });
// Cue learning: effect of cues on their target metric across evaluated interventions
MI.cueStats = function (aid = ath().id) { const map = {}; BP.S.motion.interventions.filter(i => i.athleteId === aid && i.cue).forEach(i => { const f = MI.followUp(i); const m = map[i.cue] = map[i.cue] || { cue: i.cue, uses: 0, improved: 0, worse: 0, effects: [], understand: [], apply: [], compensation: [] }; m.uses++; if (f.auto === 'improved' || i.status === 'validated') m.improved++; if (f.auto === 'worse') m.worse++; f.followUps.forEach(x => { if (x.rel != null) m.effects.push(i.direction === 'decrease' ? -x.rel : x.rel); }); if (i.feedback) { if (i.feedback.understand) m.understand.push(i.feedback.understand); if (i.feedback.apply) m.apply.push(i.feedback.apply); if (i.feedback.compensation) m.compensation.push(i.feedback.compensation); } }); return Object.values(map).map(m => Object.assign(m, { effect: SIG.median(m.effects), understandAvg: SIG.mean(m.understand), applyAvg: SIG.mean(m.apply) })).sort((a, b) => (b.improved - b.worse) - (a.improved - a.worse) || (b.effect || 0) - (a.effect || 0)); };
MI.bestCue = (candidates, aid) => { const stats = MI.cueStats(aid); const scored = candidates.map(c => { const s = stats.find(x => x.cue === c); return { c, s: s ? (s.improved - s.worse) * 2 + (s.effect || 0) + ((s.understandAvg || 3) - 3) * .3 : 0, known: !!s }; }); scored.sort((a, b) => b.s - a.s); return scored; };
if (typeof window !== 'undefined') window.MI = MI;
