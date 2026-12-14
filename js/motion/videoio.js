/* ================================================================
   BARPATH Motion Intelligence — Device capabilities & video I/O
   ================================================================ */
const CAPS = { ready: false };
CAPS.detect = async function () {
  const c = {};
  c.wasm = typeof WebAssembly === 'object'; c.wasmSimd = false;
  try { c.wasmSimd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { }
  const cv = document.createElement('canvas'); let gl = null; try { gl = cv.getContext('webgl2') || cv.getContext('webgl'); } catch (e) { }
  c.webgl = !!gl; c.webgl2 = !!(gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext);
  c.webgpu = !!navigator.gpu; c.workers = typeof Worker !== 'undefined'; c.webcodecs = typeof VideoDecoder !== 'undefined';
  c.mediaRecorder = typeof MediaRecorder !== 'undefined'; c.indexedDB = 'indexedDB' in window; c.fileAPI = !!(window.File && window.FileReader && window.Blob);
  c.share = !!navigator.share; c.shareFiles = false; try { c.shareFiles = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { }
  c.rvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype; c.cryptoSubtle = !!(window.crypto && crypto.subtle);
  c.dirPicker = 'webkitdirectory' in document.createElement('input'); c.captureAttr = 'capture' in document.createElement('input');
  c.fullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  const v = document.createElement('video');
  c.codecs = { h264: v.canPlayType('video/mp4; codecs="avc1.42E01E"') || 'no', hevc: v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') || v.canPlayType('video/mp4; codecs="hev1.1.6.L93.B0"') || 'no', vp9: v.canPlayType('video/webm; codecs="vp9"') || 'no', av1: v.canPlayType('video/mp4; codecs="av01.0.05M.08"') || 'no', mov: v.canPlayType('video/quicktime') || 'no' };
  c.recorderTypes = c.mediaRecorder ? ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].filter(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) : [];
  c.deviceMemory = navigator.deviceMemory || null; c.cores = navigator.hardwareConcurrency || null;
  c.ua = navigator.userAgent; c.platform = /iPhone|iPad|iPod/.test(c.ua) ? 'iOS' : /Android/.test(c.ua) ? 'Android' : /Mac/.test(c.ua) ? 'macOS' : /Win/.test(c.ua) ? 'Windows' : 'Autre';
  c.mobile = /Mobi|Android|iPhone|iPad/.test(c.ua) || matchMedia('(pointer:coarse)').matches;
  try { const e = await navigator.storage.estimate(); c.storageUsage = e.usage; c.storageQuota = e.quota; } catch (e) { }
  try { c.persisted = await navigator.storage.persisted(); } catch (e) { }
  c.secure = window.isSecureContext; c.poseAvailable = c.wasm && c.webgl && /^https?:$/.test(location.protocol);
  Object.assign(CAPS, c, { ready: true }); return CAPS;
};
// Engine adaptation from real capabilities
CAPS.recommend = function (meta = {}) {
  const reasons = []; let mode = BP.S && BP.S.motion ? BP.S.motion.settings.defaultMode : 'quick';
  const lowMem = CAPS.deviceMemory && CAPS.deviceMemory <= 3; const frames = meta.frameCount || (meta.duration && meta.fps ? meta.duration * meta.fps : null);
  if (lowMem) { mode = 'quick'; reasons.push(L('Mémoire de l\'appareil limitée', 'Limited device memory')); }
  if (frames && frames > 900) { mode = 'quick'; reasons.push(L(`Vidéo longue (${Math.round(frames)} images)`, `Long video (${Math.round(frames)} frames)`)); }
  if (!CAPS.mobile && frames && frames <= 900 && !lowMem) { mode = 'advanced'; reasons.push(L('Ordinateur : analyse approfondie possible', 'Computer: in-depth analysis possible')); }
  if (meta.fps && meta.fps >= 100) reasons.push(L('Haute fréquence : l\'analyse rapide conserve toutes les images pour la barre jusqu\'à 120 Hz', 'High frame rate: quick mode keeps every frame for the bar up to 120 Hz'));
  if (!CAPS.poseAvailable) reasons.push(L('Détection de pose indisponible ici (WebGL / WASM / HTTPS requis) : tracking de barre seul', 'Pose detection unavailable here (WebGL / WASM / HTTPS required): bar tracking only'));
  return { mode, reasons };
};

/* ---------------- Video I/O ---------------- */
const VIO = {};
VIO.load = function (blob, { muted = true } = {}) {
  return new Promise((res, rej) => {
    const v = document.createElement('video'); v.muted = muted; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    const url = URL.createObjectURL(blob); v.src = url; v._url = url;
    // keep the element in the document (invisible) so that requestVideoFrameCallback fires after each seek
    v.style.cssText = 'position:fixed;left:0;top:0;width:4px;height:4px;opacity:0.01;pointer-events:none;z-index:-1'; v.setAttribute('aria-hidden', 'true'); (document.body || document.documentElement).appendChild(v);
    const to = setTimeout(() => rej(new Error(L('La vidéo ne se charge pas (délai dépassé). Format non pris en charge par ce navigateur ?', 'The video does not load (timeout). Format not supported by this browser?'))), 20000);
    // iOS Safari fires loadedmetadata but not loadeddata for a paused, never-played video: resolve on metadata,
    // then a muted play/pause makes the first frame decodable (allowed without user gesture for muted inline video)
    let ok = false; const ready = async () => { if (ok) return; ok = true; clearTimeout(to); if (v.readyState < 2) { try { await v.play(); v.pause(); } catch (e) { } } res(v); };
    v.onloadeddata = ready; v.onloadedmetadata = () => setTimeout(ready, 400);
    v.onerror = () => { clearTimeout(to); URL.revokeObjectURL(url); const err = v.error; rej(new Error(VIO.formatError(blob, err))); };
  });
};
VIO.formatError = function (blob, err) {
  const name = (blob.name || '').toLowerCase(); const isMov = name.endsWith('.mov') || blob.type === 'video/quicktime';
  let msg = L('Ce navigateur ne peut pas décoder cette vidéo.', 'This browser cannot decode this video.');
  if (isMov || /hevc|hvc1|hev1/.test(blob._codec || '')) msg += ' ' + L('Les vidéos HEVC (H.265, « Haute efficacité » sur iPhone) ne sont pas lisibles par tous les navigateurs, notamment Chrome sur certains Android. Convertissez en H.264 MP4 (iPhone : Réglages › Appareil photo › Formats › « Le plus compatible » ; ordinateur : HandBrake, préréglage « Fast 1080p30 »).', 'HEVC videos (H.265, iPhone "High Efficiency") are not playable in every browser, notably Chrome on some Android devices. Convert to H.264 MP4 (iPhone: Settings › Camera › Formats › "Most Compatible"; computer: HandBrake, "Fast 1080p30" preset).');
  else msg += ' ' + L('Formats pris en charge selon le navigateur : MP4 / MOV (H.264, HEVC si supporté), WebM (VP8/VP9).', 'Supported formats depend on the browser: MP4 / MOV (H.264, HEVC when supported), WebM (VP8/VP9).');
  return msg;
};
VIO.release = v => { try { v.pause(); if (v._url) URL.revokeObjectURL(v._url); v.removeAttribute("src"); v.load(); v.remove(); } catch (e) { } };
// Wait until the frame at currentTime is presented; returns presented mediaTime when available
VIO.seek = function (v, t) {
  return new Promise(res => {
    let done = false; const finish = (mt) => { if (done) return; done = true; res(mt ?? v.currentTime); };
    const onSeeked = () => { v.removeEventListener('seeked', onSeeked); if (v.requestVideoFrameCallback) { v.requestVideoFrameCallback((now, md) => finish(md.mediaTime)); setTimeout(() => finish(null), 60); } else requestAnimationFrame(() => requestAnimationFrame(() => finish(null))); };
    v.addEventListener('seeked', onSeeked); setTimeout(() => finish(null), 3000);
    if (Math.abs(v.currentTime - t) < 1e-6) { v.currentTime = t + 1e-4; } else v.currentTime = t;
  });
};
// Measure frame timestamps by playback when the container cannot be parsed (e.g. WebM)
VIO.measureFps = function (v, seconds = 1.2) {
  return new Promise(res => {
    if (!v.requestVideoFrameCallback) return res(null);
    const times = []; let stop = false; const start = performance.now(); v.currentTime = 0; v.playbackRate = 1;
    const cb = (now, md) => { times.push(md.mediaTime); if (!stop && performance.now() - start < seconds * 1000 && !v.ended) v.requestVideoFrameCallback(cb); else { v.pause(); done(); } };
    const done = () => { stop = true; const d = []; for (let i = 1; i < times.length; i++) { const x = times[i] - times[i - 1]; if (x > 0) d.push(x); } const md = SIG.median(d); res(md ? { fps: 1 / md, samples: d.length, note: L('Mesurée par lecture (requestVideoFrameCallback)', 'Measured by playback (requestVideoFrameCallback)') } : null); };
    v.requestVideoFrameCallback(cb); v.play().catch(() => res(null));
  });
};
VIO.probe = async function (file) {
  const meta = { size: file.size, name: file.name || '', mime: file.type || '', lastModified: file.lastModified ? new Date(file.lastModified).toISOString() : null };
  let mp = {}; try { mp = await MP4.parse(file); } catch (e) { mp = {}; } if (mp.ok || mp.container) Object.assign(meta, { container: mp.container, codec: mp.codec, width: mp.width, height: mp.height, rotation: mp.rotation, fps: mp.fps, vfr: mp.vfr, frameCount: mp.frameCount, frameTimes: mp.frameTimes, creationTime: mp.creationDateApple || mp.creationTimeMvhd || mp.creationTimeMdhd || null, creationSource: mp.creationDateApple ? 'QuickTime creationdate' : mp.creationTimeMvhd ? 'mvhd' : mp.creationTimeMdhd ? 'mdhd' : null, deviceMake: mp.make, deviceModel: mp.model, fpsSource: mp.fps ? L('Conteneur (table des timestamps)', 'Container (timestamp table)') : null });
  let v; try { v = await VIO.load(file); } catch (e) { meta.playable = false; meta.error = e.message; return meta; }
  meta.playable = true; meta.duration = v.duration; meta.vw = v.videoWidth; meta.vh = v.videoHeight;
  if (!meta.fps) { const m = await VIO.measureFps(v); if (m) { meta.fps = m.fps; meta.fpsSource = m.note; } else meta.fpsSource = L('Inconnue', 'Unknown'); }
  if (!meta.frameTimes && meta.fps) { const n = Math.floor(meta.duration * meta.fps); meta.frameTimes = Array.from({ length: n }, (_, i) => i / meta.fps); meta.frameTimesEstimated = true; }
  try { meta.thumb = await VIO.thumbnail(v, Math.min(meta.duration * .4, 1.5)); } catch (e) { }
  VIO.release(v); return meta;
};
VIO.thumbnail = async function (v, t, w = 360) { await VIO.seek(v, t); const c = document.createElement('canvas'); const s = w / v.videoWidth; c.width = w; c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); };
// Content fingerprint for duplicate detection (first + last 2 MB + size)
VIO.fingerprint = async function (file) {
  const parts = [file.slice(0, 2 * 1048576), file.slice(Math.max(0, file.size - 2 * 1048576))]; const buf = new Uint8Array(await new Blob(parts).arrayBuffer());
  if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest('SHA-256', buf); return file.size + ':' + Array.from(new Uint8Array(h)).slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join(''); }
  let h = 2166136261; for (let i = 0; i < buf.length; i += 7) { h ^= buf[i]; h = Math.imul(h, 16777619) >>> 0; } return file.size + ':f' + h.toString(16);
};
VIO.frameIndexAt = (times, t) => { let lo = 0, hi = times.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (times[m] <= t + 1e-6) lo = m; else hi = m - 1; } return lo; };
if (typeof window !== 'undefined') { window.CAPS = CAPS; window.VIO = VIO; }
