/* ================================================================
   BARPATH Motion Intelligence — ENGINE 02 · Barbell tracking core
   Méthodes : détection de disque (transformée de Hough sur gradients),
   suivi par corrélation croisée normalisée (template matching) avec
   prédiction à vitesse constante (filtre alpha-bêta), mise à jour
   adaptative du modèle, gestion des occultations, raffinement sub-pixel.
   Ce fichier est chargé à la fois dans un Web Worker et dans la page.
   ================================================================ */
var BTC = {};
BTC.VERSION = 'bartrack-1.0';
BTC.gray = function (rgba, w, h) { const g = new Float32Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]; return g; };
BTC.patch = function (g, w, h, cx, cy, tw, th) { const p = new Float32Array(tw * th); const x0 = Math.round(cx) - (tw >> 1), y0 = Math.round(cy) - (th >> 1); for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const xx = Math.min(w - 1, Math.max(0, x0 + x)), yy = Math.min(h - 1, Math.max(0, y0 + y)); p[y * tw + x] = g[yy * w + xx]; } return p; };
BTC.prep = function (p) { let m = 0; for (let i = 0; i < p.length; i++) m += p[i]; m /= p.length; const z = new Float32Array(p.length); let s = 0; for (let i = 0; i < p.length; i++) { z[i] = p[i] - m; s += z[i] * z[i]; } return { z, norm: Math.sqrt(s) }; };
// NCC of template T (prepared) at all integer positions within radius R around (px,py) (template centre coordinates)
BTC.search = function (g, w, h, T, tw, th, px, py, R, step = 1) {
  let best = -2, bx = px, by = py; const res = new Map(); const n = tw * th;
  const x0 = Math.round(px - R), x1 = Math.round(px + R), y0 = Math.round(py - R), y1 = Math.round(py + R); // integer candidate centres
  for (let cy = y0; cy <= y1; cy += step) for (let cx = x0; cx <= x1; cx += step) {
    const ox = cx - (tw >> 1), oy = cy - (th >> 1); if (ox < 0 || oy < 0 || ox + tw > w || oy + th > h) continue;
    let s = 0, s2 = 0, sc = 0;
    for (let y = 0; y < th; y++) { const row = (oy + y) * w + ox, trow = y * tw; for (let x = 0; x < tw; x++) { const v = g[row + x]; s += v; s2 += v * v; sc += v * T.z[trow + x]; } }
    const varI = s2 - s * s / n; if (varI < 1e-6 || T.norm < 1e-6) continue; const ncc = sc / (Math.sqrt(varI) * T.norm);
    res.set(cx + ',' + cy, ncc); if (ncc > best) { best = ncc; bx = cx; by = cy; }
  }
  // sub-pixel parabola refinement
  const f = (x, y) => res.get(x + ',' + y); let sx = bx, sy = by;
  if (step === 1) { const l = f(bx - 1, by), r = f(bx + 1, by), u = f(bx, by - 1), d = f(bx, by + 1);
    if (l != null && r != null) { const den = l - 2 * best + r; if (Math.abs(den) > 1e-9) sx = bx + Math.max(-.5, Math.min(.5, .5 * (l - r) / den)); }
    if (u != null && d != null) { const den = u - 2 * best + d; if (Math.abs(den) > 1e-9) sy = by + Math.max(-.5, Math.min(.5, .5 * (u - d) / den)); } }
  return { x: sx, y: sy, score: best };
};
BTC.Tracker = function (g, w, h, cx, cy, r) {
  const tw = Math.max(15, Math.round(2.2 * r) | 1), th = tw; const p0 = BTC.patch(g, w, h, cx, cy, tw, th);
  this.tw = tw; this.th = th; this.r = r; this.T0 = BTC.prep(p0); this.Ta = BTC.prep(p0); this.raw = p0; this.ox = cx - Math.round(cx); this.oy = cy - Math.round(cy); this.x = Math.round(cx); this.y = Math.round(cy); this.vx = 0; this.vy = 0; this.lost = 0; this.t = null;
};
BTC.Tracker.prototype.step = function (g, w, h, t, opts = {}) {
  const dt = this.t == null ? 0 : Math.max(1e-4, t - this.t);
  const predX = this.x + this.vx * dt, predY = this.y + this.vy * dt; const speed = Math.hypot(this.vx, this.vy) * dt;
  let R = Math.min(3 * this.r, 0.45 * this.r + 1.3 * speed + 3) * (1 + Math.min(this.lost, 4) * 0.6);
  // coarse search (step 2) then fine (step 1)
  let a = BTC.search(g, w, h, this.T0, this.tw, this.th, predX, predY, R, R > 14 ? 2 : 1), b = BTC.search(g, w, h, this.Ta, this.tw, this.th, predX, predY, R, R > 14 ? 2 : 1);
  let best = b.score > a.score ? { m: b, T: this.Ta } : { m: a, T: this.T0 };
  if (R > 14) best.m = BTC.search(g, w, h, best.T, this.tw, this.th, best.m.x, best.m.y, 2.5, 1);
  const sc = best.m.score; const acceptThr = opts.accept || 0.55;
  let status = 'measured';
  if (sc >= acceptThr) {
    const nx = best.m.x, ny = best.m.y;
    if (dt >= 1e-3) { const vmax = 40 * this.r; let ivx = (nx - this.x) / dt, ivy = (ny - this.y) / dt; const sp = Math.hypot(ivx, ivy); if (sp > vmax) { ivx *= vmax / sp; ivy *= vmax / sp; } const beta = 0.6; this.vx = this.lost ? ivx : this.vx + beta * (ivx - this.vx); this.vy = this.lost ? ivy : this.vy + beta * (ivy - this.vy); }
    if (this.lost) status = 'reacquired'; this.x = nx; this.y = ny; this.lost = 0;
    if (sc > 0.82 && Math.abs(nx - Math.round(nx)) < 0.25 && Math.abs(ny - Math.round(ny)) < 0.25) { const p = BTC.patch(g, w, h, nx, ny, this.tw, this.th); for (let i = 0; i < p.length; i++) this.raw[i] = 0.85 * this.raw[i] + 0.15 * p[i]; this.Ta = BTC.prep(this.raw); }
  } else { status = 'lost'; this.lost++; this.x = predX; this.y = predY; }
  this.t = t; return { x: status === 'lost' ? null : this.x + this.ox, y: status === 'lost' ? null : this.y + this.oy, score: sc, status };
};
// Hough circle transform on gradient direction — candidate discs with a support score (0–1)
BTC.hough = function (g, w, h, rmin, rmax, roi) {
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h), mag = new Float32Array(w * h); let mmax = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x;
    const a = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1]; const b = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
    gx[i] = a; gy[i] = b; mag[i] = Math.hypot(a, b); if (mag[i] > mmax) mmax = mag[i]; }
  const thr = mmax * 0.18; const acc = new Float32Array(w * h); const rx0 = roi ? roi.x : 0, ry0 = roi ? roi.y : 0, rx1 = roi ? roi.x + roi.w : w, ry1 = roi ? roi.y + roi.h : h;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mag[i] < thr) continue; const ux = gx[i] / mag[i], uy = gy[i] / mag[i];
    for (let r = rmin; r <= rmax; r += 1) for (const sgn of [1, -1]) { const cx = Math.round(x + sgn * ux * r), cy = Math.round(y + sgn * uy * r); if (cx < rx0 || cy < ry0 || cx >= rx1 || cy >= ry1) continue; acc[cy * w + cx] += 1 / r; } }
  // non-maximum suppression
  const cands = []; const win = Math.max(3, Math.round(rmin * 0.8));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = acc[y * w + x]; if (v <= 0) continue; let isMax = true; for (let dy = -2; dy <= 2 && isMax; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue; if (acc[yy * w + xx] > v) { isMax = false; break; } } if (isMax) cands.push({ x, y, v }); }
  cands.sort((a, b) => b.v - a.v); const out = [];
  for (const c of cands) { if (out.filter(o => !o.concentric).length >= 6) break; if (out.some(o => !o.concentric && Math.hypot(o.x - c.x, o.y - c.y) < win)) continue;
    // radius estimate: histogram of edge distances with gradient pointing to/away from centre
    const hist = new Float32Array(rmax + 2); let support = 0;
    for (let r = rmin; r <= rmax; r++) { const nS = Math.max(16, Math.round(2 * Math.PI * r)); let hits = 0; for (let k = 0; k < nS; k++) { const a = 2 * Math.PI * k / nS; const px = Math.round(c.x + Math.cos(a) * r), py = Math.round(c.y + Math.sin(a) * r); if (px < 1 || py < 1 || px >= w - 1 || py >= h - 1) continue; const i = py * w + px; if (mag[i] < thr) continue; const dot = Math.abs((gx[i] * Math.cos(a) + gy[i] * Math.sin(a)) / mag[i]); if (dot > 0.8) hits++; } hist[r] = hits / nS; }
    let br = rmin; for (let r = rmin; r <= rmax; r++) if (hist[r] > hist[br]) br = r; support = hist[br];
    out.push({ x: c.x, y: c.y, r: br, score: Math.min(1, support), votes: c.v });
    // concentric circles around the same centre (plate edge around a hub / label): also report the other radius peaks
    const peaks = []; for (let r = rmin + 2; r <= rmax - 2; r++) { const v = hist[r]; if (r === br || v < 0.22 || Math.abs(r - br) < Math.max(4, br * 0.25)) continue; let pk = true; for (let d = -2; d <= 2; d++) if (d && hist[r + d] > v) { pk = false; break; } if (pk) peaks.push({ r, v }); }
    peaks.sort((a, b) => b.v - a.v).slice(0, 2).forEach(pk => out.push({ x: c.x, y: c.y, r: pk.r, score: Math.min(1, pk.v), votes: c.v, concentric: true })); }
  return out.filter(o => o.score > 0.15).sort((a, b) => b.score - a.score);
};
// Sub-pixel circle refinement: maximise the mean radial gradient along the circle (edge fit), coordinate search
BTC.refineCircle = function (g, w, h, cx, cy, r) {
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; gx[i] = (-g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1]) / 8; gy[i] = (-g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1]) / 8; }
  const bil = (a, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y); if (x0 < 1 || y0 < 1 || x0 >= w - 2 || y0 >= h - 2) return null; const fx = x - x0, fy = y - y0, i = y0 * w + x0; return a[i] * (1 - fx) * (1 - fy) + a[i + 1] * fx * (1 - fy) + a[i + w] * (1 - fx) * fy + a[i + w + 1] * fx * fy; };
  const N = 180; const cs = [], sn = []; for (let k = 0; k < N; k++) { cs.push(Math.cos(2 * Math.PI * k / N)); sn.push(Math.sin(2 * Math.PI * k / N)); }
  const score = (x, y, rr) => { let s = 0, n = 0; for (let k = 0; k < N; k++) { const px = x + cs[k] * rr, py = y + sn[k] * rr; const a = bil(gx, px, py), b = bil(gy, px, py); if (a == null) continue; s += a * cs[k] + b * sn[k]; n++; } return n > N / 2 ? Math.abs(s / n) : 0; };
  let x = cx, y = cy, R = r;
  for (let it = 0; it < 3; it++) { let best = -1, br = R; for (let rr = R * 0.9; rr <= R * 1.1; rr += 0.25) { const v = score(x, y, rr); if (v > best) { best = v; br = rr; } } R = br;
    let bx = x, by = y; best = score(x, y, R); const st = it === 0 ? 0.5 : 0.25; for (let dy = -3; dy <= 3; dy += st) for (let dx = -3; dx <= 3; dx += st) { const v = score(x + dx, y + dy, R); if (v > best) { best = v; bx = x + dx; by = y + dy; } } x = bx; y = by; }
  return { x, y, r: R, edge: score(x, y, R) };
};
if (typeof self !== 'undefined' && typeof window === 'undefined') {
  // ---------- Worker protocol ----------
  let tracker = null, bg = null;
  self.onmessage = e => { const m = e.data;
    try {
      if (m.type === 'init') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); tracker = new BTC.Tracker(g, m.w, m.h, m.x, m.y, m.r); tracker.t = m.t; bg = null;
        if (m.bg) { const p = BTC.patch(g, m.w, m.h, m.bg.x, m.bg.y, m.bg.s, m.bg.s); bg = { T: BTC.prep(p), s: m.bg.s, x: m.bg.x, y: m.bg.y }; }
        self.postMessage({ id: m.id, ok: true, tw: tracker.tw }); }
      else if (m.type === 'step') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); const r = tracker.step(g, m.w, m.h, m.t, m.opts || {}); let cam = null;
        if (bg) { const s = BTC.search(g, m.w, m.h, bg.T, bg.s, bg.s, bg.x, bg.y, Math.max(4, Math.round(bg.s * .4)), 1); cam = { dx: s.x - bg.x, dy: s.y - bg.y, score: s.score }; }
        self.postMessage({ id: m.id, ok: true, res: r, cam }); }
      else if (m.type === 'ping') self.postMessage({ id: m.id, ok: true, pong: true });
      else if (m.type === 'hough') { const g = BTC.gray(new Uint8ClampedArray(m.rgba), m.w, m.h); self.postMessage({ id: m.id, ok: true, res: BTC.hough(g, m.w, m.h, m.rmin, m.rmax, m.roi) }); }
    } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); }
  };
}
if (typeof window !== 'undefined') window.BTC = BTC;
