#!/usr/bin/env python3
"""Generates the PWA icons, favicon and social image. Run from the repo root: python3 tools/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont
G1, G2 = (29, 158, 117), (15, 110, 86)
def font(size, bold=True):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()
def gradient(size):
    im = Image.new('RGB', (size, size)); px = im.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size); px[x, y] = tuple(int(G1[i] + (G2[i] - G1[i]) * t) for i in range(3))
    return im
def mark(size, scale=1.0, rounded=True):
    S = size * 2; bg = gradient(S).convert('RGBA')
    if rounded:
        m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255); bg.putalpha(m)
    d = ImageDraw.Draw(bg); f = font(int(S * 0.46 * scale)); t = 'IH'; b = d.textbbox((0, 0), t, font=f)
    w, h = b[2] - b[0], b[3] - b[1]; d.text(((S - w) / 2 - b[0], (S - h) / 2 - b[1] - S * 0.02), t, font=f, fill='white')
    # small "speech" tail dot to hint at interview/voice
    r = int(S * 0.045); cx, cy = int(S * 0.5 + w * 0.5 + S * 0.0), int(S * 0.5 + h * 0.5 + S * 0.05)
    d.ellipse([S * 0.5 - r * 3, cy + r * 0.6, S * 0.5 - r * 3 + r * 2, cy + r * 2.6], fill=(255, 255, 255, 200)); d.ellipse([S * 0.5 - r, cy + r * 0.6, S * 0.5 + r, cy + r * 2.6], fill=(255, 255, 255, 200)); d.ellipse([S * 0.5 + r, cy + r * 0.6, S * 0.5 + r * 3, cy + r * 2.6], fill=(255, 255, 255, 200))
    return bg.resize((size, size), Image.LANCZOS)
os.makedirs('icons', exist_ok=True)
mark(192).save('icons/icon-192.png'); mark(512).save('icons/icon-512.png')
mark(512, scale=0.72, rounded=False).save('icons/icon-maskable-512.png')   # full-bleed, glyph inside the 80% safe zone
mark(180, scale=0.9, rounded=False).convert('RGB').save('icons/apple-touch-icon.png'); mark(32).save('icons/favicon-32.png')
open('icons/favicon.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1D9E75"/><stop offset="1" stop-color="#0F6E56"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/><text x="32" y="43" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="30" fill="#fff">IH</text></svg>\n')
# social share image 1200x630
W, H = 1200, 630; im = gradient(1200).crop((0, 0, W, H)); d = ImageDraw.Draw(im)
d.text((70, 120), 'InterviewHub', font=font(96), fill='white'); d.text((72, 250), 'DevOps, SRE, Platform & Cloud interview prep', font=font(40), fill=(225, 245, 238))
for i, line in enumerate(['3,700+ questions with spoken answers', 'Daily drill, flashcards and mock interviews', 'Free, offline, private. Nothing is uploaded.']): d.text((72, 340 + i * 58), '•  ' + line, font=font(34), fill='white')
d.text((72, 560), 'interviewhub.eknathalabs.com', font=font(30), fill=(225, 245, 238)); im.save('icons/og-image.png', optimize=False)
print('icons written:', sorted(os.listdir('icons')))
