/* ================================================================
   BARPATH — UI shell: router, navigation, modals, forms, search
   ================================================================ */
const UI = BP.ui = {};
BP.views = {};
const isCoach = () => BP.S.settings.mode !== 'athlete';

const ROUTES = () => [
  { g: L('Pilotage', 'Command'), items: [['overview', 'home', 'Overview'], ['road', 'target', 'Road to Qualification'], ['periodization', 'layers', 'Periodization', 'coach'], ['planner', 'calendar', 'Training Planner'], ['log', 'play', 'Training Log']] },
  { g: L('Analyse', 'Analysis'), items: [['analytics', 'chart', 'Performance Analytics'], ['technical', 'scan', 'Technical Analysis'], ['physical', 'core', 'Physical Preparation'], ['recovery', 'heart', 'Recovery & Readiness']] },
  { g: L('Vidéo', 'Video'), items: [['analyse', 'scan', L('Analyse vidéo', 'Video analysis')], ['videos', 'film', L('Vidéothèque', 'Video library')], ['motion', 'path', L('Analyse détaillée', 'Detailed analysis')], ['lab', 'compare', L('Comparaison', 'Comparison')], ['intel', 'brain', 'Athlete Intelligence']] },
  { g: L('Compétition & coaching', 'Competition & coaching'), items: [['competition', 'trophy', 'Competition Center'], ['review', 'review', 'Coaching Review', 'coach'], ['export', 'export', 'Export Studio']] },
  { g: L('Ressources', 'Resources'), items: [['library', 'book', 'Exercise Library'], ['profile', 'user', 'Athlete Profile'], ['settings', 'settings', 'Settings'], ['install', 'phone', L('Installer BARPATH', 'Install BARPATH')]] },
];
const TABS = [['overview', 'home', 'Home'], ['planner', 'calendar', 'Planner'], ['log', 'play', 'Train'], ['analyse', 'scan', 'Vidéo'], ['more', 'more', 'More']];
const routeAllowed = r => { for (const g of ROUTES()) for (const i of g.items) if (i[0] === r) return !(i[3] === 'coach' && !isCoach()); return false; };

UI.shell = function () {
  document.body.innerHTML = `
  <a href="#main" class="btn sm" style="position:absolute;left:-999px" onfocus="this.style.left='8px'" onblur="this.style.left='-999px'">${L('Aller au contenu', 'Skip to content')}</a>
  <div class="app">
    <aside class="sidebar" aria-label="Navigation">
      <div class="brand">${logoSVG()}<div><b>BARPATH</b><span>Weightlifting Performance Studio</span></div></div>
      <div id="athSwitch"></div>
      <nav id="sideNav"></nav>
      <div class="side-foot">
        <div class="mode-pill" role="group" aria-label="${L('Mode', 'Mode')}"><button data-mode="coach">Coach</button><button data-mode="athlete">Athlete</button></div>
        <div class="row between"><div class="save-ind" id="saveInd"><i></i><span></span></div>
        <div class="seg" style="padding:2px"><button data-lang="fr" style="padding:4px 9px;min-height:26px">FR</button><button data-lang="en" style="padding:4px 9px;min-height:26px">EN</button></div></div>
      </div>
    </aside>
    <main class="main" id="main" tabindex="-1">
      <header class="topbar" id="topbar">
        <div class="title"><h1 id="vTitle"></h1><span class="meta" id="vSub"></span></div>
        <div class="search" role="search"><svg viewBox="0 0 24 24">${IC.search}</svg><input id="gSearch" type="search" placeholder="${L('Rechercher séance, exercice, performance…', 'Search session, exercise, performance…')}" aria-label="${L('Recherche globale', 'Global search')}" autocomplete="off"><div class="search-results hidden" id="gResults"></div></div>
        <div class="mobile-top-actions"><button class="btn icon" data-gact="search" aria-label="${L('Rechercher', 'Search')}">${icon('search')}</button></div>
      </header>
      <div id="view" class="view"></div>
    </main>
    <nav class="tabbar" id="tabbar" aria-label="${L('Navigation principale', 'Main navigation')}"></nav>
  </div>`;
  UI.renderNav();
  $$('[data-mode]').forEach(b => b.onclick = () => UI.setMode(b.dataset.mode));
  $$('[data-lang]').forEach(b => b.onclick = () => UI.setLang(b.dataset.lang));
  const gs = $('#gSearch'); gs.addEventListener('input', debounce(() => UI.search(gs.value, $('#gResults')), 140));
  gs.addEventListener('keydown', e => { if (e.key === 'Escape') { gs.value = ''; $('#gResults').classList.add('hidden'); } if (e.key === 'ArrowDown') { const f = $('#gResults button'); f && f.focus(); e.preventDefault(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#gResults') && $('#gResults').classList.add('hidden'); });
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); window.innerWidth > 900 ? gs.focus() : UI.searchModal(); } });
  $('.mobile-top-actions [data-gact=search]').onclick = () => UI.searchModal();
  window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
  window.addEventListener('hashchange', () => UI.route());
  UI.updateSaveIndicator();
};
UI.renderNav = function () {
  const cur = UI.current;
  $('#sideNav').innerHTML = ROUTES().map(g => { const its = g.items.filter(i => !(i[3] === 'coach' && !isCoach())); return its.length ? `<div class="nav-group">${esc(g.g)}</div>` + its.map(i => `<a class="nav-item ${cur === i[0] ? 'active' : ''}" href="#/${i[0]}" ${cur === i[0] ? 'aria-current="page"' : ''}>${icon(i[1])}<span>${esc(i[2])}</span></a>`).join('') : ''; }).join('');
  const more = !TABS.slice(0, 4).some(t => t[0] === cur);
  $('#tabbar').innerHTML = TABS.map(t => `<button class="${(t[0] === cur || (t[0] === 'more' && more)) ? 'on' : ''}" data-tab="${t[0]}" aria-label="${t[2]}">${icon(t[1])}<span>${t[2]}</span></button>`).join('');
  $$('#tabbar [data-tab]').forEach(b => b.onclick = () => b.dataset.tab === 'more' ? UI.moreSheet() : UI.go(b.dataset.tab));
  $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === BP.S.settings.mode));
  $$('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === BP.lang));
  const a = ath(); const list = BP.S.athletes;
  $('#athSwitch').innerHTML = `<button class="list-btn" style="padding:9px 10px;margin-bottom:6px" data-gact="ath"><div class="avatar" style="width:36px;height:36px;border-radius:11px;font-size:14px">${a.photo ? `<img src="${a.photo}" alt="">` : esc((athName(a)[0] || 'A').toUpperCase())}</div><div style="min-width:0;flex:1"><b style="font-size:13.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(athName(a))}</b><small>${esc(a.category || '')} · ${list.length} ${L('profil', 'profile')}${list.length > 1 ? 's' : ''}</small></div>${icon('down')}</button>`;
  $('#athSwitch [data-gact=ath]').onclick = () => UI.athleteSwitcher();
};
UI.go = (r, params = {}) => { const q = new URLSearchParams(params).toString(); location.hash = '#/' + r + (q ? '?' + q : ''); };
UI.route = function () {
  const h = location.hash.replace(/^#\/?/, ''); let [r, q] = h.split('?'); r = r || 'overview';
  if (!BP.views[r] || !routeAllowed(r)) r = 'overview';
  UI.params = Object.fromEntries(new URLSearchParams(q || ''));
  const prev = UI.current; UI.current = r; if (prev && BP.views[prev] && BP.views[prev].unmount) BP.views[prev].unmount();
  UI.renderNav(); UI.render(prev !== r);
};
UI.render = function (scrollTop = false) {
  const v = BP.views[UI.current]; const el = $('#view');
  $('#vTitle').textContent = typeof v.title === 'function' ? v.title() : v.title;
  const a = ath(), m = macroOf(), cw = currentWeek();
  $('#vSub').textContent = [athName(a), a.category, m && cw && cw.week ? `S${cw.n} · ${cw.week.phase}` : (cw && cw.before ? L(`Début dans ${cw.days} j`, `Starts in ${cw.days} d`) : ''), isCoach() ? L('Mode Coach', 'Coach mode') : L('Mode Athlète', 'Athlete mode')].filter(Boolean).join(' · ');
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  try { el.innerHTML = v.render(UI.params) || ''; v.mount && v.mount(el, UI.params); }
  catch (err) { console.error(err); el.innerHTML = `<div class="card"><h3>${L('Erreur d\'affichage', 'Display error')}</h3><p class="muted">${esc(err.message)}</p></div>`; }
  bindActs(el, v.actions || {});
  document.title = `BARPATH — ${$('#vTitle').textContent}`;
  if (scrollTop) window.scrollTo(0, 0);
};
UI.refresh = () => UI.render(false);
function bindActs(root, actions) {
  if (root._bpActs) root.removeEventListener('click', root._bpActs);
  root._bpActs = e => { const b = e.target.closest('[data-act]'); if (!b || !root.contains(b)) return; const fn = actions[b.dataset.act]; if (fn) { e.preventDefault(); fn(b, e); } };
  root.addEventListener('click', root._bpActs);
}
UI.setMode = m => { BP.S.settings.mode = m; commit(); toast(m === 'coach' ? L('Mode Coach : tous les outils de programmation et d\'analyse', 'Coach mode: all programming & analysis tools') : L('Mode Athlète : programmes, saisie et suivi individuel', 'Athlete mode: programs, logging and personal tracking')); UI.route(); };
UI.setLang = l => { BP.lang = l; localStorage.setItem('bp_lang', l); document.documentElement.lang = l; UI.shell(); UI.route(); };
UI.updateSaveIndicator = () => { const e = $('#saveInd'); if (!e) return; e.classList.toggle('err', !BP.storage.ok); e.querySelector('span').textContent = !BP.storage.ok ? L('Stockage indisponible', 'Storage unavailable') : BP.storage.lastSaved ? L('Sauvegardé ', 'Saved ') + new Date(BP.storage.lastSaved).toLocaleTimeString(BP.lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }) : L('Local', 'Local'); };

/* ---------- Modals ---------- */
UI.modal = function ({ title, sub = '', body = '', foot = '', size = '', actions = {}, onMount, onClose, label }) {
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', label || title || 'Dialog');
  ov.innerHTML = `<div class="modal ${size}"><div class="modal-h"><div><h2>${esc(title || '')}</h2>${sub ? `<small>${sub}</small>` : ''}</div><button class="btn icon sm ghost" data-close aria-label="${L('Fermer', 'Close')}">${icon('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  const prevFocus = document.activeElement; document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const close = (res) => { ov.remove(); if (!$('.overlay')) document.body.style.overflow = ''; onClose && onClose(res); prevFocus && prevFocus.focus && prevFocus.focus(); };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) close(); });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const api = { el: ov, close, body: $('.modal-b', ov), set: html => { $('.modal-b', ov).innerHTML = html; } };
  bindActs(ov, Object.fromEntries(Object.entries(actions).map(([k, f]) => [k, (b, e) => f(b, e, api)])));
  onMount && onMount(api);
  setTimeout(() => { const f = $('input:not([type=hidden]),select,textarea,button:not([data-close])', $('.modal-b', ov)) || $('[data-close]', ov); f && f.focus({ preventScroll: true }); }, 30);
  return api;
};
UI.confirm = (msg, { ok = L('Confirmer', 'Confirm'), danger = false, title = L('Confirmation', 'Confirmation') } = {}) => new Promise(res => {
  let done = false; const m = UI.modal({ title, size: 'narrow', body: `<p>${msg}</p>`, foot: `<button class="btn" data-act="no">${L('Annuler', 'Cancel')}</button><button class="btn ${danger ? 'fail' : 'primary'}" data-act="yes">${esc(ok)}</button>`, actions: { yes: (b, e, api) => { done = true; api.close(); res(true); }, no: (b, e, api) => { api.close(); } }, onClose: () => { if (!done) res(false); } });
});
UI.prompt = (title, { label = '', value = '', type = 'text', ok = L('Valider', 'OK') } = {}) => new Promise(res => {
  let done = false; UI.modal({ title, size: 'narrow', body: `<label class="f">${esc(label)}<input class="input" id="pIn" type="${type}" value="${esc(value)}"></label>`, foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${esc(ok)}</button>`, actions: { ok: (b, e, api) => { done = true; const v = $('#pIn', api.el).value; api.close(); res(v); } }, onMount: api => $('#pIn', api.el).addEventListener('keydown', e => { if (e.key === 'Enter') { done = true; const v = e.target.value; api.close(); res(v); } }), onClose: () => { if (!done) res(null); } });
});

/* ---------- Form helpers ---------- */
const fld = (label, name, value, type = 'text', attrs = '') => type === 'textarea' ? `<label class="f">${esc(label)}<textarea class="input" name="${name}" ${attrs}>${esc(value ?? '')}</textarea></label>` : `<label class="f">${esc(label)}<input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${type === 'number' ? 'inputmode="decimal" step="any"' : ''} ${attrs}></label>`;
const sel = (label, name, value, opts, attrs = '') => `<label class="f">${esc(label)}<select class="input" name="${name}" ${attrs}>${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select></label>`;
function readForm(root) { const o = {}; $$('[name]', root).forEach(i => { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'number') o[i.name] = num(i.value); else o[i.name] = i.value; }); return o; }
function validateNumbers(root, rules) { let ok = true; for (const [name, [mn, mx, req]] of Object.entries(rules)) { const i = $(`[name="${name}"]`, root); if (!i) continue; const v = num(i.value); const bad = (req && v === null) || (v !== null && ((mn != null && v < mn) || (mx != null && v > mx))); i.classList.toggle('invalid', bad); if (bad) ok = false; } if (!ok) toast(L('Certaines valeurs sont invalides.', 'Some values are invalid.'), 'err'); return ok; }
const chipColor = c => ({ snatch: 'blue', clean: 'teal', jerk: 'violet', strength: 'navy', phys: 'amber', recovery: 'mint', comp: 'blue', alert: 'coral' }[c] || '');
const kpi = (label, value, unit = '', sub = '', opts = {}) => `<div class="card kpi ${opts.cls || ''}">${opts.spark || ''}<div class="kpi-l">${opts.dot ? `<span class="dot" style="background:${opts.dot}"></span>` : ''}${esc(label)}</div><div class="kpi-v num" data-count="${typeof value === 'number' ? value : ''}">${value === null || value === undefined ? '—' : esc(String(value))}${value !== null && value !== undefined && unit ? `<small>${esc(unit)}</small>` : ''}</div><div class="kpi-s">${sub}</div></div>`;
UI.animateCounts = root => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; $$('[data-count]', root).forEach(el => { const tgt = parseFloat(el.dataset.count); if (!Number.isFinite(tgt) || tgt === 0) return; const first = el.firstChild; if (!first || first.nodeType !== 3) return; const dec = (String(first.textContent).match(/[.,](\d+)/) || [, ''])[1].length; const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 650); first.textContent = fmtN(tgt * (1 - Math.pow(1 - k, 3)), dec); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }); };

/* ---------- Athlete switcher ---------- */
UI.athleteSwitcher = function () {
  const body = () => `<div class="stack">${BP.S.athletes.map(a => `<button class="list-btn" data-act="pick" data-id="${a.id}"><div class="avatar" style="width:42px;height:42px;border-radius:13px;font-size:16px">${a.photo ? `<img src="${a.photo}" alt="">` : esc((athName(a)[0] || 'A').toUpperCase())}</div><div style="flex:1"><b>${esc(athName(a))}</b><small style="display:block">${esc(a.category || '')} · PR ${a.prs.snatch ?? '—'} / ${a.prs.cj ?? '—'} kg</small></div>${a.id === BP.S.activeAthleteId ? `<span class="chip blue">${L('Actif', 'Active')}</span>` : ''}</button>`).join('')}</div>`;
  UI.modal({ title: L('Athlètes', 'Athletes'), size: 'narrow', body: body(), foot: isCoach() ? `<button class="btn primary" data-act="new">${icon('plus')}${L('Nouvel athlète', 'New athlete')}</button>` : '', actions: {
    pick: (b, e, api) => { BP.S.activeAthleteId = b.dataset.id; commit(); api.close(); UI.route(); toast(L('Profil actif : ', 'Active profile: ') + athName()); },
    new: async (b, e, api) => { api.close(); UI.newAthlete(); } } });
};
UI.newAthlete = function () {
  UI.modal({ title: L('Créer un athlète', 'Create athlete'), body: `<div class="form-grid">${fld(L('Prénom', 'First name'), 'firstName', '')}${fld(L('Nom', 'Last name'), 'lastName', '')}${fld(L('Catégorie', 'Category'), 'category', '')}${fld(L('Âge', 'Age'), 'age', '', 'number')}${fld('PR Snatch (kg)', 'snatch', '', 'number')}${fld('PR Clean & Jerk (kg)', 'cj', '', 'number')}${fld(L('Objectif de total (kg)', 'Target total (kg)'), 'qualification', '', 'number')}${fld(L('Date de compétition', 'Competition date'), 'compDate', '', 'date')}</div>
  <label class="switch mt"><input type="checkbox" name="copyPlan" checked> ${L('Dupliquer le programme de l\'athlète actif (séances planifiées uniquement, sans historique)', 'Duplicate the active athlete\'s program (planned sessions only, no history)')}</label>`,
    foot: `<button class="btn" data-close>${L('Annuler', 'Cancel')}</button><button class="btn primary" data-act="ok">${L('Créer', 'Create')}</button>`,
    actions: { ok: (b, e, api) => {
      const f = readForm(api.el); if (!validateNumbers(api.el, { snatch: [1, 400], cj: [1, 500], age: [8, 99], qualification: [1, 900] })) return;
      if (!f.firstName && !f.lastName) { toast(L('Indiquez au moins un nom.', 'Enter at least a name.'), 'err'); return; }
      const a = seedAthlete(); Object.assign(a, { firstName: f.firstName, lastName: f.lastName, category: f.category, age: f.age, constraints: '', availability: '', strengths: [], limiters: [], competitions: [], prHistory: [], goals: { qualification: f.qualification, prepMin: null, prepMax: null } });
      a.prs = { snatch: f.snatch, cj: f.cj, clean: null, jerk: null, backSquat: null, frontSquat: null, powerSnatch: null, powerClean: null };
      if (f.snatch) a.prHistory.push({ id: uid('pr'), lift: 'snatch', value: f.snatch, date: todayISO(), note: L('PR initial', 'Initial PR') }); if (f.cj) a.prHistory.push({ id: uid('pr'), lift: 'cj', value: f.cj, date: todayISO(), note: L('PR initial', 'Initial PR') });
      BP.S.athletes.push(a);
      const src = macroOf();
      if (f.copyPlan && src) { duplicateProgram(src.athleteId, a.id, f.compDate || src.compDate); }
      else { const start = mondayOf(todayISO()); const comp = f.compDate || addDays(start, 61); const { macro, sessions } = buildMacrocycle(a.id, start, comp); BP.S.macrocycles.push(macro); BP.S.sessions.push(...sessions); }
      const m = macroOf(a.id); BP.S.competitions.push(Object.assign(seedCompetition(a.id, m.compDate), { minima: f.qualification || null, targetTotal: f.qualification || null, plan: { snatch: [null, null, null], cj: [null, null, null] }, planNote: '' }));
      BP.S.milestones[a.id] = [];
      BP.S.activeAthleteId = a.id; commit(L('Création de l\'athlète ', 'Athlete created ') + athName(a)); api.close(); UI.route(); toast(L('Athlète créé', 'Athlete created'));
    } } });
};
function duplicateProgram(fromAid, toAid, compDate) {
  const src = macroOf(fromAid); const m = deepClone(src); m.id = uid('mac'); m.athleteId = toAid; m.mesocycles.forEach(x => x.id = uid('meso'));
  const delta = compDate && src.compDate ? diffDays(src.compDate, compDate) : 0; m.start = addDays(src.start, delta); m.compDate = addDays(src.compDate, delta);
  BP.S.macrocycles.push(m);
  sessionsOf(fromAid).forEach(s => { const c = deepClone(s); c.id = uid('ses'); c.athleteId = toAid; c.macroId = m.id; c.date = addDays(s.date, delta); c.status = 'planned'; c.items.forEach(i => i.id = uid('it')); BP.S.sessions.push(c); });
}
BP.duplicateProgram = duplicateProgram;

/* ---------- More sheet (mobile) ---------- */
UI.moreSheet = function () {
  const items = ROUTES().flatMap(g => g.items).filter(i => !TABS.some(t => t[0] === i[0]) && !(i[3] === 'coach' && !isCoach()));
  UI.modal({ title: L('Plus', 'More'), body: `<div class="grid g2" style="gap:8px">${items.map(i => `<button class="list-btn" data-act="go" data-r="${i[0]}">${icon(i[1])}<b style="font-size:13.5px">${esc(i[2])}</b></button>`).join('')}</div>
    <div class="divider"></div><div class="row between"><div class="mode-pill" style="flex:1"><button data-act="mode" data-m="coach" class="${isCoach() ? 'on' : ''}">Coach</button><button data-act="mode" data-m="athlete" class="${!isCoach() ? 'on' : ''}">Athlete</button></div>
    <div class="seg"><button data-act="lang" data-l="fr" class="${BP.lang === 'fr' ? 'on' : ''}">FR</button><button data-act="lang" data-l="en" class="${BP.lang === 'en' ? 'on' : ''}">EN</button></div></div>
    <button class="list-btn mt-s" data-act="ath">${icon('users')}<div><b>${esc(athName())}</b><small style="display:block">${L('Changer d\'athlète', 'Switch athlete')}</small></div></button>`,
    actions: { go: (b, e, api) => { api.close(); UI.go(b.dataset.r); }, mode: (b, e, api) => { api.close(); UI.setMode(b.dataset.m); }, lang: (b, e, api) => { api.close(); UI.setLang(b.dataset.l); }, ath: (b, e, api) => { api.close(); UI.athleteSwitcher(); } } });
};

/* ---------- Global search ---------- */
UI.searchIndex = function () {
  const out = []; const a = ath();
  ROUTES().flatMap(g => g.items).forEach(i => { if (routeAllowed(i[0])) out.push({ t: i[2], s: L('Module', 'Module'), go: () => UI.go(i[0]), k: i[2] }); });
  sessionsOf().forEach(s => out.push({ t: s.title, s: `${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} · S${s.week || '—'} · ${s.items.map(i => getEx(i.exId).name).slice(0, 3).join(', ')}`, k: s.title + ' ' + s.date + ' ' + fmtDate(s.date, { day: 'numeric', month: 'long' }) + ' ' + s.items.map(i => getEx(i.exId).name).join(' ') + ' ' + (s.notes || ''), go: () => UI.go('planner', { view: 'day', date: s.date }) }));
  BP.S.exercises.forEach(e => out.push({ t: e.name, s: L('Exercice · ', 'Exercise · ') + famName(e.cat), k: e.name + ' ' + famName(e.cat) + ' ' + (e.desc || ''), go: () => UI.go('library', { ex: e.id }) }));
  logsOf().forEach(l => { const best = l.entries.flatMap(e => e.sets.filter(s => s.done && SUCCESS(s.status)).map(s => s.load || 0)); out.push({ t: L('Séance réalisée — ', 'Logged session — ') + l.title, s: `${fmtDate(l.date)} · ${l.entries.length} ${L('exercices', 'exercises')}${best.length ? ' · max ' + Math.max(...best) + ' kg' : ''}`, k: 'réalisé logged performance ' + l.title + ' ' + l.date + ' ' + l.entries.map(e => e.name).join(' '), go: () => UI.go('log', { log: l.id }) }); });
  BP.S.reviews.filter(r => r.athleteId === a.id).forEach(r => out.push({ t: L('Revue S', 'Review W') + (r.week || ''), s: fmtDate(r.weekStart), k: 'revue review rapport report ' + (r.observations || '') + (r.priority || ''), go: () => UI.go('review', { id: r.id }) }));
  BP.S.competitions.filter(c => c.athleteId === a.id).forEach(c => out.push({ t: c.name, s: L('Compétition · ', 'Competition · ') + fmtDate(c.date), k: 'compétition competition ' + c.name + ' ' + (c.place || ''), go: () => UI.go('competition') }));
  a.prHistory.forEach(p => out.push({ t: `PR ${REF_LABEL()[p.lift] || p.lift} : ${p.value} kg`, s: p.date ? fmtDate(p.date) : L('Déclaré', 'Declared'), k: 'pr record ' + p.lift + ' ' + p.value, go: () => UI.go('profile') }));
  return out;
};
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
UI.search = function (q, box) {
  q = norm(q.trim()); if (!q) { box.classList.add('hidden'); return; }
  const terms = q.split(/\s+/); const res = UI.searchIndex().filter(o => { const k = norm(o.t + ' ' + o.k + ' ' + o.s); return terms.every(t => k.includes(t)); }).slice(0, 14);
  box.classList.remove('hidden');
  box.innerHTML = res.length ? res.map((r, i) => `<button data-i="${i}"><b>${esc(r.t)}</b><small>${esc(r.s)}</small></button>`).join('') : `<div style="padding:12px" class="muted">${L('Aucun résultat', 'No results')}</div>`;
  $$('button', box).forEach(b => { b.onclick = () => { res[b.dataset.i].go(); box.classList.add('hidden'); const i = $('#gSearch'); if (i) i.value = ''; const ov = b.closest('.overlay'); ov && ov.remove(); document.body.style.overflow = ''; }; b.onkeydown = e => { if (e.key === 'ArrowDown') { (b.nextElementSibling || b).focus(); e.preventDefault(); } if (e.key === 'ArrowUp') { (b.previousElementSibling || $('#gSearch')).focus(); e.preventDefault(); } }; });
};
UI.searchModal = function () { UI.modal({ title: L('Recherche', 'Search'), body: `<input class="input" id="mSearch" type="search" placeholder="${L('Séance, exercice, performance, rapport…', 'Session, exercise, performance, report…')}"><div class="search-results" id="mResults" style="position:static;box-shadow:none;border:0;margin-top:8px;max-height:none"></div>`, onMount: api => { const i = $('#mSearch', api.el); i.addEventListener('input', () => UI.search(i.value, $('#mResults', api.el))); } }); };

Object.assign(BP, { isCoach, fld, sel, readForm, validateNumbers, chipColor, kpi, bindActs });
