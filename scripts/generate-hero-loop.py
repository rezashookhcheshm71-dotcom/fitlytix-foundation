#!/usr/bin/env python3
"""
Generate the seamless golden-hologram walking loop used in the FitLytix hero.

Source: the approved hero still (src/assets/hero-hologram.webp).
Output: public/brand/hero-hologram-loop.webm (VP9) + .mp4 (H.264 fallback),
1120x992 (matches the hero visual slot exactly), 30 fps, 6 s, seamless loop.

Motion design (all frequencies divide the 6 s loop so frame N == frame 0):
- Gait bob at 100 steps/min (period 0.6 s) + gentle sway (period 1.2 s)
- Air particles streaming right-to-left (figure walks right) with integer
  screen-wrap counts per loop -> no visible seam jump
- Footstep floor glows alternating with the gait cycle
- One analysis scan sweep per loop, faded at both ends
- Joint-marker pulses phased per marker

Requires: Pillow + imageio-ffmpeg  (pip install pillow imageio imageio-ffmpeg)
Usage:    python3 scripts/generate-hero-loop.py
"""
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src" / "assets" / "hero-hologram.webp"
OUT_WEBM = ROOT / "public" / "brand" / "hero-hologram-loop.webm"
OUT_MP4 = ROOT / "public" / "brand" / "hero-hologram-loop.mp4"

W, H = 1120, 992            # 2x the 560x496 hero slot -> no object-fit cropping
FPS = 30
LOOP = 6.0                  # seconds
FRAMES = int(FPS * LOOP)    # 180
GAIT = 1.2                  # gait cycle (2 steps) -> 100 steps/min

GOLD = (232, 176, 92)
GOLD_LIGHT = (246, 205, 130)

# Anatomy markers in source-image % coords (same mapping as HologramHero.tsx)
JOINTS = [(50, 26), (48, 46), (57.5, 53), (56, 67), (60, 88)]

# Deterministic particle field; speeds wrap the screen an integer # of times
PARTICLES = []
for i in range(34):
    seed = (i * 37 + 13) % 100
    PARTICLES.append(
        {
            "x0": (seed * 0.97 + i * 3.1) % 100 / 100 * W,
            "y": (0.10 + ((i * 29) % 80) / 100) * H,
            "wraps": 1 + (i % 3),                 # integer wraps per loop
            "r": 1.2 + (i % 3) * 0.8,
            "phase": (i * 1.7) % (2 * math.pi),
            "drift": 6 + (i % 4) * 3,
        }
    )

# Horizontal air streaks (also integer wraps)
STREAKS = [
    {"y": 0.22 + i * 0.13, "len": 40 + (i * 53) % 90, "wraps": 2 + (i % 2), "off": (i * 0.37) % 1}
    for i in range(6)
]


def make_frame(t: float, base_big: Image.Image) -> Image.Image:
    """Render one frame at time t (seconds, 0 <= t < LOOP)."""
    gait_phase = 2 * math.pi * t / GAIT
    bob = -4.5 * (0.5 - 0.5 * math.cos(2 * gait_phase))          # 2 bobs per gait
    sway = 3.0 * math.sin(gait_phase)
    scale = 1.0 + 0.005 * math.sin(2 * math.pi * t / LOOP)

    # --- figure layer (slightly oversized so bob/sway never reveals an edge)
    bw, bh = int(base_big.width * scale), int(base_big.height * scale)
    fig = base_big.resize((bw, bh), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), (8, 5, 3))
    canvas.paste(fig, (int((W - bw) / 2 + sway), int((H - bh) / 2 + bob)))
    frame = canvas.convert("RGBA")

    # --- glow overlay: particles, streaks, markers, footsteps, scan
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)

    foot_y = 0.895 * H
    for idx, fx in enumerate((0.60, 0.34)):  # front foot, trailing foot
        a = 0.5 + 0.5 * math.sin(gait_phase + idx * math.pi)
        alpha = int(12 + 26 * a)
        rx, ry = 46, 8
        cx = fx * W + sway
        d.ellipse([cx - rx, foot_y - ry, cx + rx, foot_y + ry], fill=(*GOLD, alpha))

    for p in PARTICLES:
        x = (p["x0"] - p["wraps"] * W * (t / LOOP)) % W
        y = p["y"] + p["drift"] * math.sin(2 * math.pi * t / LOOP * 2 + p["phase"])
        tw = 0.55 + 0.45 * math.sin(2 * math.pi * t / LOOP * 2 + p["phase"] * 2)
        alpha = int(170 * tw)
        r = p["r"]
        d.ellipse([x - r * 2.0, y - r * 2.0, x + r * 2.0, y + r * 2.0], fill=(*GOLD, int(alpha * 0.18)))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(*GOLD_LIGHT, alpha))

    for s in STREAKS:
        x = ((s["off"] - s["wraps"] * (t / LOOP)) % 1.0) * (W + 200) - 100
        y = s["y"] * H
        d.line([x, y, x + s["len"], y], fill=(*GOLD, 26), width=2)

    for i, (jx, jy) in enumerate(JOINTS):
        cx, cy = jx / 100 * W + sway, jy / 100 * H + bob
        pulse = 0.5 + 0.5 * math.sin(4 * math.pi * t / LOOP + i * 1.3)
        r = 7 + 5 * pulse
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(*GOLD_LIGHT, int(90 + 110 * pulse)), width=2)
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(*GOLD_LIGHT, 230))

    # scan sweep: fades in/out so the loop seam is invisible
    p = t / LOOP
    scan_alpha = int(95 * math.sin(math.pi * p) ** 1.5)
    if scan_alpha > 2:
        sy = (0.07 + 0.86 * p) * H
        d.line([0.06 * W, sy, 0.94 * W, sy], fill=(*GOLD_LIGHT, scan_alpha), width=2)
        d.line([0.06 * W, sy - 7, 0.94 * W, sy - 7], fill=(*GOLD, scan_alpha // 3), width=2)
        d.line([0.06 * W, sy + 7, 0.94 * W, sy + 7], fill=(*GOLD, scan_alpha // 3), width=2)

    glow_blurred = glow.filter(ImageFilter.GaussianBlur(3))
    frame = ImageChops.screen(frame, glow_blurred)
    return frame.convert("RGB")


def encode(frames_dir: Path, out: Path, args: list[str]) -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg, "-y", "-framerate", str(FPS), "-i", str(frames_dir / "f%04d.png"),
        *args, str(out),
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def main() -> None:
    source = Image.open(SOURCE).convert("RGB")
    # Oversize by ~6% so gait bob/sway translates inside a black margin.
    base_big = source.resize((int(W * 1.06), int(H * 1.06)), Image.LANCZOS)

    with tempfile.TemporaryDirectory() as tmp:
        frames_dir = Path(tmp)
        for i in range(FRAMES):
            make_frame(i / FPS, base_big).save(frames_dir / f"f{i:04d}.png")
        print(f"rendered {FRAMES} frames")

        OUT_WEBM.parent.mkdir(parents=True, exist_ok=True)
        encode(frames_dir, OUT_WEBM, [
            "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34",
            "-pix_fmt", "yuv420p", "-row-mt", "1", "-an",
        ])
        encode(frames_dir, OUT_MP4, [
            "-c:v", "libx264", "-preset", "slow", "-crf", "26",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
        ])

    for f in (OUT_WEBM, OUT_MP4):
        print(f"{f.relative_to(ROOT)}  {f.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    sys.exit(main())
