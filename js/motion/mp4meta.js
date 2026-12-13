/* ================================================================
   BARPATH Motion Intelligence — MP4 / MOV container reader
   Lit les métadonnées sans décoder la vidéo : codec, dimensions,
   timestamps exacts de chaque image (stts/ctts/elst), date de création.
   Supporte les fichiers MP4 (iPhone, Pixel, Android) et MOV (QuickTime).
   ================================================================ */
const MP4 = {};
MP4.readSlice = (blob, a, b) => blob.slice(a, b).arrayBuffer();
MP4.fourcc = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
MP4.u64 = (dv, o) => dv.getUint32(o) * 4294967296 + dv.getUint32(o + 4);
// Scan top-level boxes by reading only headers
MP4.topBoxes = async function (blob) {
  const boxes = []; let off = 0; const size = blob.size; let guard = 0;
  while (off + 8 <= size && guard++ < 10000) {
    const dv = new DataView(await MP4.readSlice(blob, off, Math.min(size, off + 16)));
    let sz = dv.getUint32(0); const type = MP4.fourcc(dv, 4); let hdr = 8;
    if (sz === 1) { sz = MP4.u64(dv, 8); hdr = 16; } else if (sz === 0) sz = size - off;
    if (sz < 8 || !/^[\x20-\x7e©]{4}$/.test(type)) break;
    boxes.push({ type, off, size: sz, hdr }); off += sz;
  }
  return boxes;
};
MP4.children = function (dv, start, end) { const out = []; let o = start; while (o + 8 <= end) { let sz = dv.getUint32(o); const type = MP4.fourcc(dv, o + 4); let hdr = 8; if (sz === 1) { sz = MP4.u64(dv, o + 8); hdr = 16; } else if (sz === 0) sz = end - o; if (sz < 8 || o + sz > end) break; out.push({ type, off: o, size: sz, hdr, body: o + hdr }); o += sz; } return out; };
MP4.metaStart = (dv, b) => ['hdlr', 'keys', 'ilst', 'free'].includes(MP4.fourcc(dv, b.body + 4)) ? b.body : b.body + 4; // QuickTime meta is not a full box, ISO meta is
MP4.find = (dv, box, path) => { let cur = [box]; for (const p of path) { const nxt = []; for (const b of cur) { const start = b.type === 'meta' ? MP4.metaStart(dv, b) : b.body; MP4.children(dv, start, b.off + b.size).filter(c => c.type === p).forEach(c => nxt.push(c)); } cur = nxt; } return cur; };
const MAC_EPOCH = Date.UTC(1904, 0, 1);
MP4.macDate = s => (s && s > 86400 * 365 * 70) ? new Date(MAC_EPOCH + s * 1000).toISOString() : null; // ignore 0 / invalid values
MP4.parse = async function (blob) {
  const res = { container: null, ok: false };
  try {
    const top = await MP4.topBoxes(blob); const ftyp = top.find(b => b.type === 'ftyp'); const moovH = top.find(b => b.type === 'moov');
    if (ftyp) { const dv = new DataView(await MP4.readSlice(blob, ftyp.off, ftyp.off + Math.min(ftyp.size, 64))); res.brand = MP4.fourcc(dv, 8); res.container = res.brand === 'qt  ' ? 'mov' : 'mp4'; }
    if (!moovH || moovH.size > 64 * 1024 * 1024) return res;
    const buf = await MP4.readSlice(blob, moovH.off, moovH.off + moovH.size); const dv = new DataView(buf); const moov = { type: 'moov', off: 0, size: buf.byteLength, body: moovH.hdr };
    const mvhd = MP4.find(dv, moov, ['mvhd'])[0];
    if (mvhd) { const v = dv.getUint8(mvhd.body); const ct = v === 1 ? MP4.u64(dv, mvhd.body + 4) : dv.getUint32(mvhd.body + 4); res.creationTimeMvhd = MP4.macDate(ct); const ts = v === 1 ? dv.getUint32(mvhd.body + 20) : dv.getUint32(mvhd.body + 12); const du = v === 1 ? MP4.u64(dv, mvhd.body + 24) : dv.getUint32(mvhd.body + 16); res.duration = ts ? du / ts : null; }
    // Apple QuickTime metadata (keys/ilst): com.apple.quicktime.creationdate, make, model
    try { const metas = [...MP4.find(dv, moov, ['meta']), ...MP4.find(dv, moov, ['udta', 'meta'])]; for (const meta of metas) { const kids = MP4.children(dv, MP4.metaStart(dv, meta), meta.off + meta.size); const keys = kids.find(k => k.type === 'keys'), ilst = kids.find(k => k.type === 'ilst'); if (!keys || !ilst) continue; const cnt = dv.getUint32(keys.body + 4); let o = keys.body + 8; const names = []; for (let i = 0; i < cnt; i++) { const sz = dv.getUint32(o); names.push(new TextDecoder().decode(new Uint8Array(buf, o + 8, sz - 8))); o += sz; }
      for (const item of MP4.children(dv, ilst.body, ilst.off + ilst.size)) { const idx = dv.getUint32(item.off + 4) - 1; const data = MP4.children(dv, item.body, item.off + item.size).find(c => c.type === 'data'); if (!data || !names[idx]) continue; const txt = new TextDecoder().decode(new Uint8Array(buf, data.body + 8, data.size - data.hdr - 8)); if (names[idx].endsWith('creationdate')) res.creationDateApple = txt; if (names[idx].endsWith('.make')) res.make = txt; if (names[idx].endsWith('.model')) res.model = txt; } } } catch (e) { }
    for (const trak of MP4.find(dv, moov, ['trak'])) {
      const hdlr = MP4.find(dv, trak, ['mdia', 'hdlr'])[0]; if (!hdlr || MP4.fourcc(dv, hdlr.body + 8) !== 'vide') continue;
      const mdhd = MP4.find(dv, trak, ['mdia', 'mdhd'])[0]; const v = dv.getUint8(mdhd.body); const timescale = v === 1 ? dv.getUint32(mdhd.body + 20) : dv.getUint32(mdhd.body + 12); const mdur = v === 1 ? MP4.u64(dv, mdhd.body + 24) : dv.getUint32(mdhd.body + 16);
      const stbl = MP4.find(dv, trak, ['mdia', 'minf', 'stbl'])[0]; const kids = MP4.children(dv, stbl.body, stbl.off + stbl.size); const get = t => kids.find(k => k.type === t);
      const stsd = get('stsd'); if (stsd) { const e = stsd.body + 8; res.codec = MP4.fourcc(dv, e + 4); res.width = dv.getUint16(e + 8 + 24); res.height = dv.getUint16(e + 8 + 26); }
      const tkhd = MP4.find(dv, trak, ['tkhd'])[0]; if (tkhd) { const tv = dv.getUint8(tkhd.body); const mo = tkhd.body + (tv === 1 ? 52 : 40); const a = dv.getInt32(mo) / 65536, b = dv.getInt32(mo + 4) / 65536; res.rotation = Math.round(Math.atan2(b, a) * 180 / Math.PI); res.displayWidth = dv.getUint32(mo + 36) / 65536; res.displayHeight = dv.getUint32(mo + 40) / 65536; }
      const stts = get('stts'); const dts = []; if (stts) { const n = dv.getUint32(stts.body + 4); let o = stts.body + 8, t = 0; for (let i = 0; i < n; i++) { const c = dv.getUint32(o), d = dv.getUint32(o + 4); for (let k = 0; k < c; k++) { dts.push(t); t += d; } o += 8; } }
      const ctts = get('ctts'); const pts = dts.slice(); if (ctts) { const cv = dv.getUint8(ctts.body); const n = dv.getUint32(ctts.body + 4); let o = ctts.body + 8, s = 0; for (let i = 0; i < n; i++) { const c = dv.getUint32(o), off = cv === 1 ? dv.getInt32(o + 4) : dv.getUint32(o + 4); for (let k = 0; k < c && s < pts.length; k++) pts[s++] += off; o += 8; } }
      let mediaStart = 0; const elst = MP4.find(dv, trak, ['edts', 'elst'])[0]; if (elst) { const ev = dv.getUint8(elst.body); const n = dv.getUint32(elst.body + 4); let o = elst.body + 8; for (let i = 0; i < n; i++) { const mt = ev === 1 ? MP4.u64(dv, o + 8) : dv.getInt32(o + 4); if (mt >= 0 && !(ev === 1 && mt > 2 ** 52)) { mediaStart = mt; break; } o += ev === 1 ? 20 : 12; } }
      const times = pts.map(p => (p - mediaStart) / timescale).filter(x => x >= -1e-6).sort((a, b) => a - b);
      res.timescale = timescale; res.frameCount = dts.length; res.frameTimes = times; res.trackDuration = timescale ? mdur / timescale : null; res.creationTimeMdhd = MP4.macDate(v === 1 ? MP4.u64(dv, mdhd.body + 4) : dv.getUint32(mdhd.body + 4));
      const d = []; for (let i = 1; i < times.length; i++) d.push(times[i] - times[i - 1]); const med = SIG.median(d);
      res.fps = med ? 1 / med : null; res.fpsMean = res.trackDuration && dts.length ? dts.length / res.trackDuration : null; res.vfr = d.length ? (SIG.sd(d) || 0) / (med || 1) > 0.15 : false;
      res.ok = true; break;
    }
  } catch (e) { res.error = String(e && e.message || e); }
  return res;
};

/* Sample table of the video track (for WebCodecs sequential decoding):
   codec string, decoder description (avcC / hvcC), and per-sample offset/size/pts/key. */
MP4.samples = async function (blob) {
  const top = await MP4.topBoxes(blob); const moovH = top.find(b => b.type === 'moov'); if (!moovH || moovH.size > 64 * 1024 * 1024) return null;
  const buf = await MP4.readSlice(blob, moovH.off, moovH.off + moovH.size); const dv = new DataView(buf); const moov = { type: 'moov', off: 0, size: buf.byteLength, body: moovH.hdr };
  for (const trak of MP4.find(dv, moov, ['trak'])) {
    const hdlr = MP4.find(dv, trak, ['mdia', 'hdlr'])[0]; if (!hdlr || MP4.fourcc(dv, hdlr.body + 8) !== 'vide') continue;
    const mdhd = MP4.find(dv, trak, ['mdia', 'mdhd'])[0]; const v = dv.getUint8(mdhd.body); const timescale = v === 1 ? dv.getUint32(mdhd.body + 20) : dv.getUint32(mdhd.body + 12);
    const stbl = MP4.find(dv, trak, ['mdia', 'minf', 'stbl'])[0]; const kids = MP4.children(dv, stbl.body, stbl.off + stbl.size); const get = t => kids.find(k => k.type === t);
    const stsd = get('stsd'); if (!stsd) return null; const entry = MP4.children(dv, stsd.body + 8, stsd.off + stsd.size)[0]; if (!entry) return null;
    const fourcc = entry.type; const width = dv.getUint16(entry.body + 24), height = dv.getUint16(entry.body + 26);
    const sub = MP4.children(dv, entry.body + 78, entry.off + entry.size); const cfg = sub.find(b => b.type === 'avcC' || b.type === 'hvcC'); if (!cfg) return { unsupported: fourcc };
    const description = new Uint8Array(buf.slice(cfg.body, cfg.off + cfg.size)); let codec = null;
    const hx = n => n.toString(16).padStart(2, '0');
    if (cfg.type === 'avcC') codec = `avc1.${hx(description[1])}${hx(description[2])}${hx(description[3])}`;
    else { const d = description; const sp = (d[1] >> 6) & 3, tier = (d[1] >> 5) & 1, prof = d[1] & 31; let compat = (d[2] << 24 | d[3] << 16 | d[4] << 8 | d[5]) >>> 0; let rev = 0; for (let i = 0; i < 32; i++) { rev = (rev << 1) | (compat & 1); compat >>>= 1; } rev >>>= 0;
      const cons = [d[6], d[7], d[8], d[9], d[10], d[11]]; while (cons.length && cons[cons.length - 1] === 0) cons.pop();
      codec = `${fourcc === 'hev1' ? 'hev1' : 'hvc1'}.${['', 'A', 'B', 'C'][sp]}${prof}.${rev.toString(16)}.${tier ? 'H' : 'L'}${d[12]}${cons.length ? '.' + cons.map(c => c.toString(16)).join('.') : ''}`; }
    // sizes
    const stsz = get('stsz'), stz2 = get('stz2'); const sizes = []; if (stsz) { const fixed = dv.getUint32(stsz.body + 4), n = dv.getUint32(stsz.body + 8); for (let i = 0; i < n; i++) sizes.push(fixed || dv.getUint32(stsz.body + 12 + i * 4)); } else if (stz2) return null;
    // chunk offsets
    const stco = get('stco'), co64 = get('co64'); const chunks = []; if (stco) { const n = dv.getUint32(stco.body + 4); for (let i = 0; i < n; i++) chunks.push(dv.getUint32(stco.body + 8 + i * 4)); } else if (co64) { const n = dv.getUint32(co64.body + 4); for (let i = 0; i < n; i++) chunks.push(MP4.u64(dv, co64.body + 8 + i * 8)); }
    const stsc = get('stsc'); const sc = []; if (stsc) { const n = dv.getUint32(stsc.body + 4); for (let i = 0; i < n; i++) sc.push([dv.getUint32(stsc.body + 8 + i * 12), dv.getUint32(stsc.body + 12 + i * 12)]); }
    const offsets = []; let si = 0; for (let c = 0; c < chunks.length && si < sizes.length; c++) { let per = 0; for (let j = sc.length - 1; j >= 0; j--) if (c + 1 >= sc[j][0]) { per = sc[j][1]; break; } let o = chunks[c]; for (let k = 0; k < per && si < sizes.length; k++) { offsets.push(o); o += sizes[si++]; } }
    // timing (same convention as MP4.parse: pts - edit-list media start)
    const stts = get('stts'); const dts = []; if (stts) { const n = dv.getUint32(stts.body + 4); let o = stts.body + 8, t = 0; for (let i = 0; i < n; i++) { const c = dv.getUint32(o), d = dv.getUint32(o + 4); for (let k = 0; k < c; k++) { dts.push(t); t += d; } o += 8; } }
    const ctts = get('ctts'); const pts = dts.slice(); if (ctts) { const cv = dv.getUint8(ctts.body); const n = dv.getUint32(ctts.body + 4); let o = ctts.body + 8, k2 = 0; for (let i = 0; i < n; i++) { const c = dv.getUint32(o), off = cv === 1 ? dv.getInt32(o + 4) : dv.getUint32(o + 4); for (let k = 0; k < c && k2 < pts.length; k++) pts[k2++] += off; o += 8; } }
    let mediaStart = 0; const elst = MP4.find(dv, trak, ['edts', 'elst'])[0]; if (elst) { const ev = dv.getUint8(elst.body); const n = dv.getUint32(elst.body + 4); let o = elst.body + 8; for (let i = 0; i < n; i++) { const mt = ev === 1 ? MP4.u64(dv, o + 8) : dv.getInt32(o + 4); if (mt >= 0 && !(ev === 1 && mt > 2 ** 52)) { mediaStart = mt; break; } o += ev === 1 ? 20 : 12; } }
    const stss = get('stss'); const keys = new Set(); if (stss) { const n = dv.getUint32(stss.body + 4); for (let i = 0; i < n; i++) keys.add(dv.getUint32(stss.body + 8 + i * 4) - 1); }
    const n = Math.min(sizes.length, offsets.length, dts.length); const out = [];
    for (let i = 0; i < n; i++) out.push({ offset: offsets[i], size: sizes[i], dts: dts[i], pts: pts[i], t: (pts[i] - mediaStart) / timescale, key: stss ? keys.has(i) : true });
    return { codec, description, width, height, timescale, mediaStart, samples: out, fourcc };
  }
  return null;
};
if (typeof window !== 'undefined') window.MP4 = MP4;
