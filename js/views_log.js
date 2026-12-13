/* ================================================================
   BARPATH — Training Log: gym-floor workout mode, set logging, history
   ================================================================ */
const STATUS = () => [
  { k: 'clean', l: L('Réussie et propre', 'Made & clean'), c: COLORS.recovery },
  { k: 'unstable', l: L('Réussie mais instable', 'Made, unstable'), c: COLORS.phys },
  { k: 'invalid', l: L('Non valide en compét.', 'No-lift in comp'), c: COLORS.jerk },
  { k: 'fail', l: L('Échouée', 'Missed'), c: COLORS.alert }];
const statusLabel = k => (STATUS().find(s => s.k === k) || {}).l || '—';
let _woTimer = null, _restTimer = null;

function makeEntry(i, prs) {
  const e = getEx(i.exId); const r = refValue(e.ref, prs); const lo = itemLoads(i, prs);
  const sides = i.perSide ? ['L', 'R'] : [null]; const sets = []; let n = 0;
  for (let k = 0; k < (i.sets || 1); k++) for (const sd of sides) {
    const pl = lo.calculable ? roundLoad(lo.min + (lo.max - lo.min) * (i.sets > 1 ? k / (i.sets - 1) : 1)) : null;
    sets.push({ n: ++n, plannedLoad: pl, load: pl, plannedReps: e.components ? 1 : (i.value != null ? 1 : i.reps), attempted: e.components ? 1 : (i.value != null ? 1 : i.reps), made: null, rpe: null, rir: null, tech: null, status: null, causes: [], comment: '', videoId: null, comps: e.components ? e.components.map(() => true) : null, side: sd, value: i.value ?? null, pain: false, done: false });
  }
  return { id: uid('en'), itemId: i.id, exId: e.id, name: e.name, cat: e.cat, color: e.color, ref: r.ref || null, refValue: r.value || null, refLabel: r.label || null, lift: e.lift || null, components: e.components || null, perSide: !!i.perSide, unit: e.unit, valueUnit: i.valueUnit || (e.unit === 'sec' ? 's' : e.unit === 'm' ? 'm' : null), pctMin: i.pctMin, pctMax: i.pctMax, rpeMin: i.rpeMin, rpeMax: i.rpeMax, tempo: i.tempo || e.tempo, rest: i.rest ?? e.rest, note: i.note, loadTxt: i.loadTxt, scheme: schemeText(i), intensity: intensityText(i), sets, skipped: false };
}
function startWorkout(sesId) {
  const a = ath(); const s = sesId ? BP.S.sessions.find(x => x.id === sesId) : null;
  BP.S.activeWorkout = { id: uid('wo'), sessionId: s ? s.id : null, athleteId: a.id, date: todayISO(), plannedDate: s ? s.date : null, title: s ? s.title : L('Séance libre', 'Free session'), color: s ? s.color : 'snatch', startedAt: new Date().toISOString(), entries: s ? s.items.map(i => makeEntry(i, a.prs)) : [], cur: { e: 0, s: 0 }, prSnapshot: deepClone(a.prs), plannedRPE: s ? s.plannedRPE : null, plannedDur: s ? [s.durMin, s.durMax] : null, cues: s ? s.cues : [], pendingTech: [], suggestions: [], readinessChecked: false };
  commit(); UI.go('log');
}
const WO = () => BP.S.activeWorkout;
function curEntry() { const w = WO(); return w.entries[w.cur.e]; }
function curSet() { const e = curEntry(); return e ? e.sets[WO().cur.s] : null; }

BP.views.log = {
  title: () => WO() ? 'Training Mode' : 'Training Log',
  render(p) {
    if (p.session && (!WO() || WO().sessionId !== p.session)) {
      if (WO() && WO().entries.some(e => e.sets.some(s => s.done))) { setTimeout(() => resumeOrReplace(p.session), 50); }
      else { startWorkout(p.session); return ''; }
    }
    if (p.log) return logDetail(p.log);
    if (WO() && WO().athleteId === ath().id) return workoutUI();
    return logHome();
  },
  mount(el) {
    clearInterval(_woTimer);
    if (WO() && !UI.params.log) { const tick = () => { const t = $('#woElapsed'); if (!t) return clearInterval(_woTimer); const s = Math.floor((Date.now() - new Date(WO().startedAt)) / 1000); t.textContent = `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; }; tick(); _woTimer = setInterval(tick, 1000);
      if (!WO().readinessChecked) { WO().readinessChecked = true; const sg = autoregReadiness(readinessOf().find(r => r.date === todayISO())); if (sg.length) { WO().suggestions.push(...sg.map(x => Object.assign(x, { id: uid('sg'), exName: L('Séance', 'Session') }))); commit(); UI.refresh(); } }
      const cmt = $('#setComment'); if (cmt) cmt.onchange = () => { curSet().comment = cmt.value; commit(); };
      const val = $('#setValue'); if (val) val.onchange = () => { curSet().value = num(val.value); commit(); };
      const fb = $('#coachEdit'); if (fb) fb.onchange = () => { };
    }
    if (UI.params.log) { const lg = BP.S.logs.find(l => l.id === UI.params.log); $$('[data-logf]', el).forEach(i => i.onchange = () => { lg[i.dataset.logf] = i.type === 'number' ? num(i.value) : i.value; commit(L('Log modifié', 'Log edited')); toast(L('Enregistré', 'Saved')); }); }
  },
  unmount() { clearInterval(_woTimer); },
  actions: {
    start: b => startWorkout(b.dataset.id), free: () => startWorkout(null), resume: () => UI.go('log'),
    view: b => UI.go('log', { log: b.dataset.id }), back: () => UI.go('log'),
    exPick: b => { WO().cur = { e: +b.dataset.e, s: firstOpenSet(WO().entries[+b.dataset.e]) }; commit(); UI.refresh(); },
    setPick: b => { WO().cur.s = +b.dataset.s; commit(); UI.refresh(); },
    adj: b => { const s = curSet(); s.load = Math.max(0, roundLoad((s.load || 0) + parseFloat(b.dataset.v), 0.5)); commit(); UI.refresh(); },
    keypad: () => keypad(curSet().load, v => { curSet().load = v; commit(); UI.refresh(); }),
    status: b => { const s = curSet(); s.status = b.dataset.k; if (s.comps && b.dataset.k === 'clean') s.comps = s.comps.map(() => true); if (s.made == null || SUCCESS(s.status)) s.made = SUCCESS(s.status) ? s.attempted : Math.max(0, (s.attempted || 1) - 1); commit(); UI.refresh(); },
    reps: b => { const s = curSet(); const f = b.dataset.f; s[f] = Math.max(0, (s[f] ?? (f === 'made' ? s.attempted : 0)) + (+b.dataset.v)); if (f === 'attempted' && s.made != null && s.made > s.attempted) s.made = s.attempted; if (f === 'made' && s.made > s.attempted) s.made = s.attempted; commit(); UI.refresh(); },
    comp: b => { const s = curSet(); const i = +b.dataset.i; s.comps[i] = !s.comps[i]; s.status = s.comps.every(Boolean) ? (s.status && SUCCESS(s.status) ? s.status : 'clean') : 'fail'; commit(); UI.refresh(); },
    rpe: b => { curSet().rpe = b.dataset.v === '' ? null : +b.dataset.v; commit(); UI.refresh(); },
    rir: b => { curSet().rir = b.dataset.v === '' ? null : +b.dataset.v; commit(); UI.refresh(); },
    tech: b => { curSet().tech = b.dataset.v === '' ? null : +b.dataset.v; commit(); UI.refresh(); },
    cause: b => { const s = curSet(); s.causes = s.causes || []; const c = b.dataset.c; s.causes = s.causes.includes(c) ? s.causes.filter(x => x !== c) : [...s.causes, c]; commit(); UI.refresh(); },
    pain: () => { curSet().pain = !curSet().pain; commit(); UI.refresh(); },
    validate: () => validateSet(), failed: () => { const s = curSet(); s.status = 'fail'; s.made = 0; if (s.comps) s.comps = s.comps.map((c, i) => i === 0 ? c : false); validateSet(); },
    repeat: () => { const e = curEntry(), s = curSet(); const c = Object.assign(deepClone(s), { n: e.sets.length + 1, done: false, status: null, made: null, rpe: null, tech: null, causes: [], comment: '', videoId: null, pain: false }); if (c.comps) c.comps = c.comps.map(() => true); e.sets.splice(WO().cur.s + 1, 0, c); e.sets.forEach((x, i) => x.n = i + 1); WO().cur.s += 1; commit(); UI.refresh(); toast(L('Série répétée', 'Set repeated')); },
    addSet: () => { const e = curEntry(); const last = e.sets[e.sets.length - 1] || {}; const c = Object.assign({}, deepClone(last), { n: e.sets.length + 1, done: false, status: null, made: null, rpe: null, tech: null, causes: [], comment: '', videoId: null, pain: false, plannedLoad: null }); if (c.comps) c.comps = c.comps.map(() => true); e.sets.push(c); WO().cur.s = e.sets.length - 1; commit(); UI.refresh(); },
    skip: async () => { const e = curEntry(); if (await UI.confirm(L(`Passer « ${e.name} » ? Les séries non validées ne seront pas comptées.`, `Skip "${e.name}"? Unvalidated sets won't count.`), { ok: L('Passer', 'Skip') })) { e.skipped = !e.sets.some(s => s.done); nextEntry(); } },
    unskip: () => { curEntry().skipped = false; commit(); UI.refresh(); },
    rest: () => restTimer(curEntry().rest || 90),
    finish: () => finishDialog(), exit: () => { UI.go('overview'); toast(L('Séance en pause — reprise possible depuis Training Log', 'Session paused — resume from Training Log')); },
    discard: async () => { if (await UI.confirm(L('Abandonner cette séance en cours ? Les séries saisies seront perdues.', 'Discard this ongoing session? Logged sets will be lost.'), { danger: true, ok: L('Abandonner', 'Discard') })) { BP.S.activeWorkout = null; commit(); UI.go('log'); } },
    addEx: () => addExerciseToWorkout(),
    techGrid: () => techGridModal(curEntry(), curSet()),
    video: () => attachVideo(), sugg: b => decideSuggestion(b.dataset.id, b.dataset.d),
    validatePR: b => { const a = ath(); setPR(a, b.dataset.lift, +b.dataset.v, todayISO(), L('Validé en séance', 'Validated in session')); curEntry().sets.forEach(s => s.prCandidate = false); commit(); UI.refresh(); toast(L('Nouveau PR validé : ', 'New PR validated: ') + b.dataset.v + ' kg'); BP.lastPR = { lift: b.dataset.lift, value: +b.dataset.v }; },
    prCard: () => UI.go('export', { tpl: 'pr' }),
    delLog: async b => { if (await UI.confirm(L('Supprimer définitivement ce log de séance ? Cette action est irréversible.', 'Permanently delete this session log? This cannot be undone.'), { danger: true, ok: L('Supprimer', 'Delete') })) { BP.S.logs = BP.S.logs.filter(l => l.id !== b.dataset.id); commit(L('Log supprimé', 'Log deleted')); UI.go('log'); } },
  },
};
function firstOpenSet(e) { const i = e.sets.findIndex(s => !s.done); return i < 0 ? Math.max(0, e.sets.length - 1) : i; }
function nextEntry() { const w = WO(); const n = w.entries.findIndex((e, i) => i > w.cur.e && !e.skipped && e.sets.some(s => !s.done)); if (n >= 0) w.cur = { e: n, s: firstOpenSet(w.entries[n]) }; commit(); UI.refresh(); }
async function resumeOrReplace(sesId) {
  const ok = await UI.confirm(L(`Une séance est déjà en cours (« ${WO().title} »). La remplacer ? Les séries déjà saisies seront perdues.`, `A session is already in progress ("${WO().title}"). Replace it? Logged sets will be lost.`), { danger: true, ok: L('Remplacer', 'Replace') });
  if (ok) startWorkout(sesId); else UI.go('log');
}

function logHome() {
  const t = todayISO(); const ses = sessionsOf(); const today = ses.filter(s => s.date === t && s.type !== 'competition'); const up = ses.filter(s => s.date > t && sessionStatus(s) !== 'done' && s.type !== 'competition').slice(0, 4);
  const missed = ses.filter(s => s.date < t && sessionStatus(s) === 'missed' && s.type !== 'competition').slice(-3);
  const logs = logsOf().slice().reverse(); const other = WO() && WO().athleteId !== ath().id;
  return `${other ? `<div class="note warn mb">${L('Une séance est en cours pour un autre athlète. Basculez sur son profil pour la reprendre.', 'A session is in progress for another athlete. Switch profile to resume it.')}</div>` : ''}
  <div class="grid g3">
    <div class="card span2"><div class="card-h"><h3>${icon('play')} ${L('Séance du jour', 'Today\'s session')}</h3><span class="meta">${fmtDateLong(t)}</span></div>
      ${today.length ? today.map(s => `<div class="list-btn" style="cursor:default;margin-bottom:8px"><span class="dot" style="background:${sesColor(s)};width:12px;height:12px"></span><div style="flex:1"><b>${esc(s.title)}</b><small style="display:block">${s.items.length} ${L('exercices', 'exercises')} · ${s.durMin}–${s.durMax} min</small></div>${sessionStatus(s) === 'done' ? statusChip(s) : `<button class="btn primary" data-act="start" data-id="${s.id}">${icon('play')}START</button>`}</div>`).join('') : emptyState(L('Pas de séance planifiée aujourd\'hui', 'No session planned today'), L('Démarrez une séance planifiée à venir, rattrapez une séance ou lancez une séance libre.', 'Start an upcoming planned session, catch up on one, or start a free session.'), 'calendar')}
      <div class="row mt"><button class="btn" data-act="free">${icon('plus')}${L('Séance libre', 'Free session')}</button></div></div>
    <div class="card"><h3>${L('À venir / à rattraper', 'Upcoming / catch-up')}</h3><div class="stack mt-s">${[...missed.map(s => [s, true]), ...up.map(s => [s, false])].map(([s, m]) => `<button class="list-btn" data-act="start" data-id="${s.id}"><span class="dot" style="background:${sesColor(s)}"></span><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(s.title)}</b><small style="display:block">${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}${m ? ' · ' + L('non réalisée', 'not done') : ''}</small></div>${icon('play')}</button>`).join('') || `<p class="meta">${L('Rien à afficher', 'Nothing to show')}</p>`}</div></div>
  </div>
  <div class="section-h"><h2>${L('Historique des séances réalisées', 'Logged sessions history')}</h2><span class="meta">${logs.length} ${L('séance(s)', 'session(s)')}</span></div>
  <div class="card">${logs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>${L('Séance', 'Session')}</th><th class="n">${L('Durée', 'Duration')}</th><th class="n">sRPE</th><th class="n">${L('Charge', 'Load')}</th><th class="n">${L('Tonnage réussi', 'Made tonnage')}</th><th class="n">${L('Réussite', 'Success')}</th><th></th></tr></thead><tbody>
    ${logs.map(l => { const sets = allSets([l]); const sr = successRate(sets.filter(x => x.ex.unit === 'kg')); return `<tr><td>${fmtDate(l.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td><span class="dot" style="background:${colorOf(l.color)};margin-right:6px"></span><b>${esc(l.title)}</b></td><td class="n">${l.duration ?? '—'} min</td><td class="n">${l.sRPE ?? '—'}</td><td class="n">${sessionLoad(l) ? Math.round(sessionLoad(l)) + ' UA' : '—'}</td><td class="n">${fmtN(tonnage(sets).made)} kg</td><td class="n">${sr.rate != null ? fmtPct(sr.rate) : '—'}</td><td><button class="btn sm" data-act="view" data-id="${l.id}">${L('Détail', 'Details')}</button></td></tr>`; }).join('')}</tbody></table></div>` : emptyState(L('Aucune séance réalisée', 'No logged session'), L('Les séances validées dans le mode entraînement apparaîtront ici, avec toutes leurs séries.', 'Sessions completed in training mode will appear here with all their sets.'), 'play')}</div>`;
}

function workoutUI() {
  const w = WO(); const e = curEntry(); const s = e ? e.sets[w.cur.s] : null;
  const doneSets = w.entries.reduce((n, x) => n + x.sets.filter(y => y.done).length, 0), totSets = w.entries.reduce((n, x) => n + x.sets.length, 0);
  const nav = `<div class="row" style="overflow-x:auto;flex-wrap:nowrap;padding-bottom:6px;gap:6px">${w.entries.map((x, i) => { const d = x.sets.filter(y => y.done).length; return `<button class="chip" style="cursor:pointer;flex:none;${i === w.cur.e ? `background:${colorOf(x.color)};color:#fff;border-color:transparent` : ''}${x.skipped ? ';opacity:.5;text-decoration:line-through' : ''}" data-act="exPick" data-e="${i}">${esc(x.name)} <span class="num">${d}/${x.sets.length}</span></button>`; }).join('')}<button class="chip" style="cursor:pointer;flex:none" data-act="addEx">${icon('plus')}${L('Exercice', 'Exercise')}</button></div>`;
  const sugg = w.suggestions.filter(x => !x.decided);
  const head = `<div class="wo-head"><div><h4>${esc(w.title)}</h4><div class="row" style="gap:8px;margin-top:4px"><span class="chip">${icon('clock')}<span id="woElapsed" class="num">00:00</span></span><span class="chip num">${doneSets}/${totSets} ${L('séries', 'sets')}</span></div></div>
    <div class="row">${w.sessionId ? `<button class="btn sm" data-act-s="loads" data-id="${w.sessionId}">${icon('edit')}${L('Charges', 'Loads')}</button>` : ''}<button class="btn sm" data-act="exit">${L('Pause', 'Pause')}</button><button class="btn sm primary" data-act="finish">${icon('flag')}Finish</button></div></div>`;
  if (!e) return `<div class="workout">${head}${nav}<div class="card">${emptyState(L('Séance libre', 'Free session'), L('Ajoutez un premier exercice pour commencer.', 'Add a first exercise to start.'), 'plus')}<div class="row mt" style="justify-content:center"><button class="btn primary" data-act="addEx">${icon('plus')}${L('Ajouter un exercice', 'Add exercise')}</button></div></div></div>`;
  const ex = getEx(e.exId); const pctPR = s.load && e.refValue ? s.load / e.refValue : null; const isLoad = ex.unit === 'kg' || ex.method === 'load' || (s.load != null);
  const causes = (FAIL_CAUSES[liftFamilyForCauses(e)] || FAIL_CAUSES.other)();
  const prCand = e.sets.find(x => x.prCandidate);
  const rpeBtns = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
  return `<div class="workout">${head}${nav}
    ${sugg.map(x => `<div class="note ${x.sev === 'mint' ? '' : 'warn'} mb" style="${x.sev === 'coral' ? 'background:#FDECEE;border-color:#F9D3D8;color:#9B2C3A' : x.sev === 'mint' ? 'background:#E9FAF5;border-color:#C9F0E5;color:#00664F' : ''}"><b>${L('Aide à la décision', 'Decision support')} — ${esc(x.trigger)}</b><br>${esc(x.rec)} <span class="meta">(${esc(x.exName)})</span><div class="row mt-s"><button class="btn sm" data-act="sugg" data-id="${x.id}" data-d="applied">${L('Appliquer (décision coach)', 'Apply (coach decision)')}</button><button class="btn sm ghost" data-act="sugg" data-id="${x.id}" data-d="ignored">${L('Ignorer', 'Ignore')}</button></div></div>`).join('')}
    ${prCand ? `<div class="pr-flag mb row between"><div><b style="font-size:17px">${L('Nouveau PR potentiel', 'Potential new PR')} — ${esc(e.name)} ${prCand.load} kg</b><div style="opacity:.85;font-size:13px">${L('Ancien PR', 'Previous PR')} : ${e.refValue ?? '—'} kg. ${L('Le PR n\'est mis à jour qu\'après validation.', 'PR updates only after validation.')}</div></div><button class="btn" data-act="validatePR" data-lift="${e.lift}" data-v="${prCand.load}">${L('Valider le PR', 'Validate PR')}</button></div>` : ''}
    <div class="card wo-ex" id="woCard">
      <div class="row" style="justify-content:center;gap:8px"><span class="chip ${chipColor(e.color)}">${esc(famName(e.cat))}</span><span class="chip">${esc(e.scheme)}</span>${e.intensity ? `<span class="chip">${esc(e.intensity)}</span>` : ''}${e.tempo ? `<span class="chip">Tempo ${esc(e.tempo)}</span>` : ''}${e.skipped ? `<span class="chip coral">${L('Passé', 'Skipped')}</span>` : ''}</div>
      <div class="exn" style="margin-top:10px">${esc(e.name)}${s.side ? ` <span class="chip navy" style="font-size:14px">${s.side === 'L' ? L('Gauche', 'Left') : L('Droite', 'Right')}</span>` : ''}</div>
      <div class="set-dots" role="group" aria-label="${L('Séries', 'Sets')}">${e.sets.map((x, i) => `<button class="set-dot ${x.done ? x.status : ''} ${i === w.cur.s ? 'cur' : ''}" data-act="setPick" data-s="${i}" aria-label="${L('Série', 'Set')} ${x.n}${x.done ? ' ' + statusLabel(x.status) : ''}">${x.side || ''}${x.n}</button>`).join('')}</div>
      ${isLoad ? `<div><button class="wo-load" data-act="keypad" aria-label="${L('Charge réelle — modifier', 'Actual load — edit')}">${s.load != null ? fmtKg(s.load) : '—'}<small> kg</small></button></div>
        <div class="meta">${L('Cible', 'Target')} <b>${s.plannedLoad != null ? fmtKg(s.plannedLoad) + ' kg' : esc(e.loadTxt || (e.rpeMin != null ? `RPE ${e.rpeMin}${e.rpeMax !== e.rpeMin ? '–' + e.rpeMax : ''}` : '—'))}</b>${pctPR ? ` · <b>${fmtN(pctPR * 100)} %</b> ${esc(e.refLabel)} (${e.refValue} kg)` : ''}</div>
        <div class="wo-adj">${[-5, -2, -1, -0.5, 0.5, 1, 2, 5].map(v => `<button data-act="adj" data-v="${v}" aria-label="${v > 0 ? '+' : ''}${v} kg">${v > 0 ? '+' : '−'}${fmtN(Math.abs(v), v % 1 ? 1 : 0)}</button>`).join('')}</div>` : ''}
      ${s.value != null || e.valueUnit ? `<label class="f" style="max-width:200px;margin:8px auto">${e.valueUnit === 'm' ? L('Distance (m)', 'Distance (m)') : L('Durée (s)', 'Duration (s)')}<input class="input" id="setValue" type="number" inputmode="decimal" value="${s.value ?? ''}" style="text-align:center;font-size:20px;font-weight:700"></label>` : ''}
      ${e.components ? `<div class="meta mt-s">${L('Composantes du complexe — touchez pour marquer réussite/échec', 'Complex components — tap to mark made/missed')}</div><div class="comp-parts">${e.components.map((c, i) => `<button class="comp-part ${s.comps[i] ? 'ok' : 'ko'}" data-act="comp" data-i="${i}">${s.comps[i] ? icon('check') : icon('x')}${esc(c)}</button>`).join('')}</div>`
        : (s.value == null ? `<div class="row" style="justify-content:center;gap:18px;margin:6px 0 12px">${['attempted', 'made'].map(f => `<div><div class="meta">${f === 'attempted' ? L('Rép. tentées', 'Reps attempted') : L('Rép. réussies', 'Reps made')} <span class="muted">(${L('prévu', 'plan')} ${s.plannedReps})</span></div><div class="row" style="gap:6px;justify-content:center"><button class="btn icon sm" data-act="reps" data-f="${f}" data-v="-1" aria-label="−1">−</button><b class="num" style="font-size:24px;min-width:30px">${s[f] ?? (f === 'made' ? s.attempted : '—')}</b><button class="btn icon sm" data-act="reps" data-f="${f}" data-v="1" aria-label="+1">+</button></div></div>`).join('')}</div>` : '')}
      <div class="wo-status" role="group" aria-label="${L('Statut technique', 'Technical status')}">${STATUS().map(x => `<button class="${s.status === x.k ? 'on' : ''}" data-act="status" data-k="${x.k}" aria-pressed="${s.status === x.k}"><i style="background:${x.c}"></i>${esc(x.l)}</button>`).join('')}</div>
      <div class="row mt" style="justify-content:center"><button class="btn primary lg" data-act="validate" style="min-width:200px">${icon('check')}Validate Set</button><button class="btn fail lg" data-act="failed">${icon('x')}Failed Lift</button></div>
      <div class="row mt-s" style="justify-content:center"><button class="btn sm" data-act="repeat">${icon('refresh')}Repeat Set</button><button class="btn sm" data-act="addSet">${icon('plus')}Add Set</button><button class="btn sm" data-act="keypad">${icon('edit')}Adjust Load</button><button class="btn sm" data-act="rest">${icon('clock')}Rest ${fmtRest(e.rest || 90)}</button>${e.skipped ? `<button class="btn sm" data-act="unskip">${L('Reprendre', 'Resume')}</button>` : `<button class="btn sm" data-act="skip">Skip Exercise</button>`}</div>
    </div>
    <div class="card mt"><details ${s.status && s.status !== 'clean' ? 'open' : ''}><summary style="cursor:pointer;font-weight:700">${L('Détails de la série', 'Set details')} — RPE, RIR, ${L('score, cause d\'échec, vidéo', 'score, failure cause, video')}</summary>
      <div class="mt-s"><div class="meta">RPE</div><div class="row" style="gap:5px">${rpeBtns.map(v => `<button class="btn sm ${s.rpe === v ? 'primary' : ''}" data-act="rpe" data-v="${v}">${fmtN(v, v % 1 ? 1 : 0)}</button>`).join('')}<button class="btn sm ghost" data-act="rpe" data-v="">—</button></div></div>
      <div class="mt-s"><div class="meta">RIR</div><div class="row" style="gap:5px">${[0, 1, 2, 3, 4].map(v => `<button class="btn sm ${s.rir === v ? 'primary' : ''}" data-act="rir" data-v="${v}">${v}</button>`).join('')}<button class="btn sm ghost" data-act="rir" data-v="">—</button></div></div>
      <div class="mt-s"><div class="meta">${L('Score technique de la barre (0–10)', 'Lift technical score (0–10)')}</div><div class="row" style="gap:5px">${[4, 5, 6, 7, 8, 9, 10].map(v => `<button class="btn sm ${s.tech === v ? 'primary' : ''}" data-act="tech" data-v="${v}">${v}</button>`).join('')}<button class="btn sm ghost" data-act="tech" data-v="">—</button>${['snatch', 'jerk'].includes(liftFamilyForCauses(e)) ? `<button class="btn sm" data-act="techGrid">${icon('scan')}${L('Grille 5 critères', '5-criteria grid')}</button>` : ''}</div></div>
      <div class="mt-s"><div class="meta">${L('Cause(s) d\'échec ou défaut observé', 'Failure cause(s) or observed fault')}</div><div class="row" style="gap:5px">${causes.map(c => `<button class="chip" style="cursor:pointer;${(s.causes || []).includes(c) ? 'background:#FDECEE;color:#C23A4B;border-color:#F9D3D8' : ''}" data-act="cause" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
      <label class="f mt-s">${L('Commentaire', 'Comment')}<input class="input" id="setComment" value="${esc(s.comment || '')}"></label>
      <div class="row mt-s"><button class="btn sm" data-act="video">${icon('video')}${s.videoId ? L('Vidéo associée ✓', 'Video attached ✓') : L('Associer une vidéo', 'Attach video')}</button><button class="btn sm ${s.pain ? 'fail' : ''}" data-act="pain">${icon('alert')}${L('Douleur inhabituelle', 'Unusual pain')}</button></div>
    </details></div>
    ${w.cues && w.cues.length ? `<div class="note mt">${w.cues.map(esc).join(' · ')}</div>` : ''}
    <div class="row mt" style="justify-content:center"><button class="btn ghost danger sm" data-act="discard">${L('Abandonner la séance', 'Discard session')}</button></div></div>`;
}
function validateSet() {
  const w = WO(), e = curEntry(), s = curSet();
  if (!s.status) { s.status = s.comps ? (s.comps.every(Boolean) ? 'clean' : 'fail') : 'clean'; }
  if (s.made == null) s.made = SUCCESS(s.status) ? s.attempted : Math.max(0, (s.attempted || 1) - 1);
  if (s.comps) { s.made = s.comps.every(Boolean) ? 1 : 0; s.attempted = 1; }
  s.done = true; s.ts = new Date().toISOString();
  if (e.lift && ['snatch', 'cj', 'clean', 'jerk', 'backSquat', 'frontSquat'].includes(e.lift) && SUCCESS(s.status) && s.load) { const cur = ath().prs[e.lift]; if (!cur || s.load > cur) s.prCandidate = true; }
  // auto-regulation suggestions (never applied automatically)
  const item = (BP.S.sessions.find(x => x.id === w.sessionId) || { items: [] }).items.find(i => i.id === e.itemId);
  autoregEvaluate(e, item).forEach(x => { if (!w.suggestions.some(y => !y.decided && y.rule === x.rule && y.entryId === e.id)) w.suggestions.push(Object.assign(x, { id: uid('sg'), entryId: e.id, exName: e.name, setN: s.n })); });
  const nxt = e.sets.findIndex((x, i) => i > w.cur.s && !x.done);
  commit(); const card = $('#woCard'); if (card) { card.classList.add('validated-flash'); }
  toast(L(`Série ${s.n} validée — ${statusLabel(s.status)}`, `Set ${s.n} logged — ${statusLabel(s.status)}`), SUCCESS(s.status) ? 'ok' : 'warn', 1600);
  if (navigator.vibrate) try { navigator.vibrate(30); } catch (_) { }
  setTimeout(() => { if (nxt >= 0) { w.cur.s = nxt; commit(); UI.refresh(); if (e.rest) restTimer(e.rest); } else { const ne = w.entries.findIndex((x, i) => i > w.cur.e && !x.skipped && x.sets.some(y => !y.done)); if (ne >= 0) { w.cur = { e: ne, s: firstOpenSet(w.entries[ne]) }; commit(); UI.refresh(); if (e.rest) restTimer(e.rest); } else { UI.refresh(); if (w.entries.every(x => x.skipped || x.sets.every(y => y.done))) toast(L('Toutes les séries sont validées — terminez la séance.', 'All sets logged — finish the session.'), 'ok', 3000); } } }, 380);
}
function decideSuggestion(id, decision) {
  const w = WO(); const x = w.suggestions.find(y => y.id === id); if (!x) return;
  UI.modal({ title: decision === 'applied' ? L('Appliquer la recommandation', 'Apply recommendation') : L('Ignorer la recommandation', 'Ignore recommendation'), size: 'narrow', body: `<p><b>${esc(x.trigger)}</b><br>${esc(x.rec)}</p>${fld(L('Justification (facultatif)', 'Rationale (optional)'), 'just', '', 'textarea')}`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Confirmer', 'Confirm')}</button>`,
    actions: { ok: (b, e, api) => {
      const just = $('[name=just]', api.el).value; let mod = '—'; const en = w.entries.find(y => y.id === x.entryId);
      if (decision === 'applied' && en) { const open = en.sets.filter(st => !st.done);
        if (x.action.type === 'add') { open.forEach(st => st.load = (st.load || 0) + x.action.kg); mod = L(`+${x.action.kg} kg sur les séries restantes`, `+${x.action.kg} kg on remaining sets`); }
        if (x.action.type === 'reduce') { open.forEach(st => st.load = st.load ? roundLoad(st.load * (1 - x.action.pct / 100)) : st.load); mod = L(`−${x.action.pct} % sur les séries restantes`, `−${x.action.pct}% on remaining sets`); }
        if (x.action.type === 'hold') { const done = en.sets.filter(st => st.done).slice(-1)[0]; open.forEach(st => st.load = done.load); mod = L('Charge maintenue', 'Load kept'); }
        if (x.action.type === 'stop') { en.sets = en.sets.filter(st => st.done); en.skipped = !en.sets.length; mod = L('Arrêt de l\'exercice', 'Exercise stopped'); }
      } else if (decision === 'applied' && x.action.type === 'volume') { w.entries.forEach(en2 => { const open = en2.sets.filter(st => !st.done); if (open.length > 2) { const rm = open[open.length - 1]; en2.sets = en2.sets.filter(st => st !== rm); } }); mod = L('Une série retirée par exercice (≥ 3 séries restantes)', 'One set removed per exercise (≥ 3 remaining)'); }
      else if (decision === 'applied' && x.action.type === 'stop') mod = L('Évaluation de la douleur', 'Pain assessment');
      x.decided = decision;
      BP.S.autoreg.unshift({ id: uid('ar'), athleteId: w.athleteId, date: todayISO(), ts: new Date().toISOString(), workoutId: w.id, exercise: x.exName, trigger: x.trigger, recommendation: x.rec, decision, modification: decision === 'applied' ? mod : '—', justification: just, outcome: '' });
      if (en) { const i = w.entries.indexOf(en); if (w.cur.e === i) w.cur.s = firstOpenSet(en); }
      commit(L('Décision d\'autorégulation : ', 'Autoregulation decision: ') + x.rec); api.close(); UI.refresh(); toast(decision === 'applied' ? L('Recommandation appliquée', 'Recommendation applied') : L('Recommandation ignorée', 'Recommendation ignored'));
    } } });
}
function keypad(initial, cb) {
  let v = initial != null ? String(initial) : '';
  const draw = api => { $('.kp-display', api.el).textContent = (v || '0') + ' kg'; };
  UI.modal({ title: L('Charge réelle', 'Actual load'), size: 'narrow', body: `<div class="kp-display num"></div><div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map(k => `<button data-act="k" data-k="${k}">${k}</button>`).join('')}</div>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary lg" data-act="ok">OK</button>`, onMount: draw,
    actions: { k: (b, e, api) => { const k = b.dataset.k; if (k === '⌫') v = v.slice(0, -1); else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else if (v.replace('.', '').length < 5) v += k; draw(api); }, ok: (b, e, api) => { const n = num(v); if (n === null || n < 0 || n > 500) { toast(L('Charge invalide', 'Invalid load'), 'err'); return; } api.close(); cb(n); } } });
}
function restTimer(sec) {
  clearInterval(_restTimer); const end0 = Date.now() + sec * 1000; let end = end0; const C = 2 * Math.PI * 64;
  const m = UI.modal({ title: L('Récupération', 'Rest'), size: 'narrow', body: `<div style="display:grid;place-items:center;gap:10px;padding:8px 0"><svg class="ring" viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" stroke="#E5EBF4" stroke-width="10"/><circle id="rRing" cx="75" cy="75" r="64" fill="none" stroke="#00B894" stroke-width="10" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="${C} ${C}"/><text id="rTxt" x="75" y="86" text-anchor="middle" font-size="32" font-weight="800" fill="#142039"></text></svg></div>`,
    foot: `<button class="btn" data-act="m15">−15 s</button><button class="btn" data-act="p15">+15 s</button><button class="btn primary" data-close>${L('Terminer', 'Done')}</button>`,
    actions: { p15: () => { end += 15000; }, m15: () => { end -= 15000; } }, onClose: () => clearInterval(_restTimer) });
  const tick = () => { const left = Math.max(0, Math.round((end - Date.now()) / 1000)); const t = $('#rTxt', m.el); if (!t) return clearInterval(_restTimer); t.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`; $('#rRing', m.el).setAttribute('stroke-dasharray', `${C * left / Math.max(1, (end - end0) / 1000 + sec)} ${C}`); if (left <= 0) { clearInterval(_restTimer); beep(); if (navigator.vibrate) try { navigator.vibrate([120, 80, 120]); } catch (_) { } t.textContent = 'GO'; } };
  tick(); _restTimer = setInterval(tick, 250);
}
function beep() { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(ac.destination); o.start(); setTimeout(() => { o.stop(); ac.close(); }, 260); } catch (_) { } }
function addExerciseToWorkout() {
  UI.modal({ title: L('Ajouter un exercice', 'Add exercise'), size: 'narrow', body: `<div class="stack"><label class="f">${L('Exercice', 'Exercise')}<select class="input" name="ex">${exOptions('snatch')}</select></label><div class="form-grid">${fld(L('Séries', 'Sets'), 'sets', 3, 'number')}${fld(L('Rép.', 'Reps'), 'reps', 1, 'number')}${fld('% min', 'pmin', '', 'number')}${fld('% max', 'pmax', '', 'number')}</div><label class="switch"><input type="checkbox" name="side">${L('Par côté', 'Per side')}</label></div>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Ajouter', 'Add')}</button>`,
    actions: { ok: (b, e, api) => { const f = readForm(api.el); if (!validateNumbers(api.el, { sets: [1, 30, true], reps: [1, 50, true] })) return; const item = it(f.ex, f.sets, f.reps, { pctMin: f.pmin, pctMax: f.pmax ?? f.pmin, perSide: f.side }); const w = WO(); w.entries.push(makeEntry(item, ath().prs)); w.cur = { e: w.entries.length - 1, s: 0 }; commit(); api.close(); UI.refresh(); } } });
}
async function attachVideo() {
  const files = await MV.pickFiles('video/*', false); const f = files[0]; if (!f) return; const s = curSet(), e = curEntry(), w = WO();
  toast(L('Lecture de la vidéo…', 'Reading video…'));
  try { const meta = await MA.probeFile(f); if (meta.playable === false) { toast(meta.error || L('Vidéo illisible sur ce navigateur', 'Video not playable in this browser'), 'err', 7000); return; }
    const ei = w.entries.indexOf(e), si = e.sets.indexOf(s);
    const v = await MA.saveVideo(f, meta, { movement: BIO.EX_MAP[e.exId] || null, load: s.load ?? null, realDate: w.date || todayISO(), realDatePrecision: 'day', context: 'training', mode: 'linked', result: { clean: 'success', unstable: 'unstable', invalid: 'invalid', fail: 'fail' }[s.status] || null, rpe: s.rpe ?? null, exName: e.name, link: { workoutId: w.id, sessionId: w.sessionId, entryIdx: ei, setIdx: si, setN: s.n }, usage: 'learning' });
    s.videoId = v.id; commit(L('Vidéo associée : ', 'Video attached: ') + e.name); UI.refresh();
    toast(L('Vidéo enregistrée localement — analysable depuis Motion Analysis', 'Video stored locally — analysable from Motion Analysis'), 'ok', 4000); }
  catch (err) { toast(L('Impossible d\'enregistrer la vidéo : ', 'Cannot store video: ') + err.message, 'err', 5000); }
}
function techGridModal(e, s) {
  const lift = liftFamilyForCauses(e) === 'jerk' ? 'jerk' : 'snatch'; const crit = TECH_CRIT[lift](); const vals = crit.map(() => null);
  const body = () => `<p class="meta">${L('0 = non maîtrisé · 1 = partiel · 2 = maîtrisé', '0 = not mastered · 1 = partial · 2 = mastered')}</p>${crit.map((c, i) => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(c)}</span><div class="scale" style="width:160px">${[0, 1, 2].map(v => `<button class="${vals[i] === v ? 'on' : ''}" data-act="v" data-i="${i}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}<div class="kpi-v mt" style="text-align:center">${vals.every(v => v != null) ? sum(vals) : '—'}<small>/10</small></div>`;
  UI.modal({ title: (lift === 'snatch' ? 'Snatch Score' : 'Jerk Score') + ` — ${e.name} ${s.load ?? ''} kg`, size: 'narrow', body: body(), foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Enregistrer', 'Save')}</button>`,
    actions: { v: (b, ev, api) => { vals[+b.dataset.i] = +b.dataset.v; api.set(body()); }, ok: (b, ev, api) => { if (vals.some(v => v == null)) { toast(L('Notez les 5 critères.', 'Rate all 5 criteria.'), 'err'); return; } s.tech = sum(vals); WO().pendingTech.push({ id: uid('ts'), athleteId: WO().athleteId, date: todayISO(), ts: new Date().toISOString(), lift, load: s.load, crit: vals.slice(), note: `${e.name} · ${L('série', 'set')} ${s.n}`, exName: e.name }); commit(); api.close(); UI.refresh(); toast(L('Score technique enregistré', 'Technical score saved')); } } });
}
function finishDialog() {
  const w = WO(); const done = w.entries.some(e => e.sets.some(s => s.done)); const el = Math.max(1, Math.round((Date.now() - new Date(w.startedAt)) / 60000));
  if (!done) { UI.confirm(L('Aucune série validée. Abandonner la séance ?', 'No set logged. Discard the session?'), { danger: true, ok: L('Abandonner', 'Discard') }).then(ok => { if (ok) { BP.S.activeWorkout = null; commit(); UI.go('log'); } }); return; }
  const v = { duration: el, sRPE: null, fatigue: null, pain: 0, satisfaction: null };
  const sc = (k, max, min = 1) => `<div class="scale">${Array.from({ length: max - min + 1 }, (_, i) => i + min).map(n => `<button class="${v[k] === n ? 'on' : ''}" data-act="sc" data-k="${k}" data-v="${n}">${n}</button>`).join('')}</div>`;
  const body = () => `<div class="stack">
    ${fld(L('Durée réelle (min)', 'Actual duration (min)'), 'duration', v.duration, 'number', 'min="1"')}
    <div><div class="meta" style="font-weight:650">Session RPE (1–10)</div>${sc('sRPE', 10)}</div>
    <div><div class="meta" style="font-weight:650">${L('Fatigue ressentie (1 faible – 5 élevée)', 'Perceived fatigue (1 low – 5 high)')}</div>${sc('fatigue', 5)}</div>
    <div><div class="meta" style="font-weight:650">${L('Douleurs (0 aucune – 5 fortes)', 'Pain (0 none – 5 severe)')}</div>${sc('pain', 5, 0)}</div>
    ${fld(L('Localisation / description de la douleur', 'Pain location / description'), 'painNote', v.painNote || '')}
    <div><div class="meta" style="font-weight:650">${L('Satisfaction (1–5)', 'Satisfaction (1–5)')}</div>${sc('satisfaction', 5)}</div>
    ${fld(L('Feedback athlète', 'Athlete feedback'), 'athleteFeedback', v.athleteFeedback || '', 'textarea')}${fld(L('Commentaire du coach', 'Coach comment'), 'coachComment', v.coachComment || '', 'textarea')}
    <div class="note">${L('Charge interne = durée × Session RPE', 'Internal load = duration × Session RPE')} : <b>${v.sRPE && v.duration ? v.duration * v.sRPE + ' UA' : '—'}</b></div></div>`;
  const keep = api => Object.assign(v, readForm(api.el));
  UI.modal({ title: L('Fin de séance', 'End of session'), body: body(), foot: `<button class="btn" data-close>${L('Continuer la séance', 'Keep training')}</button><button class="btn primary" data-act="save">${icon('check')}Finish Workout</button>`,
    actions: { sc: (b, e, api) => { keep(api); v[b.dataset.k] = +b.dataset.v; api.set(body()); }, save: (b, e, api) => {
      keep(api); if (!v.duration || v.duration < 1 || v.duration > 600) { toast(L('Durée invalide', 'Invalid duration'), 'err'); return; } if (!v.sRPE) { toast(L('Indiquez la Session RPE.', 'Enter the Session RPE.'), 'err'); return; }
      const lg = { id: uid('log'), athleteId: w.athleteId, sessionId: w.sessionId, date: w.date, plannedDate: w.plannedDate, title: w.title, color: w.color, startedAt: w.startedAt, finishedAt: new Date().toISOString(), duration: v.duration, sRPE: v.sRPE, fatigue: v.fatigue, pain: v.pain, painNote: v.painNote, satisfaction: v.satisfaction, athleteFeedback: v.athleteFeedback, coachComment: v.coachComment, prSnapshot: w.prSnapshot, entries: w.entries, plannedRPE: w.plannedRPE, status: 'done' };
      BP.S.logs.push(lg); w.pendingTech.forEach(t => { t.logId = lg.id; BP.S.techScores.push(t); }); BP.S.videos.filter(x => x.workoutId === w.id).forEach(x => x.logId = lg.id); BP.S.motion.videos.filter(x => x.link && x.link.workoutId === w.id).forEach(x => { x.link.logId = lg.id; x.realDate = lg.date; });
      BP.S.activeWorkout = null; commit(L('Séance réalisée : ', 'Session logged: ') + lg.title); api.close(); clearInterval(_woTimer); UI.go('log', { log: lg.id }); toast(L('Séance enregistrée', 'Session saved'));
    } } });
}
function logDetail(id) {
  const l = BP.S.logs.find(x => x.id === id); if (!l) return emptyState(L('Log introuvable', 'Log not found'), '');
  const sets = allSets([l]); const t = tonnage(sets); const sr = successRate(sets.filter(x => x.ex.unit === 'kg' && x.st.load)); const comps = componentResults([l]);
  return `<div class="row between mb"><button class="btn sm" data-act="back">${icon('left')}${L('Historique', 'History')}</button><div class="row"><a class="btn sm" href="#/export?tpl=tech">${icon('export')}${L('Rapport technique', 'Technical report')}</a>${isCoach() ? `<button class="btn sm danger" data-act="delLog" data-id="${l.id}">${icon('trash')}</button>` : ''}</div></div>
  <div class="card mb"><div class="row between"><div><h4>${fmtDateLong(l.date)}${l.plannedDate && l.plannedDate !== l.date ? ` · ${L('prévue le', 'planned')} ${fmtDate(l.plannedDate)}` : ''}</h4><h2 style="margin-top:4px">${esc(l.title)}</h2></div><span class="chip mint">${icon('check')}${L('Réalisée', 'Done')}</span></div>
    <div class="grid g6 mt">${[[L('Durée', 'Duration'), l.duration, 'min'], ['Session RPE', l.sRPE, '/10'], [L('Charge interne', 'Internal load'), sessionLoad(l), 'UA'], [L('Tonnage réussi', 'Made tonnage'), Math.round(t.made), 'kg'], [L('Tonnage tenté', 'Attempted tonnage'), Math.round(t.attempted), 'kg'], [L('Réussite', 'Success'), sr.rate != null ? Math.round(sr.rate * 100) : null, '%']].map(([a, b, c]) => `<div><div class="meta">${a}</div><div class="kpi-v" style="font-size:26px">${b ?? '—'}<small>${b != null ? c : ''}</small></div></div>`).join('')}</div></div>
  ${l.entries.map(en => `<div class="card mb tight"><div class="row between"><h3><span class="dot" style="background:${colorOf(en.color)}"></span> ${esc(en.name)} <span class="meta" style="font-weight:500">${esc(en.scheme || '')} ${en.intensity ? '· ' + esc(en.intensity) : ''}</span></h3>${en.skipped ? `<span class="chip">${L('Passé', 'Skipped')}</span>` : ''}${en.refValue ? `<span class="meta">${L('Réf.', 'Ref.')} ${esc(en.refLabel)} ${en.refValue} kg (${L('au moment de la séance', 'at session time')})</span>` : ''}</div>
    ${en.sets.filter(s => s.done).length ? `<div class="tbl-wrap"><table class="tbl mt-s"><thead><tr><th>#</th><th class="n">${L('Prévu', 'Plan')}</th><th class="n">${L('Réalisé', 'Done')}</th><th class="n">% PR</th><th class="n">${L('Rép.', 'Reps')}</th><th>${L('Statut', 'Status')}</th><th class="n">RPE</th><th class="n">Tech</th><th>${L('Causes / commentaire', 'Causes / comment')}</th></tr></thead><tbody>
    ${en.sets.filter(s => s.done).map(s => `<tr><td>${s.side || ''}${s.n}</td><td class="n">${s.plannedLoad != null ? fmtKg(s.plannedLoad) : '—'}</td><td class="n load">${s.load != null ? fmtKg(s.load) + ' kg' : s.value != null ? s.value + ' ' + (en.valueUnit || '') : '—'}</td><td class="n">${s.load && en.refValue ? fmtN(s.load / en.refValue * 100) + ' %' : '—'}</td><td class="n">${s.comps ? en.components.map((c, i) => `<span title="${esc(c)}" style="color:${s.comps[i] ? 'var(--mint)' : 'var(--coral)'}">${s.comps[i] ? '✓' : '✕'}</span>`).join(' ') : `${setMade(s)}/${setAttempted(s)}`}</td><td><span class="dot" style="background:${(STATUS().find(x => x.k === s.status) || {}).c}"></span> ${esc(statusLabel(s.status))}${s.prCandidate ? ' <span class="chip violet">PR?</span>' : ''}</td><td class="n">${s.rpe ?? '—'}</td><td class="n">${s.tech ?? '—'}</td><td class="meta">${esc([...(s.causes || []), s.comment].filter(Boolean).join(' · '))}${s.videoId ? ` <a class="btn sm ghost" style="min-height:26px;padding:2px 8px" href="#/motion?${(MI.latestAnalysis(s.videoId) ? 'a=' + MI.latestAnalysis(s.videoId).id : 'v=' + s.videoId)}">${icon('scan')}${MI.latestAnalysis(s.videoId) ? L('Analyse', 'Analysis') : L('Analyser', 'Analyse')}</a>` : ''}${s.pain ? ` <span class="chip coral">${L('douleur', 'pain')}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<p class="meta">${L('Aucune série validée', 'No set logged')}</p>`}</div>`).join('')}
  ${Object.keys(comps).length ? `<div class="card mb"><h3>${L('Composantes des complexes', 'Complex components')}</h3><div class="row mt-s">${Object.entries(comps).map(([k, r]) => `<span class="chip">${esc(k)} : ${r.made}/${r.attempted}${r.best ? ` · max ${r.best} kg` : ''}</span>`).join('')}</div></div>` : ''}
  <div class="card"><h3>${L('Retours de fin de séance', 'Post-session feedback')}</h3><div class="form-grid mt-s">
    <label class="f">${L('Durée (min)', 'Duration (min)')}<input class="input" type="number" data-logf="duration" value="${l.duration ?? ''}"></label><label class="f">Session RPE<input class="input" type="number" min="1" max="10" data-logf="sRPE" value="${l.sRPE ?? ''}"></label>
    <label class="f">${L('Fatigue (1–5)', 'Fatigue (1–5)')}<input class="input" type="number" data-logf="fatigue" value="${l.fatigue ?? ''}"></label><label class="f">${L('Douleur (0–5)', 'Pain (0–5)')}<input class="input" type="number" data-logf="pain" value="${l.pain ?? ''}"></label><label class="f">${L('Satisfaction (1–5)', 'Satisfaction (1–5)')}<input class="input" type="number" data-logf="satisfaction" value="${l.satisfaction ?? ''}"></label></div>
    <div class="grid g2 mt-s"><label class="f">${L('Feedback athlète', 'Athlete feedback')}<textarea class="input" data-logf="athleteFeedback">${esc(l.athleteFeedback || '')}</textarea></label><label class="f">${L('Commentaire du coach', 'Coach comment')}<textarea class="input" data-logf="coachComment">${esc(l.coachComment || '')}</textarea></label></div>
    ${l.painNote ? `<p class="meta mt-s">${L('Douleur', 'Pain')} : ${esc(l.painNote)}</p>` : ''}</div>`;
}
Object.assign(BP, { startWorkout, STATUS, statusLabel, keypad, setMade, setAttempted, exOptions });
