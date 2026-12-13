/* ================================================================
   BARPATH — Training Planner, Session editor, Periodization Studio
   ================================================================ */
const PLAN_VIEWS = () => [['season', L('Saison', 'Season')], ['macro', 'Macrocycle'], ['month', L('Mois', 'Month')], ['week', L('Semaine', 'Week')], ['day', L('Jour', 'Day')]];
const sesOn = d => sessionsOf().filter(s => s.date === d);
function isRestDay(d) { const m = macroOf(); return m && d >= m.start && d <= m.compDate && !sesOn(d).length; }
function evChip(s, drag) { const st = sessionStatus(s); return `<div class="ev ${st === 'done' ? 'done' : ''}" style="background:${sesColor(s)}" data-act="openSes" data-id="${s.id}" ${drag ? `draggable="true" data-drag="${s.id}"` : ''} title="${esc(s.title)}">${s.type === 'competition' ? '★ ' : ''}${esc(s.title)}</div>`; }

BP.views.planner = {
  title: 'Training Planner',
  render(p) {
    const v = p.view || BP.views.planner._v || 'week'; BP.views.planner._v = v;
    const m = macroOf(); const d = p.date || BP.views.planner._d || (m && todayISO() < m.start ? m.start : todayISO()); BP.views.planner._d = d;
    const head = `<div class="row between mb"><div class="seg" role="tablist">${PLAN_VIEWS().map(([k, l]) => `<button role="tab" aria-selected="${k === v}" class="${k === v ? 'on' : ''}" data-act="view" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="row">${v !== 'season' && v !== 'macro' ? `<button class="btn icon sm" data-act="nav" data-dir="-1" aria-label="${L('Précédent', 'Previous')}">${icon('left')}</button><button class="btn sm" data-act="today">${L('Aujourd\'hui', 'Today')}</button><button class="btn icon sm" data-act="nav" data-dir="1" aria-label="${L('Suivant', 'Next')}">${icon('right')}</button>` : ''}
      ${macroOf() ? `<button class="btn sm" data-act="startDate">${icon('calendar')}${L('Date de début', 'Start date')}</button>` : ''}${isCoach() ? `<button class="btn sm" data-act="tpl">${icon('copy')}Templates</button><button class="btn sm primary" data-act="newSes">${icon('plus')}${L('Séance', 'Session')}</button>` : ''}</div></div>`;
    return head + `<div id="planBody">${this['r_' + v](d, m)}</div>`;
  },
  r_season(d, m) {
    if (!m) return emptyState(L('Aucun macrocycle', 'No macrocycle'), '');
    const s0 = parseISO(m.start); const y = s0.getMonth() >= 8 ? s0.getFullYear() : s0.getFullYear() - 1; const months = Array.from({ length: 12 }, (_, i) => new Date(y, 8 + i, 1));
    const comps = compFor();
    return `<div class="card"><div class="card-h"><h3>${L('Saison', 'Season')} ${y}–${y + 1}</h3><span class="meta">${esc(m.name)}</span></div>
      <div class="tbl-wrap"><div style="display:grid;grid-template-columns:repeat(12,minmax(72px,1fr));gap:6px;min-width:860px">${months.map(mo => { const mS = toISO(mo), mE = toISO(new Date(mo.getFullYear(), mo.getMonth() + 1, 0)); const ses = sessionsOf().filter(s => s.date >= mS && s.date <= mE); const inMacro = m.start <= mE && m.compDate >= mS; const cps = comps.filter(c => c.date >= mS && c.date <= mE);
        const wk = m.weeks.filter(w => { const wd = weekDates(w.n, m); return wd.start <= mE && wd.end >= mS; });
        return `<button class="cal-d" style="min-height:170px;cursor:pointer;text-align:left;font:inherit;color:inherit" data-act="goMonth" data-d="${mS}"><span class="dn">${mo.toLocaleDateString(BP.lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'short' })}</span>
          ${wk.map(w => `<span style="height:6px;border-radius:4px;background:${w.color}" title="S${w.n} ${esc(w.phase)}"></span>`).join('')}
          ${inMacro ? `<small class="meta">${ses.length} ${L('séances', 'sessions')}</small>` : ''}${cps.map(c => `<span class="chip blue" style="font-size:10.5px">★ ${esc(c.name.slice(0, 16))}</span>`).join('')}</button>`; }).join('')}</div></div>
      <div class="legend-key mt">${m.weeks.filter((w, i, arr) => arr.findIndex(x => x.phase === w.phase) === i).map(w => `<span><i class="dot" style="background:${w.color}"></i>${esc(w.phase)}</span>`).join('')}</div></div>`;
  },
  r_macro(d, m) {
    if (!m) return emptyState(L('Aucun macrocycle', 'No macrocycle'), '');
    const cw = currentWeek(m);
    return `<div class="card"><div class="card-h"><h3>${esc(m.name)}</h3><span class="meta">${fmtDate(m.start)} → ${fmtDate(m.compDate)}</span></div>
      <div class="tbl-wrap"><table class="tbl" style="min-width:820px"><thead><tr><th>${L('Semaine', 'Week')}</th>${[0, 1, 2, 3, 4, 5, 6].map(i => `<th>${dayShort(i)}</th>`).join('')}</tr></thead><tbody>
      ${m.weeks.map(w => { const wd = weekDates(w.n, m); return `<tr ${cw && cw.n === w.n ? 'style="background:#F1F5FF"' : ''}><td style="min-width:150px"><button class="btn sm ghost" style="padding:0" data-act="goWeek" data-d="${wd.start}"><b>S${w.n}</b></button> <span class="chip" style="background:${w.color};color:#fff;border:0">${esc(w.phase)}</span><small class="meta" style="display:block">${w.imin}–${w.imax} % · ${fmtDate(wd.start)}</small></td>
        ${[0, 1, 2, 3, 4, 5, 6].map(i => { const dd = addDays(wd.start, i); const ss = sesOn(dd); return `<td style="vertical-align:top;min-width:96px">${ss.length ? ss.map(s => evChip(s)).join('') : `<span class="meta">${L('Repos', 'Rest')}</span>`}</td>`; }).join('')}</tr>`; }).join('')}
      </tbody></table></div></div>`;
  },
  r_month(d, m) {
    const dt = parseISO(d); const y = dt.getFullYear(), mo = dt.getMonth(); const first = toISO(new Date(y, mo, 1)); const start = mondayOf(first); const t = todayISO(); const ms = BP.S.milestones[ath().id] || []; const comps = compFor();
    let cells = ''; for (let i = 0; i < 42; i++) { const dd = addDays(start, i); const inM = parseISO(dd).getMonth() === mo; if (i >= 35 && !inM) break;
      const ss = sesOn(dd); const wn = m ? weekOfDate(dd, m) : null; const phaseStart = wn && dow(dd) === 0 && (wn === 1 || m.weeks[wn - 2].phase !== m.weeks[wn - 1].phase);
      cells += `<div class="cal-d ${inM ? '' : 'out'} ${dd === t ? 'today' : ''}" data-drop="${dd}"><div class="dn"><span>${parseISO(dd).getDate()}</span>${wn && dow(dd) === 0 ? `<span class="chip" style="font-size:9.5px;padding:1px 6px">S${wn}</span>` : ''}</div>
        ${phaseStart ? `<span style="font-size:10px;font-weight:700;color:${m.weeks[wn - 1].color}">▸ ${esc(m.weeks[wn - 1].phase)}</span>` : ''}
        ${ss.map(s => evChip(s, isCoach())).join('')}${!ss.length && isRestDay(dd) ? `<div class="ev rest">${L('Repos', 'Rest')}</div>` : ''}
        ${ms.filter(x => x.date === dd).map(x => `<span class="chip violet" style="font-size:10px;padding:1px 6px">⚑ ${esc(x.title)}</span>`).join('')}
        ${comps.filter(c => c.date === dd).map(c => `<span class="chip blue" style="font-size:10px;padding:1px 6px">★ ${esc(c.name)}</span>`).join('')}</div>`; }
    return `<div class="card"><div class="card-h"><h3 style="text-transform:capitalize">${monthName(y, mo)}</h3><div class="legend-key hide-m">${legendKeys(['snatch', 'jerk', 'phys', 'comp', 'recovery'])}</div></div>
      <div class="cal">${[0, 1, 2, 3, 4, 5, 6].map(i => `<div class="cal-h">${dayShort(i)}</div>`).join('')}${cells}</div>
      ${isCoach() ? `<p class="meta mt-s hide-m">${L('Glisser-déposer une séance pour la déplacer.', 'Drag and drop a session to move it.')}</p>` : ''}</div>`;
  },
  r_week(d, m) {
    const ws = mondayOf(d); const wn = m ? weekOfDate(ws, m) : null; const w = wn ? m.weeks[wn - 1] : null; const ses = sessionsOf().filter(s => s.date >= ws && s.date <= addDays(ws, 6));
    const vol = sum(ses.map(plannedVolume)); const dist = {}; ses.forEach(s => s.items.forEach(i => { const c = getEx(i.exId).color; dist[c] = (dist[c] || 0) + i.sets; }));
    const tot = sum(Object.values(dist)); const meso = wn ? mesoOfWeek(wn, m) : null;
    const prios = [...new Set(ses.filter(s => s.type === 'tech').flatMap(s => s.cues.slice(0, 2)))];
    return `<div class="grid g3 mb">
      <div class="card span2"><div class="row between"><div><h4>${wn ? `S${wn} · ${esc(w.phase)}` : L('Hors macrocycle', 'Outside macrocycle')}</h4><h2 style="margin-top:4px">${fmtDate(ws, { day: 'numeric', month: 'long' })} – ${fmtDate(addDays(ws, 6), { day: 'numeric', month: 'long', year: 'numeric' })}</h2></div>
        ${isCoach() && wn ? `<div class="row"><button class="btn sm" data-act="dupWeek" data-w="${wn}">${icon('copy')}${L('Dupliquer la semaine', 'Duplicate week')}</button><button class="btn sm" data-act="replaceEx" data-w="${wn}">${icon('refresh')}${L('Remplacer un exercice', 'Replace exercise')}</button></div>` : ''}</div>
        ${w ? `<p class="mt-s" style="margin-bottom:0"><b>${L('Objectif', 'Goal')} :</b> ${esc(w.goal)}${meso ? ` · <span class="muted">${esc(meso.name)}</span>` : ''}</p>` : ''}
        <div class="row mt-s"><span class="chip blue">${L('Intensité cible', 'Target intensity')} ${w ? `${w.imin}–${w.imax} %` : '—'}</span><span class="chip">${L('Volume planifié', 'Planned volume')} ${vol} ${L('rép.', 'reps')}</span><span class="chip">${ses.filter(s => s.type !== 'competition').length} ${L('séances', 'sessions')} · ${sum(ses.map(s => s.durMin || 0))}–${sum(ses.map(s => s.durMax || 0))} min</span></div>
        ${prios.length ? `<div class="note mt-s"><b>${L('Priorités techniques', 'Technical priorities')} :</b> ${prios.map(esc).join(' · ')}</div>` : ''}
        ${w ? `<label class="f mt-s">${L('Notes du coach (semaine)', 'Coach notes (week)')}<textarea class="input" id="wkNotes" ${isCoach() ? '' : 'readonly'} style="min-height:60px">${esc(w.notes || '')}</textarea></label>` : ''}</div>
      <div class="card"><h3>${L('Répartition des sollicitations', 'Load distribution')}</h3><p class="meta">${L('En nombre de séries programmées', 'By number of planned sets')}</p>${tot ? CH.hbar({ items: Object.entries(dist).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: COLOR_LABEL()[k] || k, v, c: COLORS[k] })), fmt: v => `${v} · ${fmtN(v / tot * 100)} %` }) : emptyState(L('Semaine vide', 'Empty week'), '')}</div></div>
      <div class="grid wk-grid" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:8px">${[0, 1, 2, 3, 4, 5, 6].map(i => { const dd = addDays(ws, i); const ss = ses.filter(s => s.date === dd); return `<div class="wk-col"><div class="cal-h" style="text-align:left">${dayName(i)} <span class="meta">${parseISO(dd).getDate()}</span></div><div class="cal-d ${dd === todayISO() ? 'today' : ''}" data-drop="${dd}">
        ${ss.map(s => `<div class="s-card" style="border-left-color:${sesColor(s)}" data-act="openSes" data-id="${s.id}" ${isCoach() ? `draggable="true" data-drag="${s.id}"` : ''}><b>${esc(s.title)}</b><span class="meta">${s.durMin}–${s.durMax} min · ${esc(s.priority || '')}</span><div style="margin-top:6px">${statusChip(s)}</div>${isCoach() ? `<button class="btn sm ghost show-m" style="margin-top:6px;padding:0 4px" data-act="moveSes" data-id="${s.id}">${icon('move')}${L('Déplacer', 'Move')}</button>` : ''}</div>`).join('')}
        ${!ss.length ? `<div class="ev rest" style="text-align:center">${isRestDay(dd) ? L('Repos', 'Rest') + ' & Recovery' : '—'}</div>` : ''}</div></div>`; }).join('')}</div>`;
  },
  r_day(d) {
    const ss = sesOn(d);
    return `<div class="row between mb"><h2 style="text-transform:capitalize">${fmtDateLong(d)}</h2>${isCoach() ? `<button class="btn sm" data-act="newSes" data-d="${d}">${icon('plus')}${L('Ajouter une séance', 'Add session')}</button>` : ''}</div>
      ${ss.length ? ss.map(s => sessionDetail(s)).join('') : `<div class="card">${emptyState(isRestDay(d) ? 'Rest & Recovery' : L('Aucune séance', 'No session'), isRestDay(d) ? L('Journée de récupération programmée.', 'Planned recovery day.') : L('Aucune séance n\'est planifiée ce jour.', 'No session planned for this day.'), 'heart')}</div>`}`;
  },
  mount(el) {
    const wn = $('#wkNotes'); if (wn && isCoach()) wn.onchange = () => { const m = macroOf(); const n = weekOfDate(mondayOf(BP.views.planner._d), m); if (n) { m.weeks[n - 1].notes = wn.value; commit(L(`Notes S${n} modifiées`, `W${n} notes edited`)); toast(L('Notes enregistrées', 'Notes saved')); } };
    // Drag & drop (desktop)
    $$('[data-drag]', el).forEach(c => { c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.dataset.drag); c.classList.add('dragging'); }); c.addEventListener('dragend', () => c.classList.remove('dragging')); });
    $$('[data-drop]', el).forEach(z => { z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('dragover'); }); z.addEventListener('dragleave', () => z.classList.remove('dragover')); z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('dragover'); const id = e.dataTransfer.getData('text/plain'); if (id) moveSession(id, z.dataset.drop); }); });
  },
  actions: {
    view: b => UI.go('planner', { view: b.dataset.v, date: BP.views.planner._d }),
    nav: b => { const v = BP.views.planner._v, d = BP.views.planner._d, k = +b.dataset.dir; let nd = d; if (v === 'day') nd = addDays(d, k); else if (v === 'week') nd = addDays(d, 7 * k); else { const x = parseISO(d); x.setMonth(x.getMonth() + k, 1); nd = toISO(x); } UI.go('planner', { view: v, date: nd }); },
    today: () => UI.go('planner', { view: BP.views.planner._v, date: todayISO() }),
    goMonth: b => UI.go('planner', { view: 'month', date: b.dataset.d }), goWeek: b => UI.go('planner', { view: 'week', date: b.dataset.d }),
    openSes: (b, e) => { if (e.target.closest('[data-act=moveSes]')) return; sessionModal(b.dataset.id); },
    moveSes: b => moveSessionDialog(b.dataset.id),
    newSes: b => sessionEditor(null, b.dataset.d || BP.views.planner._d),
    startDate: () => macroDatesEditor({ focus: 'start' }),
    dupWeek: b => duplicateWeekDialog(+b.dataset.w), replaceEx: b => replaceExerciseDialog(+b.dataset.w), tpl: () => templatesDialog(),
  },
};

function sessionDetail(s) {
  const st = sessionStatus(s); const lg = BP.S.logs.filter(l => l.sessionId === s.id && l.status === 'done');
  return `<div class="card mb"><div class="row between" style="align-items:flex-start"><div><div class="row"><span class="dot" style="background:${sesColor(s)};width:11px;height:11px"></span><h2>${esc(s.title)}</h2>${statusChip(s)}</div>
    <p class="muted" style="margin:6px 0 0">${esc(s.objective || '')}</p></div>
    <div class="row"><span class="chip">${icon('clock')} ${s.durMin}–${s.durMax} min</span><span class="chip">${esc(s.priority || '')}</span>${s.plannedRPE ? `<span class="chip navy">sRPE ${L('prévu', 'planned')} ${s.plannedRPE}</span>` : ''}${s.week ? `<span class="chip blue">S${s.week}</span>` : ''}</div></div>
    ${s.warmup ? `<div class="mt-s"><h4>${L('Échauffement', 'Warm-up')}</h4><p style="margin:4px 0 0">${esc(s.warmup)}</p></div>` : ''}
    <div class="mt"><h4>${L('Exercices', 'Exercises')}</h4><div class="show-m mt-s">${itemsTable(s)}</div><div class="tbl-wrap hide-m"><table class="tbl mt-s"><thead><tr><th>${L('Exercice', 'Exercise')}</th><th class="n">${L('Séries × rép.', 'Sets × reps')}</th><th class="n">%</th><th class="n">RPE</th><th class="n">${L('Charge', 'Load')}</th><th>Tempo</th><th class="n">${L('Récup.', 'Rest')}</th><th>Notes</th></tr></thead><tbody>
    ${s.items.map(i => { const e = getEx(i.exId); return `<tr><td><span class="dot" style="background:${colorOf(e.color)};margin-right:8px"></span><b>${esc(e.name)}</b></td><td class="n">${esc(schemeText(i))}</td><td class="n">${i.pctMin != null ? esc(intensityText(i)) : '—'}</td><td class="n">${i.rpeMin != null ? (i.rpeMin === i.rpeMax ? i.rpeMin : `${i.rpeMin}–${i.rpeMax}`) : '—'}</td><td class="n load">${esc(loadText(i))}${i.loadMin != null ? `<small class="meta" style="display:block;font-weight:600;color:#B56A10">${L('ajustée', 'adjusted')}</small>` : ''}</td><td>${esc(i.tempo || e.tempo || '—')}</td><td class="n">${fmtRest(i.rest ?? e.rest) || '—'}</td><td class="meta">${esc([i.note, i.loadTxt].filter(Boolean).join(' · '))}</td></tr>`; }).join('') || `<tr><td colspan="8" class="meta">${L('Aucun exercice', 'No exercise')}</td></tr>`}
    </tbody></table></div></div>
    ${s.cues && s.cues.length ? `<div class="mt-s"><h4>${L('Consignes techniques', 'Technical cues')}</h4><ul style="margin:6px 0;padding-left:18px">${s.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
    ${s.notes ? `<div class="note">${esc(s.notes)}</div>` : ''}
    ${lg.length ? `<div class="note mt-s" style="background:#E9FAF5;border-color:#C9F0E5">${icon('check')} ${L('Réalisée', 'Done')} — ${lg.map(l => `${l.duration ?? '—'} min · sRPE ${l.sRPE ?? '—'}`).join(' ; ')} · <a href="#/log?log=${lg[0].id}">${L('Voir le log', 'View log')}</a></div>` : ''}
    <div class="row mt">${s.type !== 'competition' && st !== 'done' ? `<button class="btn primary" data-act-s="start" data-id="${s.id}">${icon('play')}START SESSION</button>` : ''}
    ${isCoach() ? `<button class="btn" data-act-s="edit" data-id="${s.id}">${icon('edit')}${L('Modifier', 'Edit')}</button><button class="btn" data-act-s="dup" data-id="${s.id}">${icon('copy')}${L('Dupliquer', 'Duplicate')}</button><button class="btn" data-act-s="move" data-id="${s.id}">${icon('move')}${L('Déplacer', 'Move')}</button>` : ''}
    ${s.type !== 'competition' && st !== 'done' && s.items.length ? `<button class="btn" data-act-s="loads" data-id="${s.id}">${icon('edit')}${L('Charges du jour', 'Today\'s loads')}</button>` : ''}<button class="btn" data-act-s="export" data-id="${s.id}">${icon('export')}${L('Exporter', 'Export')}</button>${isCoach() ? `<button class="btn danger" data-act-s="del" data-id="${s.id}">${icon('trash')}</button>` : ''}</div></div>`;
}
// Session actions (delegated globally since they appear in views & modals)
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act-s]'); if (!b) return; const id = b.dataset.id; const s = BP.S.sessions.find(x => x.id === id); if (!s) return;
  const closeOv = () => { const ov = b.closest('.overlay'); if (ov) { ov.remove(); document.body.style.overflow = ''; } };
  const a = b.dataset.actS;
  if (a === 'start') { closeOv(); UI.go('log', { session: id }); }
  if (a === 'edit') { closeOv(); sessionEditor(id); }
  if (a === 'dup') { const d = await UI.prompt(L('Dupliquer la séance vers la date', 'Duplicate session to date'), { type: 'date', value: addDays(s.date, 7) }); if (d) { const c = deepClone(s); c.id = uid('ses'); c.date = d; c.week = weekOfDate(d) || null; c.status = 'planned'; c.items.forEach(i => i.id = uid('it')); BP.S.sessions.push(c); commit(L(`Séance dupliquée : ${s.title} → ${d}`, `Session duplicated: ${s.title} → ${d}`)); closeOv(); UI.refresh(); toast(L('Séance dupliquée', 'Session duplicated')); } }
  if (a === 'move') { closeOv(); moveSessionDialog(id); }
  if (a === 'loads') { closeOv(); dayLoadsEditor(id); }
  if (a === 'export') { closeOv(); UI.go('export', { tpl: 'daily', session: id }); }
  if (a === 'del') { if (await UI.confirm(L('Supprimer cette séance planifiée ? Les données déjà réalisées (logs) sont conservées.', 'Delete this planned session? Logged data is kept.'), { danger: true, ok: L('Supprimer', 'Delete') })) { BP.S.sessions = BP.S.sessions.filter(x => x.id !== id); commit(L('Séance supprimée : ', 'Session deleted: ') + s.title + ' ' + s.date); closeOv(); UI.refresh(); } }
});
function sessionModal(id) { const s = BP.S.sessions.find(x => x.id === id); if (!s) return; UI.modal({ title: fmtDateLong(s.date), size: 'wide', body: sessionDetail(s).replace('<div class="card mb">', '<div>') }); }
function moveSession(id, date) {
  const s = BP.S.sessions.find(x => x.id === id); if (!s || s.date === date) return;
  if (sessionStatus(s) === 'done') { toast(L('Séance déjà réalisée : l\'historique n\'est pas déplacé.', 'Session already done: history is not moved.'), 'warn'); return; }
  const old = s.date; s.date = date; s.week = weekOfDate(date) || s.week; (s.history = s.history || []).push({ ts: new Date().toISOString(), msg: `${old} → ${date}` });
  commit(L(`Séance déplacée : ${s.title} ${old} → ${date}`, `Session moved: ${s.title} ${old} → ${date}`)); UI.refresh(); toast(L('Séance déplacée au ', 'Session moved to ') + fmtDate(date, { weekday: 'long', day: 'numeric', month: 'short' }));
}
async function moveSessionDialog(id) { const s = BP.S.sessions.find(x => x.id === id); const d = await UI.prompt(L('Déplacer la séance', 'Move session'), { label: esc(s.title), type: 'date', value: s.date, ok: L('Déplacer', 'Move') }); if (d) moveSession(id, d); }

/* ---------- Session editor ---------- */
function exOptions(sel) { return FAMILIES.map(([k, n]) => `<optgroup label="${esc(n)}">${BP.S.exercises.filter(e => e.cat === k).map(e => `<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>`).join(''); }
function sessionEditor(id, date) {
  const isNew = !id; const s = isNew ? mkSession(ath().id, (macroOf() || {}).id, weekOfDate(date), date, 'snatchTech', []) : deepClone(BP.S.sessions.find(x => x.id === id));
  if (isNew) { s.title = ''; s.cues = []; s.objective = ''; }
  const typeOpts = Object.entries(SESSION_TYPES).map(([k, t]) => [k, t.title]);
  const itemRow = (i, k) => `<div class="edit-ex" data-k="${k}"><div class="row" style="gap:2px;flex-direction:column"><button class="btn icon sm ghost" data-act="up" data-k="${k}" aria-label="${L('Monter', 'Up')}" style="height:18px">${icon('up')}</button><button class="btn icon sm ghost" data-act="down" data-k="${k}" aria-label="${L('Descendre', 'Down')}" style="height:18px">${icon('down')}</button></div>
    <div class="ee-name"><select class="input" data-f="exId">${exOptions(i.exId)}</select><small class="meta" data-load="${k}">${esc(loadText(i))}</small></div>
    <input class="input" data-f="sets" type="number" min="1" value="${i.sets ?? ''}" aria-label="${L('Séries', 'Sets')}" placeholder="${L('Séries', 'Sets')}">
    <input class="input" data-f="reps" type="number" min="1" value="${i.reps ?? ''}" aria-label="${L('Répétitions', 'Reps')}" placeholder="Reps">
    <input class="input" data-f="pctMin" type="number" value="${i.pctMin ?? ''}" aria-label="% min" placeholder="% min">
    <input class="input" data-f="pctMax" type="number" value="${i.pctMax ?? ''}" aria-label="% max" placeholder="% max">
    <input class="input" data-f="rpe" value="${i.rpeMin != null ? (i.rpeMin === i.rpeMax ? i.rpeMin : i.rpeMin + '-' + i.rpeMax) : ''}" aria-label="RPE" placeholder="RPE">
    <input class="input" data-f="tempo" value="${esc(i.tempo || '')}" aria-label="Tempo" placeholder="Tempo">
    <button class="btn icon sm ghost danger" data-act="rm" data-k="${k}" aria-label="${L('Retirer', 'Remove')}">${icon('x')}</button>
    <details style="grid-column:1/-1"><summary class="meta" style="cursor:pointer">${L('Options : récupération, durée/distance, par côté, note', 'Options: rest, duration/distance, per side, note')}</summary><div class="form-grid" style="margin-top:6px">
      <label class="f">${L('Récupération (s)', 'Rest (s)')}<input class="input" data-f="rest" type="number" value="${i.rest ?? ''}" placeholder="${getEx(i.exId).rest ?? ''}"></label>
      <label class="f">${L('Valeur (durée/distance)', 'Value (time/distance)')}<input class="input" data-f="value" type="number" value="${i.value ?? ''}"></label>
      <label class="f">${L('Unité', 'Unit')}<select class="input" data-f="valueUnit">${['', 's', 'm'].map(u => `<option ${u === (i.valueUnit || '') ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
      <label class="f">${L('Charge imposée min (kg)', 'Fixed load min (kg)')}<input class="input" data-f="loadMin" type="number" step="0.5" value="${i.loadMin ?? ''}" placeholder="${L('auto', 'auto')}"></label>
      <label class="f">${L('Charge imposée max (kg)', 'Fixed load max (kg)')}<input class="input" data-f="loadMax" type="number" step="0.5" value="${i.loadMax ?? ''}" placeholder="${L('auto', 'auto')}"></label>
      <label class="f">${L('Charge (texte)', 'Load (text)')}<input class="input" data-f="loadTxt" value="${esc(i.loadTxt || '')}"></label>
      <label class="f">Note<input class="input" data-f="note" value="${esc(i.note || '')}"></label>
      <label class="switch" style="align-self:end"><input type="checkbox" data-f="perSide" ${i.perSide ? 'checked' : ''}>${L('Par côté', 'Per side')}</label></div></details></div>`;
  const body = () => `<div class="form-grid">${fld(L('Titre', 'Title'), 'title', s.title, 'text', 'required')}${fld('Date', 'date', s.date, 'date')}${sel(L('Type / couleur', 'Type / color'), 'typeKey', s.typeKey, typeOpts)}${fld(L('Durée min (min)', 'Min duration (min)'), 'durMin', s.durMin, 'number')}${fld(L('Durée max (min)', 'Max duration (min)'), 'durMax', s.durMax, 'number')}${fld(L('sRPE prévu', 'Planned sRPE'), 'plannedRPE', s.plannedRPE, 'number')}${fld(L('Priorité', 'Priority'), 'priority', s.priority)}</div>
    <div class="stack mt-s">${fld(L('Objectif', 'Goal'), 'objective', s.objective)}${fld(L('Échauffement', 'Warm-up'), 'warmup', s.warmup)}</div>
    <div class="section-h"><h3>${L('Exercices', 'Exercises')}</h3><div class="row"><span class="meta">${L('Charges calculées sur les PR actuels · arrondi', 'Loads from current PRs · rounding')} ${BP.S.settings.rounding} kg</span><button class="btn sm" data-act="add">${icon('plus')}${L('Exercice', 'Exercise')}</button></div></div>
    <div class="edit-ex edit-ex-h"><span></span><span>${L('Exercice', 'Exercise')}</span><span>${L('Séries', 'Sets')}</span><span>Reps</span><span>% min</span><span>% max</span><span>RPE</span><span>Tempo</span><span></span></div>
    <div id="itemsEd">${s.items.map(itemRow).join('')}</div>
    <div class="stack mt">${fld(L('Consignes techniques (une par ligne)', 'Technical cues (one per line)'), 'cues', s.cues.join('\n'), 'textarea')}${fld('Notes', 'notes', s.notes, 'textarea')}</div>
    ${!isNew && s.history && s.history.length ? `<details class="mt-s"><summary class="meta">${L('Historique des modifications', 'Change history')} (${s.history.length})</summary>${s.history.slice().reverse().map(h => `<div class="meta">${new Date(h.ts).toLocaleString()} — ${esc(h.msg)}</div>`).join('')}</details>` : ''}`;
  const sync = api => { // read item rows back into s.items
    const f = readForm($('.modal-b', api.el)); Object.assign(s, { title: f.title, date: f.date, durMin: f.durMin, durMax: f.durMax, plannedRPE: f.plannedRPE, priority: f.priority, objective: f.objective, warmup: f.warmup, notes: f.notes, cues: (f.cues || '').split('\n').map(x => x.trim()).filter(Boolean) });
    if (f.typeKey !== s.typeKey) { const T = SESSION_TYPES[f.typeKey]; s.typeKey = f.typeKey; s.type = T.type; s.color = T.color; }
    $$('#itemsEd .edit-ex', api.el).forEach(row => { const i = s.items[+row.dataset.k]; const g = n => $(`[data-f="${n}"]`, row); i.exId = g('exId').value; i.sets = num(g('sets').value) || 1; i.reps = num(g('reps').value) || 1; i.pctMin = num(g('pctMin').value); i.pctMax = num(g('pctMax').value) ?? i.pctMin; if (i.pctMin == null) i.pctMax = null;
      const r = String(g('rpe').value).split(/[-–]/).map(num).filter(x => x != null); i.rpeMin = r[0] ?? null; i.rpeMax = r[1] ?? r[0] ?? null; i.tempo = g('tempo').value; i.rest = num(g('rest').value); i.value = num(g('value').value); i.valueUnit = g('valueUnit').value || null; i.loadTxt = g('loadTxt').value; i.loadMin = num(g('loadMin').value); i.loadMax = num(g('loadMax').value) ?? i.loadMin; if (i.loadMin == null) i.loadMax = null; i.note = g('note').value; i.perSide = g('perSide').checked; });
  };
  const redraw = api => { sync(api); const sc = api.body.scrollTop; api.set(body()); api.body.scrollTop = sc; wire(api); };
  const wire = api => { $$('#itemsEd .edit-ex', api.el).forEach(row => row.addEventListener('change', () => { sync(api); const i = s.items[+row.dataset.k]; $(`[data-load="${row.dataset.k}"]`, row).textContent = loadText(i); })); };
  UI.modal({ title: isNew ? L('Nouvelle séance', 'New session') : L('Modifier la séance', 'Edit session'), size: 'wide', body: body(),
    foot: `<button class="btn" data-act="saveTpl">${icon('copy')}${L('Enregistrer comme template', 'Save as template')}</button><span style="flex:1"></span><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="save">${L('Enregistrer', 'Save')}</button>`,
    onMount: wire,
    actions: {
      add: (b, e, api) => { sync(api); s.items.push(it('snatch', 3, 2, { pctMin: 70, pctMax: 75 })); redraw(api); },
      rm: (b, e, api) => { sync(api); s.items.splice(+b.dataset.k, 1); redraw(api); },
      up: (b, e, api) => { sync(api); const k = +b.dataset.k; if (k > 0) [s.items[k - 1], s.items[k]] = [s.items[k], s.items[k - 1]]; redraw(api); },
      down: (b, e, api) => { sync(api); const k = +b.dataset.k; if (k < s.items.length - 1) [s.items[k + 1], s.items[k]] = [s.items[k], s.items[k + 1]]; redraw(api); },
      saveTpl: async (b, e, api) => { sync(api); const n = await UI.prompt(L('Nom du template', 'Template name'), { value: s.title }); if (n) { const tp = deepClone(s); delete tp.date; tp.id = uid('tpl'); tp.name = n; BP.S.templates.push(tp); commit(L('Template créé : ', 'Template created: ') + n); toast(L('Template enregistré', 'Template saved')); } },
      save: (b, e, api) => {
        sync(api); if (!s.title.trim()) { $('[name=title]', api.el).classList.add('invalid'); toast(L('Le titre est obligatoire.', 'Title is required.'), 'err'); return; }
        if (!validateNumbers(api.el, { durMin: [0, 600], durMax: [0, 600], plannedRPE: [0, 10] })) return;
        if (s.items.some(i => i.pctMin != null && (i.pctMin < 0 || i.pctMin > 130))) { toast(L('Pourcentage hors plage (0–130 %).', 'Percentage out of range (0–130%).'), 'err'); return; }
        s.week = weekOfDate(s.date) || s.week || null;
        (s.history = s.history || []).push({ ts: new Date().toISOString(), msg: isNew ? L('Création', 'Created') : L('Modification', 'Edited') });
        if (isNew) BP.S.sessions.push(s); else { const k = BP.S.sessions.findIndex(x => x.id === s.id); BP.S.sessions[k] = s; }
        commit((isNew ? L('Séance créée : ', 'Session created: ') : L('Séance modifiée : ', 'Session edited: ')) + s.title + ' ' + s.date); api.close(); UI.refresh(); toast(L('Séance enregistrée', 'Session saved'));
      },
    } });
}
function duplicateWeekDialog(w) {
  const m = macroOf();
  UI.modal({ title: L(`Dupliquer la semaine S${w}`, `Duplicate week W${w}`), size: 'narrow', body: `${sel(L('Vers la semaine', 'To week'), 'to', Math.min(w + 1, m.weeks.length), m.weeks.map(x => [x.n, `S${x.n} — ${x.phase}`]))}<label class="switch mt"><input type="checkbox" name="replace">${L('Remplacer les séances planifiées non réalisées de la semaine cible', 'Replace planned (not done) sessions of the target week')}</label>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Dupliquer', 'Duplicate')}</button>`,
    actions: { ok: (b, e, api) => { const f = readForm(api.el); const to = +f.to; if (to === w) { toast(L('Choisissez une autre semaine.', 'Pick another week.'), 'err'); return; } const src = weekDates(w, m), dst = weekDates(to, m); const delta = diffDays(src.start, dst.start);
      if (f.replace) BP.S.sessions = BP.S.sessions.filter(s => !(s.athleteId === ath().id && s.date >= dst.start && s.date <= dst.end && sessionStatus(s) !== 'done'));
      const copies = sessionsOf().filter(s => s.date >= src.start && s.date <= src.end && s.type !== 'competition').map(s => { const c = deepClone(s); c.id = uid('ses'); c.date = addDays(s.date, delta); c.week = to; c.status = 'planned'; c.items.forEach(i => i.id = uid('it')); c.history = [{ ts: new Date().toISOString(), msg: L(`Copie de S${w}`, `Copy of W${w}`) }]; return c; });
      BP.S.sessions.push(...copies); commit(L(`Semaine S${w} dupliquée vers S${to} (${copies.length} séances)`, `Week W${w} duplicated to W${to} (${copies.length} sessions)`)); api.close(); UI.refresh(); toast(L(`${copies.length} séances copiées`, `${copies.length} sessions copied`)); } } });
}
function replaceExerciseDialog(w) {
  const m = macroOf(); const used = [...new Set(sessionsOf().filter(s => s.week === w).flatMap(s => s.items.map(i => i.exId)))];
  UI.modal({ title: L('Remplacer un exercice', 'Replace exercise'), size: 'narrow', body: `<div class="stack"><label class="f">${L('Exercice à remplacer', 'Exercise to replace')}<select class="input" name="from">${used.map(id => `<option value="${id}">${esc(getEx(id).name)}</option>`).join('')}</select></label><label class="f">${L('Remplacer par', 'Replace with')}<select class="input" name="to">${exOptions('')}</select></label>${sel(L('Portée', 'Scope'), 'scope', 'week', [['week', L(`Semaine S${w}`, `Week W${w}`)], ['future', L('Toutes les séances futures non réalisées', 'All future sessions not done')]])}</div>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Remplacer', 'Replace')}</button>`,
    actions: { ok: (b, e, api) => { const f = readForm(api.el); let n = 0; sessionsOf().filter(s => sessionStatus(s) !== 'done' && (f.scope === 'week' ? s.week === w : s.date >= todayISO())).forEach(s => s.items.forEach(i => { if (i.exId === f.from) { i.exId = f.to; n++; } })); commit(L(`Remplacement ${getEx(f.from).name} → ${getEx(f.to).name} (${n})`, `Replaced ${getEx(f.from).name} → ${getEx(f.to).name} (${n})`)); api.close(); UI.refresh(); toast(L(`${n} occurrence(s) remplacée(s)`, `${n} occurrence(s) replaced`)); } } });
}
function templatesDialog() {
  const list = () => BP.S.templates.length ? BP.S.templates.map(t => `<div class="list-btn" style="cursor:default"><span class="dot" style="background:${colorOf(t.color)}"></span><div style="flex:1"><b>${esc(t.name)}</b><small style="display:block">${t.items.length} ${L('exercices', 'exercises')} · ${t.durMin}–${t.durMax} min</small></div><input class="input" type="date" data-tpl-date="${t.id}" value="${BP.views.planner._d}" style="width:150px" aria-label="Date"><button class="btn sm primary" data-act="apply" data-id="${t.id}">${L('Créer', 'Create')}</button><button class="btn sm icon ghost danger" data-act="del" data-id="${t.id}" aria-label="${L('Supprimer', 'Delete')}">${icon('trash')}</button></div>`).join('') : emptyState(L('Aucun template', 'No template'), L('Dans l\'éditeur de séance, utilisez « Enregistrer comme template ».', 'In the session editor, use "Save as template".'), 'copy');
  UI.modal({ title: 'Templates', body: `<div class="stack" id="tplL">${list()}</div>`, actions: {
    apply: (b, e, api) => { const t = BP.S.templates.find(x => x.id === b.dataset.id); const d = $(`[data-tpl-date="${t.id}"]`, api.el).value; if (!d) return; const s = deepClone(t); s.id = uid('ses'); s.date = d; s.athleteId = ath().id; s.macroId = (macroOf() || {}).id; s.week = weekOfDate(d); s.status = 'planned'; delete s.name; s.items.forEach(i => i.id = uid('it')); BP.S.sessions.push(s); commit(L('Séance créée depuis template : ', 'Session from template: ') + t.name); api.close(); UI.refresh(); toast(L('Séance créée', 'Session created')); },
    del: (b, e, api) => { BP.S.templates = BP.S.templates.filter(x => x.id !== b.dataset.id); commit(); $('#tplL', api.el).innerHTML = list(); } } });
}

/* ================================================================
   PERIODIZATION STUDIO
   ================================================================ */
BP.views.periodization = {
  title: 'Periodization Studio',
  render() {
    const m = macroOf(); if (!m) return emptyState(L('Aucun macrocycle', 'No macrocycle'), '');
    const cw = currentWeek(m); const ws = weeklySeries(); const comp = nextComp(); const n = m.weeks.length; const ms = BP.S.milestones[ath().id] || [];
    const daysToComp = diffDays(todayISO(), m.compDate);
    return `<div class="grid g4">
      ${kpi(L('Macrocycle', 'Macrocycle'), m.name, '', `${L('Saison', 'Season')} ${esc(m.season || '')}`)}
      ${kpi(L('Début', 'Start'), fmtDate(m.start, { day: 'numeric', month: 'short', year: 'numeric' }), '', `${n} ${L('semaines', 'weeks')} · <a href="#" data-act="startDate">${L('Modifier', 'Edit')}</a>`)}
      ${kpi(L('Compétition (provisoire)', 'Competition (tentative)'), fmtDate(m.compDate, { day: 'numeric', month: 'short', year: 'numeric' }), '', isCoach() ? `<a href="#" data-act="editMacro">${L('Modifier les dates', 'Edit dates')}</a>` : '')}
      ${kpi(L('Jours avant compétition', 'Days to competition'), daysToComp >= 0 ? daysToComp : 0, L('j', 'd'), cw && cw.week ? `S${cw.n} · ${esc(cw.week.phase)}` : cw && cw.before ? L('Préparation à venir', 'Upcoming') : '')}
    </div>
    <div class="card mt"><div class="card-h"><h3>${icon('layers')} ${L('Timeline du macrocycle', 'Macrocycle timeline')}</h3>${isCoach() ? `<div class="row"><button class="btn sm" data-act="addWeek">${icon('plus')}${L('Prolonger (+1 sem.)', 'Extend (+1 wk)')}</button><button class="btn sm" data-act="editMacro">${icon('edit')}${L('Dates', 'Dates')}</button></div>` : ''}</div>
      <div class="tbl-wrap"><div class="gantt" style="--n:${n};min-width:${Math.max(720, n * 92)}px">
        <div class="gantt-row" style="grid-template-columns:repeat(${n},1fr)">${m.mesocycles.map(x => { const a = Math.min(...x.weeks), b = Math.max(...x.weeks); return `<button class="meso-bar" style="grid-column:${a}/${b + 1};border-left:4px solid ${x.color};cursor:pointer;font-family:inherit;color:var(--navy)" data-act="meso" data-id="${x.id}"><span>${esc(x.name)}</span><span class="meta">S${a}${b > a ? '–' + b : ''}</span></button>`; }).join('')}</div>
        <div class="gantt-row" style="grid-template-columns:repeat(${n},1fr)">${m.weeks.map(w => `<div class="gantt-cell ${cw && cw.n === w.n ? 'current' : ''}" style="background:${w.color}" data-act="week" data-n="${w.n}" role="button" tabindex="0" aria-label="S${w.n} ${esc(w.phase)}"><div><b style="font-size:13px">S${w.n}</b> <small>${fmtDate(weekDates(w.n, m).start)}</small></div><div>${esc(w.phase)}<small style="display:block">${w.imin}–${w.imax} %</small></div></div>`).join('')}</div>
        <div class="gantt-row" style="grid-template-columns:repeat(${n},1fr)">${m.weeks.map(w => { const wd = weekDates(w.n, m); const mk = ms.filter(x => x.date >= wd.start && x.date <= wd.end); const isComp = m.compDate >= wd.start && m.compDate <= wd.end; return `<div style="font-size:11px;min-height:22px">${mk.map(x => `<span class="chip violet" style="font-size:10px;padding:1px 6px">⚑ ${esc(x.title)}</span>`).join('')}${isComp ? `<span class="chip blue" style="font-size:10px;padding:1px 6px">★ ${L('Compét.', 'Comp')}</span>` : ''}</div>`; }).join('')}</div>
      </div></div>
      <p class="meta">${L('Cliquez sur une semaine ou un mésocycle pour consulter ou modifier. Les modifications ne touchent jamais l\'historique réalisé.', 'Click a week or mesocycle to view or edit. Changes never alter logged history.')}</p></div>
    <div class="grid g2 mt">
      <div class="card"><div class="card-h"><h3>${L('Courbe de volume', 'Volume curve')}</h3><span class="meta">${L('Rép. mvts de compét. & variantes', 'Reps of comp lifts & variations')}</span></div>${CH.line({ labels: ws.map(w => 'S' + w.n), series: [{ name: L('Planifié', 'Planned'), color: '#8A97AD', dashed: true, values: ws.map(w => w.plannedVol), smooth: false }, { name: L('Réalisé', 'Realized'), color: COLORS.snatch, values: ws.map(w => w.realVol) }] })}</div>
      <div class="card"><div class="card-h"><h3>${L('Courbe d\'intensité', 'Intensity curve')}</h3><span class="meta">% PR</span></div>${CH.line({ labels: ws.map(w => 'S' + w.n), yFmt: v => fmtN(v) + '%', series: [{ name: L('Cible max', 'Target max'), color: '#C3CEE3', dashed: true, values: ws.map(w => w.imax), smooth: false, noDots: true }, { name: L('Cible min', 'Target min'), color: '#C3CEE3', dashed: true, values: ws.map(w => w.imin), smooth: false, noDots: true }, { name: L('Programmée (moy.)', 'Planned (avg)'), color: '#8A97AD', values: ws.map(w => w.plannedInt), area: false, smooth: false }, { name: L('Réalisée', 'Realized'), color: COLORS.jerk, values: ws.map(w => w.realInt ? w.realInt * 100 : null) }] })}</div>
      <div class="card"><div class="card-h"><h3>${L('Charge planifiée / réalisée', 'Planned / realized load')}</h3><span class="meta">UA</span></div>${CH.bar({ labels: ws.map(w => 'S' + w.n), series: [{ name: L('Planifiée', 'Planned'), color: '#C9D6F5', values: ws.map(w => Math.round(w.plannedLoad)) }, { name: L('Réalisée', 'Realized'), color: COLORS.phys, values: ws.map(w => w.realLoad != null ? Math.round(w.realLoad) : null) }] })}</div>
      <div class="card"><div class="card-h"><h3>${L('Comparaison entre cycles', 'Cycle comparison')}</h3></div>${cycleComparison(m, ws)}</div>
    </div>
    <div class="section-h"><h2>${L('Structure', 'Structure')}</h2><span class="meta">${L('Saison › Macrocycle › Mésocycle › Microcycle › Séance › Exercice › Série › Répétition', 'Season › Macrocycle › Mesocycle › Microcycle › Session › Exercise › Set › Rep')}</span></div>
    <div class="card">${hierarchyTree(m)}</div>
    <div class="section-h"><h2>${L('Fiches explicatives des cycles', 'Cycle sheets')}</h2></div>
    <div class="grid g2">${m.mesocycles.map(x => mesoCard(x)).join('')}</div>`;
  },
  mount(el) { $$('.gantt-cell', el).forEach(c => c.addEventListener('keydown', e => { if (e.key === 'Enter') c.click(); })); UI.animateCounts(el); },
  actions: { startDate: () => macroDatesEditor({ focus: 'start' }), week: b => weekEditor(+b.dataset.n), meso: b => mesoEditor(b.dataset.id), editMacro: () => macroDatesEditor(), addWeek: () => insertWeeks(macroOf().weeks.length - 1, [macroOf().weeks.length - 1], true), openSes: b => sessionModal(b.dataset.id) },
};
function cycleComparison(m, ws) {
  const rows = m.mesocycles.map(x => { const w = ws.filter(y => x.weeks.includes(y.n)); const sets = w.flatMap(y => y.sets); const sr = successRate(sets.filter(z => z.en.lift)); const done = sum(w.map(y => y.sessionsDone)), pl = sum(w.map(y => y.sessionsPlanned));
    return `<tr><td><span class="dot" style="background:${x.color};margin-right:6px"></span><b>${esc(x.name)}</b></td><td class="n">${sum(w.map(y => y.plannedVol))}</td><td class="n">${w.some(y => y.realVol != null) ? sum(w.map(y => y.realVol || 0)) : '—'}</td><td class="n">${fmtN(avg(w.map(y => y.plannedInt)))} %</td><td class="n">${weightedIntensity(sets) ? fmtN(weightedIntensity(sets) * 100) + ' %' : '—'}</td><td class="n">${sr.rate != null ? fmtPct(sr.rate) : '—'}</td><td class="n">${pl ? `${done}/${pl}` : '—'}</td></tr>`; }).join('');
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('Cycle', 'Cycle')}</th><th class="n">${L('Vol. plan.', 'Plan. vol.')}</th><th class="n">${L('Vol. réal.', 'Real. vol.')}</th><th class="n">${L('Int. plan.', 'Plan. int.')}</th><th class="n">${L('Int. réal.', 'Real. int.')}</th><th class="n">${L('Réussite', 'Success')}</th><th class="n">${L('Séances', 'Sessions')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function hierarchyTree(m) {
  return `<details open><summary><b>${L('Saison', 'Season')} ${esc(m.season || '')}</b> › <b>${esc(m.name)}</b> <span class="meta">(${m.weeks.length} ${L('sem.', 'wks')})</span></summary><div style="padding-left:16px">${m.mesocycles.map(x => `<details><summary style="padding:6px 0"><span class="dot" style="background:${x.color}"></span> <b>${esc(x.name)}</b> <span class="meta">S${Math.min(...x.weeks)}–S${Math.max(...x.weeks)}</span> <button class="btn sm ghost" data-act="meso" data-id="${x.id}">${icon('edit')}</button></summary><div style="padding-left:18px">${x.weeks.map(n => { const w = m.weeks[n - 1]; if (!w) return ''; const wd = weekDates(n, m); const ss = sessionsOf().filter(s => s.date >= wd.start && s.date <= wd.end);
    return `<details><summary style="padding:4px 0">S${n} · ${esc(w.phase)} <span class="meta">${w.imin}–${w.imax} % · ${ss.length} ${L('séances', 'sessions')}</span> <button class="btn sm ghost" data-act="week" data-n="${n}">${icon('edit')}</button></summary><div style="padding-left:18px">${ss.map(s => `<details><summary style="padding:3px 0;font-size:13.5px"><span class="dot" style="background:${sesColor(s)}"></span> ${fmtDate(s.date, { weekday: 'short', day: 'numeric' })} — ${esc(s.title)} <button class="btn sm ghost" data-act="openSes" data-id="${s.id}">${icon('info')}</button></summary><ul style="margin:2px 0 6px;font-size:13px">${s.items.map(i => `<li>${esc(getEx(i.exId).name)} — ${esc(schemeText(i))} · ${esc(intensityText(i))} · <b>${esc(loadText(i))}</b></li>`).join('')}</ul></details>`).join('')}</div></details>`; }).join('')}</div></details>`).join('')}</div></details>`;
}
const SHEET_FIELDS = () => [['mainGoal', L('Objectif principal', 'Main goal')], ['secondaryGoals', L('Objectifs secondaires', 'Secondary goals')], ['duration', L('Durée', 'Duration')], ['rationale', L('Justification de la méthode', 'Method rationale')], ['physio', L('Adaptations physiologiques recherchées', 'Targeted physiological adaptations')], ['technical', L('Adaptations techniques recherchées', 'Targeted technical adaptations')], ['priorityEx', L('Exercices prioritaires', 'Priority exercises')], ['intensity', L('Intensité cible', 'Target intensity')], ['volume', L('Volume cible', 'Target volume')], ['fatigue', L('Fatigue attendue', 'Expected fatigue')], ['success', L('Critères de réussite', 'Success criteria')], ['transition', L('Conditions de transition', 'Transition conditions')], ['vigilance', L('Points de vigilance', 'Watch points')], ['coachNotes', L('Notes du coach', 'Coach notes')]];
function mesoCard(x) {
  return `<div class="card"><div class="card-h"><h3><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</h3><div class="row"><span class="chip">S${Math.min(...x.weeks)}${x.weeks.length > 1 ? '–S' + Math.max(...x.weeks) : ''}</span>${isCoach() ? `<button class="btn sm" data-act="meso" data-id="${x.id}">${icon('edit')}</button>` : ''}</div></div>
    <ul style="margin:0 0 10px;padding-left:18px;font-size:13.5px">${x.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>
    <details><summary class="meta" style="cursor:pointer;font-weight:650">${L('Fiche complète du cycle', 'Full cycle sheet')}</summary><dl class="stack mt-s" style="gap:8px">${SHEET_FIELDS().map(([k, l]) => `<div><dt class="meta" style="font-weight:650">${esc(l)}</dt><dd style="margin:2px 0 0;font-size:13.5px">${esc(x.sheet[k] || '—')}</dd></div>`).join('')}</dl></details></div>`;
}
function mesoEditor(id) {
  if (!isCoach()) { const x = macroOf().mesocycles.find(y => y.id === id); UI.modal({ title: x.name, body: mesoCard(x) }); return; }
  const m = macroOf(); const x = m.mesocycles.find(y => y.id === id); const n = m.weeks.length;
  UI.modal({ title: x.name, size: 'wide', body: `<div class="form-grid">${fld(L('Nom', 'Name'), 'name', x.name)}${fld(L('Couleur', 'Color'), 'color', x.color, 'color')}${sel(L('Semaine de début', 'Start week'), 'from', Math.min(...x.weeks), m.weeks.map(w => [w.n, 'S' + w.n]))}${sel(L('Semaine de fin', 'End week'), 'to', Math.max(...x.weeks), m.weeks.map(w => [w.n, 'S' + w.n]))}</div>
    <div class="stack mt-s">${fld(L('Objectifs (un par ligne)', 'Objectives (one per line)'), 'objectives', x.objectives.join('\n'), 'textarea')}</div><div class="form-grid mt-s" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${SHEET_FIELDS().map(([k, l]) => fld(l, 's_' + k, x.sheet[k], 'textarea', 'style="min-height:64px"')).join('')}</div>`,
    foot: `<button class="btn" data-act="dup">${icon('copy')}${L('Dupliquer le cycle (insérer ses semaines après)', 'Duplicate cycle (insert its weeks after)')}</button><span style="flex:1"></span><button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Enregistrer', 'Save')}</button>`,
    actions: { ok: (b, e, api) => { const f = readForm(api.el); const a = Math.min(+f.from, +f.to), z = Math.max(+f.from, +f.to); x.name = f.name; x.color = f.color; x.objectives = f.objectives.split('\n').map(s => s.trim()).filter(Boolean); SHEET_FIELDS().forEach(([k]) => x.sheet[k] = f['s_' + k]);
      const newWeeks = []; for (let i = a; i <= z; i++) newWeeks.push(i); m.mesocycles.forEach(y => { if (y !== x) y.weeks = y.weeks.filter(w => !newWeeks.includes(w)); }); x.weeks = newWeeks; m.mesocycles = m.mesocycles.filter(y => y.weeks.length); m.mesocycles.sort((p, q) => Math.min(...p.weeks) - Math.min(...q.weeks));
      commit(L('Cycle modifié : ', 'Cycle edited: ') + x.name); api.close(); UI.refresh(); toast(L('Cycle enregistré', 'Cycle saved')); },
      dup: async (b, e, api) => { api.close(); await insertWeeks(Math.max(...x.weeks), x.weeks.slice(), false, x); } } });
}
function weekEditor(nw) {
  const m = macroOf(); const w = m.weeks[nw - 1]; const wd = weekDates(nw, m);
  if (!isCoach()) { UI.go('planner', { view: 'week', date: wd.start }); return; }
  UI.modal({ title: `S${nw} — ${w.phase}`, sub: `${fmtDate(wd.start)} → ${fmtDate(wd.end)}`, body: `<div class="form-grid">${sel('Phase', 'phase', w.phase, [...new Set([...PHASES.map(p => p.name), w.phase])])}${fld(L('Intensité min %', 'Intensity min %'), 'imin', w.imin, 'number')}${fld(L('Intensité max %', 'Intensity max %'), 'imax', w.imax, 'number')}${fld(L('Couleur', 'Color'), 'color', w.color, 'color')}</div><div class="stack mt-s">${fld(L('Objectif', 'Goal'), 'goal', w.goal)}${fld(L('Notes du coach', 'Coach notes'), 'notes', w.notes, 'textarea')}</div>`,
    foot: `<button class="btn" data-act="plan">${icon('calendar')}${L('Ouvrir dans le planner', 'Open in planner')}</button><button class="btn" data-act="dup">${icon('copy')}${L('Insérer une copie après', 'Insert copy after')}</button><button class="btn danger" data-act="rm">${icon('trash')}${L('Retirer (raccourcir)', 'Remove (shorten)')}</button><span style="flex:1"></span><button class="btn primary" data-act="ok">${L('Enregistrer', 'Save')}</button>`,
    actions: { ok: (b, e, api) => { if (!validateNumbers(api.el, { imin: [0, 130, true], imax: [0, 130, true] })) return; const f = readForm(api.el); const ph = PHASES.find(p => p.name === f.phase); Object.assign(w, { phase: f.phase, phaseKey: ph ? ph.key : w.phaseKey, imin: f.imin, imax: f.imax, goal: f.goal, notes: f.notes, color: f.color }); commit(L(`Semaine S${nw} modifiée`, `Week W${nw} edited`)); api.close(); UI.refresh(); },
      plan: (b, e, api) => { api.close(); UI.go('planner', { view: 'week', date: wd.start }); },
      dup: async (b, e, api) => { api.close(); await insertWeeks(nw, [nw], false); },
      rm: async (b, e, api) => { api.close(); await removeWeek(nw); } } });
}
// Insert copies of source weeks after week `after`. Subsequent planned (not done) sessions and the competition date move forward.
async function insertWeeks(after, srcWeeks, extendLast = false, meso = null) {
  const m = macroOf(); const k = srcWeeks.length;
  const ok = await UI.confirm(L(`Insérer ${k} semaine(s) après S${after} ? Les séances planifiées suivantes et la date de compétition seront décalées de ${k * 7} jours (${fmtDate(m.compDate)} → ${fmtDate(addDays(m.compDate, k * 7))}). L'historique réalisé n'est pas modifié.`, `Insert ${k} week(s) after W${after}? Following planned sessions and the competition date shift by ${k * 7} days. Logged history is unchanged.`), { ok: L('Insérer', 'Insert') });
  if (!ok) return;
  const shift = k * 7; const afterEnd = weekDates(after, m).end;
  const srcSessions = srcWeeks.map(n => { const wd = weekDates(n, m); return sessionsOf().filter(s => s.date >= wd.start && s.date <= wd.end && s.type !== 'competition'); });
  sessionsOf().forEach(s => { if (s.date > afterEnd && sessionStatus(s) !== 'done') { s.date = addDays(s.date, shift); if (s.week) s.week += k; } });
  const newWeeks = srcWeeks.map((n, i) => Object.assign(deepClone(m.weeks[n - 1]), { n: after + 1 + i, notes: '' }));
  m.weeks.splice(after, 0, ...newWeeks); m.weeks.forEach((w, i) => w.n = i + 1);
  m.mesocycles.forEach(x => { x.weeks = x.weeks.map(w => w > after ? w + k : w); });
  if (meso) { const nm = deepClone(meso); nm.id = uid('meso'); nm.name = meso.name + ' (2)'; nm.weeks = newWeeks.map(w => w.n); m.mesocycles.push(nm); }
  else { const host = m.mesocycles.find(x => x.weeks.includes(after)); if (host) host.weeks.push(...newWeeks.map(w => w.n)); }
  m.mesocycles.sort((p, q) => Math.min(...p.weeks) - Math.min(...q.weeks));
  srcSessions.forEach((arr, i) => { const delta = (after + 1 + i - srcWeeks[i]) * 7; arr.forEach(s => { const c = deepClone(s); c.id = uid('ses'); c.date = addDays(s.date, delta + (srcWeeks[i] > after ? shift : 0)); c.week = after + 1 + i; c.status = 'planned'; c.items.forEach(x => x.id = uid('it')); c.history = [{ ts: new Date().toISOString(), msg: L('Copie (insertion de semaine)', 'Copy (week insert)') }]; BP.S.sessions.push(c); }); });
  const oldComp = m.compDate; m.compDate = addDays(m.compDate, shift); syncCompDate(oldComp, m.compDate);
  commit(L(`${k} semaine(s) insérée(s) après S${after}`, `${k} week(s) inserted after W${after}`)); UI.refresh(); toast(L('Macrocycle prolongé — date de compétition : ', 'Macrocycle extended — competition date: ') + fmtDate(m.compDate, { day: 'numeric', month: 'long' }), 'warn', 4000);
}
async function removeWeek(nw) {
  const m = macroOf(); if (m.weeks.length <= 1) return;
  const wd = weekDates(nw, m); const ok = await UI.confirm(L(`Retirer S${nw} ? Ses séances planifiées non réalisées sont supprimées, les suivantes avancent de 7 jours et la compétition passe au ${fmtDate(addDays(m.compDate, -7))}. Les séances réalisées sont conservées.`, `Remove W${nw}? Its planned sessions not done are deleted, later ones move 7 days earlier. Logged sessions are kept.`), { danger: true, ok: L('Retirer', 'Remove') });
  if (!ok) return;
  BP.S.sessions = BP.S.sessions.filter(s => !(s.athleteId === m.athleteId && s.date >= wd.start && s.date <= wd.end && sessionStatus(s) !== 'done'));
  sessionsOf().forEach(s => { if (s.date > wd.end && sessionStatus(s) !== 'done') { s.date = addDays(s.date, -7); if (s.week) s.week -= 1; } });
  m.weeks.splice(nw - 1, 1); m.weeks.forEach((w, i) => w.n = i + 1);
  m.mesocycles.forEach(x => { x.weeks = x.weeks.filter(w => w !== nw).map(w => w > nw ? w - 1 : w); }); m.mesocycles = m.mesocycles.filter(x => x.weeks.length);
  const oldComp = m.compDate; m.compDate = addDays(m.compDate, -7); syncCompDate(oldComp, m.compDate);
  commit(L(`Semaine S${nw} retirée`, `Week W${nw} removed`)); UI.refresh();
}
function syncCompDate(oldD, newD) { const a = ath(); BP.S.competitions.filter(c => c.athleteId === a.id && c.date === oldD && !c.finished).forEach(c => c.date = newD); (BP.S.milestones[a.id] || []).forEach(x => { if (x.date === oldD) x.date = newD; }); }
function macroDatesEditor(pre = {}) {
  const m = macroOf(); if (!m) return; const origStart = m.start, origComp = m.compDate;
  const hint = d => { if (!d) return ''; const mon = mondayOf(d); return `${L('La semaine S1 commencera le', 'Week W1 will start on')} <b>${fmtDateLong(mon)}</b>${mon !== d ? ` — ${L('les séances suivent les jours de la semaine (lundi = séance technique arraché…), la date est donc ramenée au lundi de cette semaine.', 'sessions follow weekdays (Monday = snatch technique…), so the date is moved to that week\'s Monday.')}` : ''}`; };
  UI.modal({ title: pre.focus === 'start' ? L('Date de début du programme', 'Program start date') : L('Dates du macrocycle', 'Macrocycle dates'), body: `<div class="form-grid">${fld(L('Début du programme (S1)', 'Program start (W1)'), 'start', m.start, 'date')}${fld(L('Date de compétition', 'Competition date'), 'compDate', pre.compDate || m.compDate, 'date')}${fld(L('Nom', 'Name'), 'name', m.name)}${fld(L('Saison', 'Season'), 'season', m.season)}</div>
    <p class="meta mt-s" id="startHint">${hint(m.start)}</p>
    <label class="switch mt-s"><input type="checkbox" name="keepComp">${L('En changeant le début, garder la date de compétition actuelle (seule la semaine de compétition reste calée sur cette date)', 'When changing the start, keep the current competition date (only competition week stays aligned on it)')}</label>
    <div class="mt-s">${sel(L('Si seule la date de compétition change', 'If only the competition date changes'), 'mode', 'shift', [['shift', L('Décaler tout le programme (séances planifiées non réalisées)', 'Shift the whole program (planned, not done sessions)')], ['taper', L('Conserver le début : seule la semaine de compétition se recale', 'Keep the start: only competition week realigns')]])}</div>
    <p class="note mt-s">${L('Par défaut, changer le début décale tout le programme, compétition comprise, du même nombre de jours. Les séances déjà réalisées et leurs données ne sont jamais déplacées ni modifiées.', 'By default, changing the start shifts the whole program, competition included, by the same number of days. Logged sessions and their data are never moved or modified.')}</p>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Appliquer', 'Apply')}</button>`,
    onMount: api => { const i = $('[name=start]', api.el); i.addEventListener('input', () => { $('#startHint', api.el).innerHTML = hint(i.value); }); },
    actions: { ok: (b, e, api) => {
      const f = readForm(api.el); if (!f.start || !f.compDate) { toast(L('Dates invalides.', 'Invalid dates.'), 'err'); return; }
      const newStart = mondayOf(f.start); const dStart = diffDays(origStart, newStart); const compEdited = f.compDate !== origComp;
      const targetComp = compEdited ? f.compDate : (f.keepComp ? origComp : addDays(origComp, dStart));
      if (targetComp <= newStart) { toast(L('La compétition doit être après le début du programme.', 'Competition must be after the program start.'), 'err'); return; }
      m.name = f.name; m.season = f.season; let moved = 0;
      if (dStart) { sessionsOf().forEach(s => { if (sessionStatus(s) !== 'done') { s.date = addDays(s.date, dStart); moved++; } }); m.start = newStart; m.compDate = addDays(origComp, dStart); }
      const rem = diffDays(m.compDate, targetComp); const mode = dStart ? 'taper' : f.mode;
      if (rem) { if (mode === 'shift') { sessionsOf().forEach(s => { if (sessionStatus(s) !== 'done') { s.date = addDays(s.date, rem); moved++; } }); m.start = addDays(m.start, rem); }
        else sessionsOf().filter(s => (s.typeKey === 'compWeek' || s.typeKey === 'competition') && sessionStatus(s) !== 'done').forEach(s => s.date = addDays(s.date, rem));
        m.compDate = targetComp; }
      sessionsOf().forEach(s => s.week = weekOfDate(s.date, m) || s.week);
      syncCompDate(origComp, m.compDate); commit(L(`Dates du programme : début ${m.start}, compétition ${m.compDate}`, `Program dates: start ${m.start}, competition ${m.compDate}`)); api.close(); UI.refresh();
      toast(L(`Début : ${fmtDate(m.start, { day: 'numeric', month: 'long' })} · compétition : ${fmtDate(m.compDate, { day: 'numeric', month: 'long' })}`, `Start: ${fmtDate(m.start)} · competition: ${fmtDate(m.compDate)}`), 'ok', 4000);
      const cw = weekOfDate(m.compDate, m); if (cw !== m.weeks.length) setTimeout(() => toast(L(`Attention : la compétition ne tombe plus dans la dernière semaine (S${m.weeks.length}). Ajoutez ou retirez des semaines dans Periodization.`, `Warning: competition no longer falls in the last week (W${m.weeks.length}). Add or remove weeks in Periodization.`), 'warn', 7000), 600);
    } } });
}

/* ---------- Today's loads: manual adjustment of a session's loads ---------- */
function dayLoadsEditor(sesId) {
  const s = BP.S.sessions.find(x => x.id === sesId); if (!s) return;
  const rows = s.items.map(i => { const e = getEx(i.exId); const base = itemLoads(Object.assign({}, i, { loadMin: null, loadMax: null })); const cur = itemLoads(i); return { i, e, base, min: cur.min, max: cur.max, editable: e.unit === 'kg' || e.method === 'load' || cur.calculable || i.loadMin != null }; }).filter(r => r.editable);
  const pctOf = (v, r) => v != null && r.base.ref && r.base.ref.value ? ` · ${fmtN(v / r.base.ref.value * 100)} % ${r.base.ref.label}` : '';
  const body = () => rows.length ? `<p class="meta">${L('Les charges saisies remplacent le calcul en % du PR pour cette séance uniquement. Videz un champ pour revenir au calcul automatique.', 'Entered loads replace the % of PR calculation for this session only. Clear a field to go back to the automatic calculation.')}</p>
    <div class="row mt-s" style="gap:6px"><span class="meta" style="font-weight:650">${L('Tout ajuster', 'Adjust all')} :</span>${[-5, -2.5, 2.5, 5].map(v => `<button class="btn sm" data-act="pct" data-v="${v}">${v > 0 ? '+' : '−'}${fmtN(Math.abs(v), v % 1 ? 1 : 0)} %</button>`).join('')}${[-2, -1, 1, 2].map(v => `<button class="btn sm" data-act="kg" data-v="${v}">${v > 0 ? '+' : '−'}${Math.abs(v)} kg</button>`).join('')}<button class="btn sm ghost" data-act="resetAll">${L('Tout réinitialiser', 'Reset all')}</button></div>
    <div class="stack mt">${rows.map((r, k) => `<div class="card flat tight"><div class="row between" style="align-items:flex-start;flex-wrap:wrap"><div style="min-width:200px;flex:1 1 240px"><b><span class="dot" style="background:${colorOf(r.e.color)};margin-right:6px"></span>${esc(r.e.name)}</b> <span class="meta">${esc(schemeText(r.i))}</span>
      <div class="meta">${L('Prescrit', 'Prescribed')} : ${esc(intensityText(r.i) || '—')}${r.base.calculable ? ` → ${fmtKg(r.base.min)}${r.base.max !== r.base.min ? '–' + fmtKg(r.base.max) : ''} kg` : r.i.rpeMin != null ? '' : ''}${r.base.ref && r.base.ref.missing ? ` · ${esc(r.base.ref.missing)} ${L('non renseigné', 'not set')}` : ''}</div></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><input class="input num" type="number" inputmode="decimal" step="0.5" data-k="${k}" data-f="min" value="${r.min ?? ''}" placeholder="min" aria-label="${L('Charge min', 'Min load')} ${esc(r.e.name)}" style="width:84px;text-align:right"><span class="meta">–</span><input class="input num" type="number" inputmode="decimal" step="0.5" data-k="${k}" data-f="max" value="${r.max ?? ''}" placeholder="max" aria-label="${L('Charge max', 'Max load')} ${esc(r.e.name)}" style="width:84px;text-align:right"><span class="meta">kg</span><button class="btn icon sm ghost" data-act="reset" data-k="${k}" title="${L('Revenir au calcul automatique', 'Back to automatic calculation')}" aria-label="${L('Réinitialiser', 'Reset')}">${icon('refresh')}</button></div></div>
      <div class="meta" data-pct="${k}">${r.min != null ? (r.min !== r.base.min || r.max !== r.base.max ? `<span class="chip amber" style="font-size:11px">${L('ajustée', 'adjusted')}</span>` : '') + pctOf(r.min, r).replace(' · ', ' ') + (r.max != null && r.max !== r.min ? ` → ${fmtN(r.max / (r.base.ref.value || r.max) * 100)} %` : '') : ''}</div></div>`).join('')}</div>`
    : emptyState(L('Aucune charge à ajuster', 'No load to adjust'), L('Cette séance ne contient pas d\'exercice chargé.', 'This session has no loaded exercise.'), 'edit');
  const read = api => $$('[data-k][data-f]', api.el).forEach(i => { const r = rows[+i.dataset.k]; r[i.dataset.f] = num(i.value); });
  const redraw = api => { const sc = api.body.scrollTop; api.set(body()); api.body.scrollTop = sc; };
  const step = BP.S.settings.rounding || 1;
  UI.modal({ title: L('Charges du jour', 'Today\'s loads'), sub: `${esc(s.title)} · ${fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' })}`, size: 'wide', body: body(),
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="save">${L('Enregistrer les charges', 'Save loads')}</button>`,
    actions: {
      pct: (b, e, api) => { read(api); const f = 1 + (+b.dataset.v) / 100; rows.forEach(r => { if (r.min != null) r.min = roundLoad(r.min * f, step); if (r.max != null) r.max = roundLoad(r.max * f, step); }); redraw(api); },
      kg: (b, e, api) => { read(api); const d = +b.dataset.v; rows.forEach(r => { if (r.min != null) r.min = Math.max(0, r.min + d); if (r.max != null) r.max = Math.max(0, r.max + d); }); redraw(api); },
      reset: (b, e, api) => { read(api); const r = rows[+b.dataset.k]; r.min = r.base.min; r.max = r.base.max; redraw(api); },
      resetAll: (b, e, api) => { rows.forEach(r => { r.min = r.base.min; r.max = r.base.max; }); redraw(api); },
      save: (b, e, api) => {
        read(api); for (const r of rows) { for (const v of [r.min, r.max]) if (v != null && (v < 0 || v > 400)) { toast(L('Charge invalide (0–400 kg).', 'Invalid load (0–400 kg).'), 'err'); return; } if (r.min == null && r.max != null) r.min = r.max; if (r.min != null && r.max != null && r.max < r.min) [r.min, r.max] = [r.max, r.min]; }
        let n = 0; rows.forEach(r => { const same = r.base.calculable && r.min === r.base.min && (r.max ?? r.min) === r.base.max; if (r.min == null || same) { if (r.i.loadMin != null) n++; r.i.loadMin = null; r.i.loadMax = null; } else { if (r.i.loadMin !== r.min || r.i.loadMax !== (r.max ?? r.min)) n++; r.i.loadMin = r.min; r.i.loadMax = r.max ?? r.min; } });
        (s.history = s.history || []).push({ ts: new Date().toISOString(), msg: L('Charges du jour ajustées', 'Today\'s loads adjusted') });
        // Propagate to an ongoing workout of this session (sets not yet validated only)
        const w = BP.S.activeWorkout; let upd = 0;
        if (w && w.sessionId === s.id) w.entries.forEach(en => { const it2 = s.items.find(x => x.id === en.itemId); if (!it2) return; const lo = itemLoads(it2); if (!lo.calculable) return; const open = en.sets.filter(x => !x.done); const nSets = it2.sets || 1; open.forEach(x => { const k = Math.min(nSets - 1, Math.floor((x.n - 1) / (en.perSide ? 2 : 1))); x.plannedLoad = roundLoad(lo.min + (lo.max - lo.min) * (nSets > 1 ? k / (nSets - 1) : 1)); x.load = x.plannedLoad; upd++; }); });
        commit(L(`Charges du jour ajustées : ${s.title} (${s.date})`, `Today's loads adjusted: ${s.title} (${s.date})`)); api.close(); UI.refresh();
        toast(n ? L(`Charges enregistrées${upd ? ` · ${upd} série(s) de la séance en cours mises à jour` : ''}`, `Loads saved${upd ? ` · ${upd} set(s) of the ongoing session updated` : ''}`) : L('Aucun changement', 'No change'), n ? 'ok' : 'warn');
      } } });
}
Object.assign(BP, { dayLoadsEditor, macroDatesEditor, sessionEditor, sessionModal, moveSession, insertWeeks, removeWeek, sessionDetail });
