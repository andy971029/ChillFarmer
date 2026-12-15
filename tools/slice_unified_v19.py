import os
from collections import deque
from PIL import Image, ImageOps

BRAIN = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"

SHEET_PROPS = os.path.join(BRAIN, "japanese_seasonal_props_and_insects_sheet_1797331432125.jpg")
SHEET_TOOLS = os.path.join(BRAIN, "japanese_rural_rpg_spritesheet_4x4_1797331445997.jpg")
SHEET_HUD   = os.path.join(BRAIN, "japanese_rural_rpg_icons_sheet_1797331393140.jpg")
SHEET_UI    = os.path.join(BRAIN, "chillfarmer_ui_icons_sheet_1797331391774.jpg")


def is_magenta(r, g, b, strict=False):
    if strict:
        return r > 205 and b > 205 and g < 70 and (r - g) > 140 and (b - g) > 140
    # Soft magenta / JPEG fringe threshold (safe for pink sakura & purple sweet potato)
    return (r > 160 and b > 150 and g < 110 and (r - g) > 65 and (b - g) > 55)


def remove_magenta(img):
    im = img.convert("RGBA")
    w, h = im.size
    px = im.load()

    # 1. Flood-fill from all border pixels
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

    # 2. Also flood-fill any enclosed pure-magenta holes (e.g. coin center, bench legs, net ring, koinobori gaps!)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            idx = y * w + x
            if not vis[idx]:
                r, g, b, a = px[x, y]
                if a > 0 and is_magenta(r, g, b, strict=True):
                    vis[idx] = 1
                    hq = deque([(x, y)])
                    while hq:
                        cx, cy = hq.popleft()
                        px[cx, cy] = (0, 0, 0, 0)
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < w and 0 <= ny < h:
                                nidx = ny * w + nx
                                if not vis[nidx]:
                                    nr, ng, nb, na = px[nx, ny]
                                    if na > 0 and is_magenta(nr, ng, nb):
                                        vis[nidx] = 1
                                        hq.append((nx, ny))

    # 3. Two-pass edge defringe against pink/purple JPEG halo pixels bordering transparent background
    for _ in range(2):
        to_clear = []
        to_despill = []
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
                # If clearly pinkish-magenta edge halo
                if (r > 130 and b > 125 and (r - g) > 45 and (b - g) > 38):
                    to_clear.append((x, y))
                elif (r > 110 and b > 110 and (r - g) > 26 and (b - g) > 22):
                    to_despill.append((x, y))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y in to_despill:
            r, g, b, a = px[x, y]
            # Nudge magenta halo edge toward warm dark-brown outline
            px[x, y] = (min(r, 78), min(g, 56), min(b, 44), a)

    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im


def save_icon_square(sprite, path, size=48):
    w, h = sprite.size
    inner = size - 4
    scale = min(inner / max(1, w), inner / max(1, h))
    nw = max(1, round(w * scale))
    nh = max(1, round(h * scale))
    resized = sprite.resize((nw, nh), Image.Resampling.LANCZOS)
    # Harden semi-transparent fringe alpha for crisp pixel-art edges
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    px = out.load()
    for y in range(size):
        for x in range(size):
            r, g, b, a = px[x, y]
            if a < 70:
                px[x, y] = (0, 0, 0, 0)
            elif a < 210:
                px[x, y] = (r, g, b, 255)
    out.save(path)


def save_prop(sprite, path, target_w=None, target_h=None):
    w, h = sprite.size
    if target_h is not None:
        nh = target_h
        nw = max(1, round(w * (nh / h)))
    elif target_w is not None:
        nw = target_w
        nh = max(1, round(h * (nw / w)))
    else:
        nw, nh = w, h
    out = sprite.resize((nw, nh), Image.Resampling.LANCZOS)
    px = out.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = px[x, y]
            if a < 70:
                px[x, y] = (0, 0, 0, 0)
            elif a < 200:
                px[x, y] = (r, g, b, 255)
    out.save(path)
    return out


def slice_grid(sheet_path, cols, rows):
    im = Image.open(sheet_path).convert("RGBA")
    W, H = im.size
    cw, ch = W / cols, H / rows
    cells = {}
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            cells[(r, c)] = remove_magenta(im.crop(box))
    return cells


saved = []

# 1. Seasonal Props & Bugs (4x3)
c1 = slice_grid(SHEET_PROPS, 4, 3)
prop_specs = [
    ((0, 0), "prop_hanami_blanket.png", 68, None),
    ((0, 1), "prop_bonfire.png", 54, None),
    ((0, 2), "prop_koinobori.png", None, 112),
    ((0, 3), "prop_tanabata.png", None, 96),
    ((1, 0), "prop_kadomatsu.png", None, 48),
    ((1, 1), "prop_tsukimi_stand.png", 42, None),
    ((1, 2), "prop_hina_dolls.png", 44, None),
    ((1, 3), "prop_teruteru.png", None, 32),
    ((2, 0), "bug_butterfly.png", 32, None),
    ((2, 1), "bug_cicada.png", 28, None),
    ((2, 2), "bug_kabuto.png", 30, None),
    ((2, 3), "bug_dragonfly.png", 34, None),
]
for rc, fn, tw, th in prop_specs:
    out = save_prop(c1[rc], os.path.join(OUT_DIR, fn), target_w=tw, target_h=th)
    saved.append((fn, out))

# 2. Rain Player + Tools & Weather Icons (4x4)
c2 = slice_grid(SHEET_TOOLS, 4, 4)
rain_p = save_prop(c2[(0, 0)], os.path.join(OUT_DIR, "char_player_rain.png"), target_h=56)
rain_flip = ImageOps.mirror(rain_p)
rain_flip.save(os.path.join(OUT_DIR, "char_player_rain_flip.png"))
saved.append(("char_player_rain.png", rain_p))

tools_icons = [
    ((0, 1), "ico_hand.png"), ((0, 2), "ico_sickle.png"), ((0, 3), "ico_broom.png"),
    ((1, 0), "ico_hammer.png"), ((1, 1), "ico_axe.png"), ((1, 2), "ico_hoe.png"), ((1, 3), "ico_watering_can.png"),
    ((2, 0), "ico_fishing_rod.png"), ((2, 1), "ico_bug_net.png"), ((2, 2), "ico_camera.png"), ((2, 3), "ico_cook.png"),
    ((3, 0), "ico_sakura.png"), ((3, 1), "ico_sun.png"), ((3, 2), "ico_rain.png"), ((3, 3), "ico_snow.png"),
]
for rc, fn in tools_icons:
    p = os.path.join(OUT_DIR, fn)
    save_icon_square(c2[rc], p, 48)
    saved.append((fn, Image.open(p)))

# 3. HUD, Pets & Crops Icons (4x4)
c3 = slice_grid(SHEET_HUD, 4, 4)
hud_icons = [
    ((0, 0), "ico_heart.png"), ((0, 1), "ico_water.png"), ((0, 2), "ico_coin.png"), ((0, 3), "ico_shrine.png"),
    ((1, 0), "ico_dog.png"), ((1, 1), "ico_cat.png"), ((1, 2), "ico_seed.png"), ((1, 3), "ico_rice.png"),
    ((2, 0), "ico_strawberry.png"), ((2, 1), "ico_daikon.png"), ((2, 2), "ico_onigiri.png"), ((2, 3), "ico_soup.png"),
    ((3, 0), "ico_fish.png"), ((3, 1), "ico_koi.png"), ((3, 2), "ico_bag.png"), ((3, 3), "ico_map.png"),
]
for rc, fn in hud_icons:
    p = os.path.join(OUT_DIR, fn)
    save_icon_square(c3[rc], p, 48)
    saved.append((fn, Image.open(p)))

# 4. UI & Forageables Icons (4x4)
c4 = slice_grid(SHEET_UI, 4, 4)
ui_icons = [
    ((0, 0), "ico_calendar.png"), ((0, 1), "ico_book.png"), ((0, 2), "ico_shop.png"), ((0, 3), "ico_talk.png"),
    ((1, 0), "ico_bell.png"), ((1, 1), "ico_sleep.png"), ((1, 2), "ico_sit.png"), ((1, 3), "ico_wood.png"),
    ((2, 0), "ico_stone.png"), ((2, 1), "ico_bamboo.png"), ((2, 2), "ico_persimmon.png"), ((2, 3), "ico_mushroom.png"),
    ((3, 0), "ico_tea_cup.png"), ((3, 1), "ico_dango.png"), ((3, 2), "ico_sweetpotato.png"), ((3, 3), "ico_watermelon.png"),
]
for rc, fn in ui_icons:
    p = os.path.join(OUT_DIR, fn)
    save_icon_square(c4[rc], p, 48)
    saved.append((fn, Image.open(p)))

# Build a contact sheet on warm grass-green & dark checkerboard so we can verify ZERO magenta edges!
cols = 10
rows = (len(saved) + cols - 1) // cols
cell = 78
sheet = Image.new("RGBA", (cols * cell, rows * cell), (72, 108, 64, 255))
for idx, (fn, im) in enumerate(saved):
    r, c = divmod(idx, cols)
    x0, y0 = c * cell, r * cell
    # Fit inside 68x68
    w, h = im.size
    sc = min(68 / max(1, w), 68 / max(1, h), 1.0)
    disp = im.resize((max(1, round(w * sc)), max(1, round(h * sc))), Image.Resampling.NEAREST)
    sheet.paste(disp, (x0 + (cell - disp.width) // 2, y0 + (cell - disp.height) // 2), disp)

cs_path = os.path.join(BRAIN, "scratch", "contact_sheet_v19.png")
os.makedirs(os.path.dirname(cs_path), exist_ok=True)
sheet.save(cs_path)
print(f"Saved {len(saved)} assets (+ flipped rain player). Contact sheet: {cs_path}")
