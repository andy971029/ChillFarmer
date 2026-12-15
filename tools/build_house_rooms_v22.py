import os
from collections import deque
from PIL import Image, ImageEnhance

ROOT = r'd:\Projects\ChillFarmer'
ASSETS = os.path.join(ROOT, 'assets')
BRAIN = r'C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf'
SRC = os.path.join(BRAIN, 'kominka_interior_cutaway_1797337188509.jpg')


def remove_magenta_flood(im):
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()

    def is_mag(r, g, b):
        return (r > 165 and b > 155 and g < 125 and (r - g) > 55 and (b - g) > 55)

    visited = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or visited[y][x]:
            continue
        r, g, b, a = px[x, y]
        if is_mag(r, g, b):
            visited[y][x] = True
            px[x, y] = (0, 0, 0, 0)
            q.append((x + 1, y)); q.append((x - 1, y))
            q.append((x, y + 1)); q.append((x, y - 1))

    for _ in range(2):
        to_clear = []
        to_fix = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                adj = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        adj = True; break
                if not adj:
                    continue
                if r > 120 and b > 110 and g < min(r, b) - 26:
                    to_clear.append((x, y))
                elif (r - g) > 16 and (b - g) > 16:
                    lum = int((r + g + b) / 3)
                    to_fix.append((x, y, (max(34, lum - 14), max(24, lum - 18), max(20, lum - 22), a)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_fix:
            px[x, y] = col
    return im


def quench_fire(im):
    out = im.copy()
    w, h = out.size
    px = out.load()
    zones = [
        (int(w * 0.335), int(h * 0.590), int(w * 0.415), int(h * 0.675)),
        (int(w * 0.638), int(h * 0.415), int(w * 0.688), int(h * 0.482)),
    ]
    for (x0, y0, x1, y1) in zones:
        for y in range(y0, y1):
            for x in range(x0, x1):
                r, g, b, a = px[x, y]
                if a == 0: continue
                if r > 155 and (r - b) > 65 and g > 60:
                    lum = int(r * 0.24 + g * 0.20 + b * 0.14)
                    px[x, y] = (max(52, min(92, lum)), max(48, min(86, lum - 4)), max(46, min(82, lum - 6)), 255)
    return out


def make_lv1_weathered(base_im):
    # Aged dusty old Kominka look: slightly cooler/desaturated & gently aged wood/tatami
    rgb = base_im.convert('RGB')
    a = base_im.getchannel('A')
    rgb = ImageEnhance.Color(rgb).enhance(0.68)
    rgb = ImageEnhance.Brightness(rgb).enhance(0.86)
    rgb = ImageEnhance.Contrast(rgb).enhance(0.95)
    out = rgb.convert('RGBA')
    out.putalpha(a)
    return out


def make_lv3_deluxe(base_im):
    # Renovated Lv.3 Artisan Ryokan Kominka: luminous warm honey-hinoki wood, fresh green tatami,
    # crimson & gold silk futon quilt, warm golden sunlight richness!
    out = base_im.copy()
    w, h = out.size
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            u, v = x / w, y / h
            # 1. Transform upper-left indigo futon (u: 0.14..0.285, v: 0.39..0.545) into plush crimson-gold silk futon!
            if 0.15 < u < 0.285 and 0.39 < v < 0.545 and b > r + 15 and b > g + 5:
                nr = min(255, int(b * 1.18 + 26))
                ng = min(255, int(g * 0.56 + 12))
                nb = min(255, int(r * 0.72 + 16))
                px[x, y] = (nr, ng, nb, a)
                continue
            # 2. Freshen tatami mats (left room olive/yellow-green area) into vibrant fresh igusa green
            if 0.08 < u < 0.56 and 0.43 < v < 0.78 and g > b + 18 and r > 125 and g > 125:
                nr = min(255, int(r * 0.96 + 6))
                ng = min(255, int(g * 1.07 + 8))
                nb = min(255, int(b * 0.94))
                px[x, y] = (nr, ng, nb, a)
                continue
            # 3. Enrich warm hinoki wood & plaster glow subtly across the whole room
            nr = min(255, int(r * 1.05 + 4))
            ng = min(255, int(g * 1.03 + 2))
            nb = min(255, int(b * 0.96))
            px[x, y] = (nr, ng, nb, a)
    return out


def main():
    raw = Image.open(SRC)
    clean = remove_magenta_flood(raw)
    cropped = clean.crop(clean.getbbox())
    # Spacious dedicated indoor map size: 576 x 342 (18 x 10.7 tiles at 32px/tile!)
    tw = 576
    th = round(cropped.height * (tw / cropped.width))
    lv2 = cropped.resize((tw, th), Image.LANCZOS)
    lpx = lv2.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = lpx[x, y]
            if a < 110:
                lpx[x, y] = (0, 0, 0, 0)
            elif a < 255:
                lpx[x, y] = (r, g, b, 255)

    lv2_cold = quench_fire(lv2)
    lv1 = make_lv1_weathered(lv2)
    lv1_cold = quench_fire(lv1)
    lv3 = make_lv3_deluxe(lv2)

    for name, img in [
        ('house_room_lv1_cold.png', lv1_cold),
        ('house_room_lv1.png', lv1),
        ('house_room_lv2_cold.png', lv2_cold),
        ('house_room_lv2.png', lv2),
        ('house_room_lv3.png', lv3),
    ]:
        p = os.path.join(ASSETS, name)
        img.save(p)
        print(f'Saved {name}: {img.size}')


if __name__ == '__main__':
    main()
