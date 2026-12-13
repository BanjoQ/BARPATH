/* ================================================================
   BARPATH — SVG chart library (no dependency)
   ================================================================ */
const CH = {};
function emptyState(title, text, ic = 'chart') { return `<div class="empty">${icon(ic)}<b>${esc(title)}</b><p>${esc(text)}</p></div>`; }
const NO_DATA = () => emptyState(L('Aucune donnée réelle pour l\'instant', 'No real data yet'), L('Ce graphique se remplira automatiquement dès que des séances seront enregistrées dans le Training Log.', 'This chart fills automatically once sessions are logged in the Training Log.'));

function niceScale(min, max, ticks = 4) {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min, step0 = span / ticks, mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag;
  const step = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step; const out = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(6));
  return { lo, hi, ticks: out, step };
}
// Monotone cubic interpolation (no artificial overshoot)
function smoothPath(pts) {
  if (pts.length < 3) return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const n = pts.length, dx = [], dy = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = (m[i - 1] * m[i] <= 0) ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`; }
  return d;
}
let _gid = 0;
CH.line = function ({ labels, series, height = 220, yMin, yMax, yFmt, refLines = [], smooth = true, xEvery }) {
  const W = 640, H = height, pl = 40, pr = 14, pt = 14, pb = 28; const iw = W - pl - pr, ih = H - pt - pb;
  const vals = series.flatMap(s => s.values.filter(v => v != null)).concat(refLines.map(r => r.y));
  if (!vals.length) return NO_DATA();
  const sc = niceScale(yMin ?? Math.min(...vals), yMax ?? Math.max(...vals), 4);
  if (!yFmt) { const d = sc.step < .1 ? 2 : sc.step < 1 ? 1 : 0; yFmt = v => fmtN(v, d); }
  const n = labels.length; const X = i => pl + (n <= 1 ? iw / 2 : i * iw / (n - 1)); const Y = v => pt + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih;
  let g = `<g class="axis">`;
  sc.ticks.forEach(v => { g += `<line class="grid-l" x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(yFmt(v))}</text>`; });
  const every = xEvery || Math.ceil(n / 9);
  labels.forEach((l, i) => { if (i % every === 0 || i === n - 1) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  g += '</g>';
  refLines.forEach(r => { g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${r.color || '#E45D6B'}" stroke-dasharray="5 5" stroke-width="1.5"/><text x="${W - pr}" y="${Y(r.y) - 6}" text-anchor="end" font-size="11" font-weight="700" fill="${r.color || '#E45D6B'}">${esc(r.label || '')}</text>`; });
  series.forEach(s => {
    const id = 'lg' + (++_gid); const segs = []; let cur = [];
    s.values.forEach((v, i) => { if (v == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push([X(i), Y(v), i, v]); }); if (cur.length) segs.push(cur);
    if (s.area !== false && !s.dashed) g += `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".18"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>`;
    segs.forEach(sg => {
      const d = (smooth && s.smooth !== false) ? smoothPath(sg) : sg.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join('');
      if (s.area !== false && !s.dashed && sg.length > 1) g += `<path d="${d}L${sg[sg.length - 1][0]},${pt + ih}L${sg[0][0]},${pt + ih}Z" fill="url(#${id})"/>`;
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.4}" stroke-linecap="round" ${s.dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
      if (!s.noDots) sg.forEach(p => { g += `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="${s.dashed ? 3 : 4}" fill="#fff" stroke="${s.color}" stroke-width="2.2" data-tip="<b>${esc(s.name)}</b> · ${esc(labels[p[2]])}<br>${esc(yFmt(p[3]))}${esc(s.unit || '')}"/>`; });
    });
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.name).join(', '))}">${g}</svg>${legend(series)}</div>`;
};
CH.bar = function ({ labels, series, height = 220, yFmt = v => fmtN(v), stacked = false, yMax, refLines = [], colorsPerBar }) {
  const W = 640, H = height, pl = 40, pr = 10, pt = 14, pb = 30; const iw = W - pl - pr, ih = H - pt - pb;
  const tot = labels.map((_, i) => stacked ? sum(series.map(s => s.values[i] || 0)) : Math.max(0, ...series.map(s => s.values[i] || 0)));
  if (!series.some(s => s.values.some(v => v))) return NO_DATA();
  const sc = niceScale(0, yMax ?? Math.max(...tot, ...refLines.map(r => r.y)), 4);
  const Y = v => pt + ih - (v / sc.hi) * ih; const n = labels.length; const bw = iw / n; const gap = Math.min(10, bw * .25);
  let g = '<g class="axis">';
  sc.ticks.forEach(v => { g += `<line class="grid-l" x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(yFmt(v))}</text>`; });
  const every = Math.ceil(n / 12);
  labels.forEach((l, i) => { if (i % every === 0) g += `<text x="${pl + bw * i + bw / 2}" y="${H - 9}" text-anchor="middle">${esc(l)}</text>`; });
  g += '</g>';
  labels.forEach((l, i) => {
    let base = 0; const k = series.length; const inner = bw - gap * 2; const sw = stacked ? inner : inner / k;
    series.forEach((s, j) => {
      const v = s.values[i]; if (!v) { return; }
      const x = pl + bw * i + gap + (stacked ? 0 : j * sw), h = (v / sc.hi) * ih, y = stacked ? Y(base + v) : Y(v);
      const col = (colorsPerBar && colorsPerBar[i]) || s.color;
      const r = Math.min(6, sw / 2.5, h / 2);
      g += `<path class="pt" d="M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + sw - r}Q${x + sw},${y} ${x + sw},${y + r}V${y + h}Z" fill="${col}" ${s.opacity ? `fill-opacity="${s.opacity}"` : ''} data-tip="<b>${esc(s.name)}</b> · ${esc(l)}<br>${esc(yFmt(v))}${esc(s.unit || '')}"/>`;
      if (stacked) base += v;
    });
  });
  refLines.forEach(r => { g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${r.color || '#E45D6B'}" stroke-dasharray="5 5" stroke-width="1.5"/>`; });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${legend(series)}</div>`;
};
CH.radar = function ({ axes, series, max = 2, size = 300 }) {
  if (!series.length || !series.some(s => s.values.some(v => v != null))) return NO_DATA();
  const W = 420, H = 330, cx = W / 2, cy = 162, R = 112, n = axes.length; const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const P = (i, v) => [cx + Math.cos(ang(i)) * R * v / max, cy + Math.sin(ang(i)) * R * v / max];
  let g = '';
  for (let k = 1; k <= 4; k++) { const pts = axes.map((_, i) => P(i, max * k / 4).join(',')).join(' '); g += `<polygon points="${pts}" fill="${k === 4 ? '#F7F9FD' : 'none'}" stroke="rgba(20,32,57,.08)"/>`; }
  axes.forEach((a, i) => { const [x, y] = P(i, max); const [lx, ly] = P(i, max * 1.2); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(20,32,57,.08)"/><text x="${lx}" y="${ly + 4}" text-anchor="${Math.abs(lx - cx) < 10 ? 'middle' : lx > cx ? 'start' : 'end'}" font-size="11.5" fill="#64748B" font-weight="600">${esc(a)}</text>`; });
  series.forEach(s => {
    const pts = s.values.map((v, i) => P(i, v ?? 0)); g += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${s.color}" fill-opacity="${s.dashed ? 0 : .16}" stroke="${s.color}" stroke-width="2.2" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`;
    pts.forEach((p, i) => { g += `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2" data-tip="<b>${esc(s.name)}</b><br>${esc(axes[i])} : ${s.values[i] == null ? '—' : fmtN(s.values[i], 1)} / ${max}"/>`; });
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${legend(series)}</div>`;
};
CH.gauge = function (value, { label = '', color = '#4263EB', max = 100, size = 150, sub = '' } = {}) {
  const r = 58, c = 2 * Math.PI * r, frac = value == null ? 0 : clamp(value / max, 0, 1);
  return `<svg class="gauge" viewBox="0 0 150 150" width="${size}" height="${size}" role="img" aria-label="${esc(label)} ${value ?? '—'}">
  <circle cx="75" cy="75" r="${r}" fill="none" stroke="#E5EBF4" stroke-width="12"/>
  <circle cx="75" cy="75" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 75 75)" style="transition:stroke-dasharray .8s"/>
  <text x="75" y="${sub ? 76 : 84}" text-anchor="middle" font-size="34" font-weight="800" fill="#142039" style="font-variant-numeric:tabular-nums">${value == null ? '—' : esc(String(value))}</text>
  ${sub ? `<text x="75" y="98" text-anchor="middle" font-size="11.5" fill="#64748B" font-weight="600">${esc(sub)}</text>` : ''}</svg>`;
};
CH.spark = function (values, color = '#4263EB') {
  const v = values.filter(x => x != null); if (v.length < 2) return '';
  const W = 84, H = 30, lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const pts = v.map((x, i) => [i * W / (v.length - 1), H - 3 - (x - lo) / sp * (H - 6)]);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${smoothPath(pts)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.6" fill="${color}"/></svg>`;
};
CH.heatmap = function ({ rows, cols, values, color = '#E45D6B', fmt = v => v }) {
  const maxV = Math.max(0, ...values.flat()); if (!maxV) return NO_DATA();
  const cw = Math.max(34, Math.floor(460 / Math.max(1, cols.length))), lw = 190, rh = 28, W = lw + cw * cols.length + 4, H = 24 + rh * rows.length;
  let g = '';
  cols.forEach((c, j) => g += `<text x="${lw + j * cw + cw / 2}" y="14" text-anchor="middle" font-size="11" fill="#8A97AD">${esc(c)}</text>`);
  rows.forEach((r, i) => { g += `<text x="${lw - 10}" y="${24 + i * rh + rh / 2 + 4}" text-anchor="end" font-size="11.5" fill="#334155">${esc(r)}</text>`; cols.forEach((c, j) => { const v = values[i][j] || 0; g += `<rect class="pt" x="${lw + j * cw + 2}" y="${24 + i * rh + 2}" width="${cw - 4}" height="${rh - 4}" rx="6" fill="${v ? color : '#EEF2F8'}" fill-opacity="${v ? .15 + .85 * v / maxV : 1}" data-tip="${esc(r)} · ${esc(c)}<br><b>${esc(fmt(v))}</b>"/>`; }); });
  return `<div class="chart tbl-wrap"><svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 520)}px" role="img">${g}</svg></div>`;
};
CH.hbar = function ({ items, color = '#E45D6B', fmt = v => v }) {
  if (!items.length) return NO_DATA(); const mx = Math.max(...items.map(i => i.v)) || 1;
  return `<div class="stack" style="gap:9px">${items.map(i => `<div><div class="row between" style="font-size:13px"><span>${esc(i.l)}</span><b class="num">${esc(fmt(i.v))}</b></div><div class="progress" style="height:7px;margin-top:4px"><i style="width:${i.v / mx * 100}%;background:${i.c || color}"></i></div></div>`).join('')}</div>`;
};
function legend(series) { if (series.length < 2 && !series.some(s => s.legend)) return ''; return `<div class="legend">${series.map(s => `<span><i class="${s.dashed ? 'dash' : ''}" style="${s.dashed ? `color:${s.color}` : `background:${s.color}`}"></i>${esc(s.name)}</span>`).join('')}</div>`; }

// Tooltip handling
(function () {
  let tip = null; const show = (el, x, y) => { if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); } tip.innerHTML = el.getAttribute('data-tip'); tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.display = 'block'; };
  const hide = () => { if (tip) tip.style.display = 'none'; };
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); } });
  document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hide(); });
  document.addEventListener('touchstart', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); setTimeout(hide, 2200); } else hide(); }, { passive: true });
  window.addEventListener('scroll', hide, true);
})();
Object.assign(BP, { CH, emptyState, NO_DATA });
