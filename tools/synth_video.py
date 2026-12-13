#!/usr/bin/env python3
"""BARPATH — synthetic ground-truth video for validating bar tracking & kinematics.

Renders a side-view scene in which a 450 mm plate follows a known, physically
plausible snatch trajectory (known positions, velocities, accelerations), encodes
it as H.264 MP4 and writes the ground truth to JSON.  It validates the bar
tracking, calibration, filtering, derivatives and phase detection chain.  It does
NOT validate pose estimation (no human body): that requires real annotated videos
(see docs/PROTOCOLE_VALIDATION.md).

usage: python3 tools/synth_video.py OUT_DIR [--fps 60] [--w 720] [--h 1280] [--noise 6]
       [--blur 0] [--shake 0] [--seed 1]
"""
import argparse, json, os, subprocess
import numpy as np, cv2
from scipy.interpolate import PchipInterpolator

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--fps', type=float, default=60); ap.add_argument('--w', type=int, default=720); ap.add_argument('--h', type=int, default=1280)
ap.add_argument('--noise', type=float, default=6); ap.add_argument('--blur', type=int, default=0); ap.add_argument('--shake', type=float, default=0); ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--name', default='synthetic_snatch'); ap.add_argument('--facing', type=int, default=1)
ap.add_argument('--gop', type=int, default=30); ap.add_argument('--rotate', type=int, default=0, help='store frames rotated and flag the container (90 = iPhone-like portrait)')
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); rng = np.random.default_rng(a.seed)

# Ground-truth snatch trajectory of the plate centre (metres; h up, x toward the athlete's front)
# keyframes: setup, lift-off, knee pass, transition, peak velocity, peak height, catch, stabilised, recovery, hold
T = np.array([0.0, 0.60, 1.05, 1.17, 1.33, 1.47, 1.62, 1.95, 3.10, 4.00])
H = np.array([0.225, 0.225, 0.55, 0.66, 0.97, 1.12, 1.02, 1.025, 1.62, 1.62])
X = np.array([0.0, 0.0, -0.030, -0.035, -0.005, 0.025, 0.005, 0.0, 0.0, 0.0])
fh, fx = PchipInterpolator(T, H), PchipInterpolator(T, X)
dur = 4.0
D = 0.45; R_m = D / 2
px_per_m = 360.0                     # 0.45 m plate -> 81 px radius at 720 px width
ground_y = int(a.h * 0.86)
x0_px = a.w * 0.5
def to_px(x, h): return x0_px + a.facing * x * px_per_m, ground_y - h * px_per_m

# background: gradient wall, floor, a few static features (texture for camera stability)
bg = np.zeros((a.h, a.w, 3), np.uint8)
for y in range(a.h): bg[y, :] = (200 - y * 60 // a.h, 196 - y * 50 // a.h, 190 - y * 40 // a.h)
cv2.rectangle(bg, (0, ground_y), (a.w, a.h), (120, 110, 100), -1)
for i in range(40):
    p = (int(rng.integers(0, a.w)), int(rng.integers(0, ground_y - 20))); cv2.circle(bg, p, int(rng.integers(3, 9)), tuple(int(c) for c in rng.integers(60, 160, 3)), -1, cv2.LINE_AA)
cv2.rectangle(bg, (30, 60), (130, 160), (90, 70, 60), -1, cv2.LINE_AA); cv2.rectangle(bg, (a.w - 140, 90), (a.w - 40, 240), (60, 80, 100), -1, cv2.LINE_AA)

# plate sprite (rubber bumper: dark disc, rim, hub, lettering marks)
r = int(round(R_m * px_per_m)); S = 2 * r + 8
spr = np.zeros((S, S, 3), np.uint8); mask = np.zeros((S, S), np.uint8); c = (S // 2, S // 2)
cv2.circle(spr, c, r, (40, 40, 44), -1, cv2.LINE_AA); cv2.circle(mask, c, r, 255, -1, cv2.LINE_AA)
cv2.circle(spr, c, r - 4, (70, 70, 76), 3, cv2.LINE_AA); cv2.circle(spr, c, int(r * .32), (180, 180, 186), -1, cv2.LINE_AA); cv2.circle(spr, c, int(r * .12), (60, 60, 60), -1, cv2.LINE_AA)
cv2.putText(spr, '20', (c[0] - int(r * .55), c[1] + int(r * .62)), cv2.FONT_HERSHEY_SIMPLEX, r / 60, (230, 230, 230), 2, cv2.LINE_AA)
cv2.ellipse(spr, c, (int(r * .7), int(r * .7)), 0, 200, 250, (210, 60, 60), 6, cv2.LINE_AA)

n = int(round(dur * a.fps)); ts = np.arange(n) / a.fps
sw, sh = (a.h, a.w) if a.rotate in (90, 270) else (a.w, a.h)
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{sw}x{sh}', '-r', str(a.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-g', str(a.gop), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(a.out, a.name + ('_tmp' if a.rotate else '') + '.mp4')]
ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
gt = []
for i, t in enumerate(ts):
    h, x = float(fh(t)), float(fx(t)); cx, cy = to_px(x, h)
    sx, sy = (rng.normal(0, a.shake, 2) if a.shake else (0.0, 0.0))
    M = np.float32([[1, 0, sx], [0, 1, sy]]); frame = cv2.warpAffine(bg, M, (a.w, a.h), borderMode=cv2.BORDER_REPLICATE)
    # bar sleeve + plate, sub-pixel placement via warpAffine of the sprite
    W = np.float32([[1, 0, cx + sx - S / 2], [0, 1, cy + sy - S / 2]])
    ps = cv2.warpAffine(spr, W, (a.w, a.h)); pm = cv2.warpAffine(mask, W, (a.w, a.h))
    if a.blur: k = max(1, int(abs(float(fh(t + 1e-3) - fh(t - 1e-3))) / 2e-3 * px_per_m / a.fps)); ps = cv2.blur(ps, (1, min(25, k))); pm = cv2.blur(pm, (1, min(25, k)))
    alpha = (pm.astype(np.float32) / 255)[..., None]; frame = (frame * (1 - alpha) + ps * alpha).astype(np.uint8)
    if a.noise: frame = np.clip(frame.astype(np.int16) + rng.normal(0, a.noise, frame.shape).astype(np.int16), 0, 255).astype(np.uint8)
    if a.rotate == 90: frame = cv2.rotate(frame, cv2.ROTATE_90_COUNTERCLOCKWISE)
    elif a.rotate == 270: frame = cv2.rotate(frame, cv2.ROTATE_90_CLOCKWISE)
    elif a.rotate == 180: frame = cv2.rotate(frame, cv2.ROTATE_180)
    ff.stdin.write(np.ascontiguousarray(frame).tobytes())
    gt.append({'t': round(float(t), 6), 'x_px': round(cx + sx, 3), 'y_px': round(cy + sy, 3), 'x_m': round(x, 6), 'h_m': round(h, 6),
               'vx': round(float(fx.derivative()(t)), 6), 'vy': round(float(fh.derivative()(t)), 6), 'ay': round(float(fh.derivative(2)(t)), 6)})
ff.stdin.close(); ff.wait()
if a.rotate:  # flag the container rotation without re-encoding (display = stored frames rotated back)
    tmp = os.path.join(a.out, a.name + '_tmp.mp4'); subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-display_rotation', str(-a.rotate), '-i', tmp, '-c', 'copy', '-movflags', '+faststart', os.path.join(a.out, a.name + '.mp4')]); os.remove(tmp)
vy = np.array([g['vy'] for g in gt]); hh = np.array([g['h_m'] for g in gt]); xx = np.array([g['x_m'] for g in gt])
lo = int(np.argmax(ts >= 0.60)); ipk = int(np.argmax(vy)); ih = int(np.argmax(hh[:int(1.9 * a.fps)]))
summary = {'fps': a.fps, 'width': a.w, 'height': a.h, 'px_per_m': px_per_m, 'disc_radius_px': r, 'disc_diameter_m': D, 'facing': a.facing, 'noise': a.noise, 'shake': a.shake, 'blur': a.blur,
           'start_px': list(to_px(0, H[0])), 'liftoff_t': 0.60,
           'truth': {'bar_vy_max': float(vy.max()), 't_peakV': float(ts[ipk]), 'bar_h_max': float(hh[ih] - H[0]), 't_peakH': float(ts[ih]), 'bar_drop': float(hh[ih] - float(fh(1.62))),
                     'bar_x_first': float(fx(1.05)), 'bar_x_range': float(xx[lo:int(1.62 * a.fps) + 1].max() - xx[lo:int(1.62 * a.fps) + 1].min())}}
json.dump({'summary': summary, 'frames': gt}, open(os.path.join(a.out, a.name + '_truth.json'), 'w'))
print(json.dumps(summary['truth'], indent=1))
