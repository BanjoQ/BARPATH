/* ================================================================
   BARPATH Motion Intelligence — shared UI helpers
   overlay renderer, SVG plots, labels, thumbnails, prepared analysis cache
   ================================================================ */
Object.assign(IC, {
  film: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3V4zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3V4z"/>',
  compare: '<rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  path: '<path d="M6 21c0-6 3-7 3-11S6 4 9 3"/><circle cx="9" cy="3" r="1.5"/><path d="M15 21c2-3 4-5 3-9"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M11 8v6M8 11h6"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
});
const MV = { cache: new Map() };
MV.simple = () => BP.S.settings.mode === 'athlete' || BP.S.motion.settings.view === 'simple';
MV.applyViewClass = () => document.body.classList.toggle('mi-simple', MV.simple());
MV.moveName = id => (BIO.move(id) || {}).name || id || L('Non renseigné', 'Not set');
MV.moveOpts = (withEmpty = true) => [...(withEmpty ? [['', L('— À déterminer —', '— To determine —')]] : []), ...BIO.MOVES.slice().sort((a, b) => a.prio - b.prio).map(m => [m.id, m.name])];
MV.lbl = (list, k) => ((list.find(x => x[0] === (k ?? '')) || [, k || '—'])[1]);
MV.dur = s => s == null || !Number.isFinite(s) ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${s < 60 ? '.' + Math.floor((s % 1) * 10) : ''}`;
MV.mb = b => b == null ? '—' : b >= 1073741824 ? fmtN(b / 1073741824, 2) + ' Go' : fmtN(b / 1048576, 1) + ' Mo';
MV.confDot = lvl => `<span class="conf-dot conf-${lvl || 'na'}" title="${esc(MV.confName(lvl))}"></span>`;
MV.confName = lvl => ({ high: L('Confiance élevée', 'High confidence'), medium: L('Confiance moyenne', 'Medium confidence'), low: L('Confiance faible', 'Low confidence'), na: L('Non évaluable', 'Not assessable') }[lvl] || '—');
MV.stChip = st => { const S = SCORE.STATUS()[st] || SCORE.STATUS().na; return `<span class="chip ${S[1] || ''}">${esc(S[0])}</span>`; };
MV.statusChips = v => MA.statusOf(v).map(k => { const s = MA.STATUS()[k]; return `<span class="chip ${s[1]}">${esc(s[0])}</span>`; }).join('');
MV.dateTxt = v => v.realDate ? (v.realDatePrecision === 'year' ? v.realDate.slice(0, 4) : v.realDatePrecision === 'month' ? v.realDate.slice(0, 7) : fmtDate(v.realDate)) + (v.realDatePrecision && v.realDatePrecision !== 'day' ? ' ≈' : '') : L('Date réelle inconnue', 'Real date unknown');
MV.hydrateThumbs = root => { $$('img[data-thumb]', root).forEach(async img => { const d = await MA.thumb(img.dataset.thumb); if (d) img.src = d; else img.replaceWith(Object.assign(document.createElement('span'), { innerHTML: icon('film') })); }); };
MV.mqsColor = v => v == null ? '#94A3B8' : v >= 80 ? '#00B894' : v >= 60 ? '#F4A340' : '#E45D6B';
MV.fmtM = (A, id, v) => { const r = BIO.reg(id); return MI.fmtVal(v, r ? r.unit : '', A.result ? A.result.unit : 'm'); };
/* ---------- Prepared analysis (raw + series + pixel paths), cached ---------- */
MV.prep = async function (A, force = false) {
  if (!force && MV.cache.has(A.id) && MV.cache.get(A.id).at === A.updatedAt) return MV.cache.get(A.id);
  const raw = await MA.loadRaw(A.id).catch(() => null); if (!raw) return null; return MV.prepRaw(A, raw); };
MV.prepRaw = function (A, raw) { const out = BIO.compute(A, raw); const S = out.S; const n = raw.t.length;
  const bx = [], by = []; for (let i = 0; i < n; i++) { const m = raw.manualBar && raw.manualBar[i]; bx.push(m ? m[0] : raw.bar.x[i]); by.push(m ? m[1] : raw.bar.y[i]); }
  const fx = SIG.fillGaps(raw.t, bx, 0.06), fy = SIG.fillGaps(raw.t, by, 0.06); const hw = SIG.halfWin(SIG.medianDt(raw.t), 0.06, 2, 10);
  const sx = SIG.localPoly(raw.t, fx.y, hw).s, sy = SIG.localPoly(raw.t, fy.y, hw).s;
  if (raw.cam && A.calib.camComp) for (let i = 0; i < n; i++) if (raw.cam.dx[i] != null && sx[i] != null) { sx[i] -= raw.cam.dx[i]; sy[i] -= raw.cam.dy[i]; }
  const P = { at: A.updatedAt, raw, S, reps: A.result ? A.result.reps : out.reps, bx, by, sx, sy, n };
  MV.cache.set(A.id, P); if (MV.cache.size > 6) MV.cache.delete(MV.cache.keys().next().value); return P;
};
MV.idxAt = (P, mt) => { const t = P.raw.t; let lo = 0, hi = t.length - 1; if (mt <= t[0]) return 0; if (mt >= t[hi]) return hi; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m] <= mt) lo = m; else hi = m; } return (mt - t[lo] < t[hi] - mt) ? lo : hi; };
MV.repAt = (P, k) => { let r = P.reps.findIndex(r => k >= r.w.a && k <= r.w.b); if (r < 0 && P.reps.length) { let best = 0, bd = Infinity; P.reps.forEach((x, i) => { const d = Math.min(Math.abs(k - x.w.a), Math.abs(k - x.w.b)); if (d < bd) { bd = d; best = i; } }); r = best; } return r; };
MV.OVERLAYS = () => [['path', L('Trajectoire', 'Bar path')], ['pathRaw', L('Trajectoire brute', 'Raw path'), 1], ['phaseColor', L('Couleur par phase', 'Phase colours')], ['bar', L('Barre', 'Bar')], ['skeleton', L('Squelette', 'Skeleton')], ['joints', L('Articulations', 'Joints'), 1], ['angles', L('Angles', 'Angles')], ['vel', L('Vecteur vitesse', 'Velocity vector'), 1], ['vertical', L('Verticale de référence', 'Reference vertical')], ['midfoot', L('Ligne médio-pied', 'Mid-foot line'), 1], ['ghost', L('Référence (fantôme)', 'Reference (ghost)'), 1], ['events', L('Événements', 'Events')], ['trail', L('Traînée (0,5 s)', 'Trail (0.5 s)'), 1]];
MV.ovDefaults = () => ({ path: true, pathRaw: false, phaseColor: true, bar: true, skeleton: true, joints: false, angles: true, vel: false, vertical: true, midfoot: false, ghost: false, events: true, trail: false });
/* Draw overlays. g: 2D context; T: {s, ox, oy} maps video px -> canvas px. */
MV.draw = function (g, P, A, k, ov, T, extra = {}) {
  const s = T.s, X = x => T.ox + x * s, Y = y => T.oy + y * s; const lw = Math.max(1.5, 2.2 * (T.dpr || 1));
  const repI = MV.repAt(P, k); const rep = P.reps[repI]; const phCol = i => { if (!rep || !ov.phaseColor) return '#628BFF'; const ph = BIO.phaseAt(rep, i); return ph ? BIO.PHASE_COLORS[ph] || '#628BFF' : 'rgba(98,139,255,.55)'; };
  const i0 = rep ? rep.w.a : 0, i1 = rep ? rep.w.b : P.n - 1;
  if (ov.vertical && P.sx[i0] != null) { g.save(); g.setLineDash([6 * (T.dpr || 1), 6 * (T.dpr || 1)]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2 * (T.dpr || 1); const rot = (A.calib.verticalDeg || 0) * Math.PI / 180; const x0 = X(P.sx[i0]), y0 = Y(P.sy[i0]); const L0 = 2000 * s; g.beginPath(); g.moveTo(x0 - Math.sin(rot) * L0, y0 - Math.cos(rot) * L0); g.lineTo(x0 + Math.sin(rot) * L0, y0 + Math.cos(rot) * L0); g.stroke(); g.restore(); }
  if (ov.ghost && extra.ghost) { const G = extra.ghost; g.save(); g.strokeStyle = 'rgba(244,163,64,.85)'; g.lineWidth = lw; g.setLineDash([4 * (T.dpr || 1), 4 * (T.dpr || 1)]); g.beginPath(); let st = false; const dx = P.sx[i0] - G.x0, dy = P.sy[i0] - G.y0; G.pts.forEach(p => { if (!p) { st = false; return; } st ? g.lineTo(X(p[0] + dx), Y(p[1] + dy)) : (g.moveTo(X(p[0] + dx), Y(p[1] + dy)), st = true); }); g.stroke(); g.restore(); }
  const drawPath = (xs, ys, raw, upto) => { g.save(); g.lineWidth = raw ? 1 * (T.dpr || 1) : lw; g.lineJoin = 'round'; g.lineCap = 'round'; const from = ov.trail ? Math.max(i0, upto - Math.round(0.5 / (P.S.dt || 1 / 60))) : i0; let prev = null;
    for (let i = from; i <= upto && i <= i1; i++) { if (xs[i] == null) { prev = null; continue; } const p = [X(xs[i]), Y(ys[i])]; if (prev) { g.strokeStyle = raw ? 'rgba(255,255,255,.6)' : phCol(i); g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(p[0], p[1]); g.stroke(); } prev = p; } g.restore(); };
  if (ov.pathRaw) drawPath(P.bx, P.by, true, extra.full ? i1 : k);
  if (ov.path) drawPath(P.sx, P.sy, false, extra.full ? i1 : k);
  if (ov.events && rep) { g.save(); g.font = `600 ${11 * (T.dpr || 1)}px ${EXF}`; for (const [ev, i] of Object.entries(rep.ev)) { if (i == null || i > k || P.sx[i] == null) continue; const x = X(P.sx[i]), y = Y(P.sy[i]); g.fillStyle = '#fff'; g.strokeStyle = BIO.PHASE_COLORS[BIO.phaseAt(rep, i)] || '#4263EB'; g.lineWidth = 2 * (T.dpr || 1); g.beginPath(); g.arc(x, y, 3.5 * (T.dpr || 1), 0, 7); g.fill(); g.stroke(); } g.restore(); }
  // pose
  const pose = P.S.pose; if (pose && (ov.skeleton || ov.joints || ov.angles)) { const ser = pose.series; const pt = nm => { const q = ser[typeof nm === 'number' ? POSE.NAMES[nm] : nm]; if (!q || q.xf[k] == null) return null; return [X(q.xf[k]), Y(q.yf[k]), q.status[k]]; };
    if (ov.skeleton) { g.save(); g.lineWidth = lw; g.lineCap = 'round'; for (const [a, b] of POSE.SKELETON) { const p = pt(a), q = pt(b); if (!p || !q) continue; const low = ['low', 'interpolated', 'missing'].includes(p[2]) || ['low', 'interpolated', 'missing'].includes(q[2]); g.strokeStyle = low ? 'rgba(14,165,183,.4)' : 'rgba(14,165,183,.95)'; g.setLineDash(low ? [4, 4] : []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } g.restore(); }
    if (ov.joints) { g.save(); for (const nm of POSE.KEY) { const p = pt(nm); if (!p) continue; g.fillStyle = p[2] === 'manual' ? '#F4A340' : '#fff'; g.strokeStyle = '#0EA5B7'; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 3.2 * (T.dpr || 1), 0, 7); g.fill(); g.stroke(); } g.restore(); }
    if (ov.angles) { const a = BIO.angles(P.S, A, k); const sd = P.S.side ? P.S.side.side : 'left'; g.save(); g.font = `700 ${12 * (T.dpr || 1)}px ${EXF}`; const lab = (nm, v) => { const p = pt(sd + '_' + nm); if (!p || v == null) return; const t = Math.round(v) + '°'; const w = g.measureText(t).width + 10 * (T.dpr || 1); g.fillStyle = 'rgba(15,26,51,.72)'; rr(g, p[0] + 8 * (T.dpr || 1), p[1] - 9 * (T.dpr || 1), w, 18 * (T.dpr || 1), 6 * (T.dpr || 1)); g.fill(); g.fillStyle = '#fff'; g.fillText(t, p[0] + 13 * (T.dpr || 1), p[1] + 4 * (T.dpr || 1)); }; lab('knee', a.knee); lab('hip', a.hip); lab('elbow', a.elbow); g.restore(); }
    if (ov.midfoot) { const he = pt((P.S.side ? P.S.side.side : 'left') + '_heel'), to = pt((P.S.side ? P.S.side.side : 'left') + '_foot_index'); if (he && to) { const mx = (he[0] + to[0]) / 2; g.save(); g.strokeStyle = 'rgba(244,163,64,.8)'; g.setLineDash([5, 5]); g.lineWidth = 1.2 * (T.dpr || 1); g.beginPath(); g.moveTo(mx, 0); g.lineTo(mx, 99999); g.stroke(); g.restore(); } } }
  // bar marker
  const bxk = P.sx[k] != null ? P.sx[k] : P.bx[k], byk = P.sx[k] != null ? P.sy[k] : P.by[k];
  if (ov.bar && bxk != null) { const r = (A.calib.discPx || 20) * s; const st = P.raw.bar.status[k]; g.save(); g.strokeStyle = P.raw.manualBar && P.raw.manualBar[k] ? '#F4A340' : st === 'lost' ? '#E45D6B' : '#fff'; g.lineWidth = 2 * (T.dpr || 1); g.beginPath(); g.arc(X(bxk), Y(byk), r, 0, 7); g.stroke(); g.fillStyle = '#4263EB'; g.beginPath(); g.arc(X(bxk), Y(byk), 4 * (T.dpr || 1), 0, 7); g.fill(); g.restore(); }
  if (ov.vel && bxk != null && P.S.vx[k] != null) { const sc = 60 * (T.dpr || 1) / (P.S.unit === 'm' ? 1 : P.S.unit === 'D' ? 2 : 300); const vx = P.S.vx[k] * (A.calib.facing || 1), vy = -P.S.vy[k]; g.save(); g.strokeStyle = '#8057E8'; g.lineWidth = 3 * (T.dpr || 1); g.beginPath(); g.moveTo(X(bxk), Y(byk)); g.lineTo(X(bxk) + vx * sc, Y(byk) + vy * sc); g.stroke(); g.restore(); }
};
/* ---------- SVG plots ---------- */
MV.niceTicks = (lo, hi, n = 4) => { if (!(hi > lo)) { hi = lo + 1; } const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))); const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) || 10 * mag; const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step; const t = []; for (let v = a; v <= b + step * 1e-9; v += step) t.push(+v.toFixed(10)); return { lo: a, hi: b, step, t }; };
MV.fmtTick = (v, step) => fmtN(v, step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0);
/* series: [{x:[], y:[], color, name, dashed, width}] ; events: [{x, label, color}] ; spans: [{x0,x1,color,label}] */
MV.plot = function ({ series, events = [], spans = [], height = 200, xLabel = '', yLabel = '', equal = false, invertY = false, cursorId = '', seek = true, yRef = [], xFmt, yFmt, width }) {
  const W = width || (equal ? 380 : 640), H = height, pl = 52, pr = 12, pt = 12, pb = 30; const xs = [], ys = [];
  series.forEach(s => s.x.forEach((x, i) => { if (x != null && s.y[i] != null && Number.isFinite(x) && Number.isFinite(s.y[i])) { xs.push(x); ys.push(s.y[i]); } }));
  if (!xs.length) return `<div class="empty" style="min-height:${H}px">${icon('chart')}<b>${L('Données non disponibles', 'Data not available')}</b></div>`;
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys, ...yRef.map(r => r.y)), y1 = Math.max(...ys, ...yRef.map(r => r.y));
  if (equal) { const iw = W - pl - pr, ih = H - pt - pb; const sx = (x1 - x0) / iw, sy = (y1 - y0) / ih; const k = Math.max(sx, sy) || 1; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - k * iw / 2; x1 = cx + k * iw / 2; y0 = cy - k * ih / 2; y1 = cy + k * ih / 2; }
  const tx = MV.niceTicks(x0, x1, 6), ty = MV.niceTicks(y0, y1, 4); if (!equal) { x0 = Math.min(x0, tx.lo); x1 = Math.max(x1, tx.hi); y0 = ty.lo; y1 = ty.hi; }
  const X = x => pl + (x - x0) / (x1 - x0 || 1) * (W - pl - pr), Y = y => invertY ? pt + (y - y0) / (y1 - y0 || 1) * (H - pt - pb) : H - pb - (y - y0) / (y1 - y0 || 1) * (H - pt - pb);
  let svg = `<svg class="mi-plot" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${equal ? 'xMidYMid meet' : 'none'}" style="width:100%;${equal ? `max-width:${W}px;margin:0 auto;aspect-ratio:${W}/${H};height:auto` : `height:${H}px`};display:block;overflow:visible" ${seek ? `data-seekplot="1" data-x0="${x0}" data-x1="${x1}" data-pl="${pl}" data-pr="${pr}" data-w="${W}"` : ''}>`;
  spans.forEach(s => { if (s.x0 == null || s.x1 == null) return; svg += `<rect x="${X(s.x0)}" y="${pt}" width="${Math.max(0, X(s.x1) - X(s.x0))}" height="${H - pt - pb}" fill="${s.color}" opacity=".08"/>`; });
  ty.t.filter(v => v >= y0 - 1e-9 && v <= y1 + 1e-9).forEach(v => { svg += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(20,32,57,.07)"/><text x="${pl - 6}" y="${Y(v) + 3.5}" font-size="10" text-anchor="end" fill="#64748B">${(yFmt || (z => MV.fmtTick(z, ty.step)))(v)}</text>`; });
  tx.t.filter(v => v >= x0 - 1e-9 && v <= x1 + 1e-9).forEach(v => { svg += `<text x="${X(v)}" y="${H - pb + 14}" font-size="10" text-anchor="middle" fill="#64748B">${(xFmt || (z => MV.fmtTick(z, tx.step)))(v)}</text>`; });
  if (!invertY && y0 < 0 && y1 > 0) svg += `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(20,32,57,.25)"/>`;
  yRef.forEach(r => { svg += `<line x1="${pl}" x2="${W - pr}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${r.color || '#F4A340'}" stroke-dasharray="5 4"/><text x="${W - pr}" y="${Y(r.y) - 4}" font-size="10" text-anchor="end" fill="${r.color || '#B56A10'}">${esc(r.label || '')}</text>`; });
  let lastLx = -1e9, row = 0; events.slice().sort((a, b) => a.x - b.x).forEach(e => { if (e.x == null) return; const ex = X(e.x); let lab = ''; if (e.label) { if (ex - lastLx > 70) { row = 0; lastLx = ex; lab = `<text x="${ex + 3}" y="${pt + 9}" font-size="9" fill="#64748B">${esc(e.label)}</text>`; } else if (row === 0) { row = 1; lab = `<text x="${ex + 3}" y="${pt + 20}" font-size="9" fill="#64748B">${esc(e.label)}</text>`; } }
    svg += `<line x1="${ex}" x2="${ex}" y1="${pt}" y2="${H - pb}" stroke="${e.color || 'rgba(20,32,57,.35)'}" stroke-dasharray="3 3"><title>${esc(e.label || '')}</title></line>${lab}`; });
  series.forEach(s => { let d = '', st = false; s.x.forEach((x, i) => { const y = s.y[i]; if (x == null || y == null || !Number.isFinite(y)) { st = false; return; } d += (st ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); st = true; });
    svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round" stroke-linecap="round" opacity="${s.opacity || 1}"/>`;
    if (s.dots) s.dots.forEach(i => { if (s.x[i] != null && s.y[i] != null) svg += `<circle cx="${X(s.x[i])}" cy="${Y(s.y[i])}" r="3.5" fill="#fff" stroke="${s.color}" stroke-width="2"/>`; }); });
  if (cursorId) svg += `<line id="${cursorId}" x1="-10" x2="-10" y1="${pt}" y2="${H - pb}" stroke="#E45D6B" stroke-width="1.5" data-x0="${x0}" data-x1="${x1}" data-pl="${pl}" data-pr="${pr}" data-w="${W}"/>`;
  if (xLabel) svg += `<text x="${W - pr}" y="${H - 2}" font-size="10" text-anchor="end" fill="#64748B">${esc(xLabel)}</text>`;
  if (yLabel) svg += `<text x="4" y="${pt + 2}" font-size="10" fill="#64748B">${esc(yLabel)}</text>`;
  svg += '</svg>'; const leg = series.filter(s => s.name).map(s => `<span><i class="mi-sw" style="background:${s.color}"></i>${esc(s.name)}</span>`).join(' ');
  return svg + (leg ? `<div class="meta mt-s" style="display:flex;gap:12px;flex-wrap:wrap">${leg}</div>` : '');
};
MV.setCursor = (root, x) => { $$('line[data-x0][id]', root).forEach(l => { const x0 = +l.dataset.x0, x1 = +l.dataset.x1, pl = +l.dataset.pl, pr = +l.dataset.pr, W = +l.dataset.w; const px = pl + (x - x0) / (x1 - x0 || 1) * (W - pl - pr); l.setAttribute('x1', px); l.setAttribute('x2', px); }); };
MV.bindSeekPlots = (root, cb) => { $$('svg[data-seekplot]', root).forEach(sv => { sv.style.cursor = 'pointer'; sv.onclick = e => { const r = sv.getBoundingClientRect(); const W = +sv.dataset.w, pl = +sv.dataset.pl, pr = +sv.dataset.pr; const px = (e.clientX - r.left) / r.width * W; const x = +sv.dataset.x0 + (px - pl) / (W - pl - pr) * (+sv.dataset.x1 - +sv.dataset.x0); cb(x); }; }); };
/* ---------- metric helpers ---------- */
MV.repMetricRows = (A, rep) => Object.entries(rep.metrics || {}).map(([id, m]) => ({ id, m, r: BIO.reg(id) })).filter(x => x.r);
MV.unitTxt = (A, r) => BIO.unitLabel(r.unit, { unit: A.result ? A.result.unit : 'm' });
MV.athleteVideos = () => MI.videos().slice().sort((a, b) => (b.realDate || b.importedAt || '').localeCompare(a.realDate || a.importedAt || ''));
MV.analysisLabel = A => { const v = MI.videoOf(A) || {}; return `${MV.moveName(A.movement)}${A.load ? ' ' + fmtKg(A.load) + ' kg' : ''} · ${MV.dateTxt(v)}`; };
MV.PH_FR = { Setup: 'Départ', 'Setup / Rack': 'Départ', 'First Pull': '1er tirage', Transition: 'Transition', 'Second Pull': '2e tirage', 'Turnover / Pull Under': 'Passage sous la barre', Catch: 'Réception', 'Split Catch / Lockout': 'Réception fendue', 'Stabilization / Recovery': 'Stabilisation', Dip: 'Flexion', Drive: 'Impulsion', 'Push Under': 'Passage sous la barre', 'Press-out': 'Poussée', Lockout: 'Verrouillage', Descent: 'Descente', Ascent: 'Remontée', Finish: 'Fin' };
MV.ph = n => n == null ? n : BP.lang === 'en' ? n : (MV.PH_FR[n] || n);
MV.trackName = s => ({ measured: L('mesuré', 'measured'), reacquired: L('réacquis', 'reacquired'), lost: L('perdu', 'lost'), missing: L('absent', 'missing'), interpolated: L('interpolé', 'interpolated') }[s] || s || '—');
MV.fitStage = (stage, w, h) => { if (!stage || !w || !h) return; if (h > w) { stage.style.maxWidth = `max(280px, calc(72vh * ${(w / h).toFixed(4)}))`; stage.style.marginInline = 'auto'; } else { stage.style.maxWidth = ''; stage.style.marginInline = ''; } };
MV.wakeLock = async on => { try { if (on && 'wakeLock' in navigator) MV._wl = await navigator.wakeLock.request('screen'); else if (!on && MV._wl) { await MV._wl.release(); MV._wl = null; } } catch (e) { } };
if (typeof window !== 'undefined') window.MV = MV;
