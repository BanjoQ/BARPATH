/* ================================================================
   BARPATH — Export Studio: canvas render engine, 12 templates, ZIP/PDF writers
   ================================================================ */
const EXF = '"Inter","Manrope","SF Pro Display","SF Pro Text",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif';
const FORMATS = () => [
  { k: 'portrait', l: 'Mobile Portrait', w: 1080, h: 1920 }, { k: 'extended', l: 'Mobile Extended', w: 1170, h: 2532 }, { k: 'social', l: 'Social Portrait', w: 1080, h: 1350 },
  { k: 'square', l: 'Square', w: 1080, h: 1080 }, { k: 'landscape', l: 'Landscape', w: 1920, h: 1080 }, { k: 'long', l: 'Long Scroll', w: 1080, h: null }];
const THEMES = {
  glacier: { l: 'Glacier', bg: ['#FFFFFF', '#F4F7FC', '#E8EEF8'], card: '#FFFFFF', stroke: 'rgba(20,32,57,.07)', text: '#142039', sub: '#64748B', accent: '#4263EB', hero: ['#628BFF', '#4263EB', '#2946C7'], heroText: '#FFFFFF', chip: '#EEF3FD', dark: false, sw: 'linear-gradient(145deg,#fff,#E8EEF8)' },
  performance: { l: 'Performance', bg: ['#4263EB', '#3654D9', '#2946C7'], card: '#FFFFFF', stroke: 'rgba(20,32,57,.06)', text: '#142039', sub: '#64748B', accent: '#2946C7', hero: ['#FFFFFF', '#F4F7FC', '#E8EEF8'], heroText: '#142039', chip: '#EEF3FD', dark: false, headerText: '#FFFFFF', bgText: '#FFFFFF', bgSub: 'rgba(255,255,255,.78)', bgStroke: 'rgba(255,255,255,.22)', sw: 'linear-gradient(135deg,#628BFF,#2946C7)' },
  mineral: { l: 'Mineral', bg: ['#F7F8FA', '#EEF1F5', '#E5EBF4'], card: '#FFFFFF', stroke: 'rgba(20,32,57,.09)', text: '#142039', sub: '#5B6477', accent: '#142039', hero: ['#2A3756', '#1B2741', '#142039'], heroText: '#FFFFFF', chip: '#E5EBF4', dark: false, sw: 'linear-gradient(145deg,#F7F8FA,#C9D2E0)' },
  midnight: { l: 'Midnight', bg: ['#0F1A33', '#142039', '#1B2B57'], card: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,.10)', text: '#FFFFFF', sub: '#A7B4CE', accent: '#8FA8FF', hero: ['#628BFF', '#4263EB', '#2946C7'], heroText: '#FFFFFF', chip: 'rgba(255,255,255,.08)', dark: true, sw: 'linear-gradient(145deg,#0F1A33,#1B2B57)' },
  competition: { l: 'Competition', bg: ['#FFFFFF', '#F3F1FE', '#E6E9FB'], card: '#FFFFFF', stroke: 'rgba(20,32,57,.07)', text: '#142039', sub: '#64748B', accent: '#6B44D6', hero: ['#4263EB', '#5B4FE3', '#8057E8'], heroText: '#FFFFFF', chip: '#F1ECFE', dark: false, sw: 'linear-gradient(135deg,#4263EB,#8057E8)' },
};
const TEMPLATES = () => [
  ['daily', '01', 'Daily Workout', L('Fiche de séance', 'Session sheet')], ['weekly', '02', 'Weekly Training Plan', L('Semaine', 'Week')], ['monthly', '03', 'Monthly Roadmap', L('Calendrier', 'Calendar')],
  ['macro', '04', 'Macrocycle Overview', L('Préparation', 'Preparation')], ['weekly_report', '05', 'Weekly Performance Report', L('Bilan', 'Report')], ['card', '06', 'Athlete Performance Card', L('Carte', 'Card')],
  ['road', '07', 'Road to Qualification', L('Objectif', 'Goal')], ['tech', '08', 'Technical Report', L('Feedback', 'Feedback')], ['gameplan', '09', 'Competition Game Plan', L('Compétition', 'Competition')],
  ['results', '10', 'Competition Results', L('Résultats', 'Results')], ['pr', '11', 'Personal Record', 'PR'], ['phys', '12', 'Physical Preparation Program', L('Prépa physique', 'Physical prep')]];

/* ---------- Canvas primitives ---------- */
const fnt = (sz, w = 500) => `${w} ${Math.round(sz)}px ${EXF}`;
function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrap(g, text, maxW) {
  const out = []; String(text ?? '').split('\n').forEach(par => { const words = par.split(/\s+/).filter(Boolean); if (!words.length) { out.push(''); return; } let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width <= maxW) line = t; else { if (line) out.push(line); if (g.measureText(w).width > maxW) { let part = ''; for (const ch of w) { if (g.measureText(part + ch).width > maxW) { out.push(part); part = ch; } else part += ch; } line = part; } else line = w; } }
    if (line) out.push(line); }); return out;
}
function grad(g, x, y, w, h, stops, angle = 135) { const a = angle * Math.PI / 180; const cx = x + w / 2, cy = y + h / 2, r = Math.max(w, h) / 2; const gr = g.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function card(g, x, y, w, h, T, u, fill) { g.save(); if (!T.dark) { g.shadowColor = 'rgba(20,32,57,0.08)'; g.shadowBlur = 34 * u; g.shadowOffsetY = 10 * u; } rr(g, x, y, w, h, 26 * u); g.fillStyle = fill || T.card; g.fill(); g.restore(); rr(g, x, y, w, h, 26 * u); g.strokeStyle = T.stroke; g.lineWidth = 1.5 * u; g.stroke(); }
function txt(g, s, x, y, sz, w, color, align = 'left') { g.font = fnt(sz, w); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(String(s ?? ''), x, y); }
function fitText(g, s, maxW, sz, w) { g.font = fnt(sz, w); let t = String(s ?? ''); if (g.measureText(t).width <= maxW) return t; while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; }
function chipDraw(g, s, x, y, u, T, color) { g.font = fnt(24 * u, 650); const w = g.measureText(s).width + 32 * u, h = 44 * u; rr(g, x, y, w, h, 22 * u); g.fillStyle = color ? hexA(color, T.dark ? .25 : .12) : T.chip; g.fill(); txt(g, s, x + 16 * u, y + 30 * u, 24 * u, 650, color && !T.dark ? shade(color) : T.text); return w; }
function hexA(hex, a) { if (!hex || hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function shade(hex) { if (!hex || hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16); const f = c => Math.round(c * .72); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
const imgCache = {};
function loadImg(src) { if (imgCache[src]) return imgCache[src]; return imgCache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.includes('xmlns') ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));

/* ---------- Blocks ---------- */
const B = {
  hero: o => ({ t: 'hero', o, measure(g, w, u) { let h = 64 * u + 40 * u; g.font = fnt(62 * u, 800); h += wrap(g, o.title, w - 96 * u).length * 72 * u; if (o.subtitle) h += 46 * u; if (o.big != null) h += 150 * u; if (o.stats && o.stats.length) h += 150 * u; return h + 40 * u; },
    draw(g, x, y, w, h, u, T) { g.save(); g.shadowColor = 'rgba(41,70,199,.28)'; g.shadowBlur = 50 * u; g.shadowOffsetY = 16 * u; rr(g, x, y, w, h, 34 * u); g.fillStyle = grad(g, x, y, w, h, o.colors || T.hero); g.fill(); g.restore();
      g.save(); rr(g, x, y, w, h, 34 * u); g.clip(); const rg = g.createRadialGradient(x + w * .9, y, 0, x + w * .9, y, w * .7); rg.addColorStop(0, T.heroText === '#FFFFFF' ? 'rgba(255,255,255,.22)' : 'rgba(66,99,235,.10)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x, y, w, h); g.restore();
      const c = T.heroText, sub = c === '#FFFFFF' ? 'rgba(255,255,255,.8)' : T.sub; let cy = y + 64 * u; txt(g, o.eyebrow || '', x + 48 * u, cy, 24 * u, 750, sub); cy += 30 * u;
      g.font = fnt(62 * u, 800); wrap(g, o.title, w - 96 * u).forEach(l => { cy += 72 * u; txt(g, l, x + 48 * u, cy, 62 * u, 800, c); });
      if (o.subtitle) { cy += 46 * u; txt(g, fitText(g, o.subtitle, w - 96 * u, 30 * u, 550), x + 48 * u, cy, 30 * u, 550, sub); }
      if (o.big != null) { cy += 140 * u; txt(g, String(o.big), x + 48 * u, cy, 132 * u, 820, c); g.font = fnt(132 * u, 820); const bw = g.measureText(String(o.big)).width; txt(g, o.bigUnit || '', x + 60 * u + bw, cy, 44 * u, 700, sub); if (o.bigLabel) txt(g, o.bigLabel, x + w - 48 * u, cy - 10 * u, 28 * u, 650, sub, 'right'); cy += 10 * u; }
      if (o.stats && o.stats.length) { cy += 24 * u; const n = o.stats.length, gap = 16 * u, sw = (w - 96 * u - gap * (n - 1)) / n; o.stats.forEach((s, i) => { const sx = x + 48 * u + i * (sw + gap); rr(g, sx, cy, sw, 112 * u, 20 * u); g.fillStyle = c === '#FFFFFF' ? 'rgba(255,255,255,.14)' : 'rgba(66,99,235,.07)'; g.fill(); txt(g, fitText(g, s.l, sw - 32 * u, 22 * u, 600), sx + 18 * u, cy + 38 * u, 22 * u, 600, sub); txt(g, fitText(g, s.v, sw - 32 * u, 38 * u, 780), sx + 18 * u, cy + 88 * u, 38 * u, 780, c); }); }
    } }),
  section: (t, color) => ({ t: 'section', keepNext: true, measure: (g, w, u) => 58 * u, draw(g, x, y, w, h, u, T) { if (color) { rr(g, x, y + 20 * u, 8 * u, 32 * u, 4 * u); g.fillStyle = color; g.fill(); } txt(g, String(t).toUpperCase(), x + (color ? 22 * u : 0), y + 48 * u, 25 * u, 780, T.bgSub || T.sub); } }),
  text: (t, o = {}) => ({ t: 'text', measure(g, w, u) { g.font = fnt((o.size || 30) * u, o.w || 500); return wrap(g, t, w - (o.card ? 64 * u : 0)).length * (o.size || 30) * 1.42 * u + (o.card ? 56 * u : 8 * u); },
    draw(g, x, y, w, h, u, T) { if (o.card) card(g, x, y, w, h, T, u); g.font = fnt((o.size || 30) * u, o.w || 500); let cy = y + (o.card ? 28 * u : 0); wrap(g, t, w - (o.card ? 64 * u : 0)).forEach(l => { cy += (o.size || 30) * 1.42 * u; txt(g, l, x + (o.card ? 32 * u : 0), cy - (o.size || 30) * .35 * u, (o.size || 30) * u, o.w || 500, o.color || (o.card ? T.text : (T.bgText || T.text))); }); } }),
  bullet: (t, color) => ({ t: 'bullet', measure(g, w, u) { g.font = fnt(30 * u, 520); return wrap(g, t, w - 44 * u).length * 42 * u + 14 * u; }, draw(g, x, y, w, h, u, T) { g.beginPath(); g.arc(x + 10 * u, y + 26 * u, 7 * u, 0, 7); g.fillStyle = color || T.accent; g.fill(); let cy = y; g.font = fnt(30 * u, 520); wrap(g, t, w - 44 * u).forEach(l => { cy += 42 * u; txt(g, l, x + 36 * u, cy - 6 * u, 30 * u, 520, T.bgText || T.text); }); } }),
  kpis: (items, cols = 2) => ({ t: 'kpis', measure: (g, w, u) => Math.ceil(items.length / cols) * (176 * u) - 16 * u, draw(g, x, y, w, h, u, T) { const gap = 16 * u, cw = (w - gap * (cols - 1)) / cols; items.forEach((k, i) => { const cx = x + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * 176 * u; card(g, cx, cy, cw, 160 * u, T, u); if (k.c) { g.beginPath(); g.arc(cx + 34 * u, cy + 44 * u, 8 * u, 0, 7); g.fillStyle = k.c; g.fill(); } txt(g, fitText(g, k.l, cw - 80 * u, 24 * u, 620), cx + (k.c ? 52 : 30) * u, cy + 52 * u, 24 * u, 620, T.sub); const v = k.v == null ? '—' : String(k.v); txt(g, fitText(g, v, cw - 100 * u, 58 * u, 800), cx + 30 * u, cy + 124 * u, 58 * u, 800, T.text); if (k.u && k.v != null) { g.font = fnt(58 * u, 800); const vw = Math.min(g.measureText(v).width, cw - 100 * u); txt(g, k.u, cx + 38 * u + vw, cy + 124 * u, 26 * u, 650, T.sub); } }); } }),
  excard: o => ({ t: 'excard', measure(g, w, u) { let h = 46 * u + 44 * u + 48 * u; g.font = fnt(24 * u, 500); if (o.meta) h += 36 * u; if (o.cue) h += wrap(g, o.cue, w - 92 * u).length * 34 * u + 6 * u; return h + 14 * u; },
    draw(g, x, y, w, h, u, T) { card(g, x, y, w, h, T, u); g.save(); rr(g, x, y, w, h, 26 * u); g.clip(); g.fillStyle = o.color; g.fillRect(x, y, 10 * u, h); g.restore();
      const lw = o.load ? Math.min(w * .42, (g.font = fnt(54 * u, 820), g.measureText(o.load).width + 10 * u)) : 0;
      txt(g, fitText(g, o.name, w - 100 * u - lw, 38 * u, 780), x + 42 * u, y + 64 * u, 38 * u, 780, T.text); txt(g, fitText(g, o.scheme, w - 100 * u - lw, 32 * u, 650), x + 42 * u, y + 112 * u, 32 * u, 650, o.color);
      if (o.load) { txt(g, fitText(g, o.load, w * .42, 54 * u, 820), x + w - 32 * u, y + 92 * u, 54 * u, 820, T.text, 'right'); if (o.pct) txt(g, o.pct, x + w - 32 * u, y + 130 * u, 24 * u, 650, T.sub, 'right'); }
      let cy = y + 136 * u; if (o.meta) { cy += 32 * u; txt(g, fitText(g, o.meta, w - 80 * u, 24 * u, 550), x + 42 * u, cy, 24 * u, 550, T.sub); }
      if (o.cue) { g.font = fnt(24 * u, 500); wrap(g, o.cue, w - 92 * u).forEach(l => { cy += 34 * u; txt(g, l, x + 42 * u, cy, 24 * u, 500, T.text); }); } } }),
  thead: (cols) => ({ t: 'thead', keepNext: true, cols, measure: (g, w, u) => 56 * u, draw(g, x, y, w, h, u, T) { let cx = x + 24 * u; const iw = w - 48 * u; cols.forEach(c => { const cw = iw * c.w; txt(g, fitText(g, String(c.t).toUpperCase(), cw - 8 * u, 20 * u, 750), c.a === 'r' ? cx + cw - 8 * u : cx, y + 38 * u, 20 * u, 750, T.bgSub || T.sub, c.a === 'r' ? 'right' : 'left'); cx += cw; }); g.fillStyle = T.bgStroke || T.stroke; g.fillRect(x + 24 * u, y + 54 * u, iw, 2 * u); } }),
  trow: (cols, row, o = {}) => ({ t: 'trow', cols, measure(g, w, u) { const iw = w - 48 * u; let lines = 1; cols.forEach((c, i) => { g.font = fnt(27 * u, i === 0 ? 650 : 520); lines = Math.max(lines, Math.min(3, wrap(g, row[i], iw * c.w - 14 * u).length)); }); return 22 * u + lines * 38 * u + 14 * u; },
    draw(g, x, y, w, h, u, T) { const iw = w - 48 * u; if (o.bg) { rr(g, x + 10 * u, y + 4 * u, w - 20 * u, h - 8 * u, 14 * u); g.fillStyle = o.bg; g.fill(); } let cx = x + 24 * u; cols.forEach((c, i) => { const cw = iw * c.w; const bold = i === 0 || c.bold; g.font = fnt(27 * u, bold ? 700 : 520); const ls = wrap(g, row[i], cw - 14 * u).slice(0, 3); ls.forEach((l, k) => txt(g, l, c.a === 'r' ? cx + cw - 8 * u : cx, y + 50 * u + k * 38 * u, c.big ? 30 * u : 27 * u, c.big ? 800 : bold ? 700 : 520, c.color ? (typeof c.color === 'function' ? c.color(row) : c.color) : (o.bg && !T.bgText ? T.text : (T.bgText || T.text)), c.a === 'r' ? 'right' : 'left')); cx += cw; });
      if (o.dot) { g.beginPath(); g.arc(x + 12 * u, y + 40 * u, 6 * u, 0, 7); g.fillStyle = o.dot; g.fill(); } g.fillStyle = T.bgStroke || T.stroke; g.fillRect(x + 24 * u, y + h - 2 * u, iw, 1.5 * u); } }),
  chips: items => ({ t: 'chips', measure(g, w, u) { let rows = 1, cx = 0; g.font = fnt(24 * u, 650); items.forEach(c => { const cw = g.measureText(c.t).width + 44 * u; if (cx + cw > w) { rows++; cx = 0; } cx += cw; }); return rows * 56 * u; }, draw(g, x, y, w, h, u, T) { let cx = x, cy = y; g.font = fnt(24 * u, 650); items.forEach(c => { const cw = g.measureText(c.t).width + 44 * u; if (cx + cw - x > w) { cx = x; cy += 56 * u; } chipDraw(g, c.t, cx, cy, u, T, c.c); cx += cw; }); } }),
  spacer: h0 => ({ t: 'spacer', measure: (g, w, u) => h0 * u, draw() { } }),
  chart: (o) => ({ t: 'chart', measure: (g, w, u) => (o.h || 380) * u + (o.legend ? 50 * u : 0) + 40 * u, draw(g, x, y, w, h, u, T) { card(g, x, y, w, h, T, u); drawChart(g, x + 28 * u, y + 30 * u, w - 56 * u, (o.h || 380) * u, o, u, T); } }),
  calendar: o => ({ t: 'calendar', measure: (g, w, u) => 64 * u + o.rows * 150 * u + 30 * u, draw(g, x, y, w, h, u, T) { card(g, x, y, w, h, T, u); const cw = (w - 40 * u) / 7; for (let i = 0; i < 7; i++) txt(g, dayShort(i).toUpperCase(), x + 20 * u + i * cw + cw / 2, y + 50 * u, 20 * u, 750, T.sub, 'center');
      o.cells.forEach((c, i) => { const cx = x + 20 * u + (i % 7) * cw, cy = y + 70 * u + Math.floor(i / 7) * 150 * u; rr(g, cx + 4 * u, cy, cw - 8 * u, 140 * u, 14 * u); g.fillStyle = c.out ? 'transparent' : (T.dark ? 'rgba(255,255,255,.04)' : '#F6F8FC'); g.fill(); if (c.phase) { g.fillStyle = c.phase; g.fillRect(cx + 4 * u, cy, cw - 8 * u, 6 * u); }
        if (!c.out) { txt(g, c.d, cx + 16 * u, cy + 36 * u, 22 * u, 700, T.sub); (c.ev || []).slice(0, 2).forEach((e, k) => { rr(g, cx + 10 * u, cy + 50 * u + k * 42 * u, cw - 20 * u, 36 * u, 9 * u); g.fillStyle = e.c; g.fill(); txt(g, fitText(g, e.t, cw - 34 * u, 17 * u, 700), cx + 17 * u, cy + 74 * u + k * 42 * u, 17 * u, 700, '#fff'); }); if (c.rest) txt(g, L('Repos', 'Rest'), cx + 16 * u, cy + 76 * u, 17 * u, 650, '#00A07F'); if (c.flag) txt(g, c.flag, cx + cw - 14 * u, cy + 36 * u, 22 * u, 800, '#2946C7', 'right'); } }); } }),
  timeline: o => ({ t: 'timeline', measure: (g, w, u) => 300 * u, draw(g, x, y, w, h, u, T) { card(g, x, y, w, h, T, u); const n = o.weeks.length, iw = w - 56 * u, cw = iw / n;
      o.mesos.forEach(m => { const a = Math.min(...m.weeks) - 1, b = Math.max(...m.weeks); rr(g, x + 28 * u + a * cw + 3 * u, y + 30 * u, (b - a) * cw - 6 * u, 54 * u, 12 * u); g.fillStyle = hexA(m.color, .14); g.fill(); txt(g, fitText(g, m.name, (b - a) * cw - 26 * u, 21 * u, 750), x + 40 * u + a * cw, y + 64 * u, 21 * u, 750, T.text); });
      o.weeks.forEach((wk, i) => { const cx = x + 28 * u + i * cw; rr(g, cx + 3 * u, y + 96 * u, cw - 6 * u, 130 * u, 14 * u); g.fillStyle = wk.color; g.fill(); if (wk.current) { g.lineWidth = 5 * u; g.strokeStyle = T.text; g.stroke(); } txt(g, 'S' + wk.n, cx + cw / 2, y + 140 * u, 26 * u, 800, '#fff', 'center'); txt(g, `${wk.imin}–${wk.imax}%`, cx + cw / 2, y + 180 * u, 17 * u, 650, 'rgba(255,255,255,.88)', 'center'); txt(g, fitText(g, wk.phase, cw - 10 * u, 15 * u, 650), cx + cw / 2, y + 210 * u, 15 * u, 650, 'rgba(255,255,255,.85)', 'center'); if (wk.flag) txt(g, wk.flag, cx + cw / 2, y + 264 * u, 20 * u, 800, T.accent, 'center'); }); } }),
  attempts: o => ({ t: 'attempts', measure: (g, w, u) => 2 * 196 * u + 10 * u, draw(g, x, y, w, h, u, T) { [['snatch', L('Arraché', 'Snatch'), COLORS.snatch], ['cj', L('Épaulé-jeté', 'Clean & Jerk'), COLORS.clean]].forEach(([k, lab, col], r) => { const cy = y + r * 196 * u; txt(g, lab.toUpperCase(), x, cy + 30 * u, 22 * u, 780, T.bgSub || T.sub); const cw = (w - 32 * u) / 3; o[k].forEach((a, i) => { const cx = x + i * (cw + 16 * u); const st = a.res; rr(g, cx, cy + 44 * u, cw, 136 * u, 22 * u); g.fillStyle = st === 'good' ? hexA(COLORS.recovery, .14) : st === 'nolift' ? hexA(COLORS.alert, .13) : (T.dark ? 'rgba(255,255,255,.06)' : '#fff'); g.fill(); g.lineWidth = 2.5 * u; g.strokeStyle = st === 'good' ? COLORS.recovery : st === 'nolift' ? COLORS.alert : hexA(col, .4); g.stroke();
      txt(g, `${i + 1}`, cx + 22 * u, cy + 80 * u, 22 * u, 750, T.sub); txt(g, a.load != null ? `${a.load}` : '—', cx + cw / 2, cy + 140 * u, 60 * u, 820, T.text, 'center'); txt(g, st === 'good' ? '✓' : st === 'nolift' ? '✕' : (a.sub || ''), cx + cw - 22 * u, cy + 80 * u, 24 * u, 800, st === 'good' ? COLORS.recovery : st === 'nolift' ? COLORS.alert : T.sub, 'right'); }); }); } }),
  photo: (img, o = {}) => ({ t: 'photo', measure: (g, w, u) => (o.h || 360) * u, draw(g, x, y, w, h, u, T) { if (!img) return; const s = Math.min(h, w * .6); g.save(); rr(g, x + (w - s) / 2, y, s, s, 40 * u); g.clip(); const r = Math.max(s / img.width, s / img.height); g.drawImage(img, x + (w - s) / 2 + (s - img.width * r) / 2, y + (s - img.height * r) / 2, img.width * r, img.height * r); g.restore(); } }),
  prhero: o => ({ t: 'prhero', measure: (g, w, u) => 720 * u, draw(g, x, y, w, h, u, T) { g.save(); g.shadowColor = 'rgba(128,87,232,.35)'; g.shadowBlur = 60 * u; g.shadowOffsetY = 20 * u; rr(g, x, y, w, h, 40 * u); g.fillStyle = grad(g, x, y, w, h, ['#628BFF', '#4263EB', '#8057E8'], 125); g.fill(); g.restore();
      g.save(); rr(g, x, y, w, h, 40 * u); g.clip(); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x + w * .85, y + h * .15, (80 + i * 70) * u, 0, 7); g.stroke(); } g.restore();
      txt(g, 'NEW PERSONAL RECORD', x + w / 2, y + 110 * u, 30 * u, 800, 'rgba(255,255,255,.85)', 'center'); txt(g, o.lift, x + w / 2, y + 190 * u, 54 * u, 800, '#fff', 'center'); txt(g, `${o.value}`, x + w / 2, y + 440 * u, 260 * u, 850, '#fff', 'center'); txt(g, 'kg', x + w / 2, y + 520 * u, 54 * u, 700, 'rgba(255,255,255,.85)', 'center');
      txt(g, o.delta, x + w / 2, y + 620 * u, 40 * u, 780, '#fff', 'center'); txt(g, o.sub || '', x + w / 2, y + 672 * u, 26 * u, 600, 'rgba(255,255,255,.8)', 'center'); } }),
};
function drawChart(g, x, y, w, h, o, u, T) {
  const pl = 64 * u, pb = 44 * u, iw = w - pl, ih = h - pb - 10 * u; const labels = o.labels; const n = labels.length;
  if (o.kind === 'radar') { const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) / 2 - 70 * u, m = o.axes.length; const P = (i, v) => [cx + Math.cos(-Math.PI / 2 + i * 2 * Math.PI / m) * R * v / o.max, cy + Math.sin(-Math.PI / 2 + i * 2 * Math.PI / m) * R * v / o.max];
    for (let k = 1; k <= 4; k++) { g.beginPath(); o.axes.forEach((_, i) => { const p = P(i, o.max * k / 4); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.strokeStyle = T.stroke; g.lineWidth = 1.5 * u; g.stroke(); }
    o.axes.forEach((a, i) => { const p = P(i, o.max * 1.17); g.font = fnt(19 * u, 650); txt(g, fitText(g, a, 300 * u, 19 * u, 650), p[0], p[1] + 6 * u, 19 * u, 650, T.sub, Math.abs(p[0] - cx) < 10 ? 'center' : p[0] > cx ? 'left' : 'right'); });
    o.series.forEach(s => { g.beginPath(); s.values.forEach((v, i) => { const p = P(i, v ?? 0); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.fillStyle = hexA(s.color, s.dashed ? 0 : .18); g.fill(); g.setLineDash(s.dashed ? [10 * u, 8 * u] : []); g.strokeStyle = s.color; g.lineWidth = 4 * u; g.stroke(); g.setLineDash([]); });
    return; }
  const vals = o.series.flatMap(s => s.values.filter(v => v != null)).concat((o.ref || []).map(r => r.y)); if (!vals.length) { txt(g, L('Aucune donnée réelle', 'No real data'), x + w / 2, y + h / 2, 26 * u, 600, T.sub, 'center'); return; }
  const sc = niceScale(o.kind === 'bar' ? 0 : (o.yMin ?? Math.min(...vals)), o.yMax ?? Math.max(...vals), 4); const Y = v => y + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih;
  g.font = fnt(19 * u, 550); sc.ticks.forEach(v => { g.fillStyle = T.stroke; g.fillRect(x + pl, Y(v), iw, 1.5 * u); txt(g, (o.fmt || (z => fmtN(z, sc.step < 1 ? 1 : 0)))(v), x + pl - 12 * u, Y(v) + 7 * u, 19 * u, 550, T.sub, 'right'); });
  const every = Math.ceil(n / 9);
  if (o.kind === 'bar') { const bw = iw / n, k = o.series.length, inner = bw * .7, sw = inner / k; labels.forEach((l, i) => { if (i % every === 0) txt(g, l, x + pl + bw * i + bw / 2, y + h - 8 * u, 19 * u, 600, T.sub, 'center'); o.series.forEach((s, j) => { const v = s.values[i]; if (!v) return; const bx = x + pl + bw * i + (bw - inner) / 2 + j * sw, by = Y(v); rr(g, bx + 2 * u, by, sw - 4 * u, Y(sc.lo) - by, Math.min(10 * u, sw / 3)); g.fillStyle = s.color; g.fill(); }); }); }
  else { const X = i => x + pl + (n <= 1 ? iw / 2 : i * iw / (n - 1)); labels.forEach((l, i) => { if (i % every === 0 || i === n - 1) txt(g, l, X(i), y + h - 8 * u, 19 * u, 600, T.sub, 'center'); });
    (o.ref || []).forEach(r => { g.setLineDash([10 * u, 8 * u]); g.strokeStyle = r.color; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x + pl, Y(r.y)); g.lineTo(x + w, Y(r.y)); g.stroke(); g.setLineDash([]); txt(g, r.label, x + w, Y(r.y) - 10 * u, 20 * u, 750, r.color, 'right'); });
    o.series.forEach(s => { const pts = s.values.map((v, i) => v == null ? null : [X(i), Y(v)]); g.setLineDash(s.dashed ? [12 * u, 9 * u] : []); g.strokeStyle = s.color; g.lineWidth = 5 * u; g.lineJoin = 'round'; g.beginPath(); let started = false; pts.forEach(p => { if (!p) { started = false; return; } started ? g.lineTo(...p) : g.moveTo(...p); started = true; }); g.stroke(); g.setLineDash([]);
      if (!s.dashed) pts.forEach(p => { if (!p) return; g.beginPath(); g.arc(p[0], p[1], 7 * u, 0, 7); g.fillStyle = T.dark ? '#142039' : '#fff'; g.fill(); g.lineWidth = 4 * u; g.stroke(); }); }); }
  if (o.legend) { let lx = x + pl; o.series.forEach(s => { g.fillStyle = s.color; rr(g, lx, y + h + 26 * u, 22 * u, 22 * u, 6 * u); g.fill(); txt(g, s.name, lx + 32 * u, y + h + 44 * u, 21 * u, 600, T.sub); g.font = fnt(21 * u, 600); lx += g.measureText(s.name).width + 70 * u; }); }
}

/* ---------- Layout / pagination ---------- */
function expand(blocks) { const out = []; blocks.filter(Boolean).forEach(b => { if (b.t === 'table') { const th = B.thead(b.cols); out.push(Object.assign(th, { tableHead: true })); b.rows.forEach((r, i) => out.push(Object.assign(B.trow(b.cols, r.cells || r, r.o || {}), { head: th }))); } else out.push(b); }); return out; }
B.table = (cols, rows) => ({ t: 'table', cols, rows });
async function renderPages(spec, fmt, T, opt) {
  const W = fmt.w; const longF = !fmt.h; const land = W > (fmt.h || 0) && !longF; const u = land ? fmt.h / 1080 : W / 1080;
  const side = (land ? 80 : 64) * u, top = (fmt.k === 'portrait' || fmt.k === 'extended' ? 150 : fmt.k === 'long' ? 90 : 70) * u, bottom = (fmt.k === 'portrait' || fmt.k === 'extended' ? 140 : 70) * u, headH = 96 * u, footH = 70 * u, gap = 26 * u;
  const cols = land ? 2 : 1; const colGap = 40 * u; const colW = (W - side * 2 - colGap * (cols - 1)) / cols;
  const mc = document.createElement('canvas').getContext('2d'); const blocks = expand(spec.blocks);
  const meas = blocks.map(b => b.measure(mc, b.full && cols > 1 ? W - side * 2 : colW, u));
  const H = longF ? Math.ceil(top + headH + sum(meas) + gap * blocks.length + footH + bottom) : fmt.h; const areaTop = top + headH, areaBot = H - bottom - footH;
  const pages = []; let page = [], col = 0, cy = areaTop;
  const newCol = () => { col++; if (col >= cols) { pages.push(page); page = []; col = 0; } cy = areaTop; };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]; const full = b.full && cols > 1; let h = meas[i];
    let need = h; if (b.keepNext && blocks[i + 1]) need += gap + meas[i + 1];
    if (full && col > 0) { newCol(); while (col > 0) newCol(); }
    if (cy + need > areaBot && cy > areaTop) { newCol(); if (b.t === 'trow' && b.head) { const hh = b.head.measure(mc, colW, u); page.push({ b: b.head, x: side + col * (colW + colGap), y: cy, w: colW, h: hh }); cy += hh + 6 * u; } }
    page.push({ b, x: side + (full ? 0 : col * (colW + colGap)), y: cy, w: full ? W - side * 2 : colW, h }); cy += h + (b.t === 'trow' || b.t === 'thead' ? 4 * u : gap);
    if (full && cols > 1) { /* full-width block occupies all columns */ }
  }
  if (page.length) pages.push(page);
  const logo = opt.logo !== false ? await loadImg(svgURL(T.dark || T.headerText ? logoSVG({ navy: '#FFFFFF', blue: '#B9C9FF', light: '#DCE7FA' }) : logoSVG())) : null;
  return pages.map((pg, pi) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = grad(g, 0, 0, W, H, T.bg, 120); g.fillRect(0, 0, W, H);
    if (!T.dark && !T.headerText) { const rg = g.createRadialGradient(W * .9, 0, 0, W * .9, 0, W * .9); rg.addColorStop(0, 'rgba(220,231,250,.7)'); rg.addColorStop(1, 'rgba(220,231,250,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    const hc = T.headerText || T.text, hs = T.headerText ? 'rgba(255,255,255,.75)' : T.sub;
    if (logo) g.drawImage(logo, side, top - 4 * u, 92 * u, 49 * u); txt(g, 'BARPATH', side + (logo ? 110 * u : 0), top + 34 * u, 32 * u, 850, hc); g.letterSpacing && (g.letterSpacing = '0px');
    txt(g, fitText(g, spec.label || '', W / 2 - side, 22 * u, 700), W - side, top + 18 * u, 22 * u, 700, hs, 'right'); txt(g, fitText(g, opt.headerRight || '', W / 2 - side, 22 * u, 550), W - side, top + 48 * u, 22 * u, 550, hs, 'right');
    pg.forEach(p => { g.save(); p.b.draw(g, p.x, p.y, p.w, p.h, u, T); g.restore(); });
    const fy = H - bottom - 18 * u; g.fillStyle = T.headerText && !longF ? 'rgba(255,255,255,.25)' : T.stroke; g.fillRect(side, fy - 42 * u, W - side * 2, 1.5 * u);
    const fc = T.headerText ? 'rgba(255,255,255,.8)' : T.sub;
    txt(g, fitText(g, [opt.athlete, opt.coach ? L('Coach : ', 'Coach: ') + opt.coach : '', opt.date].filter(Boolean).join(' · '), W * .6, 21 * u, 600), side, fy, 21 * u, 600, fc);
    txt(g, pages.length > 1 ? `${pi + 1}/${pages.length}` : 'Precision. Progression. Performance.', W - side, fy, 21 * u, 650, fc, 'right');
    return c;
  });
}

/* ---------- Template builders ---------- */
const DAYS_FILE_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const focusWord = s => (s.title || '').replace(/^Weightlifting\s*[—-]\s*/i, '').replace(/^J-\d+\s*[—-]\s*/, '').split(/\s+/)[0].replace(/[^\w]/g, '') || 'Session';
const wk2 = n => n != null ? 'S' + pad(n) : 'S00';
function exBlocks(s, o) {
  return s.items.map(i => { const e = getEx(i.exId); const lo = itemLoads(i); const meta = [i.rpeMin != null ? `RPE ${i.rpeMin}${i.rpeMax !== i.rpeMin ? '–' + i.rpeMax : ''}` : '', (i.tempo || e.tempo) ? 'Tempo ' + (i.tempo || e.tempo) : '', (i.rest ?? e.rest) ? L('Récup. ', 'Rest ') + fmtRest(i.rest ?? e.rest) : '', i.note || ''].filter(Boolean).join('  ·  ');
    return B.excard({ name: e.name, color: colorOf(e.color), scheme: schemeText(i), load: lo.calculable ? loadText(i) : (i.loadTxt || (i.rpeMin != null ? L('au RPE', 'by RPE') : '')), pct: lo.override ? L('Charge ajustée', 'Adjusted load') : i.pctMin != null ? intensityText(i) + (lo.ref && lo.ref.label ? ' · ' + lo.ref.label : '') : '', meta: o.compact ? '' : meta, cue: o.compact ? '' : (e.cues ? e.cues.split('·')[0].trim() : '') }); });
}
function buildSpec(tpl, o) {
  const a = ath(), m = macroOf(), t = todayISO(); const hideS = o.hideSensitive; const C = o.comments;
  const sesSel = () => BP.S.sessions.find(x => x.id === o.session) || sessionsOf().find(x => x.date >= t && x.type !== 'competition') || sessionsOf()[0];
  if (tpl === 'daily' || tpl === 'phys') {
    const s = tpl === 'phys' ? (BP.S.sessions.find(x => x.id === o.session && x.type === 'phys') || sessionsOf().find(x => x.type === 'phys' && x.date >= t) || sessionsOf().find(x => x.type === 'phys')) : sesSel(); if (!s) return null;
    const w = s.week && m ? m.weeks[s.week - 1] : null; const meso = s.week ? mesoOfWeek(s.week) : null;
    const blocks = [B.hero({ eyebrow: `${tpl === 'phys' ? 'PHYSICAL PREPARATION' : 'DAILY WORKOUT'}${s.week ? ' · S' + s.week : ''}${w ? ' · ' + w.phase.toUpperCase() : ''}`, title: s.title, subtitle: fmtDateLong(s.date) + (meso ? ' · ' + meso.name : ''), stats: [{ l: L('Durée estimée', 'Est. duration'), v: `${s.durMin}–${s.durMax} min` }, { l: L('Intensité cible', 'Target intensity'), v: w ? `${w.imin}–${w.imax} %` : (s.plannedRPE ? 'sRPE ' + s.plannedRPE : '—') }, { l: L('Exercices', 'Exercises'), v: String(s.items.length) }] }),
      B.section(L('Objectif principal', 'Main goal'), colorOf(s.color)), B.text(s.objective || '—', { size: 31, card: true }),
      !o.compact && s.warmup ? B.section(L('Échauffement', 'Warm-up')) : null, !o.compact && s.warmup ? B.text(s.warmup, { size: 28, card: true }) : null,
      B.section(L('Exercices', 'Exercises'), colorOf(s.color)), ...exBlocks(s, o)];
    if (s.cues.length) { blocks.push(B.section(L('Consignes techniques', 'Technical cues'))); s.cues.forEach(c => blocks.push(B.bullet(c, colorOf(s.color)))); }
    if (C && s.notes && !hideS) blocks.push(B.section(L('Commentaire du coach', 'Coach comment')), B.text(s.notes, { card: true }));
    if (C && o.coachComment) blocks.push(B.section(L('Commentaire du coach', 'Coach comment')), B.text(o.coachComment, { card: true }));
    return { label: tpl === 'phys' ? 'PHYSICAL PREPARATION PROGRAM' : 'DAILY WORKOUT', blocks, file: tpl === 'phys' ? `BARPATH_${wk2(s.week)}_Physical_Preparation` : `BARPATH_${wk2(s.week)}_${DAYS_FILE_FR[dow(s.date)]}_${focusWord(s)}`, headerRight: fmtDate(s.date, { day: 'numeric', month: 'short', year: 'numeric' }) };
  }
  if (tpl === 'weekly') {
    const cw0 = currentWeek(m); const start = o.week ? weekDates(+o.week, m).start : (cw0 && cw0.week ? weekDates(cw0.n, m).start : m.start); const n = weekOfDate(start, m); const w = n ? m.weeks[n - 1] : null; const ses = sessionsOf().filter(s => s.date >= start && s.date <= addDays(start, 6));
    const dist = {}; ses.forEach(s => s.items.forEach(i => { const c = getEx(i.exId).color; dist[c] = (dist[c] || 0) + i.sets; })); const tot = sum(Object.values(dist));
    const rows = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(start, i); const ss = ses.filter(s => s.date === d); return ss.length ? ss.map(s => ({ cells: [`${dayShort(i)} ${parseISO(d).getDate()}`, s.title, `${s.durMin}–${s.durMax}′`, s.items.filter(x => x.pctMin != null).length ? `${Math.min(...s.items.filter(x => x.pctMin != null).map(x => x.pctMin))}–${Math.max(...s.items.filter(x => x.pctMax != null).map(x => x.pctMax))} %` : s.plannedRPE ? 'RPE ' + s.plannedRPE : '—'], o: { dot: colorOf(s.color) } })) : [{ cells: [`${dayShort(i)} ${parseISO(d).getDate()}`, (m && d >= m.start && d <= m.compDate) ? 'Rest & Recovery' : '—', '—', '—'], o: (m && d >= m.start && d <= m.compDate) ? { dot: COLORS.recovery } : {} }]; }).flat();
    const prios = [...new Set(ses.filter(s => s.type === 'tech').flatMap(s => s.cues.slice(0, 2)))];
    return { label: 'WEEKLY TRAINING PLAN', file: `BARPATH_Weekly_Program_${wk2(n)}`, headerRight: `${fmtDate(start)} – ${fmtDate(addDays(start, 6))}`, blocks: [
      B.hero({ eyebrow: `WEEKLY TRAINING PLAN${n ? ' · S' + n : ''}`, title: w ? w.phase : L('Semaine', 'Week'), subtitle: `${fmtDate(start, { day: 'numeric', month: 'long' })} → ${fmtDate(addDays(start, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`, stats: [{ l: L('Séances', 'Sessions'), v: String(ses.filter(s => s.type !== 'competition').length) }, { l: L('Intensité', 'Intensity'), v: w ? `${w.imin}–${w.imax} %` : '—' }, { l: L('Volume', 'Volume'), v: `${sum(ses.map(plannedVolume))} ${L('rép.', 'reps')}` }] }),
      w ? B.section(L('Objectif de la semaine', 'Week goal')) : null, w ? B.text(w.goal, { card: true, size: 31 }) : null,
      B.section(L('Planning', 'Schedule')), B.table([{ t: L('Jour', 'Day'), w: .18 }, { t: L('Séance', 'Session'), w: .46, bold: true }, { t: L('Durée', 'Time'), w: .16, a: 'r' }, { t: L('Intensité', 'Intensity'), w: .2, a: 'r' }], rows),
      tot ? B.section(L('Répartition des sollicitations', 'Load distribution')) : null, tot ? B.chips(Object.entries(dist).sort((x, y) => y[1] - x[1]).map(([k, v]) => ({ t: `${COLOR_LABEL()[k]} ${fmtN(v / tot * 100)} %`, c: COLORS[k] }))) : null,
      prios.length ? B.section(L('Priorités techniques', 'Technical priorities')) : null, ...prios.map(p => B.bullet(p)),
      C && w && w.notes ? B.section(L('Notes du coach', 'Coach notes')) : null, C && w && w.notes ? B.text(w.notes, { card: true }) : null] };
  }
  if (tpl === 'monthly') {
    const d = parseISO(o.month || t); const y = d.getFullYear(), mo = d.getMonth(); const first = toISO(new Date(y, mo, 1)); const start = mondayOf(first); const cells = []; const comps = compFor(); const ms = BP.S.milestones[a.id] || [];
    for (let i = 0; i < 42; i++) { const dd = addDays(start, i); const inM = parseISO(dd).getMonth() === mo; if (i >= 35 && !inM) break; const ss = sessionsOf().filter(s => s.date === dd); const wn = m ? weekOfDate(dd, m) : null; cells.push({ d: parseISO(dd).getDate(), out: !inM, ev: ss.map(s => ({ t: s.type === 'competition' ? '★ ' + L('Compét.', 'Comp') : focusWord(s), c: colorOf(s.color) })), rest: inM && !ss.length && m && dd >= m.start && dd <= m.compDate, phase: wn ? m.weeks[wn - 1].color : null, flag: comps.some(c => c.date === dd) ? '★' : ms.some(x => x.date === dd) ? '⚑' : '' }); }
    const weeks = m ? m.weeks.filter(w => { const wd = weekDates(w.n, m); return wd.end >= first && wd.start <= toISO(new Date(y, mo + 1, 0)); }) : [];
    const mo2 = monthName(y, mo);
    return { label: 'MONTHLY ROADMAP', file: `BARPATH_Monthly_Roadmap_${y}-${pad(mo + 1)}`, headerRight: mo2, blocks: [B.hero({ eyebrow: 'MONTHLY ROADMAP', title: mo2.charAt(0).toUpperCase() + mo2.slice(1), subtitle: m ? m.name : '', stats: weeks.slice(0, 3).map(w => ({ l: 'S' + w.n, v: w.phase })) }),
      Object.assign(B.calendar({ cells, rows: Math.ceil(cells.length / 7) }), { full: true }), B.chips([...new Map(weeks.map(w => [w.phase, w])).values()].map(w => ({ t: w.phase, c: w.color }))),
      weeks.length ? B.section(L('Évolution prévue des intensités', 'Planned intensity')) : null, weeks.length ? B.chart({ kind: 'line', labels: weeks.map(w => 'S' + w.n), series: [{ name: 'Max', color: COLORS.jerk, values: weeks.map(w => w.imax) }, { name: 'Min', color: COLORS.snatch, values: weeks.map(w => w.imin) }], fmt: v => v + '%', h: 300, legend: true }) : null,
      ...ms.filter(x => x.date.slice(0, 7) === first.slice(0, 7)).flatMap(x => [B.section('⚑ ' + x.title), ...x.items.map(it2 => B.bullet(it2, COLORS.jerk))])] };
  }
  if (tpl === 'macro') {
    const cw = currentWeek(m); const ws = weeklySeries(); const ms = BP.S.milestones[a.id] || [];
    return { label: 'MACROCYCLE OVERVIEW', file: 'BARPATH_Macrocycle_Overview', headerRight: m.name, blocks: [B.hero({ eyebrow: 'MACROCYCLE OVERVIEW', title: m.name, subtitle: `${fmtDate(m.start, { day: 'numeric', month: 'long' })} → ${fmtDate(m.compDate, { day: 'numeric', month: 'long', year: 'numeric' })}`, stats: [{ l: L('Objectif', 'Goal'), v: (a.goals.qualification || '—') + ' kg' }, { l: L('Échéance', 'Deadline'), v: `J-${Math.max(0, diffDays(t, m.compDate))}` }, { l: L('Position', 'Position'), v: cw && cw.week ? `S${cw.n}/${m.weeks.length}` : cw && cw.before ? L('À venir', 'Upcoming') : '—' }] }),
      Object.assign(B.timeline({ weeks: m.weeks.map(w => ({ n: w.n, phase: w.phase, color: w.color, imin: w.imin, imax: w.imax, current: cw && cw.n === w.n, flag: ms.some(x => { const wd = weekDates(w.n, m); return x.date >= wd.start && x.date <= wd.end; }) ? '⚑' : '' })), mesos: m.mesocycles }), { full: true }),
      B.section(L('Intensité et volume programmés', 'Planned intensity & volume')), B.chart({ kind: 'line', labels: ws.map(w => 'S' + w.n), series: [{ name: L('Intensité moy. programmée', 'Avg planned intensity'), color: COLORS.jerk, values: ws.map(w => w.plannedInt) }, ...(ws.some(w => w.realInt) ? [{ name: L('Réalisée', 'Realized'), color: COLORS.recovery, values: ws.map(w => w.realInt ? w.realInt * 100 : null) }] : [])], fmt: v => v + '%', h: 300, legend: true }),
      B.chart({ kind: 'bar', labels: ws.map(w => 'S' + w.n), series: [{ name: L('Volume programmé (rép.)', 'Planned volume (reps)'), color: COLORS.snatch, values: ws.map(w => w.plannedVol) }, ...(ws.some(w => w.realVol) ? [{ name: L('Réalisé', 'Realized'), color: COLORS.recovery, values: ws.map(w => w.realVol) }] : [])], h: 280, legend: true }),
      B.section(L('Mésocycles', 'Mesocycles')), B.table([{ t: L('Cycle', 'Cycle'), w: .5 }, { t: L('Semaines', 'Weeks'), w: .2, a: 'r' }, { t: L('Objectif', 'Goal'), w: .3 }], m.mesocycles.map(x => ({ cells: [x.name, `S${Math.min(...x.weeks)}–S${Math.max(...x.weeks)}`, x.objectives[0] || ''], o: { dot: x.color } }))),
      ms.length ? B.section(L('Objectifs intermédiaires', 'Intermediate goals')) : null, ...ms.map(x => B.bullet(`${fmtDate(x.date, { day: 'numeric', month: 'short' })} — ${x.title} : ${x.items.join(' ')}`, COLORS.jerk))] };
  }
  if (tpl === 'weekly_report') {
    const start = o.week ? (String(o.week).includes('-') ? o.week : weekDates(+o.week, m).start) : mondayOf(addDays(t, -7)); const s = weekSynthesis(start); const p = weekSynthesis(addDays(start, -7)); const rv = BP.S.reviews.find(r => r.athleteId === a.id && r.weekStart === start);
    const rd = readinessOf().filter(r => r.date >= start && r.date <= s.end); const dv = (x, y2, f = v => fmtN(v)) => x == null ? '—' : y2 == null ? f(x) : `${f(x)} (${x - y2 >= 0 ? '+' : ''}${f(x - y2)})`;
    return { label: 'WEEKLY PERFORMANCE REPORT', file: `BARPATH_Performance_Report_${wk2(s.week)}`, headerRight: `${fmtDate(start)} – ${fmtDate(s.end)}`, blocks: [
      B.hero({ eyebrow: `WEEKLY PERFORMANCE REPORT${s.week ? ' · S' + s.week : ''}`, title: L('Bilan de la semaine', 'Weekly report'), subtitle: `${fmtDate(start, { day: 'numeric', month: 'long' })} → ${fmtDate(s.end, { day: 'numeric', month: 'long' })}`, stats: [{ l: L('Séances', 'Sessions'), v: `${s.done}/${s.planned}` }, { l: L('Adhérence', 'Adherence'), v: s.adherence != null ? fmtPct(s.adherence) : '—' }, { l: L('Réussite', 'Success'), v: s.success != null ? fmtPct(s.success) : '—' }] }),
      B.kpis([{ l: L('Meilleur arraché', 'Best snatch'), v: s.bestSnatch, u: 'kg', c: COLORS.snatch }, { l: L('Meilleur épaulé-jeté', 'Best C&J'), v: s.bestCJ, u: 'kg', c: COLORS.clean }, { l: L('Tonnage', 'Tonnage'), v: s.tonnage != null ? fmtN(s.tonnage) : null, u: 'kg', c: COLORS.strength }, { l: L('Charge interne', 'Internal load'), v: s.load != null ? fmtN(s.load) : null, u: 'UA', c: COLORS.phys }, { l: L('Intensité moyenne', 'Avg intensity'), v: s.intensity ? fmtN(s.intensity * 100) : null, u: '%', c: COLORS.jerk }, { l: L('Score technique', 'Tech score'), v: s.tech != null ? fmtN(s.tech, 1) : null, u: '/10', c: COLORS.jerk }], 2),
      B.section(L('Comparaison avec la semaine précédente', 'Compared with previous week')), B.table([{ t: L('Indicateur', 'Metric'), w: .5 }, { t: L('Semaine', 'Week'), w: .25, a: 'r', bold: true }, { t: L('Précédente', 'Previous'), w: .25, a: 'r' }], [[L('Séances réalisées', 'Sessions done'), String(s.done), String(p.done)], [L('Volume (rép.)', 'Volume (reps)'), s.volume ?? '—', p.volume ?? '—'], [L('Charge interne', 'Internal load'), s.load != null ? fmtN(s.load) : '—', p.load != null ? fmtN(p.load) : '—'], [L('Taux de réussite', 'Success rate'), s.success != null ? fmtPct(s.success) : '—', p.success != null ? fmtPct(p.success) : '—'], [L('Meilleur total', 'Best total'), s.bestSnatch && s.bestCJ ? s.bestSnatch + s.bestCJ + ' kg' : '—', p.bestSnatch && p.bestCJ ? p.bestSnatch + p.bestCJ + ' kg' : '—']].map(r => r.map(String))),
      !hideS && rd.length ? B.section(L('Évolution de la fatigue', 'Fatigue trend')) : null, !hideS && rd.length ? B.chart({ kind: 'line', labels: rd.map(r => fmtDate(r.date, { weekday: 'short' })), series: [{ name: L('Fatigue (1–5)', 'Fatigue (1–5)'), color: COLORS.phys, values: rd.map(r => r.fatigue) }, { name: 'Readiness /20', color: COLORS.recovery, values: rd.map(r => { const v = readinessScore(r).score; return v != null ? v / 20 : null; }) }], yMin: 0, yMax: 5, h: 280, legend: true }) : null,
      C && rv && rv.observations ? B.section(L('Commentaire du coach', 'Coach comment')) : null, C && rv && rv.observations ? B.text(rv.observations, { card: true }) : null,
      rv && rv.priority ? B.section(L('Priorité suivante', 'Next priority'), COLORS.comp) : null, rv && rv.priority ? B.text(rv.priority, { card: true, size: 32, w: 650 }) : null] };
  }
  if (tpl === 'card') {
    const best = Math.max(0, ...a.competitions.map(c => c.total || 0)) || null; const rec = a.prHistory.filter(p => p.date).slice(-3).reverse(); const ps = prProgress(a, 'snatch'), pc = prProgress(a, 'cj');
    return { label: 'ATHLETE PERFORMANCE CARD', file: `BARPATH_Athlete_Card_${(athName(a)).replace(/\s+/g, '_')}`, headerRight: a.category || '', photo: o.photo && a.photo ? a.photo : null, blocks: [
      o.photo && a.photo ? 'PHOTO' : null, B.hero({ eyebrow: 'ATHLETE PERFORMANCE CARD', title: athName(a), subtitle: [a.category, a.club].filter(Boolean).join(' · '), big: best, bigUnit: 'kg', bigLabel: L('Meilleur total', 'Best total') }),
      B.kpis([{ l: 'PR Snatch', v: a.prs.snatch, u: 'kg', c: COLORS.snatch }, { l: 'PR Clean & Jerk', v: a.prs.cj, u: 'kg', c: COLORS.clean }, { l: L('Objectif', 'Target'), v: a.goals.qualification, u: 'kg', c: COLORS.comp }, { l: L('Catégorie', 'Category'), v: a.category, c: COLORS.strength }], 2),
      rec.length ? B.section(L('Records récents', 'Recent records')) : null, ...rec.map(p => B.bullet(`${REF_LABEL()[p.lift]} — ${p.value} kg (${fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' })})`, COLORS.jerk)),
      ps || pc ? B.section(L('Progression', 'Progress')) : null, ps || pc ? B.chips([ps ? { t: `Snatch ${ps.kg >= 0 ? '+' : ''}${ps.kg} kg`, c: COLORS.snatch } : null, pc ? { t: `C&J ${pc.kg >= 0 ? '+' : ''}${pc.kg} kg`, c: COLORS.clean } : null].filter(Boolean)) : null,
      B.text(L('Mise à jour : ', 'Updated: ') + fmtDate(t, { day: 'numeric', month: 'long', year: 'numeric' }), { size: 24, color: null })] };
  }
  if (tpl === 'road') {
    const goal = a.goals.qualification; const lastC = (a.competitions.filter(c => c.total).slice(-1)[0] || {}).total ?? null; const comp = nextComp(); const ms = BP.S.milestones[a.id] || []; const logs = logsOf(); const bs = bestLift(logs, 'snatch'), bc = bestLift(logs, 'cj'); const nextMs = ms.find(x => x.date >= t && x.status !== 'done');
    return { label: 'ROAD TO QUALIFICATION', file: `BARPATH_Road_To_${goal}kg`, headerRight: comp ? fmtDate(comp.date, { day: 'numeric', month: 'long', year: 'numeric' }) : '', blocks: [
      B.hero({ eyebrow: `ROAD TO ${goal} KG`, title: L('Objectif qualification', 'Qualification target'), subtitle: comp ? `${comp.name} · J-${Math.max(0, diffDays(t, comp.date))}` : '', big: goal, bigUnit: 'kg', stats: [{ l: L('Dernier total', 'Last total'), v: lastC != null ? lastC + ' kg' : '—' }, { l: L('Écart', 'Gap'), v: lastC != null ? `${goal - lastC > 0 ? '−' : '+'}${Math.abs(goal - lastC)} kg` : '—' }, { l: L('Jours restants', 'Days left'), v: comp ? String(Math.max(0, diffDays(t, comp.date))) : '—' }] }),
      B.kpis([{ l: 'PR Snatch', v: a.prs.snatch, u: 'kg', c: COLORS.snatch }, { l: 'PR Clean & Jerk', v: a.prs.cj, u: 'kg', c: COLORS.clean }, { l: L('Meilleur arraché (entr.)', 'Best snatch (training)'), v: bs ? bs.load : null, u: 'kg', c: COLORS.snatch }, { l: L('Meilleur EJ (entr.)', 'Best C&J (training)'), v: bc ? bc.load : null, u: 'kg', c: COLORS.clean }], 2),
      B.section(L('Scénario cible', 'Target scenario'), COLORS.comp), B.kpis([{ l: L('Arraché', 'Snatch'), v: 65, u: 'kg', c: COLORS.snatch }, { l: L('Épaulé-jeté', 'Clean & jerk'), v: 80, u: 'kg', c: COLORS.clean }], 2),
      B.section(L('Objectifs intermédiaires', 'Intermediate goals')), ...ms.map(x => B.bullet(`${x.title} (${fmtDate(x.date, { day: 'numeric', month: 'short' })}) — ${x.items.join(' ')}${x.status === 'done' ? ' ✓' : ''}`, x.status === 'done' ? COLORS.recovery : COLORS.jerk)),
      nextMs ? B.section(L('Prochaine étape', 'Next step'), COLORS.comp) : null, nextMs ? B.text(`${nextMs.title} — ${nextMs.criteria}`, { card: true, size: 30, w: 600 }) : null] };
  }
  if (tpl === 'tech') {
    const all = techOf(); const ts = all.find(x => x.id === o.tech) || all[all.length - 1];
    if (!ts) return { label: 'TECHNICAL REPORT', file: 'BARPATH_Technical_Report', blocks: [B.hero({ eyebrow: 'TECHNICAL REPORT', title: L('Aucune évaluation technique', 'No technical rating'), subtitle: L('Évaluez une barre dans Technical Analysis.', 'Rate a lift in Technical Analysis.') })] };
    const crit = TECH_CRIT[ts.lift](); const lim = a.limiters.filter(l => l.group === ts.lift); const prev = all.filter(x => x.lift === ts.lift && x !== ts && x.date <= ts.date).slice(-5);
    return { label: 'TECHNICAL REPORT', file: `BARPATH_Technical_Report_${ts.lift === 'snatch' ? 'Snatch' : 'Jerk'}_${ts.date}`, headerRight: fmtDate(ts.date, { day: 'numeric', month: 'long', year: 'numeric' }), blocks: [
      B.hero({ eyebrow: 'TECHNICAL REPORT', title: ts.lift === 'snatch' ? 'Snatch' : 'Jerk', subtitle: `${fmtDate(ts.date, { day: 'numeric', month: 'long' })}${ts.load ? ' · ' + ts.load + ' kg' : ''}${ts.note ? ' · ' + ts.note : ''}`, big: techTotal(ts), bigUnit: '/10', bigLabel: techLevel(techTotal(ts)).t, colors: ts.lift === 'snatch' ? null : ['#A693F8', '#8057E8', '#6B44D6'] }),
      B.chart({ kind: 'radar', axes: crit, max: 2, series: [{ name: 'Score', color: ts.lift === 'snatch' ? COLORS.snatch : COLORS.jerk, values: ts.crit }, ...(prev.length ? [{ name: L('Moy. précédente', 'Prev. avg'), color: '#8A97AD', dashed: true, values: crit.map((_, i) => avg(prev.map(x => x.crit[i]))) }] : [])], h: 520, labels: [] }),
      B.section(L('Points forts', 'Strengths'), COLORS.recovery), ...(crit.filter((_, i) => ts.crit[i] === 2).map(c => B.bullet(c, COLORS.recovery))), crit.every((_, i) => ts.crit[i] !== 2) ? B.text('—') : null,
      B.section(L('Défauts identifiés', 'Identified faults'), COLORS.alert), ...(crit.filter((_, i) => ts.crit[i] < 2).map((c, i) => B.bullet(`${c} (${ts.crit[crit.indexOf(c)]}/2)`, COLORS.alert))),
      lim.length ? B.section(L('Exercices correctifs', 'Corrective exercises')) : null, lim.length ? B.chips([...new Set(lim.flatMap(l => l.correctives))].slice(0, 8).map(id => ({ t: getEx(id).name, c: colorOf(getEx(id).color) }))) : null,
      o.coachComment ? B.section(L('Consignes du coach', 'Coach cues'), COLORS.comp) : null, o.coachComment ? B.text(o.coachComment, { card: true, size: 30 }) : null] };
  }
  if (tpl === 'gameplan' || tpl === 'results') {
    const c = compFor().find(x => x.id === o.comp) || nextComp() || compFor().slice(-1)[0]; if (!c) return null;
    if (tpl === 'gameplan') { const minima = c.minima;
      return { label: 'COMPETITION GAME PLAN', file: 'BARPATH_Competition_Game_Plan', headerRight: fmtDate(c.date, { day: 'numeric', month: 'long', year: 'numeric' }), blocks: [
        B.hero({ eyebrow: 'COMPETITION GAME PLAN', title: c.name, subtitle: [fmtDate(c.date, { weekday: 'long', day: 'numeric', month: 'long' }), c.place, c.category].filter(Boolean).join(' · '), stats: [{ l: L('Pesée', 'Weigh-in'), v: c.weighIn || '—' }, { l: L('Passage', 'Start'), v: c.startTime || '—' }, { l: L('Objectif', 'Target'), v: (c.targetTotal ?? '—') + ' kg' }], colors: ['#4263EB', '#5B4FE3', '#8057E8'] }),
        B.section(L('Tentatives', 'Attempts'), COLORS.comp), B.attempts({ snatch: c.plan.snatch.map(v => ({ load: v })), cj: c.plan.cj.map(v => ({ load: v })) }), c.planNote ? B.text(c.planNote, { size: 26 }) : null,
        B.section(L('Scénarios de qualification', 'Qualification scenarios')), B.table([{ t: L('Arraché', 'Snatch'), w: .34, a: 'r' }, { t: 'EJ', w: .33, a: 'r' }, { t: 'Total', w: .33, a: 'r', bold: true }], [[63, 82], [64, 81], [65, 80], [66, 79], [67, 78], [68, 77]].map(([s2, j]) => ({ cells: [s2 + ' kg', j + ' kg', (s2 + j) + ' kg'], o: s2 === 65 ? { bg: hexA(COLORS.comp, .1) } : {} }))),
        c.warmup && !o.compact ? B.section(L('Stratégie d\'échauffement', 'Warm-up strategy')) : null, c.warmup && !o.compact ? B.text(c.warmup, { card: true, size: 26 }) : null,
        B.section('Checklist'), ...c.checklist.map(x => B.bullet((x.done ? '✓ ' : '☐ ') + x.t, x.done ? COLORS.recovery : COLORS.comp)),
        C && c.notes ? B.section(L('Consignes', 'Instructions')) : null, C && c.notes ? B.text(c.notes, { card: true }) : null] }; }
    initLive(c); const st = liveState(c); const r = c.result || { snatch: st.bs, cj: st.bc, total: st.total, qualified: st.total != null && c.minima ? st.total >= c.minima : null };
    const recs = []; if (r.snatch && a.prHistory.some(p => p.lift === 'snatch' && p.value === r.snatch && p.date === c.date)) recs.push('PR Snatch'); if (r.cj && a.prHistory.some(p => p.lift === 'cj' && p.value === r.cj && p.date === c.date)) recs.push('PR C&J');
    return { label: 'COMPETITION RESULTS', file: 'BARPATH_Competition_Results', headerRight: fmtDate(c.date, { day: 'numeric', month: 'long', year: 'numeric' }), blocks: [
      B.hero({ eyebrow: 'COMPETITION RESULTS', title: c.name, subtitle: [fmtDate(c.date, { day: 'numeric', month: 'long', year: 'numeric' }), c.category].filter(Boolean).join(' · '), big: r.total ?? '—', bigUnit: 'kg', bigLabel: r.qualified == null ? '' : r.qualified ? L('QUALIFICATION ATTEINTE', 'QUALIFIED') : L('QUALIFICATION NON ATTEINTE', 'NOT QUALIFIED'), colors: r.qualified ? ['#76E2CC', '#00B894', '#008F73'] : null }),
      B.attempts({ snatch: st.A.filter(x => x.lift === 'snatch').map(x => ({ load: x.load, res: x.result })), cj: st.A.filter(x => x.lift === 'cj').map(x => ({ load: x.load, res: x.result })) }),
      B.kpis([{ l: L('Meilleur arraché', 'Best snatch'), v: r.snatch, u: 'kg', c: COLORS.snatch }, { l: L('Meilleur épaulé-jeté', 'Best C&J'), v: r.cj, u: 'kg', c: COLORS.clean }, { l: L('Écart à l\'objectif', 'Gap to target'), v: r.total != null && c.minima ? `${r.total - c.minima >= 0 ? '+' : ''}${r.total - c.minima}` : null, u: 'kg', c: COLORS.alert }, { l: L('Barres validées', 'Good lifts'), v: `${st.A.filter(x => x.result === 'good').length}/6`, c: COLORS.recovery }], 2),
      recs.length ? B.chips(recs.map(x => ({ t: x, c: COLORS.jerk }))) : null, C && c.review && c.review.comment ? B.section(L('Commentaire', 'Comment')) : null, C && c.review && c.review.comment ? B.text(c.review.comment, { card: true }) : null] };
  }
  if (tpl === 'pr') {
    const h = a.prHistory.filter(p => p.previous != null || p.date).slice(-1)[0]; const p = (o.prId && a.prHistory.find(x => x.id === o.prId)) || h || a.prHistory[a.prHistory.length - 1]; if (!p) return null; const prevV = p.previous;
    return { label: 'PERSONAL RECORD', file: `BARPATH_PR_${(REF_LABEL()[p.lift] || p.lift).replace(/^PR\s*/, '').replace(/\W+/g, '_')}_${p.value}kg`, headerRight: p.date ? fmtDate(p.date, { day: 'numeric', month: 'long', year: 'numeric' }) : '', photo: o.photo && a.photo ? a.photo : null, blocks: [
      o.photo && a.photo ? 'PHOTO' : null, B.prhero({ lift: (REF_LABEL()[p.lift] || p.lift).replace(/^PR\s*/, ''), value: fmtKg(p.value), delta: prevV != null ? `+${fmtKg(p.value - prevV)} kg` : L('Nouveau record', 'New record'), sub: [prevV != null ? L('Ancien PR : ', 'Previous PR: ') + prevV + ' kg' : '', p.date ? fmtDate(p.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).join(' · ') }),
      B.spacer(20), B.text(athName(a), { size: 44, w: 800 }), B.text([a.category, a.club].filter(Boolean).join(' · '), { size: 30 })] };
  }
  return null;
}

/* ---------- ZIP (store) & PDF writers ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(d) { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC_T[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) {
  const enc = new TextEncoder(); const parts = [], central = []; let off = 0; const now = new Date(); const dt = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF, dd = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
  for (const f of files) { const name = enc.encode(f.name), data = f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), name); off += 30 + name.length + data.length; }
  const cdSize = sum(central.map(c => c.length)); const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
function makePdf(jpegs) { // jpegs: [{bytes:Uint8Array, w, h}]
  const enc = new TextEncoder(); const chunks = []; let len = 0; const offs = []; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); const n = jpegs.length; const obj = (id, body) => { offs[id] = len; put(`${id} 0 obj\n`); body(); put('\nendobj\n'); };
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => put(`<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  jpegs.forEach((j, i) => { const pw = (j.w * .75).toFixed(2), ph = (j.h * .75).toFixed(2), pid = 3 + i * 3; const cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(pid, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${pid + 2} 0 R >> >> /Contents ${pid + 1} 0 R >>`));
    obj(pid + 1, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(pid + 2, () => { put(`<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.bytes.length} >>\nstream\n`); put(j.bytes); put('\nendstream'); }); });
  const xref = len; const total = 3 + n * 3; put(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let i = 1; i < total; i++) put(String(offs[i]).padStart(10, '0') + ' 00000 n \n'); put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks, { type: 'application/pdf' });
}
const canvasBlob = (c, type = 'image/png', q) => new Promise(r => c.toBlob(r, type, q));

/* ================================================================
   EXPORT STUDIO VIEW
   ================================================================ */
BP.views.export = {
  title: 'Export Studio',
  st: null,
  render(p) {
    const D = BP.S.settings.exportDefaults; const st = this.st = this.st || { tpl: 'daily', fmt: D.format || 'portrait', theme: D.style || 'glacier', lang: BP.lang, comments: true, hideSensitive: D.hideSensitive !== false, photo: false, logo: true, date: true, coach: D.coachName || '', compact: false, page: 0, jpegQ: D.jpegQ || .9, scale: 1, coachComment: '' };
    if (p.tpl) st.tpl = p.tpl; if (p.session) st.session = p.session; if (p.week) st.week = p.week; st.page = 0;
    const m = macroOf(); const t = todayISO();
    const selFor = () => {
      if (st.tpl === 'daily' || st.tpl === 'phys') { const list = sessionsOf().filter(s => s.type !== 'competition' && (st.tpl !== 'phys' || s.type === 'phys')); if (!st.session || !list.some(s => s.id === st.session)) st.session = (list.find(s => s.date >= t) || list[0] || {}).id; return `<label class="f">${L('Séance', 'Session')}<select class="input" data-st="session">${list.map(s => `<option value="${s.id}" ${s.id === st.session ? 'selected' : ''}>${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} — ${esc(s.title)}</option>`).join('')}</select></label>`; }
      if (st.tpl === 'weekly' || st.tpl === 'weekly_report') { const cw = currentWeek(); if (!st.week || String(st.week).includes('-')) st.week = st.week && String(st.week).includes('-') ? (weekOfDate(st.week) || 1) : (cw && cw.week ? cw.n : 1); return `<label class="f">${L('Semaine', 'Week')}<select class="input" data-st="week">${(m ? m.weeks : []).map(w => `<option value="${w.n}" ${+st.week === w.n ? 'selected' : ''}>S${w.n} — ${fmtDate(weekDates(w.n, m).start)} · ${esc(w.phase)}</option>`).join('')}</select></label>`; }
      if (st.tpl === 'monthly') { const months = []; if (m) { let d = parseISO(m.start); d.setDate(1); while (toISO(d) <= m.compDate) { months.push(toISO(d)); d.setMonth(d.getMonth() + 1); } } if (!st.month) st.month = months.find(x => x.slice(0, 7) === t.slice(0, 7)) || months[0]; return `<label class="f">${L('Mois', 'Month')}<select class="input" data-st="month">${months.map(x => `<option value="${x}" ${x === st.month ? 'selected' : ''}>${monthName(parseISO(x).getFullYear(), parseISO(x).getMonth())}</option>`).join('')}</select></label>`; }
      if (st.tpl === 'tech') { const all = techOf(); return all.length ? `<label class="f">${L('Évaluation', 'Rating')}<select class="input" data-st="tech">${all.slice().reverse().map(x => `<option value="${x.id}" ${x.id === st.tech ? 'selected' : ''}>${fmtDate(x.date)} — ${x.lift === 'snatch' ? 'Snatch' : 'Jerk'} ${x.load ? x.load + ' kg' : ''} · ${techTotal(x)}/10</option>`).join('')}</select></label>` : `<p class="meta">${L('Aucune évaluation technique enregistrée.', 'No technical rating yet.')}</p>`; }
      if (st.tpl === 'gameplan' || st.tpl === 'results') { const cs = compFor(); return `<label class="f">${L('Compétition', 'Competition')}<select class="input" data-st="comp">${cs.map(c => `<option value="${c.id}" ${c.id === st.comp ? 'selected' : ''}>${esc(c.name)} — ${fmtDate(c.date)}</option>`).join('')}</select></label>`; }
      if (st.tpl === 'pr') { const h = ath().prHistory.slice().reverse(); return `<label class="f">PR<select class="input" data-st="prId">${h.map(p => `<option value="${p.id}" ${p.id === st.prId ? 'selected' : ''}>${esc(REF_LABEL()[p.lift] || p.lift)} ${p.value} kg ${p.date ? '· ' + fmtDate(p.date) : ''}</option>`).join('')}</select></label>`; }
      return '';
    };
    const ck = (k, l) => `<label class="switch"><input type="checkbox" data-st="${k}" ${st[k] ? 'checked' : ''}>${l}</label>`;
    return `<div class="studio">
      <div class="card" style="padding:16px"><h4>Template</h4><div class="tpl-list mt-s">${TEMPLATES().map(([k, n, name, sub]) => `<button class="${k === st.tpl ? 'on' : ''}" data-act="tpl" data-k="${k}"><small>${n}</small>${esc(name)}</button>`).join('')}</div>
        <div class="stack mt">${selFor()}
        ${sel('Format', 'fmt', st.fmt, FORMATS().map(f => [f.k, `${f.l} — ${f.w} × ${f.h || L('auto', 'auto')}`]), 'data-st="fmt"')}
        ${sel(L('Résolution', 'Resolution'), 'scale', st.scale, [[1, L('HD native (1×)', 'Native HD (1×)')], [0.5, L('Allégée (0,5×)', 'Light (0.5×)')]], 'data-st="scale"')}
        ${sel(L('Langue de l\'export', 'Export language'), 'lang', st.lang, [['fr', 'Français'], ['en', 'English']], 'data-st="lang"')}
        <div><div class="meta" style="font-weight:620;margin-bottom:6px">${L('Thème', 'Theme')} — ${THEMES[st.theme].l}</div><div class="style-sw">${Object.entries(THEMES).map(([k, T]) => `<button class="${k === st.theme ? 'on' : ''}" style="background:${T.sw}" data-act="theme" data-k="${k}" aria-label="${T.l}" title="${T.l}"></button>`).join('')}</div></div>
        ${ck('comments', L('Commentaires du coach', 'Coach comments'))}${ck('hideSensitive', L('Exclure les données sensibles (poids, santé, récupération, notes internes)', 'Exclude sensitive data (weight, health, recovery, internal notes)'))}${ck('photo', L('Photo de l\'athlète', 'Athlete photo'))}${ck('logo', 'Logo')}${ck('date', 'Date')}${ck('compact', L('Version synthétique (masquer les éléments secondaires)', 'Summary version (hide secondary elements)'))}
        ${fld(L('Nom du coach', 'Coach name'), 'coach', st.coach, 'text', 'data-st="coach"')}
        ${['tech', 'daily'].includes(st.tpl) ? `<label class="f">${L('Commentaire / consignes du coach (export uniquement)', 'Coach comment / cues (export only)')}<textarea class="input" data-st="coachComment" style="min-height:64px">${esc(st.coachComment)}</textarea></label>` : ''}</div></div>
      <div><div class="studio-preview" id="exPrev"><div class="skel" style="width:300px;height:530px;border-radius:30px"></div></div><div class="page-nav" id="exPages"></div><div id="exWarn"></div></div>
      <div class="card studio-actions" style="padding:16px"><h4>${L('Exporter', 'Export')}</h4><div class="stack mt-s">
        <button class="btn primary" data-act="png">${icon('download')}PNG</button>
        <div class="row" style="gap:6px"><button class="btn" data-act="jpg" style="flex:1">${icon('download')}JPEG</button><input type="number" class="input" data-st="jpegQ" value="${st.jpegQ}" step="0.05" min="0.5" max="1" style="width:76px" aria-label="${L('Qualité JPEG', 'JPEG quality')}"></div>
        <button class="btn" data-act="pdf">${icon('download')}PDF</button>
        <button class="btn" data-act="zip">${icon('download')}${L('Toutes les pages (ZIP)', 'All pages (ZIP)')}</button>
        <button class="btn" data-act="share">${icon('share')}${L('Partager…', 'Share…')}</button>
        <button class="btn" data-act="copy">${icon('copy')}${L('Copier l\'image', 'Copy image')}</button>
        <div class="divider"></div><h4>${L('Packs', 'Packs')}</h4>
        <button class="btn" data-act="weekPack">${icon('calendar')}${L('Pack hebdomadaire (synthèse + 1 image / séance)', 'Weekly pack (summary + 1 image / session)')}</button>
        <button class="btn" data-act="reportPack">${icon('chart')}${L('Bilan de performance', 'Performance report')}</button>
        <p class="meta">${L('Le partage passe par le menu natif iOS / Android lorsque le navigateur le permet ; sinon le fichier est téléchargé. L\'envoi WhatsApp / iMessage se fait depuis ce menu, par vous.', 'Sharing uses the native iOS / Android menu when supported; otherwise the file downloads. Sending via WhatsApp / iMessage is done by you from that menu.')}</p></div></div></div>`;
  },
  async mount(el) {
    const st = this.st;
    $$('[data-st]', el).forEach(i => { const ev = i.tagName === 'TEXTAREA' || i.type === 'text' ? 'input' : 'change'; i.addEventListener(ev, debounce(() => { const k = i.dataset.st; st[k] = i.type === 'checkbox' ? i.checked : (k === 'scale' || k === 'jpegQ') ? +i.value : i.value; if (k === 'fmt' || k === 'theme' || k === 'lang') { const D = BP.S.settings.exportDefaults; if (k === 'fmt') D.format = st.fmt; if (k === 'theme') D.style = st.theme; commit(); } if (k === 'coach') { BP.S.settings.exportDefaults.coachName = st.coach; commit(); } if (k === 'hideSensitive') { BP.S.settings.exportDefaults.hideSensitive = st.hideSensitive; commit(); } st.page = 0; this.preview(); }, ev === 'input' ? 350 : 0)); });
    this.preview();
  },
  async build(override = {}) {
    const st = Object.assign({}, this.st, override); const prevLang = BP.lang; BP.lang = st.lang;
    try { const spec = buildSpec(st.tpl, st); if (!spec) return null; let fmt = FORMATS().find(f => f.k === st.fmt);
      const T = THEMES[st.theme];
      if (spec.photo) { const img = await loadImg(spec.photo); spec.blocks = spec.blocks.map(b => b === 'PHOTO' ? B.photo(img, { h: 300 }) : b); } else spec.blocks = spec.blocks.filter(b => b !== 'PHOTO');
      const a = ath(); const opt = { logo: st.logo, athlete: athName(a), coach: st.coach, date: st.date ? fmtDate(todayISO(), { day: 'numeric', month: 'short', year: 'numeric' }) : '', headerRight: spec.headerRight };
      let pages = await renderPages(spec, fmt, T, opt);
      if (st.scale !== 1) pages = pages.map(c => { const d = document.createElement('canvas'); d.width = Math.round(c.width * st.scale); d.height = Math.round(c.height * st.scale); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); return d; });
      return { spec, pages, fmt };
    } finally { BP.lang = prevLang; }
  },
  async preview() {
    const box = $('#exPrev'); if (!box) return; const st = this.st; let r;
    try { r = await this.build(); } catch (e) { console.error(e); box.innerHTML = emptyState(L('Rendu impossible', 'Render failed'), e.message, 'alert'); return; }
    if (!r) { box.innerHTML = emptyState(L('Rien à exporter', 'Nothing to export'), L('Sélectionnez une séance, une semaine ou une compétition disponible.', 'Select an available session, week or competition.'), 'export'); $('#exPages').innerHTML = ''; $('#exWarn').innerHTML = ''; return; }
    this._last = r; st.page = Math.min(st.page, r.pages.length - 1); const c = r.pages[st.page];
    const portrait = c.height > c.width; const maxH = Math.min(window.innerHeight * .72, 760); const dispW = portrait ? Math.min(380, maxH * c.width / c.height, box.clientWidth - 60) : Math.min(box.clientWidth - 40, 900);
    c.style.width = dispW + 'px'; c.style.height = 'auto'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', r.spec.label);
    box.innerHTML = ''; const wrapEl = document.createElement('div'); wrapEl.className = portrait ? 'phone' : 'plain-prev'; wrapEl.appendChild(c); box.appendChild(wrapEl);
    $('#exPages').innerHTML = r.pages.length > 1 ? r.pages.map((_, i) => `<button class="btn sm ${i === st.page ? 'primary' : ''}" data-pg="${i}">${i + 1}</button>`).join('') : '';
    $$('#exPages [data-pg]').forEach(b => b.onclick = () => { st.page = +b.dataset.pg; this.preview(); });
    $('#exWarn').innerHTML = `<p class="meta" style="text-align:center;margin-top:8px">${esc(r.spec.file)}.png · ${r.pages[0].width} × ${r.pages[0].height} px${r.pages.length > 1 ? ` · ${r.pages.length} pages` : ''}</p>` + (r.pages.length > 1 && st.fmt !== 'long' ? `<div class="note warn" style="max-width:560px;margin:8px auto 0">${L(`Le contenu dépasse la capacité du format : il est réparti sur ${r.pages.length} pages (le texte n'est jamais réduit).`, `Content exceeds the format: split over ${r.pages.length} pages (text is never shrunk).`)}<div class="row mt-s"><button class="btn sm" data-x="long">${L('Passer en format long', 'Switch to long format')}</button>${!st.compact ? `<button class="btn sm" data-x="compact">${L('Version synthétique', 'Summary version')}</button>` : ''}</div></div>` : '');
    $$('#exWarn [data-x]').forEach(b => b.onclick = () => { if (b.dataset.x === 'long') st.fmt = 'long'; else st.compact = true; UI.refresh(); });
  },
  actions: {
    tpl: b => { const v = BP.views.export; v.st.tpl = b.dataset.k; v.st.page = 0; if (b.dataset.k === 'gameplan' || b.dataset.k === 'competition' || b.dataset.k === 'results') v.st.theme = v.st.theme === 'glacier' ? 'competition' : v.st.theme; UI.refresh(); },
    theme: b => { const v = BP.views.export; v.st.theme = b.dataset.k; BP.S.settings.exportDefaults.style = b.dataset.k; commit(); $$('[data-act=theme]').forEach(x => x.classList.toggle('on', x === b)); v.preview(); },
    png: async () => { const r = await expBuild(); if (!r) return; const pg = r.pages.length > 1 ? r.pages[BP.views.export.st.page] : r.pages[0]; downloadBlob(await canvasBlob(pg), r.spec.file + (r.pages.length > 1 ? `_p${BP.views.export.st.page + 1}` : '') + '.png'); logExport(r, 'PNG'); },
    jpg: async () => { const r = await expBuild(); if (!r) return; const q = clamp(BP.views.export.st.jpegQ || .9, .5, 1); const pg = r.pages[Math.min(BP.views.export.st.page, r.pages.length - 1)]; downloadBlob(await canvasBlob(flatten(pg), 'image/jpeg', q), r.spec.file + '.jpg'); logExport(r, 'JPEG'); },
    pdf: async () => { const r = await expBuild(); if (!r) return; const q = clamp(BP.views.export.st.jpegQ || .9, .5, 1); const js = []; for (const c of r.pages) js.push({ bytes: new Uint8Array(await (await canvasBlob(flatten(c), 'image/jpeg', q)).arrayBuffer()), w: c.width, h: c.height }); downloadBlob(makePdf(js), r.spec.file + '.pdf'); logExport(r, 'PDF'); },
    zip: async () => { const r = await expBuild(); if (!r) return; if (r.pages.length === 1) { downloadBlob(await canvasBlob(r.pages[0]), r.spec.file + '.png'); return; } const files = []; for (let i = 0; i < r.pages.length; i++) files.push({ name: `${r.spec.file}_p${i + 1}.png`, data: new Uint8Array(await (await canvasBlob(r.pages[i])).arrayBuffer()) }); downloadBlob(makeZip(files), r.spec.file + '.zip'); logExport(r, 'ZIP'); },
    share: async () => { const r = await expBuild(); if (!r) return; const files = []; for (let i = 0; i < r.pages.length; i++) files.push(new File([await canvasBlob(r.pages[i])], `${r.spec.file}${r.pages.length > 1 ? '_p' + (i + 1) : ''}.png`, { type: 'image/png' })); await shareFiles(files, r.spec.label); logExport(r, 'Share'); },
    copy: async () => { const r = await expBuild(); if (!r) return; try { if (!navigator.clipboard || !window.ClipboardItem) throw new Error('unsupported'); const b = await canvasBlob(r.pages[BP.views.export.st.page] || r.pages[0]); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast(L('Image copiée', 'Image copied')); } catch (e) { toast(L('Copie d\'image non prise en charge par ce navigateur — utilisez Télécharger ou Partager.', 'Image copy not supported by this browser — use Download or Share.'), 'warn', 4000); } },
    weekPack: () => weeklyPack(), reportPack: async () => { const v = BP.views.export; const r = await v.build({ tpl: 'weekly_report', week: v.st.week || (currentWeek() || {}).n || 1 }); if (!r) return; const files = []; for (let i = 0; i < r.pages.length; i++) files.push({ name: `${r.spec.file}${r.pages.length > 1 ? '_p' + (i + 1) : ''}.png`, data: new Uint8Array(await (await canvasBlob(r.pages[i])).arrayBuffer()) }); if (files.length === 1) downloadBlob(new Blob([files[0].data], { type: 'image/png' }), files[0].name); else downloadBlob(makeZip(files), r.spec.file + '.zip'); logExport(r, 'Report'); },
  },
};
async function expBuild() { try { const r = BP.views.export._last || await BP.views.export.build(); if (!r) toast(L('Rien à exporter', 'Nothing to export'), 'warn'); return r; } catch (e) { toast(L('Échec du rendu : ', 'Render failed: ') + e.message, 'err'); return null; } }
function flatten(c) { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, d.width, d.height); g.drawImage(c, 0, 0); return d; }
function logExport(r, kind) { BP.S.exports.unshift({ id: uid('exp'), ts: new Date().toISOString(), file: r.spec.file, kind, pages: r.pages.length }); if (BP.S.exports.length > 100) BP.S.exports.length = 100; commit(); toast(L('Export prêt : ', 'Export ready: ') + r.spec.file); }
async function shareFiles(files, title) {
  try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title: 'BARPATH — ' + title }); return true; } } catch (e) { if (e.name === 'AbortError') return false; }
  if (files.length === 1) downloadBlob(files[0], files[0].name); else downloadBlob(makeZip(await Promise.all(files.map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))), 'BARPATH_Share.zip');
  toast(L('Partage natif indisponible : fichier téléchargé.', 'Native share unavailable: file downloaded.'), 'warn', 3500); return false;
}
async function weeklyPack() {
  const v = BP.views.export; const m = macroOf(); const wn = +(v.st.week && !String(v.st.week).includes('-') ? v.st.week : ((currentWeek() || {}).n || 1)); const wd = weekDates(Math.max(1, wn), m);
  const ses = sessionsOf().filter(s => s.date >= wd.start && s.date <= wd.end && s.type !== 'competition'); toast(L('Génération du pack…', 'Generating pack…'), 'ok', 1500);
  const files = []; const add = async (r) => { for (let i = 0; i < r.pages.length; i++) files.push({ name: `${r.spec.file}${r.pages.length > 1 ? '_p' + (i + 1) : ''}.png`, data: new Uint8Array(await (await canvasBlob(r.pages[i])).arrayBuffer()) }); };
  const sum1 = await v.build({ tpl: 'weekly', week: wn }); if (sum1) await add(sum1);
  for (const s of ses) { const r = await v.build({ tpl: s.type === 'phys' ? 'phys' : 'daily', session: s.id }); if (r) await add(r); }
  if (!files.length) { toast(L('Semaine vide', 'Empty week'), 'warn'); return; }
  const blobFiles = files.map(f => new File([f.data], f.name, { type: 'image/png' }));
  if (navigator.canShare && navigator.canShare({ files: blobFiles }) && matchMedia('(pointer:coarse)').matches) { await shareFiles(blobFiles, 'Weekly pack'); }
  else downloadBlob(makeZip(files), `BARPATH_Weekly_Pack_${wk2(wn)}.zip`);
  BP.S.exports.unshift({ id: uid('exp'), ts: new Date().toISOString(), file: `BARPATH_Weekly_Pack_${wk2(wn)}`, kind: 'Pack', pages: files.length }); commit(); toast(L(`Pack hebdomadaire : ${files.length} images`, `Weekly pack: ${files.length} images`));
}
Object.assign(BP, { makeZip, makePdf, buildSpec, renderPages, THEMES, FORMATS, TEMPLATES });
