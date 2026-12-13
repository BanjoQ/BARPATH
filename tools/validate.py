#!/usr/bin/env python3
"""BARPATH — synthetic validation of the bar-tracking / kinematics chain.

Generates ground-truth videos (tools/synth_video.py), runs the real in-browser
pipeline (tools/harness.html, headless Chromium via Playwright) and reports
errors against the known trajectory: tracking error (px), vertical velocity
(MAE / RMSE / bias, m/s), height (MAE, mm), and key metrics.

What this validates: frame access (WebCodecs / playback / seek), disc tracking,
calibration, filtering & derivatives, phase detection, metric computation.
What it does NOT validate: pose estimation and human-movement metrics (needs real
annotated videos — see docs/PROTOCOLE_VALIDATION.md).

usage: pip install playwright && playwright install chromium
       python3 tools/validate.py            # writes docs/TESTS_RESULTS.json
"""
import json, os, subprocess, sys, threading, time, http.server, socketserver, functools
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tools', 'out')
VARIANTS = [
    ('base60', ['--fps', '60'], {}, '60 i/s, bruit 6, caméra fixe (référence)'),
    ('fps30', ['--fps', '30'], {}, '30 i/s'),
    ('fps120', ['--fps', '120'], {}, '120 i/s (ralenti natif)'),
    ('noisy', ['--fps', '60', '--noise', '14', '--blur', '1', '--seed', '3'], {}, 'bruit 14 + flou de mouvement'),
    ('shake', ['--fps', '60', '--shake', '1.5', '--seed', '4'], {'camComp': True}, 'caméra tenue à la main (±1,5 px) + compensation'),
    ('rot90', ['--fps', '60', '--rotate', '90'], {}, 'fichier pivoté 90° (type iPhone portrait)'),
    ('base60', None, {'forceCapture': 'playback'}, 'lecture + requestVideoFrameCallback (repli)'),
    ('base60', None, {'forceCapture': 'seek'}, 'recherche image par image (repli)'),
    ('base60', None, {'rScale': 1.05}, 'sensibilité : rayon du disque surestimé de 5 %'),
]

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler); threading.Thread(target=httpd.serve_forever, daemon=True).start(); return httpd

def main():
    os.makedirs(OUT, exist_ok=True)
    for name, args, _, _ in VARIANTS:
        if args and not os.path.exists(os.path.join(OUT, name + '.mp4')):
            subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'synth_video.py'), OUT, '--name', name] + args, stdout=subprocess.DEVNULL)
    from playwright.sync_api import sync_playwright
    httpd = serve(); port = httpd.server_address[1]; results = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        only = sys.argv[1:]
        for name, args, opts, label in VARIANTS:
            if only and not any(o in (name + str(opts)) for o in only): continue
            pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{port}/tools/harness.html'); pg.wait_for_function('window.ready', timeout=30000)
            pg.evaluate('([n, o]) => { window.RES = null; runTest(n, o).then(r => window.RES = r, e => window.RES = { error: String(e && e.stack || e) }); }', [name, opts])
            t0 = time.time(); r = None
            while time.time() - t0 < 600:
                time.sleep(2); r = pg.evaluate('window.RES')
                if r: break
            pg.close(); r = r or {'error': 'timeout'}; r['variant'] = name; r['label'] = label; r['opts'] = opts; r['pageErrors'] = errs; results.append(r)
            if 'error' in r: print(name, opts, 'ERROR', r['error'][:300]); continue
            c = r['cmp']; print(f"{label:55s} {r['cm']:<26s} track {r['trackErr']['mae']:.2f}px  vy RMSE {r['vy']['rmse']:.3f}  h MAE {r['h']['mae']*1000:.1f}mm  vy_max err {c.get('bar_vy_max', {}).get('err', float('nan')):+.3f}  t={r['tRun']/1000:.1f}s")
        b.close()
    httpd.shutdown()
    if only: return print(json.dumps([{k: r.get(k) for k in ('variant', 'opts', 'cm', 'trackErr', 'trackBias', 'vy', 'h', 'cmp', 'tRun')} for r in results], indent=1, default=str))
    json.dump({'generatedAt': time.strftime('%Y-%m-%d %H:%M:%S'), 'results': results}, open(os.path.join(ROOT, 'docs', 'TESTS_RESULTS.json'), 'w'), indent=1, default=str)

if __name__ == '__main__': main()
