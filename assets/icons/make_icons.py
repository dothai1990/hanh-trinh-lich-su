#!/usr/bin/env python3
"""Build the home-screen / PWA icons for "Hành Trình Lịch Sử" with Pillow.

Role:
    Draws the app mark (the favicon motif: dark space, warm amber sun, cyan orbit ring
    with a small blue planet, a few stars) at 4x and downsamples for smooth edges.
Usage: python assets/icons/make_icons.py      (build time only; never served: serve.py
    refuses .py files)
Inputs: none (fully deterministic; stars from a fixed seed).
Outputs (next to this file):
    icon-192.png, icon-512.png       manifest "any" icons (full-bleed square, opaque)
    icon-maskable-512.png            manifest "maskable" (motif inside the 80 % safe zone)
    apple-touch-icon.png (180)       iOS home screen (opaque, iOS rounds the corners)
Invariants: opaque RGB PNGs, exact pixel sizes above; same bytes on every run.
Failure behaviour: raises (ImportError if Pillow is missing, OSError on write).
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BG_TOP, BG_BOT = (16, 12, 44), (3, 4, 10)
SS = 4  # supersampling


def radial(size, center, radius, color, alpha_max):
    """RGBA soft radial glow layer."""
    layer = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(layer)
    steps = 64
    for i in range(steps, 0, -1):
        r = radius * i / steps
        a = int(alpha_max * (1 - i / steps) ** 1.6)
        d.ellipse([center[0] - r, center[1] - r, center[0] + r, center[1] + r], fill=a)
    out = Image.new("RGBA", (size, size), color + (0,))
    out.putalpha(layer)
    return out


def draw_mark(px, motif_scale=1.0):
    S = px * SS
    img = Image.new("RGB", (S, S))
    # vertical gradient background
    top, bot = BG_TOP, BG_BOT
    grad = Image.new("RGB", (1, S))
    for y in range(S):
        k = y / (S - 1)
        grad.putpixel((0, y), tuple(int(top[i] + (bot[i] - top[i]) * k) for i in range(3)))
    img = grad.resize((S, S))
    img = img.convert("RGBA")
    # nebula tint
    img.alpha_composite(radial(S, (S * 0.28, S * 0.78), S * 0.55, (194, 71, 122), 70))
    img.alpha_composite(radial(S, (S * 0.78, S * 0.2), S * 0.45, (81, 32, 122), 90))
    # stars
    r = random.Random(20261012)
    d = ImageDraw.Draw(img)
    for _ in range(46):
        x, y = r.random() * S, r.random() * S
        s = (0.6 + r.random() * 1.6) * S / 512 * 2.2
        a = int(120 + r.random() * 135)
        d.ellipse([x - s, y - s, x + s, y + s], fill=(255, 255, 255, a))
    c = S / 2
    m = motif_scale
    # sun glow + body
    img.alpha_composite(radial(S, (c, c), S * 0.42 * m, (255, 154, 74), 200))
    sun_r = S * 0.17 * m
    sun = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    for i in range(40, 0, -1):
        rr = sun_r * i / 40
        k = i / 40
        col = (255, int(179 + (241 - 179) * (1 - k)), int(71 + (208 - 71) * (1 - k) ** 1.5), 255)
        sd.ellipse([c - rr, c - rr, c + rr, c + rr], fill=col)
    img.alpha_composite(sun)
    # orbit ring (cyan, tilted ellipse) + planet
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rw, rh = S * 0.34 * m, S * 0.34 * m
    lw = max(2, int(S * 0.026 * m))
    rd.ellipse([c - rw, c - rh, c + rw, c + rh], outline=(95, 212, 255, 235), width=lw)
    glow = ring.filter(ImageFilter.GaussianBlur(S * 0.012))
    img.alpha_composite(glow)
    img.alpha_composite(ring)
    pr = S * 0.055 * m
    px_, py_ = c + rw * 0.707, c - rh * 0.707
    img.alpha_composite(radial(S, (px_, py_), pr * 3, (95, 212, 255), 140))
    pd = ImageDraw.Draw(img)
    pd.ellipse([px_ - pr, py_ - pr, px_ + pr, py_ + pr], fill=(70, 140, 255, 255))
    pd.ellipse([px_ - pr * 0.55, py_ - pr * 0.6, px_ + pr * 0.1, py_ - pr * 0.05], fill=(140, 220, 160, 255))
    return img.convert("RGB").resize((px, px), Image.LANCZOS)


def main():
    out = {
        "icon-192.png": draw_mark(192),
        "icon-512.png": draw_mark(512),
        "icon-maskable-512.png": draw_mark(512, motif_scale=0.78),
        "apple-touch-icon.png": draw_mark(180),
    }
    for name, im in out.items():
        path = os.path.join(HERE, name)
        im.save(path, optimize=True)
        print("%s %dx%d" % (path, im.width, im.height))


if __name__ == "__main__":
    main()
