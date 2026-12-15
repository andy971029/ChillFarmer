import os
from collections import deque
from PIL import Image

BRAIN = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"

WF_SRC = os.path.join(BRAIN, "mountain_waterfall_sprite_1797335358839.jpg")
RW_SRC = os.path.join(BRAIN, "mountain_river_water_tile_v2_1797335373131.jpg")


def is_magenta(r, g, b):
    return r > 155 and b > 145 and g < 115 and (r - g) > 60 and (b - g) > 50


def process_waterfall():
    im = Image.open(WF_SRC).convert("RGBA")
    w, h = im.size
    px = im.load()
    vis = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_magenta(r, g, b):
                vis[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not vis[idx]:
                r, g, b, a = px[x, y]
                if is_magenta(r, g, b):
                    vis[idx] = 1
                    q.append((x, y))
    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not vis[idx]:
                    r, g, b, a = px[nx, ny]
                    if is_magenta(r, g, b):
                        vis[idx] = 1
                        q.append((nx, ny))
    # 2-pass defringe
    for _ in range(2):
        to_clear = []
        to_dark = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    if r > 130 and b > 125 and (r - g) > 42 and (b - g) > 35:
                        to_clear.append((x, y))
                    elif r > 110 and b > 110 and (r - g) > 22 and (b - g) > 18:
                        to_dark.append((x, y))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y in to_dark:
            r, g, b, a = px[x, y]
            px[x, y] = (min(r, 72), min(g, 58), min(b, 48), a)

    bbox = im.getbbox()
    cropped = im.crop(bbox)
    tw = 152
    th = round(cropped.height * (tw / cropped.width))
    out = cropped.resize((tw, th), Image.Resampling.LANCZOS)
    opx = out.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = opx[x, y]
            if a < 70:
                opx[x, y] = (0, 0, 0, 0)
            elif a < 200:
                opx[x, y] = (r, g, b, 255)
    out.save(os.path.join(OUT_DIR, "prop_waterfall.png"))
    print("Saved prop_waterfall.png:", out.size)


def process_river_tile():
    im = Image.open(RW_SRC).convert("RGB").resize((128, 128), Image.Resampling.LANCZOS)
    # Cross-fade 10px border seamlessly so horizontal scrolling & vertical tiling have ZERO seam!
    w, h = im.size
    src = im.load()
    out = im.copy()
    dst = out.load()
    blend = 10
    for y in range(h):
        for x in range(blend):
            t = x / blend
            r1, g1, b1 = src[x, y]
            r2, g2, b2 = src[w - blend + x, y]
            # Blend left edge with right edge smoothly
            r = round(r1 * (0.5 + 0.5 * t) + r2 * (0.5 - 0.5 * t))
            g = round(g1 * (0.5 + 0.5 * t) + g2 * (0.5 - 0.5 * t))
            b = round(b1 * (0.5 + 0.5 * t) + b2 * (0.5 - 0.5 * t))
            dst[x, y] = (r, g, b)
            rx = w - blend + x
            r = round(r2 * (1 - 0.5 * t) + r1 * (0.5 * t))
            g = round(g2 * (1 - 0.5 * t) + g1 * (0.5 * t))
            b = round(b2 * (1 - 0.5 * t) + b1 * (0.5 * t))
            dst[rx, y] = (r, g, b)
    mid = out.copy()
    msrc = mid.load()
    for x in range(w):
        for y in range(blend):
            t = y / blend
            r1, g1, b1 = msrc[x, y]
            r2, g2, b2 = msrc[x, h - blend + y]
            dst[x, y] = (
                round(r1 * (0.5 + 0.5 * t) + r2 * (0.5 - 0.5 * t)),
                round(g1 * (0.5 + 0.5 * t) + g2 * (0.5 - 0.5 * t)),
                round(b1 * (0.5 + 0.5 * t) + b2 * (0.5 - 0.5 * t)),
            )
            ry = h - blend + y
            dst[x, ry] = (
                round(r2 * (1 - 0.5 * t) + r1 * (0.5 * t)),
                round(g2 * (1 - 0.5 * t) + g1 * (0.5 * t)),
                round(b2 * (1 - 0.5 * t) + b1 * (0.5 * t)),
            )
    out.save(os.path.join(OUT_DIR, "tile_river_water.png"))
    print("Saved tile_river_water.png:", out.size)


process_waterfall()
process_river_tile()
