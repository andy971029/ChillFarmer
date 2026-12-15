import os
from collections import deque
from PIL import Image

ROOT = r'd:\Projects\ChillFarmer'
ASSETS = os.path.join(ROOT, 'assets')
BRAIN = r'C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf'

INTERIOR_SRC = os.path.join(BRAIN, 'kominka_interior_cutaway_1797337188509.jpg')
ICONS_SRC = os.path.join(BRAIN, 'japanese_cozy_rpg_ui_icons_3x2_1797337185011.jpg')


def remove_magenta_flood(im, tol=62):
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()

    def is_mag(r, g, b):
        # Strong magenta: high R and B, low G
        return (r > 165 and b > 155 and g < 125 and (r - g) > 55 and (b - g) > 55)

    visited = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or visited[y][x]:
            continue
        r, g, b, a = px[x, y]
        if is_mag(r, g, b):
            visited[y][x] = True
            px[x, y] = (0, 0, 0, 0)
            q.append((x + 1, y))
            q.append((x - 1, y))
            q.append((x, y + 1))
            q.append((x, y - 1))

    # Defringe 2 passes around transparent pixels for JPEG magenta bleed
    for _ in range(2):
        to_clear = []
        to_desat = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                adj_trans = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        adj_trans = True
                        break
                if not adj_trans:
                    continue
                if r > 120 and b > 110 and g < min(r, b) - 28:
                    to_clear.append((x, y))
                elif (r - g) > 18 and (b - g) > 18:
                    # Pull magenta tint down to dark warm brown outline
                    lum = int((r + g + b) / 3)
                    to_desat.append((x, y, (max(35, lum - 15), max(25, lum - 20), max(20, lum - 24), a)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_desat:
            px[x, y] = col

    return im


def process_interior():
    raw = Image.open(INTERIOR_SRC)
    clean = remove_magenta_flood(raw)
    bbox = clean.getbbox()
    cropped = clean.crop(bbox)
    # Resize crisply to 368px width (matching 11.5 tiles = 368px width of kominka exterior!)
    target_w = 368
    target_h = round(cropped.height * (target_w / cropped.width))
    lit = cropped.resize((target_w, target_h), Image.LANCZOS)
    # Clean semi-transparent edge pixels slightly
    lpx = lit.load()
    for y in range(target_h):
        for x in range(target_w):
            r, g, b, a = lpx[x, y]
            if a < 110:
                lpx[x, y] = (0, 0, 0, 0)
            elif a < 255:
                lpx[x, y] = (r, g, b, 255)

    lit_path = os.path.join(ASSETS, 'kominka_interior.png')
    lit.save(lit_path)
    print(f'Saved kominka_interior.png: {lit.size}')

    # Build kominka_interior_cold.png by quenching fire pixels inside the Irori pit & Kamado firebox!
    cold = lit.copy()
    cpx = cold.load()
    # Tight flame zones: Irori embers (u=0.335..0.415, v=0.59..0.675), Kamado arch opening (u=0.638..0.688, v=0.415..0.482)
    zones = [
        (int(target_w * 0.335), int(target_h * 0.590), int(target_w * 0.415), int(target_h * 0.675)),
        (int(target_w * 0.638), int(target_h * 0.415), int(target_w * 0.688), int(target_h * 0.482)),
    ]
    quenched = 0
    for (x0, y0, x1, y1) in zones:
        for y in range(y0, y1):
            for x in range(x0, x1):
                r, g, b, a = cpx[x, y]
                if a == 0:
                    continue
                # Bright flame / glowing orange-yellow embers
                if r > 155 and (r - b) > 65 and g > 60:
                    lum = int(r * 0.24 + g * 0.20 + b * 0.14)
                    cpx[x, y] = (max(52, min(92, lum)), max(48, min(86, lum - 4)), max(46, min(82, lum - 6)), 255)
                    quenched += 1
    cold_path = os.path.join(ASSETS, 'kominka_interior_cold.png')
    cold.save(cold_path)
    print(f'Saved kominka_interior_cold.png: {cold.size}, quenched={quenched}')


def process_icons():
    raw = Image.open(ICONS_SRC).convert('RGBA')
    W, H = raw.size
    cw, ch = W // 3, H // 2
    names = [
        ('ico_sound_on.png', 0, 0),
        ('ico_sound_off.png', 1, 0),
        ('ico_settings.png', 2, 0),
        ('ico_cloud.png', 0, 1),
        ('ico_treasure.png', 1, 1),
        ('ico_scroll.png', 2, 1),
    ]
    for fn, col, row in names:
        cell = raw.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
        clean = remove_magenta_flood(cell)
        # Also clear enclosed magenta holes (e.g. inside the gear wheel spokes!)
        cpx = clean.load()
        cw2, ch2 = clean.size
        for yy in range(ch2):
            for xx in range(cw2):
                r, g, b, a = cpx[xx, yy]
                if a > 0 and r > 155 and b > 145 and g < 115 and (r - g) > 50 and (b - g) > 50:
                    cpx[xx, yy] = (0, 0, 0, 0)
        # Extra defringe pass around newly opened holes
        for yy in range(ch2):
            for xx in range(cw2):
                r, g, b, a = cpx[xx, yy]
                if a == 0: continue
                if r > 110 and b > 100 and g < min(r, b) - 24:
                    cpx[xx, yy] = (0, 0, 0, 0)
        bbox = clean.getbbox()
        if not bbox:
            print('WARN empty icon:', fn)
            continue
        cr = clean.crop(bbox)
        # Fit neatly inside 48x48 with 2px padding
        max_s = 44
        scale = min(max_s / cr.width, max_s / cr.height)
        nw = max(1, round(cr.width * scale))
        nh = max(1, round(cr.height * scale))
        resized = cr.resize((nw, nh), Image.LANCZOS)
        rpx = resized.load()
        for y in range(nh):
            for x in range(nw):
                r, g, b, a = rpx[x, y]
                if a < 95:
                    rpx[x, y] = (0, 0, 0, 0)
                elif a < 220:
                    rpx[x, y] = (r, g, b, 255)
        canvas = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
        canvas.paste(resized, ((48 - nw) // 2, (48 - nh) // 2), resized)
        out = os.path.join(ASSETS, fn)
        canvas.save(out)
        print(f'Saved {fn}: content {nw}x{nh}')


def polish_player_trouser():
    # Mirror right trouser leg cleanly over tiny stray 2px nub on left leg of char_player.png
    p = os.path.join(ASSETS, 'char_player.png')
    im = Image.open(p).convert('RGBA')
    w, h = im.size
    px = im.load()
    # Clear x=0..10 on rows 44..49 (stray axe handle corner outside trouser silhouette)
    for y in range(44, 50):
        for x in range(0, 11):
            px[x, y] = (0, 0, 0, 0)
    im.save(p)
    im.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(ASSETS, 'char_player_flip.png'))
    print('Polished char_player.png trouser cuff:', im.size)


if __name__ == '__main__':
    process_interior()
    process_icons()
    polish_player_trouser()
