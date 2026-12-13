/* ================================================================
   BARPATH — Calculation & analysis engines
   ================================================================ */
const ath = () => BP.S.athletes.find(a => a.id === BP.S.activeAthleteId) || BP.S.athletes[0];
const athName = a => { a = a || ath(); const n = [a.firstName, a.lastName].filter(Boolean).join(' '); return n || L('Athlète', 'Athlete'); };
const macroOf = (aid = BP.S.activeAthleteId) => BP.S.macrocycles.find(m => m.athleteId === aid) || null;
const sessionsOf = (aid = BP.S.activeAthleteId) => BP.S.sessions.filter(s => s.athleteId === aid).sort((a, b) => a.date.localeCompare(b.date) || (a.order || 0) - (b.order || 0));
const logsOf = (aid = BP.S.activeAthleteId) => BP.S.logs.filter(l => l.athleteId === aid && l.status === 'done').sort((a, b) => a.date.localeCompare(b.date));
const getEx = id => BP.S.exercises.find(e => e.id === id) || { id, name: id, cat: 'comp', color: 'snatch', ref: null, unit: 'kg', method: 'pct' };
const compFor = (aid = BP.S.activeAthleteId) => BP.S.competitions.filter(c => c.athleteId === aid).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
const nextComp = (aid = BP.S.activeAthleteId) => compFor(aid).find(c => !c.finished && c.date >= todayISO()) || compFor(aid).filter(c => !c.finished).slice(-1)[0] || null;
const COMP_CATS = ['comp', 'snatchVar', 'cleanVar', 'jerkVar'];
const SUCCESS = st => st === 'clean' || st === 'unstable';

/* ---------- PR references & load calculation ---------- */
function refValue(ref, prs) {
  prs = prs || ath().prs;
  if (!ref) return { value: null };
  const lab = REF_LABEL();
  if (prs[ref]) return { value: prs[ref], label: lab[ref], ref };
  const fb = { clean: 'cj', jerk: 'cj', powerSnatch: null, powerClean: 'clean' }[ref];
  if (fb && prs[fb]) return { value: prs[fb], label: lab[fb], ref: fb, fallback: true, wanted: lab[ref] };
  if (ref === 'powerClean' && prs.cj) return { value: prs.cj, label: lab.cj, ref: 'cj', fallback: true, wanted: lab.powerClean };
  return { value: null, missing: lab[ref] };
}
function roundLoad(v, step) { step = step || BP.S.settings.rounding || 1; return Math.round(v / step) * step; }
function itemLoads(item, prs) {
  const e = getEx(item.exId); const r = refValue(e.ref, prs);
  if (item.loadMin != null) { const a = item.loadMin, b = item.loadMax ?? item.loadMin; return { min: a, max: b, mid: roundLoad((a + b) / 2, 0.5), ref: r, calculable: true, override: true }; }
  if (item.pctMin != null && r.value) {
    const a = roundLoad(r.value * item.pctMin / 100), b = roundLoad(r.value * (item.pctMax ?? item.pctMin) / 100);
    return { min: a, max: b, mid: roundLoad((a + b) / 2), ref: r, calculable: true };
  }
  return { min: null, max: null, mid: null, ref: r, calculable: false };
}
function loadText(item, prs) {
  const l = itemLoads(item, prs);
  if (l.calculable) return l.min === l.max ? `${fmtKg(l.min)} kg` : `${fmtKg(l.min)}–${fmtKg(l.max)} kg`;
  if (item.loadTxt) return item.loadTxt;
  if (item.rpeMin != null) { const e = getEx(item.exId); const r = refValue(e.ref, prs); return r.missing ? L('Charge à l\'RPE', 'Load by RPE') : '—'; }
  return '—';
}
function intensityText(item) {
  if (item.pctMin != null) return item.pctMin === item.pctMax || item.pctMax == null ? `${item.pctMin} %` : `${item.pctMin}–${item.pctMax} %`;
  if (item.rpeMin != null) return item.rpeMin === item.rpeMax || item.rpeMax == null ? `RPE ${fmtN(item.rpeMin, item.rpeMin % 1 ? 1 : 0)}` : `RPE ${item.rpeMin}–${item.rpeMax}`;
  return '';
}
function schemeText(item) {
  const e = getEx(item.exId);
  const side = item.perSide ? L('/côté', '/side') : '';
  if (item.value != null) return `${item.sets} × ${item.value} ${item.valueUnit || ''}${side}`;
  if (e.components) return `${item.sets} × (${componentScheme(e.components)})`;
  return `${item.sets} × ${item.reps}${side}`;
}
function componentScheme(comps) { const out = []; comps.forEach(c => { const last = out[out.length - 1]; if (last && last.n === c) last.k++; else out.push({ n: c, k: 1 }); }); return out.map(o => o.k).join('+'); }

/* ---------- Week helpers ---------- */
function weekOfDate(date, m = macroOf()) {
  if (!m) return null; const d = diffDays(m.start, date); if (d < 0) return null;
  const n = Math.floor(d / 7) + 1; return n <= m.weeks.length ? n : null;
}
function weekDates(n, m = macroOf()) { const s = addDays(m.start, (n - 1) * 7); return { start: s, end: addDays(s, 6) }; }
function currentWeek(m = macroOf()) {
  if (!m) return null; const t = todayISO();
  if (t < m.start) return { n: 0, before: true, days: diffDays(t, m.start) };
  const n = weekOfDate(t, m); if (n) return { n, week: m.weeks[n - 1] };
  return { n: m.weeks.length + 1, after: true };
}
function mesoOfWeek(n, m = macroOf()) { return m ? m.mesocycles.find(x => x.weeks.includes(n)) : null; }
function sessionLogs(sesId) { return BP.S.logs.filter(l => l.sessionId === sesId && l.status === 'done'); }
function sessionStatus(s) {
  if (sessionLogs(s.id).length) return 'done';
  if (s.status === 'skipped') return 'skipped';
  if (s.date < todayISO()) return 'missed';
  return 'planned';
}

/* ---------- Set statistics ---------- */
function allSets(logs, filter = {}) {
  const out = [];
  for (const lg of logs) for (const en of lg.entries || []) {
    if (en.skipped) continue;
    const ex = getEx(en.exId);
    if (filter.cats && !filter.cats.includes(ex.cat)) continue;
    if (filter.exId && en.exId !== filter.exId) continue;
    if (filter.lift && en.lift !== filter.lift) continue;
    for (const st of en.sets || []) if (st.done) out.push({ log: lg, en, ex, st, date: lg.date, rel: (st.load && en.refValue) ? st.load / en.refValue : null });
  }
  return out;
}
function setMade(st) { return SUCCESS(st.status) ? (st.made ?? st.attempted ?? 0) : (st.status === 'fail' || st.status === 'invalid' ? Math.max(0, Math.min(st.made ?? 0, (st.attempted ?? 1) - 1)) : 0); }
function setAttempted(st) { return st.attempted ?? st.plannedReps ?? 1; }
// Component-level results for complexes (a successful clean followed by a failed jerk keeps the clean)
function componentResults(logs) {
  const res = {};
  for (const x of allSets(logs)) {
    const comps = x.en.components; if (!comps || !x.st.comps) continue;
    comps.forEach((c, i) => { const r = res[c] = res[c] || { attempted: 0, made: 0, best: null }; if (x.st.comps[i] === null || x.st.comps[i] === undefined) return; r.attempted++; if (x.st.comps[i]) { r.made++; if (x.st.load && (!r.best || x.st.load > r.best)) r.best = x.st.load; } });
  }
  return res;
}
function bestLift(logs, lift, sinceISO) {
  let best = null;
  for (const x of allSets(logs, { lift })) { if (sinceISO && x.date < sinceISO) continue; if (SUCCESS(x.st.status) && x.st.load && (!best || x.st.load > best.load)) best = { load: x.st.load, date: x.date, status: x.st.status }; }
  return best;
}
function bestCleanLift(logs, lift, minLoad) { return allSets(logs, { lift }).some(x => x.st.status === 'clean' && x.st.load >= minLoad); }
function successRate(sets) { const a = sum(sets.map(x => setAttempted(x.st))), m = sum(sets.map(x => setMade(x.st))); return { attempted: a, made: m, rate: safeDiv(m, a) }; }
function tonnage(sets) { return { made: sum(sets.map(x => (x.st.load || 0) * setMade(x.st))), attempted: sum(sets.map(x => (x.st.load || 0) * setAttempted(x.st))) }; }
function weightedIntensity(sets) { const f = sets.filter(x => x.rel); const w = sum(f.map(x => setAttempted(x.st))); return w ? sum(f.map(x => x.rel * setAttempted(x.st))) / w : null; }
const ZONES = [[0, .5, '<50 %'], [.5, .6, '50–59 %'], [.6, .7, '60–69 %'], [.7, .8, '70–79 %'], [.8, .9, '80–89 %'], [.9, .95, '90–94 %'], [.95, 1.0001, '95–100 %'], [1.0001, 9, '>100 %']];
function zoneOf(rel) { return ZONES.findIndex(z => rel >= z[0] && rel < z[1]); }
function zoneDistribution(sets) {
  const z = ZONES.map(zz => ({ label: zz[2], attempted: 0, made: 0 }));
  for (const x of sets) { if (!x.rel) continue; const i = zoneOf(x.rel); if (i < 0) continue; z[i].attempted += setAttempted(x.st); z[i].made += setMade(x.st); }
  z.forEach(o => o.rate = safeDiv(o.made, o.attempted)); return z;
}
const sessionLoad = lg => (lg.duration && lg.sRPE) ? lg.duration * lg.sRPE : null;
function plannedLoad(s) { return (s.durMin && s.plannedRPE) ? ((s.durMin + (s.durMax || s.durMin)) / 2) * s.plannedRPE : null; }
function plannedVolume(s) { return sum(s.items.filter(i => COMP_CATS.includes(getEx(i.exId).cat)).map(i => i.sets * (getEx(i.exId).components ? getEx(i.exId).components.length : i.reps))); }
function realizedVolume(lg) { return sum((lg.entries || []).filter(e => COMP_CATS.includes(getEx(e.exId).cat)).flatMap(e => (e.sets || []).filter(s => s.done).map(s => e.components ? (s.comps || []).filter(Boolean).length : setMade(s)))); }

/* ---------- Weekly aggregation ---------- */
function weeklySeries(aid = BP.S.activeAthleteId, nWeeks = null) {
  const m = macroOf(aid); const logs = logsOf(aid); const ses = sessionsOf(aid);
  if (!m) return [];
  return m.weeks.map(w => {
    const { start, end } = weekDates(w.n, m);
    const wl = logs.filter(l => l.date >= start && l.date <= end);
    const ws = ses.filter(s => s.date >= start && s.date <= end && s.type !== 'competition');
    const sets = allSets(wl, { cats: COMP_CATS });
    return { n: w.n, start, end, phase: w.phase, color: w.color, imin: w.imin, imax: w.imax,
      plannedLoad: sum(ws.map(plannedLoad)), realLoad: wl.length ? sum(wl.map(l => sessionLoad(l) || 0)) : null,
      plannedVol: sum(ws.map(plannedVolume)), realVol: wl.length ? sum(wl.map(realizedVolume)) : null,
      plannedInt: avg(ws.flatMap(s => s.items.filter(i => i.pctMin != null && COMP_CATS.includes(getEx(i.exId).cat)).map(i => (i.pctMin + (i.pctMax ?? i.pctMin)) / 2))),
      realInt: weightedIntensity(sets), tonnage: wl.length ? tonnage(allSets(wl)).made : null,
      sessionsPlanned: ws.length, sessionsDone: ws.filter(s => sessionLogs(s.id).length).length, logs: wl, sets };
  });
}
function adherence(aid = BP.S.activeAthleteId, from = null, to = todayISO()) {
  const ses = sessionsOf(aid).filter(s => s.type !== 'competition' && s.date <= to && (!from || s.date >= from));
  if (!ses.length) return { planned: 0, done: 0, rate: null };
  const done = ses.filter(s => sessionLogs(s.id).length).length;
  return { planned: ses.length, done, rate: done / ses.length };
}
function dailyLoads(aid = BP.S.activeAthleteId) {
  const logs = logsOf(aid); if (!logs.length) return [];
  const map = {}; logs.forEach(l => { const v = sessionLoad(l); if (v) map[l.date] = (map[l.date] || 0) + v; });
  const start = logs[0].date, end = todayISO() > logs[logs.length - 1].date ? todayISO() : logs[logs.length - 1].date;
  const out = []; for (let d = start; d <= end; d = addDays(d, 1)) out.push({ date: d, load: map[d] || 0 });
  out.forEach((o, i) => { const w7 = out.slice(Math.max(0, i - 6), i + 1), w28 = out.slice(Math.max(0, i - 27), i + 1); o.ma7 = sum(w7.map(x => x.load)) / 7; o.ma28 = sum(w28.map(x => x.load)) / 28; o.cum = (i ? out[i - 1].cum : 0) + o.load; });
  return out;
}

/* ---------- Technical scores ---------- */
const TECH_CRIT = {
  snatch: () => [L('Verticalité de l\'extension', 'Vertical extension'), L('Proximité de la barre', 'Bar proximity'), L('Vitesse sous la barre', 'Speed under the bar'), L('Stabilité en réception', 'Receiving stability'), L('Contrôle des appuis', 'Foot control')],
  jerk: () => [L('Verticalité du dip', 'Dip verticality'), L('Verticalité du drive', 'Drive verticality'), L('Synchronisation bras-jambes', 'Arm-leg timing'), L('Verrouillage des coudes', 'Elbow lockout'), L('Stabilité de la fente', 'Split stability')],
};
const techOf = (lift, aid = BP.S.activeAthleteId) => BP.S.techScores.filter(t => t.athleteId === aid && (!lift || t.lift === lift)).sort((a, b) => a.date.localeCompare(b.date) || (a.ts || '').localeCompare(b.ts || ''));
const techTotal = t => sum(t.crit);
function techLevel(score) { const th = BP.S.settings.techThresholds; if (score == null) return null; return score >= th.mastered ? { k: 'mastered', t: L('Maîtrisé', 'Mastered'), c: 'mint' } : score >= th.perfectible ? { k: 'perf', t: L('Perfectible', 'Improvable'), c: 'amber' } : { k: 'fix', t: L('Correction nécessaire', 'Needs correction'), c: 'coral' }; }
function latestTechScore(aid) { const s = techOf('snatch', aid).slice(-3), j = techOf('jerk', aid).slice(-3); const all = [...s, ...j]; return all.length ? avg(all.map(techTotal)) : null; }
const FAIL_CAUSES = {
  snatch: () => [L('Barre vers l\'avant', 'Bar forward'), L('Barre vers l\'arrière', 'Bar behind'), L('Coup de bassin excessif', 'Excessive hip bump'), L('Manque de vitesse sous la barre', 'Slow under the bar'), L('Réception instable', 'Unstable catch'), L('Verrouillage incomplet', 'Incomplete lockout'), L('Déséquilibre des appuis', 'Foot imbalance')],
  jerk: () => [L('Dip vers l\'avant', 'Forward dip'), L('Drive non vertical', 'Non-vertical drive'), L('Barre vers l\'avant', 'Bar forward'), L('Temps de bras', 'Arm press-out'), L('Verrouillage incomplet', 'Incomplete lockout'), L('Fente insuffisante', 'Short split'), L('Instabilité du bassin', 'Pelvic instability'), L('Replacement des pieds incorrect', 'Incorrect foot recovery')],
  clean: () => [L('Barre loin du corps', 'Bar away from body'), L('Réception basse instable', 'Unstable front rack catch'), L('Relevé difficile', 'Hard recovery')],
  other: () => [L('Technique', 'Technique'), L('Fatigue', 'Fatigue'), L('Douleur', 'Pain'), L('Autre', 'Other')],
};
const liftFamilyForCauses = en => { const c = getEx(en.exId).color; return c === 'jerk' ? 'jerk' : c === 'snatch' ? 'snatch' : c === 'clean' ? (en.components && en.components.includes('Jerk') ? 'jerk' : 'clean') : 'other'; };
function failureCounts(logs) {
  const map = {};
  for (const x of allSets(logs)) { const causes = x.st.causes || (x.st.cause ? [x.st.cause] : []); const fam = liftFamilyForCauses(x.en); causes.forEach(c => { const k = fam + '|' + c; map[k] = map[k] || { fam, cause: c, n: 0, fails: 0 }; map[k].n++; if (!SUCCESS(x.st.status)) map[k].fails++; }); }
  return Object.values(map).sort((a, b) => b.fails - a.fails || b.n - a.n);
}

/* ---------- Readiness ---------- */
const READI_ITEMS = () => [
  { k: 'sleepH', l: L('Durée de sommeil', 'Sleep duration'), norm: v => clamp((v - 4) / 4, 0, 1) },
  { k: 'sleepQ', l: L('Qualité du sommeil', 'Sleep quality'), norm: v => (v - 1) / 4 },
  { k: 'fatigue', l: L('Fatigue générale', 'General fatigue'), norm: v => (5 - v) / 4 },
  { k: 'muscle', l: L('Fatigue musculaire', 'Muscle fatigue'), norm: v => (5 - v) / 4 },
  { k: 'stress', l: L('Stress', 'Stress'), norm: v => (5 - v) / 4 },
  { k: 'motivation', l: L('Motivation', 'Motivation'), norm: v => (v - 1) / 4 },
  { k: 'soreness', l: L('Courbatures', 'Soreness'), norm: v => (5 - v) / 4 },
  { k: 'pain', l: L('Douleurs', 'Pain'), norm: v => (5 - v) / 4 },
  { k: 'recovery', l: L('Sensation de récupération', 'Perceived recovery'), norm: v => (v - 1) / 4 },
];
function readinessScore(r) {
  if (!r) return null; const W = BP.S.settings.readinessWeights; let sw = 0, s = 0; const parts = [];
  for (const i of READI_ITEMS()) { const v = r[i.k]; if (v === null || v === undefined || v === '') continue; const w = W[i.k] ?? 1; if (!w) continue; const n = i.norm(Number(v)); s += n * w; sw += w; parts.push({ k: i.k, l: i.l, v, n, w }); }
  if (parts.length < 3) return { score: null, parts, insufficient: true };
  return { score: Math.round(s / sw * 100), parts };
}
const readinessOf = (aid = BP.S.activeAthleteId) => BP.S.readiness.filter(r => r.athleteId === aid).sort((a, b) => a.date.localeCompare(b.date));
const todayReadiness = (aid) => readinessOf(aid).find(r => r.date === todayISO()) || null;
function latestBodyweight(a = ath()) { const r = readinessOf(a.id).filter(x => x.bw).slice(-1)[0]; return r ? { v: r.bw, date: r.date } : (a.bodyweight ? { v: a.bodyweight, date: null } : null); }

/* ---------- Autoregulation engine (suggestions only, never auto-applied) ---------- */
function autoregEvaluate(entry, item) {
  const A = BP.S.settings.autoreg, th = BP.S.settings.techThresholds; const done = (entry.sets || []).filter(s => s.done); const out = [];
  if (!done.length) return out; const last = done[done.length - 1], prev = done[done.length - 2];
  const techErr = s => s.status === 'unstable' || s.status === 'invalid' || (s.tech != null && s.tech < th.perfectible) || (s.causes && s.causes.length);
  if (last.pain) out.push({ rule: 'pain', sev: 'coral', trigger: L('Douleur signalée sur la dernière série', 'Pain reported on last set'), rec: L('Interruption du mouvement et évaluation.', 'Stop the movement and assess.'), action: { type: 'stop' } });
  if (prev && last.status === 'fail' && prev.status === 'fail') out.push({ rule: 'fails', sev: 'coral', trigger: L(`${A.fails} échecs consécutifs`, `${A.fails} consecutive failures`), rec: L('Arrêt suggéré des tentatives lourdes.', 'Suggest stopping heavy attempts.'), action: { type: 'stop' } });
  else if (prev && techErr(last) && techErr(prev)) out.push({ rule: 'tech', sev: 'amber', trigger: L(`${A.techErrors} erreurs techniques consécutives`, `${A.techErrors} consecutive technical errors`), rec: L(`Réduction suggérée de ${A.reducMin} à ${A.reducMax} %.`, `Suggested reduction of ${A.reducMin}–${A.reducMax}%.`), action: { type: 'reduce', pct: (A.reducMin + A.reducMax) / 2 } });
  else if (last.status === 'unstable') out.push({ rule: 'unstable', sev: 'amber', trigger: L('Barre réussie mais instable', 'Made but unstable'), rec: L('Maintien de la charge.', 'Keep the load.'), action: { type: 'hold' } });
  else if (last.status === 'clean') {
    const tgt = item && item.rpeMax != null ? item.rpeMax : null; const rpeOk = last.rpe == null || tgt == null || last.rpe <= tgt; const techOk = last.tech == null || last.tech >= th.mastered;
    if (rpeOk && techOk && (last.rpe != null || last.tech != null)) out.push({ rule: 'prog', sev: 'mint', trigger: L('Technique maîtrisée et RPE conforme', 'Technique mastered and RPE on target'), rec: L(`Progression de ${A.progMin} à ${A.progMax} kg envisageable.`, `A ${A.progMin}–${A.progMax} kg increase can be considered.`), action: { type: 'add', kg: A.progMin } });
  }
  return out;
}
function autoregReadiness(r) {
  const A = BP.S.settings.autoreg; const out = [];
  if (!r) return out;
  if (r.fatigue != null && r.fatigue >= A.fatigueHigh) out.push({ rule: 'fatigue', sev: 'amber', trigger: L(`Fatigue générale déclarée ${r.fatigue}/5`, `General fatigue ${r.fatigue}/5`), rec: L('Réduction suggérée du volume.', 'Suggested volume reduction.'), action: { type: 'volume' } });
  if (r.pain != null && r.pain >= 3) out.push({ rule: 'pain', sev: 'coral', trigger: L(`Douleurs déclarées ${r.pain}/5`, `Pain ${r.pain}/5`), rec: L('Évaluer la douleur avant la séance ; interrompre le mouvement concerné si elle est inhabituelle.', 'Assess before training; stop the movement involved if pain is unusual.'), action: { type: 'stop' } });
  return out;
}

/* ---------- Coach insights (explicit rules, minimum data) ---------- */
function coachInsights(aid = BP.S.activeAthleteId) {
  const logs = logsOf(aid), t = todayISO(), out = [];
  const win = (from, to) => logs.filter(l => l.date > from && l.date <= to);
  // 1. Snatch success trend
  const s1 = allSets(win(addDays(t, -14), t), { lift: 'snatch' }), s0 = allSets(win(addDays(t, -28), addDays(t, -14)), { lift: 'snatch' });
  const r1 = successRate(s1), r0 = successRate(s0);
  if (r1.attempted >= 8 && r0.attempted >= 8) { const d = r1.rate - r0.rate; if (Math.abs(d) >= .05) out.push({ c: d > 0 ? 'mint' : 'amber', ic: d > 0 ? 'up' : 'down', t: d > 0 ? L('Le taux de réussite à l\'arraché progresse', 'Snatch success rate is improving') : L('Le taux de réussite à l\'arraché baisse', 'Snatch success rate is dropping'), d: L(`${fmtPct(r0.rate)} → ${fmtPct(r1.rate)} (14 derniers jours vs 14 précédents, ${r1.attempted} tentatives).`, `${fmtPct(r0.rate)} → ${fmtPct(r1.rate)} (last 14 days vs previous 14, ${r1.attempted} attempts).`) }); }
  // 2. Jerk failures above 85%
  const jerkSets = allSets(win(addDays(t, -21), t)).filter(x => x.en.lift === 'cj' || x.en.lift === 'jerk');
  const hi = jerkSets.filter(x => x.rel >= .85), lo = jerkSets.filter(x => x.rel && x.rel < .85);
  if (hi.length >= 5) { const fh = 1 - successRate(hi).rate, fl = lo.length >= 5 ? 1 - successRate(lo).rate : null; if (fh >= .25 && (fl === null || fh > fl + .1)) out.push({ c: 'coral', ic: 'alert', t: L('Les échecs au jeté augmentent au-dessus de 85 %', 'Jerk misses increase above 85%'), d: L(`Taux d'échec ${fmtPct(fh)} au-dessus de 85 %${fl !== null ? ` contre ${fmtPct(fl)} en dessous` : ''} (21 jours).`, `Miss rate ${fmtPct(fh)} above 85%${fl !== null ? ` vs ${fmtPct(fl)} below` : ''} (21 days).`) }); }
  // 3. Weekly load increasing quickly
  const wk = weeklySeries(aid).filter(w => w.realLoad); if (wk.length >= 3) { const last = wk[wk.length - 1], prev = wk.slice(-4, -1); const base = avg(prev.map(w => w.realLoad)); if (base && last.realLoad > base * 1.3) out.push({ c: 'amber', ic: 'bolt', t: L('La charge hebdomadaire augmente rapidement', 'Weekly load is rising quickly'), d: L(`S${last.n} : ${fmtN(last.realLoad)} UA, soit +${fmtN((last.realLoad / base - 1) * 100)} % vs la moyenne des semaines précédentes. Indicateur descriptif.`, `W${last.n}: ${fmtN(last.realLoad)} AU, +${fmtN((last.realLoad / base - 1) * 100)}% vs previous weeks average. Descriptive indicator.`) }); }
  // 4. Receiving stability trend
  const ts = techOf('snatch', aid); if (ts.length >= 6) { const a = avg(ts.slice(-3).map(x => x.crit[3])), b = avg(ts.slice(-6, -3).map(x => x.crit[3])); if (a - b >= .3) out.push({ c: 'mint', ic: 'check', t: L('La stabilité en réception s\'améliore', 'Receiving stability is improving'), d: L(`Critère « Stabilité en réception » : ${fmtN(b, 1)} → ${fmtN(a, 1)} /2 (3 dernières évaluations).`, `Receiving stability: ${fmtN(b, 1)} → ${fmtN(a, 1)} /2 (last 3 ratings).`) }); else if (b - a >= .3) out.push({ c: 'amber', ic: 'down', t: L('La stabilité en réception se dégrade', 'Receiving stability is declining'), d: `${fmtN(b, 1)} → ${fmtN(a, 1)} /2` }); }
  // 5. Fatigue
  const rd = readinessOf(aid).slice(-3); if (rd.length >= 3) { const f = avg(rd.map(r => r.fatigue)); if (f != null && f >= BP.S.settings.autoreg.fatigueHigh) out.push({ c: 'amber', ic: 'heart', t: L('La fatigue déclarée reste élevée', 'Reported fatigue remains high'), d: L(`Moyenne ${fmtN(f, 1)}/5 sur les 3 derniers questionnaires.`, `Average ${fmtN(f, 1)}/5 over the last 3 check-ins.`) }); }
  // 6. Realized volume above planned
  const cw = weeklySeries(aid).find(w => w.start <= t && w.end >= t); if (cw && cw.realVol != null && cw.sessionsDone >= 2) { const plannedDone = sum(sessionsOf(aid).filter(s => s.date >= cw.start && s.date <= cw.end && sessionLogs(s.id).length).map(plannedVolume)); if (plannedDone && cw.realVol > plannedDone * 1.1) out.push({ c: 'amber', ic: 'chart', t: L('Le volume réalisé dépasse le volume programmé', 'Realized volume exceeds planned volume'), d: L(`${cw.realVol} répétitions réalisées vs ${plannedDone} programmées sur les séances faites (S${cw.n}).`, `${cw.realVol} reps done vs ${plannedDone} planned on completed sessions (W${cw.n}).`) }); }
  return out;
}

/* ---------- PR helpers ---------- */
function prProgress(a = ath(), lift) { const h = a.prHistory.filter(p => p.lift === lift); if (h.length < 2) return null; const first = h[0].value, last = a.prs[lift]; return { kg: last - first, pct: (last - first) / first }; }
function setPR(a, lift, value, date, note) {
  const old = a.prs[lift]; a.prs[lift] = value; a.prHistory.push({ id: uid('pr'), lift, value, date: date || todayISO(), previous: old ?? null, note: note || '' });
  logChange(L(`PR ${REF_LABEL()[lift]} : ${old ?? '—'} → ${value} kg`, `PR ${REF_LABEL()[lift]}: ${old ?? '—'} → ${value} kg`));
}

Object.assign(BP, { compFor, nextComp, prProgress, latestBodyweight, zoneOf, ath, athName, macroOf, sessionsOf, logsOf, getEx, refValue, roundLoad, itemLoads, loadText, intensityText, schemeText, weekOfDate, weekDates, currentWeek, mesoOfWeek, sessionStatus, allSets, bestLift, successRate, tonnage, weightedIntensity, zoneDistribution, ZONES, sessionLoad, plannedLoad, weeklySeries, adherence, dailyLoads, TECH_CRIT, techOf, techTotal, techLevel, FAIL_CAUSES, failureCounts, READI_ITEMS, readinessScore, readinessOf, autoregEvaluate, autoregReadiness, coachInsights, setPR, componentResults, COMP_CATS, SUCCESS });
