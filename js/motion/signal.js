/* ================================================================
   BARPATH Motion Intelligence — Signal processing & statistics
   Toutes les dérivées utilisent les timestamps réels des images.
   ================================================================ */
const SIG = {};
SIG.VERSION = 'signal-1.0';
// Solve small linear system (Gauss with partial pivoting)
SIG.solve = function (A, b) {
  const n = b.length; const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  return M.map((r, i) => r[n] / r[i]);
};
/* Local polynomial regression (degree 2) on non-uniform timestamps.
   Equivalent to a Savitzky–Golay filter when sampling is uniform.
   Returns smoothed value, first and second derivative at each valid sample. */
SIG.localPoly = function (t, y, halfWin, deg = 2) {
  const n = t.length, s = new Array(n).fill(null), d1 = new Array(n).fill(null), d2 = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (y[i] == null) continue; const xs = [], ys = [];
    let ja = i - halfWin, jb = i + halfWin; if (ja < 0) { jb = Math.min(n - 1, jb - ja); ja = 0; } if (jb > n - 1) { ja = Math.max(0, ja - (jb - n + 1)); jb = n - 1; } // asymmetric window at the edges
    for (let j = ja; j <= jb; j++) if (y[j] != null && t[j] != null) { xs.push(t[j] - t[i]); ys.push(y[j]); }
    if (xs.length < deg + 2) continue;
    const m = deg + 1, A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
    for (let k = 0; k < xs.length; k++) { const p = [1]; for (let q = 1; q < m * 2; q++) p.push(p[q - 1] * xs[k]); for (let r = 0; r < m; r++) { b[r] += ys[k] * p[r]; for (let c = 0; c < m; c++) A[r][c] += p[r + c]; } }
    const c = SIG.solve(A, b); if (!c) continue; s[i] = c[0]; d1[i] = c[1] ?? null; d2[i] = deg >= 2 ? 2 * c[2] : null;
  }
  return { s, d1, d2 };
};
// Window half-size in samples for a target duration (s), given median frame interval
SIG.halfWin = (dt, seconds, min = 2, max = 15) => Math.max(min, Math.min(max, Math.round(seconds / Math.max(dt, 1e-4) / 2)));
SIG.medianDt = t => { const d = []; for (let i = 1; i < t.length; i++) if (t[i] != null && t[i - 1] != null) d.push(t[i] - t[i - 1]); return SIG.median(d) || 1 / 30; };
// Gap filling: linear interpolation of gaps no longer than maxGap seconds (flags returned)
SIG.fillGaps = function (t, y, maxGap) {
  const out = y.slice(), flag = y.map(v => v == null ? 'missing' : 'measured'); let i = 0;
  while (i < y.length) { if (y[i] != null) { i++; continue; } const a = i - 1; let b = i; while (b < y.length && y[b] == null) b++;
    if (a >= 0 && b < y.length && t[b] - t[a] <= maxGap) for (let k = a + 1; k < b; k++) { out[k] = y[a] + (y[b] - y[a]) * (t[k] - t[a]) / (t[b] - t[a]); flag[k] = 'interpolated'; }
    i = b; }
  return { y: out, flag };
};
// Outlier jumps: mark samples whose jump to neighbours exceeds k × robust spread of increments
SIG.despike = function (y, k = 6) {
  const inc = []; for (let i = 1; i < y.length; i++) if (y[i] != null && y[i - 1] != null) inc.push(Math.abs(y[i] - y[i - 1]));
  const med = SIG.median(inc) || 0, mad = SIG.median(inc.map(v => Math.abs(v - med))) || 0; const thr = med + k * Math.max(mad * 1.4826, med, 1e-9);
  const out = y.slice(); let n = 0;
  for (let i = 1; i < y.length - 1; i++) { if (y[i] == null || y[i - 1] == null || y[i + 1] == null) continue; const a = Math.abs(y[i] - y[i - 1]), b = Math.abs(y[i + 1] - y[i]), c = Math.abs(y[i + 1] - y[i - 1]); if (a > thr && b > thr && c < thr) { out[i] = null; n++; } }
  return { y: out, removed: n };
};
SIG.angle3 = function (A, B, C) { // angle ABC in degrees, θ = arccos(BA·BC / |BA||BC|)
  if (!A || !B || !C) return null; const bax = A[0] - B[0], bay = A[1] - B[1], bcx = C[0] - B[0], bcy = C[1] - B[1];
  const n1 = Math.hypot(bax, bay), n2 = Math.hypot(bcx, bcy); if (n1 < 1e-6 || n2 < 1e-6) return null;
  return Math.acos(Math.max(-1, Math.min(1, (bax * bcx + bay * bcy) / (n1 * n2)))) * 180 / Math.PI;
};
SIG.angleToVertical = function (A, B) { // angle of segment A→B relative to vertical (image), degrees 0..180
  if (!A || !B) return null; const dx = B[0] - A[0], dy = B[1] - A[1]; const n = Math.hypot(dx, dy); if (n < 1e-6) return null;
  return Math.acos(Math.max(-1, Math.min(1, -dy / n))) * 180 / Math.PI;
};
/* ---------- statistics (robust) ---------- */
SIG.sorted = a => a.filter(v => v != null && Number.isFinite(v)).sort((x, y) => x - y);
SIG.quantile = function (a, q) { const s = SIG.sorted(a); if (!s.length) return null; const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };
SIG.median = a => SIG.quantile(a, .5);
SIG.mean = a => { const s = a.filter(v => v != null && Number.isFinite(v)); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : null; };
SIG.sd = a => { const s = a.filter(v => v != null && Number.isFinite(v)); if (s.length < 2) return null; const m = SIG.mean(s); return Math.sqrt(s.reduce((x, y) => x + (y - m) ** 2, 0) / (s.length - 1)); };
SIG.wQuantile = function (vals, w, q) { const p = vals.map((v, i) => [v, w[i]]).filter(x => x[0] != null && Number.isFinite(x[0]) && x[1] > 0).sort((a, b) => a[0] - b[0]); if (!p.length) return null; const tot = p.reduce((s, x) => s + x[1], 0); let acc = 0; for (const [v, ww] of p) { acc += ww; if (acc >= q * tot) return v; } return p[p.length - 1][0]; };
SIG.describe = function (vals, w) {
  const v = vals.filter(x => x != null && Number.isFinite(x)); if (!v.length) return { n: 0 };
  const ww = w || v.map(() => 1);
  return { n: v.length, median: w ? SIG.wQuantile(vals, w, .5) : SIG.median(v), q1: w ? SIG.wQuantile(vals, w, .25) : SIG.quantile(v, .25), q3: w ? SIG.wQuantile(vals, w, .75) : SIG.quantile(v, .75), p10: SIG.quantile(v, .1), p90: SIG.quantile(v, .9), mean: SIG.mean(v), sd: SIG.sd(v), min: Math.min(...v), max: Math.max(...v), cv: SIG.mean(v) ? (SIG.sd(v) || 0) / Math.abs(SIG.mean(v)) : null, sumW: ww.reduce((a, b) => a + b, 0) };
};
SIG.rank = a => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); let i = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
SIG.pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = SIG.mean(x), my = SIG.mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return b && c ? a / Math.sqrt(b * c) : null; };
SIG.spearman = (x, y) => { const p = x.map((v, i) => [v, y[i]]).filter(q => q[0] != null && q[1] != null); if (p.length < 3) return null; return SIG.pearson(SIG.rank(p.map(q => q[0])), SIG.rank(p.map(q => q[1]))); };
// Cliff's delta (non-parametric effect size between two groups)
SIG.cliff = (a, b) => { a = SIG.sorted(a); b = SIG.sorted(b); if (!a.length || !b.length) return null; let gt = 0, lt = 0; for (const x of a) for (const y of b) { if (x > y) gt++; else if (x < y) lt++; } return (gt - lt) / (a.length * b.length); };
SIG.linreg = (x, y) => { const p = x.map((v, i) => [v, y[i]]).filter(q => q[0] != null && q[1] != null); if (p.length < 3) return null; const mx = SIG.mean(p.map(q => q[0])), my = SIG.mean(p.map(q => q[1])); let a = 0, b = 0; for (const [u, v] of p) { a += (u - mx) * (v - my); b += (u - mx) ** 2; } if (!b) return null; const slope = a / b; return { slope, intercept: my - slope * mx, n: p.length }; };
// Error metrics for validation protocol
SIG.errors = (est, ref) => { const d = est.map((v, i) => (v == null || ref[i] == null) ? null : v - ref[i]).filter(v => v != null); if (!d.length) return null; const bias = SIG.mean(d), sd = SIG.sd(d) || 0; return { n: d.length, mae: SIG.mean(d.map(Math.abs)), rmse: Math.sqrt(SIG.mean(d.map(v => v * v))), bias, loaLow: bias - 1.96 * sd, loaHigh: bias + 1.96 * sd }; };
// Trapezoidal integration over real timestamps
SIG.trapz = (t, y, i0 = 0, i1 = t.length - 1) => { let s = 0; for (let i = i0 + 1; i <= i1; i++) if (y[i] != null && y[i - 1] != null) s += (y[i] + y[i - 1]) / 2 * (t[i] - t[i - 1]); return s; };
// Resample a series to 0–100 % of a time window (for normalised comparisons)
SIG.normalise = (t, y, t0, t1, n = 101) => { const out = []; for (let k = 0; k < n; k++) { const tt = t0 + (t1 - t0) * k / (n - 1); let j = t.findIndex(v => v >= tt); if (j <= 0) { out.push(j === 0 ? y[0] : null); continue; } const a = y[j - 1], b = y[j]; out.push(a == null || b == null ? null : a + (b - a) * (tt - t[j - 1]) / (t[j] - t[j - 1])); } return out; };
// Dynamic Time Warping distance (for optional temporal alignment of curves)
SIG.dtw = (a, b) => { const n = a.length, m = b.length; const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)); D[0][0] = 0; for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const c = (a[i - 1] == null || b[j - 1] == null) ? 0 : Math.abs(a[i - 1] - b[j - 1]); D[i][j] = c + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]); } return D[n][m] / (n + m); };
if (typeof window !== 'undefined') window.SIG = SIG;
