/* ================================================================
   BARPATH — Views: shared blocks, Overview, Road to Qualification
   ================================================================ */
const colorOf = k => COLORS[k] || k || COLORS.snatch;
const fmtRest = s => s == null ? '' : s >= 60 ? `${Math.floor(s / 60)}′${s % 60 ? pad(s % 60) : ''}` : `${s}″`;
function itemsTable(s, { compact = false } = {}) {
  if (!s.items.length) return emptyState(L('Aucun exercice', 'No exercise'), s.type === 'competition' ? L('Jour de compétition — voir Competition Center.', 'Competition day — see Competition Center.') : L('Ajoutez des exercices depuis le planner.', 'Add exercises from the planner.'), 'book');
  return `<div class="ex-list">${s.items.map(i => { const e = getEx(i.exId); const l = itemLoads(i); const col = colorOf(e.color);
    const loadMain = l.calculable ? (l.min === l.max ? fmtKg(l.min) : `${fmtKg(l.min)}–${fmtKg(l.max)}`) : null;
    const loadAlt = !l.calculable ? (i.loadTxt || (i.rpeMin != null ? L('au RPE', 'by RPE') : (i.value != null ? '' : '—'))) : '';
    const rest = i.rest ?? e.rest;
    const sub = [!compact && (i.tempo || e.tempo) ? 'Tempo ' + (i.tempo || e.tempo) : '', !compact && rest ? L('Récup. ', 'Rest ') + fmtRest(rest) : '', i.note || ''].filter(Boolean);
    return `<div class="ex-row" style="--c:${col}"><span class="bar"></span>
    <div class="ex-main"><div class="nm">${esc(e.name)}</div>
      <div class="ex-meta"><span class="ex-sch num">${esc(schemeText(i))}</span>${intensityText(i) ? `<span class="chip ${i.pctMin != null ? 'blue' : 'navy'}">${esc(intensityText(i))}</span>` : ''}${l.override ? `<span class="chip amber">${L('ajustée', 'adjusted')}</span>` : ''}</div>
      ${sub.length ? `<div class="ex-sub">${sub.map(esc).join(' · ')}</div>` : ''}
      ${l.ref && l.ref.fallback ? `<div class="ex-sub" style="color:#B56A10">${L('Réf.', 'Ref.')} ${esc(l.ref.label)} (${esc(l.ref.wanted)} ${L('non renseigné', 'not set')})</div>` : ''}</div>
    <div class="ex-load">${loadMain != null ? `<b class="num">${loadMain}</b><span>kg</span>` : `<em>${esc(loadAlt)}</em>`}</div></div>`; }).join('')}</div>`;
}
function statusChip(s) { const st = sessionStatus(s); return { done: `<span class="chip mint">${icon('check')}${L('Réalisée', 'Done')}</span>`, missed: `<span class="chip amber">${L('Non réalisée', 'Not done')}</span>`, skipped: `<span class="chip">${L('Annulée', 'Skipped')}</span>`, planned: `<span class="chip">${L('Planifiée', 'Planned')}</span>` }[st]; }
const sesColor = s => colorOf(s.color);

BP.views.overview = {
  title: 'Overview',
  render() {
    const a = ath(), m = macroOf(), cw = currentWeek(), comp = nextComp(), logs = logsOf(), t = todayISO();
    const goal = a.goals.qualification; const lastComp = (a.competitions.filter(c => c.total).slice(-1)[0] || {}).total ?? null; const bestHist = Math.max(0, ...a.competitions.map(c => c.total || 0)) || null;
    const daysLeft = comp ? diffDays(t, comp.date) : null;
    const s30 = addDays(t, -30); const bs = bestLift(logs, 'snatch', s30), bc = bestLift(logs, 'cj', s30);
    const trainTotal = bs && bc ? bs.load + bc.load : null;
    const progVal = trainTotal ?? lastComp; const progLabel = trainTotal ? L('Meilleures barres d\'entraînement (30 j)', 'Best training lifts (30 d)') : L('Dernier total en compétition', 'Last competition total');
    const upcoming = sessionsOf().filter(s => s.date >= t && sessionStatus(s) !== 'done');
    const today = sessionsOf().find(s => s.date === t) || null; const nextS = upcoming[0];
    const week = cw && cw.week ? cw.week : null; const meso = cw && cw.n ? mesoOfWeek(cw.n) : null;
    const compSets = allSets(logs.filter(l => l.date > s30), { cats: COMP_CATS }); const sr = successRate(compSets.filter(x => x.en.lift));
    const ws = weeklySeries(); const curW = ws.find(w => w.start <= t && w.end >= t);
    const rd = readinessOf(); const rToday = readinessScore(rd.find(r => r.date === t)); const tech = latestTechScore(a.id); const adh = adherence();
    const sparkR = rd.slice(-10).map(r => readinessScore(r).score);
    const k = [
      kpi(L('Dernier total compétition', 'Last competition total'), lastComp, 'kg', L('Déclaré au profil', 'Declared in profile'), { dot: COLORS.comp }),
      kpi(L('Meilleur total historique', 'Best historical total'), bestHist, 'kg', L('Réalisé dans une autre catégorie', 'Achieved in another category'), { dot: COLORS.comp }),
      kpi(L('Écart au minima', 'Gap to standard'), lastComp != null && goal ? (goal - lastComp > 0 ? '−' + fmtN(goal - lastComp) : '+' + fmtN(lastComp - goal)) : null, 'kg', L(`Minima ${goal} kg · dernier total`, `Standard ${goal} kg · last total`), { dot: COLORS.alert }),
      kpi(L('Meilleur arraché récent', 'Best recent snatch'), bs ? bs.load : null, 'kg', bs ? fmtDate(bs.date) + ' · 30 j' : L('Aucune barre enregistrée (30 j)', 'No lift logged (30 d)'), { dot: COLORS.snatch }),
      kpi(L('Meilleur épaulé-jeté récent', 'Best recent C&J'), bc ? bc.load : null, 'kg', bc ? fmtDate(bc.date) + ' · 30 j' : L('Aucune barre enregistrée (30 j)', 'No lift logged (30 d)'), { dot: COLORS.clean }),
      kpi(L('Taux de réussite', 'Success rate'), sr.rate != null ? fmtN(sr.rate * 100) : null, '%', sr.attempted ? L(`${sr.made}/${sr.attempted} rép. · mouvements de compét. · 30 j`, `${sr.made}/${sr.attempted} reps · comp lifts · 30 d`) : L('Pas encore de tentatives', 'No attempts yet'), { dot: COLORS.recovery }),
      kpi(L('Score technique', 'Technical score'), tech != null ? fmtN(tech, 1) : null, '/10', tech != null ? techLevel(tech).t : L('Aucune évaluation', 'No rating yet'), { dot: COLORS.jerk }),
      kpi(L('Volume hebdomadaire', 'Weekly volume'), curW && curW.realVol != null ? curW.realVol : null, L('rép.', 'reps'), curW ? L(`Programmé : ${curW.plannedVol} rép. (S${curW.n})`, `Planned: ${curW.plannedVol} reps (W${curW.n})`) : L('Hors macrocycle', 'Outside macrocycle'), { dot: COLORS.strength }),
      kpi(L('Intensité moyenne', 'Average intensity'), curW && curW.realInt ? fmtN(curW.realInt * 100) : null, '%', curW && curW.plannedInt ? L(`Programmée ≈ ${fmtN(curW.plannedInt)} % · mvts de compét.`, `Planned ≈ ${fmtN(curW.plannedInt)}% · comp lifts`) : '—', { dot: COLORS.snatch }),
      kpi(L('Charge interne', 'Internal load'), curW && curW.realLoad != null ? Math.round(curW.realLoad) : null, 'UA', curW ? L(`Planifiée ≈ ${fmtN(curW.plannedLoad)} UA · durée × sRPE`, `Planned ≈ ${fmtN(curW.plannedLoad)} AU · duration × sRPE`) : '—', { dot: COLORS.phys }),
      kpi('Readiness Score', rToday && rToday.score != null ? rToday.score : null, '/100', rToday ? L('Questionnaire du jour', 'Today\'s check-in') : `<a href="#/recovery">${L('Remplir le questionnaire', 'Fill the check-in')}</a>`, { dot: COLORS.recovery, spark: CH.spark(sparkR, COLORS.recovery) }),
      kpi(L('Adhérence au programme', 'Program adherence'), adh.rate != null ? fmtN(adh.rate * 100) : null, '%', adh.planned ? L(`${adh.done}/${adh.planned} séances échues réalisées`, `${adh.done}/${adh.planned} due sessions done`) : L('Aucune séance échue', 'No session due yet'), { dot: COLORS.comp }),
    ].join('');
    const ins = coachInsights();
    const snSeries = perSessionBest(logs, 'snatch'), cjSeries = perSessionBest(logs, 'cj');
    return `
    <section class="card hero" aria-label="Road to Qualification">
      <div class="hero-grid">
        <div>
          <div class="eyebrow">ROAD TO QUALIFICATION</div>
          <div class="row" style="align-items:flex-end;gap:18px;margin:12px 0 6px"><div class="hero-big">${goal ?? '—'}<span>kg</span></div><div style="padding-bottom:8px"><div style="font-weight:700">${L('Objectif de qualification', 'Qualification target')}</div><small>${L('Préparation', 'Preparation')} ${a.goals.prepMin ?? '—'}–${a.goals.prepMax ?? '—'} kg</small></div></div>
          <div class="row between" style="margin:14px 0 6px;font-size:13px"><span>${esc(progLabel)}</span><b class="num">${progVal ?? '—'} / ${goal ?? '—'} kg</b></div>
          <div class="progress" role="progressbar" aria-valuenow="${progVal ?? 0}" aria-valuemax="${goal || 1}"><i style="width:${progVal && goal ? clamp(progVal / goal * 100, 0, 100) : 0}%"></i></div>
          <div class="row mt">${today && sessionStatus(today) !== 'done' && today.type !== 'competition' ? `<button class="btn" data-act="start" data-id="${today.id}">${icon('play')}START SESSION</button>` : ''}<button class="btn" style="background:rgba(255,255,255,.16);color:#fff" data-act="go" data-r="road">${L('Voir la roadmap', 'View roadmap')}</button>${m ? `<button class="btn" style="background:rgba(255,255,255,.16);color:#fff" data-act="startDate">${icon('calendar')}${L('Date de début', 'Start date')}</button>` : ''}</div>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><small>${L('Jours restants', 'Days left')}</small><b>${daysLeft != null ? (daysLeft >= 0 ? daysLeft : '—') : '—'}</b><small>${comp ? fmtDate(comp.date, { day: 'numeric', month: 'long', year: 'numeric' }) : L('Aucune compétition', 'No competition')}</small></div>
          <div class="hero-stat"><small>${L('Phase actuelle', 'Current phase')}</small><b style="font-size:17px">${week ? esc(week.phase) : cw && cw.before ? L('À venir', 'Upcoming') : '—'}</b><small>${meso ? esc(meso.name) : cw && cw.before ? L(`Début le ${fmtDate(m.start)}`, `Starts ${fmtDate(m.start)}`) : ''}</small></div>
          <div class="hero-stat"><small>${L('Semaine', 'Week')}</small><b>${week ? `S${cw.n}<span style="font-size:14px;opacity:.7"> / ${m.weeks.length}</span>` : cw && cw.before ? 'S0' : '—'}</b><small>${week ? `${week.imin}–${week.imax} %` : ''}</small></div>
          <div class="hero-stat"><small>${L('Prochaine séance', 'Next session')}</small><b style="font-size:15px;line-height:1.25">${nextS ? esc(nextS.title) : '—'}</b><small>${nextS ? fmtDate(nextS.date, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}</small></div>
          <div class="hero-stat" style="grid-column:1/-1"><small>${L('Prochaine compétition', 'Next competition')}</small><b style="font-size:15px">${comp ? esc(comp.name) : '—'}</b><small>${comp ? `${L('Minima', 'Standard')} ${comp.minima ?? '—'} kg · ${L('date modifiable dans Competition Center', 'date editable in Competition Center')}` : ''}</small></div>
        </div>
      </div>
    </section>
    <div class="section-h"><h2>${L('Indicateurs clés', 'Key indicators')}</h2><span class="legend-key">${legendKeys(['snatch', 'clean', 'jerk', 'strength', 'phys', 'recovery', 'comp', 'alert'])}</span></div>
    <div class="grid g4">${k}</div>
    <div class="grid g3 mt">
      <div class="card span2"><div class="card-h"><h3>${icon('play')} ${today ? 'Today\'s Training' : L('Prochaine séance', 'Next session')}</h3>${(today || nextS) ? statusChip(today || nextS) : ''}</div>${todayBlock(today || nextS, rd.find(r => r.date === t))}</div>
      <div class="card"><div class="card-h"><h3>${icon('sparkle')} Coach Insights</h3><span class="meta">${L('Règles explicites', 'Explicit rules')}</span></div>
        ${ins.length ? ins.map(i => `<div class="insight"><div class="ic" style="background:${{ mint: '#E2F8F2', amber: '#FEF3E4', coral: '#FDECEE' }[i.c]};color:${{ mint: '#00876C', amber: '#B56A10', coral: '#C23A4B' }[i.c]}">${icon(i.ic)}</div><div><b>${esc(i.t)}</b><p>${esc(i.d)}</p></div></div>`).join('') : emptyState(L('Pas encore assez de données', 'Not enough data yet'), L('Les recommandations apparaissent uniquement lorsque les séances, scores techniques et questionnaires fournissent un échantillon suffisant.', 'Recommendations only appear once logged sessions, technical scores and check-ins provide enough data.'), 'sparkle')}
      </div>
    </div>
    <div class="section-h"><h2>${L('Tendances', 'Trends')}</h2><span class="meta">${L('Données réelles · programmées (pointillés)', 'Real data · planned (dashed)')}</span></div>
    <div class="grid g2">
      <div class="card"><div class="card-h"><h3>${L('Évolution de l\'arraché', 'Snatch progression')}</h3><span class="chip blue">${L('Meilleure barre / séance', 'Best lift / session')}</span></div>${snSeries.length ? CH.line({ labels: snSeries.map(x => fmtDate(x.date)), series: [{ name: 'Snatch', color: COLORS.snatch, values: snSeries.map(x => x.v), unit: ' kg' }], refLines: [{ y: a.prs.snatch, label: 'PR ' + a.prs.snatch, color: COLORS.jerk }] }) : NO_DATA()}</div>
      <div class="card"><div class="card-h"><h3>${L('Évolution de l\'épaulé-jeté', 'Clean & jerk progression')}</h3><span class="chip teal">${L('Meilleure barre / séance', 'Best lift / session')}</span></div>${cjSeries.length ? CH.line({ labels: cjSeries.map(x => fmtDate(x.date)), series: [{ name: 'Clean & Jerk', color: COLORS.clean, values: cjSeries.map(x => x.v), unit: ' kg' }], refLines: [{ y: a.prs.cj, label: 'PR ' + a.prs.cj, color: COLORS.jerk }] }) : NO_DATA()}</div>
      <div class="card"><div class="card-h"><h3>${L('Évolution des totaux', 'Totals')}</h3></div>${totalsChart(a, ws)}</div>
      <div class="card"><div class="card-h"><h3>${L('Volume et intensité hebdomadaires', 'Weekly volume & intensity')}</h3></div>${CH.bar({ labels: ws.map(w => 'S' + w.n), series: [{ name: L('Volume programmé', 'Planned volume'), color: '#C9D6F5', values: ws.map(w => w.plannedVol), unit: L(' rép.', ' reps') }, { name: L('Volume réalisé', 'Realized volume'), color: COLORS.snatch, values: ws.map(w => w.realVol) }] })}${CH.line({ height: 150, labels: ws.map(w => 'S' + w.n), yFmt: v => fmtN(v) + '%', series: [{ name: L('Intensité programmée', 'Planned intensity'), color: '#8A97AD', dashed: true, values: ws.map(w => w.plannedInt), smooth: false }, { name: L('Intensité réalisée', 'Realized intensity'), color: COLORS.jerk, values: ws.map(w => w.realInt ? w.realInt * 100 : null) }] })}</div>
      <div class="card"><div class="card-h"><h3>${L('Charge planifiée vs réalisée', 'Planned vs realized load')}</h3><span class="meta">UA = min × sRPE</span></div>${CH.bar({ labels: ws.map(w => 'S' + w.n), series: [{ name: L('Planifiée', 'Planned'), color: '#C9D6F5', values: ws.map(w => Math.round(w.plannedLoad)) }, { name: L('Réalisée', 'Realized'), color: COLORS.phys, values: ws.map(w => w.realLoad != null ? Math.round(w.realLoad) : null) }] })}</div>
      <div class="card"><div class="card-h"><h3>${L('Score technique', 'Technical score')}</h3></div>${techChart(a.id)}</div>
      <div class="card"><div class="card-h"><h3>${L('Distribution des zones d\'intensité', 'Intensity zone distribution')}</h3><span class="meta">${L('Mvts de compétition & variantes', 'Comp lifts & variations')}</span></div>${zonesChart(allSets(logs, { cats: COMP_CATS }))}</div>
      <div class="card"><div class="card-h"><h3>${L('Poids de corps', 'Bodyweight')}</h3></div>${bwChart(a)}</div>
      <div class="card span-all"><div class="card-h"><h3>${L('Évolution de la récupération', 'Recovery trend')}</h3><a class="btn sm ghost" href="#/recovery">${L('Questionnaire', 'Check-in')}</a></div>${readinessChart(a.id)}</div>
    </div>`;
  },
  mount(el) { UI.animateCounts(el); },
  actions: { start: b => UI.go('log', { session: b.dataset.id }), go: b => UI.go(b.dataset.r), startDate: () => BP.macroDatesEditor({ focus: 'start' }) },
};
function legendKeys(keys) { const lb = COLOR_LABEL(); return keys.map(k => `<span><i class="dot" style="background:${COLORS[k]}"></i>${esc(lb[k])}</span>`).join(''); }
function perSessionBest(logs, lift) { return logs.map(l => { const v = allSets([l], { lift }).filter(x => SUCCESS(x.st.status) && x.st.load).map(x => x.st.load); return v.length ? { date: l.date, v: Math.max(...v) } : null; }).filter(Boolean); }
function totalsChart(a, ws) {
  const rows = ws.map(w => { const s = bestLift(w.logs, 'snatch'), c = bestLift(w.logs, 'cj'); return s && c ? s.load + c.load : null; });
  const comps = compFor(a.id).filter(c => c.result && c.result.total != null);
  if (!rows.some(x => x) && !comps.length) return emptyState(L('Aucun total réel pour l\'instant', 'No real total yet'), L('Le total d\'entraînement (meilleur arraché + meilleur épaulé-jeté de la semaine) et les totaux de compétition s\'afficheront ici.', 'Weekly training total (best snatch + best C&J) and competition totals will appear here.'));
  return CH.line({ labels: ws.map(w => 'S' + w.n), series: [{ name: L('Total d\'entraînement (meilleures barres de la semaine)', 'Training total (best lifts of the week)'), color: COLORS.comp, values: rows, unit: ' kg' }], refLines: [{ y: a.goals.qualification, label: L('Minima ', 'Standard ') + a.goals.qualification, color: COLORS.alert }] });
}
function techChart(aid) {
  const s = techOf('snatch', aid), j = techOf('jerk', aid); if (!s.length && !j.length) return emptyState(L('Aucune évaluation technique', 'No technical rating yet'), L('Notez les tentatives dans Technical Analysis ou pendant la séance (grille 0–2 par critère).', 'Rate lifts in Technical Analysis or during the session (0–2 per criterion grid).'), 'scan');
  const dates = [...new Set([...s, ...j].map(x => x.date))].sort();
  const per = (arr, d) => { const v = arr.filter(x => x.date === d).map(techTotal); return v.length ? avg(v) : null; };
  return CH.line({ labels: dates.map(d => fmtDate(d)), yMin: 0, yMax: 10, series: [{ name: 'Snatch Score', color: COLORS.snatch, values: dates.map(d => per(s, d)) }, { name: 'Jerk Score', color: COLORS.jerk, values: dates.map(d => per(j, d)) }], smooth: false });
}
function zonesChart(sets) { const z = zoneDistribution(sets); if (!z.some(x => x.attempted)) return NO_DATA(); return CH.bar({ labels: z.map(x => x.label), series: [{ name: L('Tentatives', 'Attempts'), color: '#C9D6F5', values: z.map(x => x.attempted) }, { name: L('Réussites', 'Made'), color: COLORS.recovery, values: z.map(x => x.made) }] }) + `<div class="legend">${z.filter(x => x.attempted).map(x => `<span>${esc(x.label)} : <b>${fmtPct(x.rate)}</b></span>`).join('')}</div>`; }
function bwChart(a) { const r = readinessOf(a.id).filter(x => x.bw); if (r.length < 1) return emptyState(L('Aucun poids de corps saisi', 'No bodyweight logged'), L('Renseignez le poids de corps dans le questionnaire quotidien.', 'Enter bodyweight in the daily check-in.'), 'heart'); const cat = num(String(a.category || '').replace(/[^\d.,]/g, '')); return CH.line({ labels: r.map(x => fmtDate(x.date)), series: [{ name: L('Poids de corps', 'Bodyweight'), color: COLORS.strength, values: r.map(x => x.bw), unit: ' kg' }], refLines: cat ? [{ y: cat, label: L('Limite ', 'Limit ') + cat + ' kg', color: COLORS.alert }] : [], smooth: false }); }
function readinessChart(aid) { const r = readinessOf(aid).slice(-42); if (!r.length) return emptyState(L('Aucun questionnaire', 'No check-in yet'), L('Le Readiness Score indicatif apparaît après le premier questionnaire quotidien (moins de 30 secondes).', 'The indicative Readiness Score appears after the first daily check-in (under 30 seconds).'), 'heart'); const sc = r.map(x => readinessScore(x).score); const ma7 = sc.map((_, i) => avg(sc.slice(Math.max(0, i - 6), i + 1))); return CH.line({ labels: r.map(x => fmtDate(x.date)), yMin: 0, yMax: 100, series: [{ name: 'Readiness', color: COLORS.recovery, values: sc }, { name: L('Moyenne 7 j', '7-day average'), color: COLORS.strength, values: ma7, dashed: true, noDots: true }] }); }
function todayBlock(s, r) {
  if (!s) return emptyState(L('Aucune séance planifiée', 'No session planned'), L('Créez des séances dans le Training Planner.', 'Create sessions in the Training Planner.'), 'calendar');
  const rs = readinessScore(r);
  return `<div class="row between" style="align-items:flex-start"><div><div class="row" style="gap:8px"><span class="dot" style="background:${sesColor(s)};width:10px;height:10px"></span><h2 style="font-size:20px">${esc(s.title)}</h2></div>
    <p class="muted" style="margin:6px 0 0">${esc(s.objective || '')}</p></div>
    <div class="row">${s.date !== todayISO() ? `<span class="chip">${fmtDateLong(s.date)}</span>` : ''}<span class="chip">${icon('clock')} ${s.durMin}–${s.durMax} min</span>${s.week ? `<span class="chip blue">S${s.week}</span>` : ''}<span class="chip">${L('Récupération déclarée', 'Declared recovery')} : ${rs && rs.score != null ? rs.score + '/100' : '—'}</span></div></div>
    ${s.cues && s.cues.length ? `<div class="note mt-s"><b>${L('Consigne prioritaire', 'Key cue')} :</b> ${esc(s.cues[0])}</div>` : ''}
    <div class="mt-s">${itemsTable(s, { compact: true })}</div>
    <div class="row mt">${s.type !== 'competition' && sessionStatus(s) !== 'done' ? `<button class="btn primary lg" data-act="start" data-id="${s.id}">${icon('play')}START SESSION</button>` : ''}${s.type !== 'competition' && sessionStatus(s) !== 'done' && s.items.length ? `<button class="btn" data-act-s="loads" data-id="${s.id}">${icon('edit')}${L('Charges du jour', 'Today\'s loads')}</button>` : ''}<a class="btn" href="#/planner?view=day&date=${s.date}">${L('Détail de la séance', 'Session details')}</a></div>`;
}

/* ---------------- Road to Qualification ---------------- */
BP.views.road = {
  title: 'Road to Qualification',
  render() {
    const a = ath(), comp = nextComp(), logs = logsOf(), goal = a.goals.qualification || 145;
    const ms = BP.S.milestones[a.id] || [];
    const lastComp = (a.competitions.filter(c => c.total).slice(-1)[0] || {}).total ?? null;
    const bs = bestLift(logs, 'snatch'), bc = bestLift(logs, 'cj');
    const sim = BP.views.road._sim || (BP.views.road._sim = { sn: 65, cj: 80 });
    return `
    <div class="grid g3">
      <div class="card hero span2"><div class="eyebrow">ROAD TO ${goal} KG</div>
        <div class="grid g3 mt" style="position:relative;z-index:1">
          <div><small>${L('Objectif', 'Target')}</small><div class="hero-big" style="font-size:48px">${goal}<span>kg</span></div></div>
          <div><small>${L('Dernier total', 'Last total')}</small><div class="hero-big" style="font-size:48px">${lastComp ?? '—'}<span>kg</span></div></div>
          <div><small>${L('Écart', 'Gap')}</small><div class="hero-big" style="font-size:48px">${lastComp != null ? (goal - lastComp > 0 ? '−' : '+') + Math.abs(goal - lastComp) : '—'}<span>kg</span></div></div>
        </div>
        <div class="row mt" style="position:relative;z-index:1"><span class="chip" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.25)">${comp ? L(`J-${Math.max(0, diffDays(todayISO(), comp.date))} · ${fmtDate(comp.date, { day: 'numeric', month: 'long' })}`, `D-${Math.max(0, diffDays(todayISO(), comp.date))} · ${fmtDate(comp.date, { day: 'numeric', month: 'long' })}`) : L('Aucune compétition', 'No competition')}</span>
        <span class="chip" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.25)">${L('Scénario cible', 'Target scenario')} 65 + 80 kg</span>
        <span class="chip" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.25)">PR ${a.prs.snatch ?? '—'} + ${a.prs.cj ?? '—'} = ${(a.prs.snatch || 0) + (a.prs.cj || 0)} kg ${L('(cumul non officiel)', '(unofficial sum)')}</span></div>
      </div>
      <div class="card"><h3>${L('Meilleures performances', 'Best performances')}</h3><dl class="kv mt-s">
        <dt>PR Snatch</dt><dd>${a.prs.snatch ?? '—'} kg</dd><dt>PR Clean & Jerk</dt><dd>${a.prs.cj ?? '—'} kg</dd>
        <dt>${L('Meilleur arraché (log)', 'Best snatch (log)')}</dt><dd>${bs ? bs.load + ' kg' : '—'}</dd><dt>${L('Meilleur EJ (log)', 'Best C&J (log)')}</dt><dd>${bc ? bc.load + ' kg' : '—'}</dd>
        <dt>${L('Meilleur total compét.', 'Best comp total')}</dt><dd>${Math.max(0, ...a.competitions.map(c => c.total || 0)) || '—'} kg</dd></dl>
        <p class="meta mt-s">${L('Le cumul des PR n\'est pas un total officiellement validé. Le meilleur total (149 kg) a été réalisé dans une autre catégorie.', 'The PR sum is not an officially validated total. The best total (149 kg) was achieved in another category.')}</p></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><div class="card-h"><h3>${icon('flag')} ${L('Roadmap & jalons', 'Roadmap & milestones')}</h3>${isCoach() ? `<button class="btn sm" data-act="addMs">${icon('plus')}${L('Jalon', 'Milestone')}</button>` : ''}</div>
        ${ms.length ? ms.map((m, i) => { const au = milestoneAuto(m, logs); const st = m.status; return `<div class="milestone"><div class="ms-ic ${st === 'done' ? 'done' : st === 'progress' ? 'prog' : st === 'missed' ? 'miss' : ''}">${st === 'done' ? icon('check') : i + 1}</div><div>
          <div class="row between"><div><b>${esc(m.title)}</b> <small class="meta">· ${fmtDate(m.date, { day: 'numeric', month: 'long' })}</small></div>${msStatusChip(st)}</div>
          <ul style="margin:6px 0;padding-left:18px;font-size:13.5px">${m.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <div class="meta"><b>${L('Validation', 'Validation')} :</b> ${esc(m.criteria)}</div>
          ${au ? `<div class="note mt-s" style="padding:8px 10px">${au}</div>` : ''}
          ${m.note ? `<div class="meta mt-s">${esc(m.note)}</div>` : ''}
          ${isCoach() ? `<div class="row mt-s"><button class="btn sm" data-act="msEdit" data-i="${i}">${icon('edit')}${L('Statut / modifier', 'Status / edit')}</button></div>` : ''}</div></div>`; }).join('') : emptyState(L('Aucun jalon', 'No milestone'), L('Ajoutez des objectifs intermédiaires.', 'Add intermediate goals.'), 'flag')}
      </div>
      <div class="card"><div class="card-h"><h3>${icon('target')} Qualification Simulator</h3><span class="meta">${L('Aucune probabilité artificielle', 'No artificial probability')}</span></div>
        <div id="simOut"></div>
        <label class="f mt">${L('Arraché', 'Snatch')} <input type="range" min="50" max="80" step="1" value="${sim.sn}" id="simSn" aria-label="${L('Arraché', 'Snatch')}"></label>
        <label class="f mt-s">${L('Épaulé-jeté', 'Clean & jerk')} <input type="range" min="60" max="100" step="1" value="${sim.cj}" id="simCj" aria-label="${L('Épaulé-jeté', 'Clean & jerk')}"></label>
        <div class="tbl-wrap mt"><table class="tbl"><thead><tr><th class="n">${L('Arraché', 'Snatch')}</th><th class="n">EJ</th><th class="n">Total</th><th class="n">% PR Sn</th><th class="n">% PR EJ</th><th></th></tr></thead><tbody>
        ${[[63, 82], [64, 81], [65, 80], [66, 79], [67, 78], [68, 77]].map(([s, c]) => `<tr ${s === 65 ? 'style="background:#F1F5FF"' : ''}><td class="n load">${s}</td><td class="n load">${c}</td><td class="n"><b>${s + c}</b></td><td class="n">${a.prs.snatch ? fmtN(s / a.prs.snatch * 100) + ' %' : '—'}</td><td class="n">${a.prs.cj ? fmtN(c / a.prs.cj * 100) + ' %' : '—'}</td><td><button class="btn sm ${s === 65 ? 'primary' : ''}" data-act="simSet" data-s="${s}" data-c="${c}">${s === 65 ? L('Cible', 'Target') : L('Tester', 'Try')}</button></td></tr>`).join('')}
        </tbody></table></div></div>
    </div>`;
  },
  mount(el) { const upd = () => { const s = +$('#simSn').value, c = +$('#simCj').value; BP.views.road._sim = { sn: s, cj: c }; $('#simOut').innerHTML = simulatorOut(s, c); }; $('#simSn').oninput = upd; $('#simCj').oninput = upd; upd(); UI.animateCounts(el); },
  actions: {
    simSet: b => { $('#simSn').value = b.dataset.s; $('#simCj').value = b.dataset.c; $('#simSn').dispatchEvent(new Event('input')); },
    msEdit: b => milestoneEditor(+b.dataset.i), addMs: () => milestoneEditor(-1),
  },
};
function msStatusChip(st) { return { done: `<span class="chip mint">${L('Validé', 'Validated')}</span>`, progress: `<span class="chip blue">${L('En cours', 'In progress')}</span>`, missed: `<span class="chip coral">${L('Non atteint', 'Not reached')}</span>`, pending: `<span class="chip">${L('À venir', 'Upcoming')}</span>` }[st] || ''; }
function milestoneAuto(m, logs) {
  if (!m.auto) return '';
  const parts = [];
  if (m.auto.snatch) { const ok = allSets(logs, { lift: 'snatch' }).filter(x => x.st.status === 'clean' && x.st.load >= m.auto.snatch); parts.push(ok.length ? `${icon('check')} ${L('Arraché propre', 'Clean snatch')} ≥ ${m.auto.snatch} kg : ${Math.max(...ok.map(x => x.st.load))} kg (${fmtDate(ok[ok.length - 1].date)})` : `${L('Arraché propre', 'Clean snatch')} ≥ ${m.auto.snatch} kg : ${L('pas encore enregistré', 'not logged yet')}`); }
  if (m.auto.cj) { const ok = allSets(logs, { lift: 'cj' }).filter(x => x.st.status === 'clean' && x.st.load >= m.auto.cj); parts.push(ok.length ? `${icon('check')} ${L('EJ propre', 'Clean C&J')} ≥ ${m.auto.cj} kg : ${Math.max(...ok.map(x => x.st.load))} kg` : `${L('EJ propre', 'Clean C&J')} ≥ ${m.auto.cj} kg : ${L('pas encore enregistré', 'not logged yet')}`); }
  if (m.auto.total) { const c = compFor().filter(x => x.result && x.result.total != null).slice(-1)[0]; parts.push(c ? `${L('Total officiel', 'Official total')} : ${c.result.total} kg ${c.result.total >= m.auto.total ? '✓' : ''}` : L('Total officiel : en attente de la compétition', 'Official total: awaiting competition')); }
  return `<span class="meta">${L('Données enregistrées', 'Logged data')} — </span>` + parts.join(' · ');
}
function simulatorOut(s, c) {
  const a = ath(), goal = a.goals.qualification || 145, tot = s + c, gap = tot - goal, logs = logsOf();
  const reg = (lift, load) => { const sets = allSets(logs, { lift }).filter(x => x.st.load && Math.abs(x.st.load - load) <= 1); const r = successRate(sets); return r.attempted ? `${r.made}/${r.attempted} (${fmtPct(r.rate)})` : L('aucune donnée', 'no data'); };
  return `<div class="grid g3" style="gap:10px"><div class="card flat tight"><small class="meta">${L('Total projeté', 'Projected total')}</small><div class="kpi-v">${tot}<small>kg</small></div></div>
    <div class="card flat tight"><small class="meta">${L('Écart au minima', 'Gap to standard')}</small><div class="kpi-v" style="color:${gap >= 0 ? 'var(--mint)' : 'var(--coral)'}">${gap >= 0 ? '+' : '−'}${Math.abs(gap)}<small>kg</small></div></div>
    <div class="card flat tight"><small class="meta">${L('Statut', 'Status')}</small><div style="margin-top:8px">${gap >= 0 ? `<span class="chip mint">${icon('check')}${L('Minima atteint', 'Standard met')}</span>` : `<span class="chip coral">${L('Sous le minima', 'Below standard')}</span>`}</div></div></div>
    <dl class="kv mt-s" style="font-size:13px"><dt>${L('Arraché', 'Snatch')} ${s} kg</dt><dd>${a.prs.snatch ? fmtN(s / a.prs.snatch * 100) + ' % PR' : '—'} · ${L('régularité', 'consistency')} ±1 kg : ${reg('snatch', s)}</dd>
    <dt>EJ ${c} kg</dt><dd>${a.prs.cj ? fmtN(c / a.prs.cj * 100) + ' % PR' : '—'} · ${L('régularité', 'consistency')} ±1 kg : ${reg('cj', c)}</dd></dl>`;
}
function milestoneEditor(i) {
  const a = ath(); const list = BP.S.milestones[a.id] = BP.S.milestones[a.id] || []; const m = i >= 0 ? list[i] : { id: uid('ms'), date: todayISO(), title: '', items: [], criteria: '', auto: null, status: 'pending', note: '' };
  UI.modal({ title: i >= 0 ? m.title : L('Nouveau jalon', 'New milestone'), body: `<div class="form-grid">${fld(L('Titre', 'Title'), 'title', m.title)}${fld('Date', 'date', m.date, 'date')}${sel(L('Statut', 'Status'), 'status', m.status, [['pending', L('À venir', 'Upcoming')], ['progress', L('En cours', 'In progress')], ['done', L('Validé', 'Validated')], ['missed', L('Non atteint', 'Not reached')]])}</div>
    <div class="stack mt-s">${fld(L('Objectifs (un par ligne)', 'Goals (one per line)'), 'items', m.items.join('\n'), 'textarea')}${fld(L('Critères de validation', 'Validation criteria'), 'criteria', m.criteria, 'textarea')}${fld(L('Note du coach', 'Coach note'), 'note', m.note, 'textarea')}</div>`,
    foot: `${i >= 0 ? `<button class="btn danger" data-act="del">${icon('trash')}</button>` : ''}<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Enregistrer', 'Save')}</button>`,
    actions: { ok: (b, e, api) => { const f = readForm(api.el); Object.assign(m, { title: f.title, date: f.date, status: f.status, items: f.items.split('\n').map(x => x.trim()).filter(Boolean), criteria: f.criteria, note: f.note }); if (i < 0) list.push(m); list.sort((x, y) => x.date.localeCompare(y.date)); commit(L('Jalon mis à jour : ', 'Milestone updated: ') + m.title); api.close(); UI.refresh(); toast(L('Jalon enregistré', 'Milestone saved')); },
      del: async (b, e, api) => { if (await UI.confirm(L('Supprimer ce jalon ?', 'Delete this milestone?'), { danger: true, ok: L('Supprimer', 'Delete') })) { list.splice(i, 1); commit(L('Jalon supprimé', 'Milestone deleted')); api.close(); UI.refresh(); } } } });
}
Object.assign(BP, { itemsTable, statusChip, colorOf, perSessionBest, techChart, zonesChart, bwChart, readinessChart, legendKeys, fmtRest });
