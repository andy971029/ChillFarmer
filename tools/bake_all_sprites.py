import os
import math
from PIL import Image, ImageDraw

OUT_DIR = r"d:\Projects\ChillFarmer\assets"
ARTIFACT_DIR = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
os.makedirs(OUT_DIR, exist_ok=True)

# Shared warm 16-bit JRLA outline & shading palette matching kominka_repaired.png & stone_well.png
OUTLINE = (46, 32, 24, 255)       # Soft warm dark brown outline (never pure black)
SHADOW_COL = (24, 28, 20, 68)


def new_img(w, h):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def add_outline(img, outline_col=OUTLINE):
    """Adds a clean 1px 4-neighbor warm dark-brown pixel-art outline around opaque silhouette."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 180:
                    dst[x, y] = outline_col
                    break
    return out


def shade_ellipse(draw, bbox, base, hi, sh, outline=None):
    x0, y0, x1, y1 = bbox
    draw.ellipse([x0, y0, x1, y1], fill=sh)
    draw.ellipse([x0, y0, x1 - 1, y1 - 2], fill=base)
    draw.ellipse([x0 + 2, y0 + 1, x0 + max(3, (x1 - x0) * 0.62), y0 + max(3, (y1 - y0) * 0.5)], fill=hi)
    if outline:
        draw.ellipse([x0, y0, x1, y1], outline=outline)


def shade_rect(draw, bbox, base, hi, sh):
    x0, y0, x1, y1 = bbox
    draw.rectangle([x0, y0, x1, y1], fill=base)
    draw.rectangle([x0, y0, x1, y0 + 1], fill=hi)
    draw.rectangle([x0, y1 - 1, x1, y1], fill=sh)
    draw.rectangle([x1 - 1, y0, x1, y1], fill=sh)


# ---------------------------------------------------------------------------
# 1. HIGH-CRAFT 16-BIT CHARACTER SPRITES (36x48 pixel canvas -> crisp detail!)
# ---------------------------------------------------------------------------
def bake_character(role, direction="down", step=0, raining=False):
    img = new_img(36, 48)
    d = ImageDraw.Draw(img)
    cx = 18
    bob = -1 if step in (1, 3) else 0
    l_leg = -2 if step == 1 else (2 if step == 3 else 0)
    r_leg = -l_leg

    # Palettes per character (5-tone warm shaded ramps matching portrait_old_lady.png!)
    palettes = {
        "player": {
            "coat": (62, 92, 125, 255), "coat_hi": (89, 126, 163, 255), "coat_sh": (41, 62, 87, 255),
            "obi": (166, 68, 52, 255), "pants": (54, 62, 74, 255),
            "hair": (58, 42, 33, 255), "hair_hi": (94, 69, 54, 255),
            "skin": (244, 206, 168, 255), "skin_hi": (253, 224, 194, 255), "skin_sh": (214, 168, 128, 255),
        },
        "village_head": {
            "coat": (58, 89, 69, 255), "coat_hi": (84, 122, 96, 255), "coat_sh": (38, 61, 47, 255),
            "obi": (112, 84, 54, 255), "pants": (56, 52, 46, 255),
            "hair": (152, 158, 163, 255), "hair_hi": (201, 206, 212, 255),
            "skin": (240, 198, 158, 255), "skin_hi": (250, 218, 186, 255), "skin_sh": (209, 161, 120, 255),
        },
        "old_lady": {
            "coat": (116, 74, 114, 255), "coat_hi": (148, 102, 145, 255), "coat_sh": (82, 50, 82, 255),
            "obi": (244, 238, 224, 255), "pants": (86, 58, 84, 255),
            "hair": (196, 200, 204, 255), "hair_hi": (232, 235, 238, 255),
            "skin": (245, 206, 170, 255), "skin_hi": (254, 226, 198, 255), "skin_sh": (214, 168, 130, 255),
        },
        "peddler": {
            "coat": (52, 82, 118, 255), "coat_hi": (76, 112, 153, 255), "coat_sh": (35, 56, 84, 255),
            "obi": (189, 138, 76, 255), "pants": (62, 56, 48, 255),
            "hair": (54, 41, 34, 255), "hair_hi": (89, 68, 56, 255),
            "skin": (232, 184, 140, 255), "skin_hi": (245, 205, 166, 255), "skin_sh": (196, 148, 106, 255),
        },
    }
    p = palettes[role]
    if role == "player" and raining:
        p = dict(p)
        p["coat"] = (196, 166, 98, 255)
        p["coat_hi"] = (224, 196, 126, 255)
        p["coat_sh"] = (148, 120, 62, 255)
        p["obi"] = (133, 98, 48, 255)

    # Peddler woven bamboo backpack behind torso
    if role == "peddler":
        d.rounded_rectangle([cx - 10, 20 + bob, cx + 10, 35 + bob], radius=3, fill=(176, 134, 78, 255))
        for ry in range(22, 34, 3):
            d.line([cx - 9, ry + bob, cx + 9, ry + bob], fill=(135, 97, 50, 255))

    # Feet / Tabi socks + Waraji straw sandals
    foot_y = 41
    d.rounded_rectangle([cx - 6, foot_y + l_leg, cx - 1, foot_y + 4 + l_leg], radius=1, fill=(242, 236, 224, 255))
    d.rectangle([cx - 6, foot_y + 3 + l_leg, cx - 1, foot_y + 5 + l_leg], fill=(184, 146, 88, 255))
    d.rounded_rectangle([cx + 1, foot_y + r_leg, cx + 6, foot_y + 4 + r_leg], radius=1, fill=(242, 236, 224, 255))
    d.rectangle([cx + 1, foot_y + 3 + r_leg, cx + 6, foot_y + 5 + r_leg], fill=(184, 146, 88, 255))

    # Hakama / Pants
    d.polygon([(cx - 7, 34 + bob), (cx + 7, 34 + bob), (cx + 8, 42 + bob), (cx - 8, 42 + bob)], fill=p["pants"])
    d.line([cx, 36 + bob, cx, 42 + bob], fill=OUTLINE)

    # Samue / Kimono Torso with curved shoulders, sleeves & folds
    if direction in ("left", "right"):
        flip = -1 if direction == "left" else 1
        d.rounded_rectangle([cx - 7, 23 + bob, cx + 7, 36 + bob], radius=3, fill=p["coat"])
        d.rectangle([cx - 6, 24 + bob, cx - 2, 34 + bob], fill=p["coat_hi"] if flip > 0 else p["coat_sh"])
        d.rectangle([cx + 2, 24 + bob, cx + 6, 34 + bob], fill=p["coat_sh"] if flip > 0 else p["coat_hi"])
        # Side swinging sleeve & hand
        arm_x = cx + (flip * 2) + (l_leg // 2)
        d.rounded_rectangle([arm_x - 3, 25 + bob, arm_x + 3, 33 + bob], radius=2, fill=p["coat_hi"])
        d.ellipse([arm_x - 2, 32 + bob, arm_x + 2, 35 + bob], fill=p["skin"])
    else:
        # Wide traditional kimono sleeves + V-collar
        d.rounded_rectangle([cx - 10, 24 + bob, cx + 10, 34 + bob], radius=3, fill=p["coat_sh"])
        d.rounded_rectangle([cx - 9, 23 + bob, cx + 9, 35 + bob], radius=3, fill=p["coat"])
        d.rectangle([cx - 8, 24 + bob, cx - 3, 32 + bob], fill=p["coat_hi"])
        # Hands at sleeve ends
        d.ellipse([cx - 11, 31 + bob, cx - 7, 35 + bob], fill=p["skin"])
        d.ellipse([cx + 7, 31 + bob, cx + 11, 35 + bob], fill=p["skin"])
        # White kimono inner collar
        if direction == "down":
            d.polygon([(cx - 4, 23 + bob), (cx + 4, 23 + bob), (cx, 29 + bob)], fill=(246, 240, 228, 255))
            d.line([(cx - 4, 23 + bob), (cx, 29 + bob), (cx + 4, 23 + bob)], fill=p["coat_sh"])

    # Obi sash (or Old Lady white kappogi apron!)
    if role == "old_lady" and direction != "up":
        d.rounded_rectangle([cx - 6, 27 + bob, cx + 6, 38 + bob], radius=1, fill=(246, 242, 232, 255))
        d.line([cx - 4, 23 + bob, cx - 4, 28 + bob], fill=(246, 242, 232, 255), width=2)
        d.line([cx + 4, 23 + bob, cx + 4, 28 + bob], fill=(246, 242, 232, 255), width=2)
        d.line([cx - 5, 37 + bob, cx + 5, 37 + bob], fill=(214, 206, 190, 255))
    else:
        d.rectangle([cx - 8, 31 + bob, cx + 8, 34 + bob], fill=p["obi"])
        d.rectangle([cx - 7, 31 + bob, cx + 7, 32 + bob], fill=tuple(min(255, c + 24) for c in p["obi"][:3]) + (255,))
        if role == "peddler":
            d.line([cx - 5, 23 + bob, cx - 5, 33 + bob], fill=(204, 166, 108, 255), width=2)
            d.line([cx + 5, 23 + bob, cx + 5, 33 + bob], fill=(204, 166, 108, 255), width=2)

    # Rain cape straw texture lines
    if role == "player" and raining:
        for rx in range(cx - 8, cx + 9, 3):
            d.line([rx, 25 + bob, rx, 35 + bob], fill=(145, 114, 58, 255))

    # Neck & Rounded Head
    d.rectangle([cx - 2, 21 + bob, cx + 2, 24 + bob], fill=p["skin_sh"])
    shade_ellipse(d, [cx - 8, 9 + bob, cx + 8, 23 + bob], p["skin"], p["skin_hi"], p["skin_sh"])

    # Layered Hair & Facial Features
    if direction == "up":
        shade_ellipse(d, [cx - 9, 8 + bob, cx + 9, 21 + bob], p["hair"], p["hair_hi"], p["hair"])
    else:
        # Top hair & sideburns
        d.pieslice([cx - 9, 7 + bob, cx + 9, 21 + bob], 185, 355, fill=p["hair"])
        d.arc([cx - 7, 9 + bob, cx + 7, 17 + bob], 200, 330, fill=p["hair_hi"])
        if direction == "down":
            # Side bangs
            d.rectangle([cx - 8, 12 + bob, cx - 6, 17 + bob], fill=p["hair"])
            d.rectangle([cx + 6, 12 + bob, cx + 8, 17 + bob], fill=p["hair"])
            # Warm expressive eyes + subtle highlight + rosy cheeks
            for ex in (cx - 4, cx + 2):
                d.rectangle([ex, 15 + bob, ex + 2, 18 + bob], fill=(42, 29, 22, 255))
                d.point((ex, 15 + bob), fill=(255, 250, 242, 255))
            d.rectangle([cx - 6, 18 + bob, cx - 4, 19 + bob], fill=(235, 148, 134, 180))
            d.rectangle([cx + 4, 18 + bob, cx + 6, 19 + bob], fill=(235, 148, 134, 180))
            if role == "village_head":
                d.rectangle([cx - 3, 19 + bob, cx + 3, 20 + bob], fill=(224, 227, 230, 255))
            else:
                d.line([cx - 1, 20 + bob, cx + 1, 20 + bob], fill=(168, 108, 84, 255))
        else:
            fx = cx + (3 if direction == "right" else -5)
            d.rectangle([fx, 15 + bob, fx + 2, 18 + bob], fill=(42, 29, 22, 255))
            d.point((fx, 15 + bob), fill=(255, 250, 242, 255))
            if role == "village_head":
                d.rectangle([fx - 1, 19 + bob, fx + 3, 20 + bob], fill=(224, 227, 230, 255))

    # Character-specific headwear
    if role == "old_lady":
        shade_ellipse(d, [cx - 4, 4 + bob, cx + 4, 10 + bob], p["hair"], p["hair_hi"], (156, 160, 166, 255))
    elif role == "peddler":
        d.rounded_rectangle([cx - 9, 10 + bob, cx + 9, 13 + bob], radius=1, fill=(246, 240, 228, 255))
        d.line([cx - 8, 11 + bob, cx + 8, 11 + bob], fill=(54, 86, 122, 255))
    elif role == "player":
        if raining:
            # Conical traditional Japanese woven bamboo rain hat (Sugegasa / 菅笠)
            d.polygon([(cx, 2 + bob), (cx - 15, 13 + bob), (cx + 15, 13 + bob)], fill=(214, 182, 106, 255))
            d.polygon([(cx, 2 + bob), (cx - 13, 12 + bob), (cx + 2, 12 + bob)], fill=(236, 208, 136, 255))
            d.line([cx - 14, 13 + bob, cx + 14, 13 + bob], fill=(150, 118, 58, 255))
        else:
            # Classic woven straw farmer hat with curved brim & red ribbon
            d.ellipse([cx - 13, 8 + bob, cx + 13, 14 + bob], fill=(186, 152, 82, 255))
            d.ellipse([cx - 12, 8 + bob, cx + 12, 13 + bob], fill=(228, 196, 118, 255))
            shade_ellipse(d, [cx - 8, 4 + bob, cx + 8, 12 + bob], (232, 202, 126, 255), (247, 226, 164, 255), (194, 158, 86, 255))
            d.rectangle([cx - 8, 9 + bob, cx + 8, 11 + bob], fill=(184, 58, 46, 255))

    return add_outline(img)


# ---------------------------------------------------------------------------
# 2. HIGH-CRAFT SHIBA INU ("小豆") & CALICO CAT ("小花")
# ---------------------------------------------------------------------------
def bake_shiba(adopted=True, facing=1, wag=0):
    img = new_img(36, 30)
    d = ImageDraw.Draw(img)
    # Fluffy curled tail
    tx = 7 if facing >= 0 else 25
    shade_ellipse(d, [tx, 9 + wag, tx + 6, 16 + wag], (217, 138, 56, 255), (240, 174, 96, 255), (176, 102, 34, 255))
    # Legs
    for lx in (11, 15, 20, 23):
        d.rounded_rectangle([lx, 20, lx + 3, 27], radius=1, fill=(245, 228, 198, 255))
    # Fluffy shaded body
    shade_ellipse(d, [9, 13, 26, 24], (222, 140, 56, 255), (242, 172, 92, 255), (181, 104, 34, 255))
    d.ellipse([12, 18, 23, 23], fill=(250, 238, 214, 255))
    # Head
    hx = 19 if facing >= 0 else 6
    # Pointed Shiba ears
    d.polygon([(hx + 1, 9), (hx + 3, 3), (hx + 6, 8)], fill=(199, 116, 40, 255))
    d.polygon([(hx + 7, 8), (hx + 10, 3), (hx + 12, 9)], fill=(199, 116, 40, 255))
    d.polygon([(hx + 2, 8), (hx + 3, 5), (hx + 5, 8)], fill=(242, 192, 162, 255))
    d.polygon([(hx + 8, 8), (hx + 10, 5), (hx + 11, 8)], fill=(242, 192, 162, 255))
    shade_ellipse(d, [hx, 7, hx + 13, 19], (232, 150, 65, 255), (247, 182, 106, 255), (189, 112, 40, 255))
    # Cream muzzle & cheeks
    d.ellipse([hx + 1, 13, hx + 12, 19], fill=(252, 242, 222, 255))
    # Eyes & button nose
    d.rectangle([hx + 3, 11, hx + 4, 12], fill=(38, 27, 20, 255))
    d.rectangle([hx + 9, 11, hx + 10, 12], fill=(38, 27, 20, 255))
    d.rectangle([hx + 5, 14, hx + 7, 15], fill=(38, 27, 20, 255))
    if adopted:
        d.polygon([(hx + 2, 18), (hx + 11, 18), (hx + 6, 23)], fill=(196, 56, 44, 255))
    return add_outline(img)


def bake_calico_cat():
    img = new_img(32, 28)
    d = ImageDraw.Draw(img)
    # Curved raised tail
    d.arc([3, 7, 13, 21], 110, 280, fill=(54, 47, 43, 255), width=3)
    # Curled fluffy white body + calico orange & dark patches
    shade_ellipse(d, [8, 13, 24, 24], (252, 247, 237, 255), (255, 253, 248, 255), (222, 212, 194, 255))
    d.ellipse([10, 14, 16, 20], fill=(224, 128, 48, 255))
    d.ellipse([16, 16, 22, 22], fill=(56, 49, 45, 255))
    # Head & ears
    d.polygon([(17, 10), (19, 4), (22, 9)], fill=(224, 128, 48, 255))
    d.polygon([(23, 9), (26, 4), (28, 10)], fill=(56, 49, 45, 255))
    shade_ellipse(d, [16, 8, 28, 19], (252, 247, 237, 255), (255, 253, 248, 255), (224, 214, 198, 255))
    d.rectangle([19, 12, 20, 13], fill=(38, 28, 22, 255))
    d.rectangle([24, 12, 25, 13], fill=(38, 28, 22, 255))
    d.point((22, 14), fill=(224, 132, 128, 255))
    return add_outline(img)


# ---------------------------------------------------------------------------
# 3. ARCHED JAPANESE WOODEN BRIDGE, FISHING PIER & ORGANIC KOI POND!
# ---------------------------------------------------------------------------
def bake_bridge(repaired=True):
    # Spans 2.6 tiles wide x 6.2 tiles tall (84 x 198 px)
    w, h = 84, 198
    img = new_img(w, h)
    d = ImageDraw.Draw(img)

    # Underwater bridge pilings (dark wet timber)
    for py in (56, 132):
        for px0 in (10, w - 18):
            d.rectangle([px0, py, px0 + 8, py + 24], fill=(56, 36, 22, 255))
            d.rectangle([px0 + 1, py, px0 + 4, py + 22], fill=(82, 54, 34, 255))

    # Main cedar deck planks with natural wood grain & subtle arch shading
    for y in range(10, h - 10, 9):
        if not repaired and 76 <= y <= 118:
            # Jagged broken planks in the middle!
            if y == 76 or y == 112:
                d.polygon([(12, y), (42, y), (34, y + 7), (12, y + 7)], fill=(122, 82, 48, 255))
                d.polygon([(50, y), (w - 12, y), (w - 12, y + 7), (58, y + 7)], fill=(112, 74, 42, 255))
            continue
        arch_bright = int(16 * math.sin((y / h) * math.pi))
        base = (min(255, 148 + arch_bright), min(255, 102 + arch_bright), min(255, 62 + arch_bright // 2), 255)
        hi = (min(255, 184 + arch_bright), min(255, 136 + arch_bright), min(255, 86 + arch_bright // 2), 255)
        sh = (96, 62, 36, 255)
        d.rectangle([10, y, w - 11, y + 8], fill=base)
        d.rectangle([11, y, w - 12, y + 1], fill=hi)
        d.rectangle([10, y + 7, w - 11, y + 8], fill=sh)
        # Subtle plank woodgrain & iron nail rivets
        d.line([20, y + 4, 46, y + 4], fill=(124, 82, 48, 255))
        d.rectangle([14, y + 3, 15, y + 4], fill=(58, 42, 32, 255))
        d.rectangle([w - 16, y + 3, w - 15, y + 4], fill=(58, 42, 32, 255))

    # Left & Right cedar bridge railings with traditional Giboshi brass-capped posts!
    for rx in (4, w - 12):
        # Continuous handrail (broken in middle if !repaired)
        if repaired:
            shade_rect(d, [rx + 1, 8, rx + 7, h - 8], (138, 92, 54, 255), (178, 128, 82, 255), (86, 54, 30, 255))
        else:
            shade_rect(d, [rx + 1, 8, rx + 7, 74], (122, 82, 48, 255), (156, 110, 70, 255), (78, 48, 26, 255))
            shade_rect(d, [rx + 1, 124, rx + 7, h - 8], (122, 82, 48, 255), (156, 110, 70, 255), (78, 48, 26, 255))

        for py in (6, 56, 136, h - 16):
            shade_rect(d, [rx, py, rx + 8, py + 12], (116, 76, 44, 255), (162, 114, 72, 255), (68, 42, 24, 255))
            # Bronze Giboshi cap
            d.rectangle([rx + 1, py - 2, rx + 7, py + 1], fill=(198, 166, 94, 255))
            d.rectangle([rx + 2, py - 3, rx + 6, py - 2], fill=(232, 206, 138, 255))

    return add_outline(img)


def bake_fishing_pier():
    w, h = 76, 102
    img = new_img(w, h)
    d = ImageDraw.Draw(img)
    # Submerged timber pilings
    for px0 in (6, w - 14):
        d.rectangle([px0, h - 22, px0 + 8, h - 2], fill=(56, 36, 22, 255))
        d.rectangle([px0 + 1, h - 22, px0 + 4, h - 4], fill=(82, 54, 34, 255))
    for y in range(4, h - 16, 9):
        shade_rect(d, [6, y, w - 7, y + 7], (148, 102, 62, 255), (186, 138, 88, 255), (94, 60, 34, 255))
        d.rectangle([10, y + 3, 11, y + 4], fill=(54, 38, 28, 255))
        d.rectangle([w - 12, y + 3, w - 11, y + 4], fill=(54, 38, 28, 255))
    # Corner mooring posts with coiled rope
    for px0 in (3, w - 13):
        shade_rect(d, [px0, h - 28, px0 + 10, h - 14], (122, 82, 46, 255), (168, 120, 74, 255), (72, 44, 24, 255))
        d.rectangle([px0 - 1, h - 21, px0 + 11, h - 18], fill=(208, 182, 132, 255))
    return add_outline(img)


def bake_koi_pond(restored=True):
    # Organic kidney-shaped 172x134 Japanese garden pond (replaces blocky 5x4 tile grid!)
    w, h = 172, 134
    img = new_img(w, h)
    d = ImageDraw.Draw(img)

    # Outer earthen lip
    d.ellipse([10, 14, w - 10, h - 10], fill=(86, 74, 58, 255))
    d.ellipse([16, 20, w - 16, h - 14], fill=(64, 54, 42, 255))

    if restored:
        # Multi-depth shimmering crystal turquoise spring water
        d.ellipse([20, 22, w - 20, h - 18], fill=(38, 110, 135, 255))
        d.ellipse([26, 28, w - 26, h - 22], fill=(50, 134, 160, 255))
        d.ellipse([38, 36, w - 38, h - 30], fill=(66, 158, 184, 255))
        # Soft bright water ripples
        for rx, ry, rw in ((48, 48, 24), (96, 62, 28), (64, 86, 22), (104, 92, 18)):
            d.line([rx, ry, rx + rw, ry], fill=(176, 232, 246, 200), width=2)
        # Lush lily pads + blooming pink lotus!
        shade_ellipse(d, [42, 54, 68, 74], (64, 138, 66, 255), (92, 174, 88, 255), (42, 98, 46, 255))
        d.polygon([(55, 64), (68, 58), (68, 66)], fill=(50, 134, 160, 255))
        shade_ellipse(d, [49, 57, 60, 67], (244, 166, 192, 255), (255, 214, 228, 255), (206, 114, 146, 255))
        d.ellipse([53, 60, 56, 63], fill=(252, 224, 112, 255))
        shade_ellipse(d, [114, 76, 134, 92], (58, 130, 62, 255), (86, 164, 84, 255), (38, 92, 42, 255))
    else:
        # Naturalistic sunken dry mud hollow with pebbles & grass tufts
        d.ellipse([20, 22, w - 20, h - 18], fill=(116, 94, 68, 255))
        d.ellipse([28, 30, w - 28, h - 24], fill=(102, 82, 58, 255))
        for gx, gy in ((52, 58), (104, 72), (76, 86)):
            d.rectangle([gx, gy, gx + 10, gy + 4], fill=(82, 112, 58, 255))
            d.rectangle([gx + 2, gy - 3, gx + 7, gy + 2], fill=(106, 138, 72, 255))

    # Irregular mossy Japanese garden boulders (庭石) ringing the pond!
    stones = [
        (26, 22, 22, 15), (52, 14, 26, 16), (82, 12, 28, 16), (114, 15, 24, 16), (138, 26, 22, 16),
        (146, 52, 20, 20), (144, 78, 22, 18), (132, 102, 24, 16), (104, 112, 28, 16),
        (72, 114, 28, 16), (42, 108, 26, 16), (20, 94, 22, 18), (12, 68, 20, 20), (14, 44, 22, 18),
    ]
    for sx, sy, sw, sh in stones:
        shade_ellipse(d, [sx - sw // 2, sy - sh // 2, sx + sw // 2, sy + sh // 2],
                      (136, 132, 122, 255), (174, 170, 158, 255), (96, 92, 84, 255), outline=OUTLINE)
        if (sx + sy) % 3 == 0:
            d.ellipse([sx - 4, sy - sh // 2 + 1, sx + 5, sy - sh // 2 + 6], fill=(84, 128, 66, 255))

    return img


# ---------------------------------------------------------------------------
# 4. MATCHING 16-BIT PROPS (Stone Lantern, Signpost, Doghouse, Hydrangea, Yatai, Crops, Tall Grass, Log, Boulder)
# ---------------------------------------------------------------------------
def bake_stone_lantern(lit=True):
    img = new_img(36, 48)
    d = ImageDraw.Draw(img)
    # Tiered carved mossy pedestal
    shade_rect(d, [8, 38, 27, 44], (132, 128, 118, 255), (168, 164, 154, 255), (92, 88, 80, 255))
    shade_rect(d, [11, 34, 24, 39], (124, 120, 112, 255), (156, 152, 142, 255), (86, 82, 76, 255))
    shade_rect(d, [14, 24, 21, 35], (136, 132, 122, 255), (168, 164, 154, 255), (94, 90, 82, 255))
    # Lantern firebox chamber
    shade_rect(d, [10, 15, 25, 25], (138, 134, 124, 255), (172, 168, 158, 255), (92, 88, 80, 255))
    d.rectangle([13, 17, 22, 23], fill=(255, 222, 122, 255) if lit else (72, 68, 64, 255))
    if lit:
        d.rectangle([15, 18, 20, 21], fill=(255, 248, 204, 255))
    # Curved hexagonal pagoda stone roof + lotus finial
    d.polygon([(18, 5), (5, 15), (30, 15)], fill=(122, 118, 110, 255))
    d.polygon([(18, 6), (8, 14), (24, 14)], fill=(162, 158, 148, 255))
    d.rectangle([16, 3, 19, 6], fill=(154, 150, 140, 255))
    # Moss patches
    d.rectangle([10, 12, 14, 14], fill=(86, 132, 68, 255))
    d.rectangle([20, 39, 25, 42], fill=(78, 122, 62, 255))
    return add_outline(img)


def bake_signpost():
    img = new_img(36, 40)
    d = ImageDraw.Draw(img)
    shade_rect(d, [15, 18, 20, 36], (116, 76, 44, 255), (150, 104, 64, 255), (76, 48, 26, 255))
    # Pitched miniature cedar shingle cap
    d.polygon([(18, 3), (4, 10), (31, 10)], fill=(102, 68, 40, 255))
    d.polygon([(18, 4), (7, 9), (26, 9)], fill=(142, 98, 60, 255))
    # Wooden noticeboard plank
    shade_rect(d, [6, 10, 29, 23], (188, 144, 92, 255), (218, 178, 124, 255), (138, 98, 56, 255))
    d.line([10, 14, 25, 14], fill=(94, 62, 36, 255), width=2)
    d.line([10, 18, 22, 18], fill=(94, 62, 36, 255), width=2)
    return add_outline(img)


def bake_hydrangea(blooming=True):
    img = new_img(48, 42)
    d = ImageDraw.Draw(img)
    # Lush layered dark & bright emerald foliage
    for bx, by, bw, bh in ((14, 24, 24, 18), (32, 25, 24, 18), (24, 18, 28, 20)):
        shade_ellipse(d, [bx - bw // 2, by - bh // 2, bx + bw // 2, by + bh // 2],
                      (56, 118, 58, 255), (84, 156, 80, 255), (36, 82, 40, 255))
    if blooming:
        # Abundant sky-blue, periwinkle & pastel-lavender hydrangea clusters!
        clusters = [
            (15, 17, (112, 166, 238, 255), (166, 206, 252, 255), (78, 122, 198, 255)),
            (29, 14, (152, 128, 236, 255), (196, 180, 252, 255), (110, 88, 192, 255)),
            (24, 24, (124, 184, 246, 255), (182, 220, 255, 255), (84, 138, 206, 255)),
            (35, 22, (140, 152, 238, 255), (186, 196, 252, 255), (96, 108, 196, 255)),
        ]
        for cx, cy, base, hi, sh in clusters:
            shade_ellipse(d, [cx - 7, cy - 6, cx + 7, cy + 6], base, hi, sh)
            for ox, oy in ((-3, -2), (2, -3), (-1, 2), (3, 1)):
                d.rectangle([cx + ox, cy + oy, cx + ox + 1, cy + oy + 1], fill=hi)
    return add_outline(img)


def bake_doghouse():
    img = new_img(52, 48)
    d = ImageDraw.Draw(img)
    shade_rect(d, [8, 20, 43, 44], (176, 122, 72, 255), (208, 156, 100, 255), (124, 82, 46, 255))
    for y in range(24, 42, 5):
        d.line([9, y, 42, y], fill=(134, 88, 50, 255))
    # Arched dark doorway
    d.rounded_rectangle([18, 27, 33, 44], radius=6, fill=(44, 29, 20, 255))
    # Shingled vermilion-cedar pitched roof
    d.polygon([(26, 4), (3, 22), (48, 22)], fill=(156, 58, 44, 255))
    d.polygon([(26, 6), (8, 20), (36, 20)], fill=(188, 78, 60, 255))
    d.line([26, 4, 3, 22], fill=(212, 104, 82, 255), width=2)
    return add_outline(img)


def bake_cardboard_box():
    img = new_img(36, 30)
    d = ImageDraw.Draw(img)
    shade_rect(d, [5, 11, 30, 26], (188, 144, 92, 255), (218, 176, 122, 255), (138, 98, 56, 255))
    d.polygon([(5, 11), (10, 5), (25, 5), (30, 11)], fill=(142, 102, 58, 255))
    d.polygon([(3, 9), (10, 5), (14, 10), (5, 12)], fill=(214, 172, 118, 255))
    d.polygon([(32, 9), (25, 5), (21, 10), (30, 12)], fill=(204, 160, 106, 255))
    return add_outline(img)


def bake_tall_grass(autumn=False):
    img = new_img(36, 36)
    d = ImageDraw.Draw(img)
    c_sh = (88, 82, 36, 255) if autumn else (42, 92, 40, 255)
    c_md = (132, 124, 56, 255) if autumn else (68, 134, 60, 255)
    c_hi = (176, 166, 82, 255) if autumn else (112, 178, 92, 255)
    blades = [
        (10, 31, 6, 14, c_sh), (14, 32, 11, 8, c_md), (18, 32, 18, 6, c_hi),
        (22, 32, 25, 9, c_md), (26, 31, 30, 15, c_sh), (16, 32, 14, 12, c_hi), (21, 32, 23, 13, c_hi),
    ]
    for x0, y0, x1, y1, col in blades:
        d.polygon([(x0 - 2, y0), (x0 + 2, y0), (x1, y1)], fill=col)
    return add_outline(img)


def bake_cedar_log():
    img = new_img(42, 26)
    d = ImageDraw.Draw(img)
    shade_rect(d, [5, 8, 32, 20], (122, 78, 46, 255), (156, 108, 68, 255), (78, 48, 28, 255))
    for lx in (9, 16, 24):
        d.line([lx, 11, lx + 5, 11], fill=(88, 54, 30, 255))
        d.line([lx - 1, 16, lx + 4, 16], fill=(88, 54, 30, 255))
    shade_ellipse(d, [28, 8, 37, 20], (208, 172, 124, 255), (232, 202, 156, 255), (162, 126, 82, 255))
    d.ellipse([31, 12, 34, 16], fill=(154, 116, 72, 255))
    d.ellipse([12, 7, 20, 11], fill=(82, 126, 62, 255))  # moss on log
    return add_outline(img)


def bake_mossy_rock():
    img = new_img(40, 32)
    d = ImageDraw.Draw(img)
    shade_ellipse(d, [5, 10, 34, 27], (132, 128, 118, 255), (172, 168, 158, 255), (86, 82, 76, 255))
    shade_ellipse(d, [10, 7, 28, 20], (148, 144, 134, 255), (188, 184, 174, 255), (104, 100, 92, 255))
    d.ellipse([9, 10, 20, 16], fill=(82, 128, 62, 255))
    d.ellipse([11, 11, 17, 14], fill=(116, 164, 86, 255))
    return add_outline(img)


def bake_festival_stall():
    img = new_img(136, 98)
    d = ImageDraw.Draw(img)
    # Cedar booth counter & wooden framing
    shade_rect(d, [12, 34, 123, 88], (138, 88, 50, 255), (172, 118, 72, 255), (88, 54, 30, 255))
    d.rectangle([18, 38, 117, 62], fill=(56, 36, 24, 255))  # warm shaded interior
    # Shaved ice machine & colorful syrup bottles on counter
    shade_rect(d, [24, 48, 42, 62], (116, 176, 206, 255), (172, 218, 238, 255), (72, 122, 152, 255))
    for bx, col in ((54, (224, 68, 58, 255)), (64, (86, 174, 76, 255)), (74, (240, 198, 62, 255)), (84, (86, 156, 224, 255))):
        d.rectangle([bx, 50, bx + 6, 61], fill=col)
        d.rectangle([bx + 2, 47, bx + 4, 50], fill=(244, 238, 224, 255))
    # Wooden counter lip
    shade_rect(d, [10, 61, 125, 67], (178, 124, 76, 255), (212, 162, 108, 255), (118, 76, 42, 255))
    # Red & white festival awning
    for i in range(8):
        x0 = 6 + i * 15
        col = (204, 54, 42, 255) if i % 2 == 0 else (248, 240, 222, 255)
        sh = (156, 38, 28, 255) if i % 2 == 0 else (216, 204, 182, 255)
        d.rectangle([x0, 10, x0 + 15, 32], fill=col)
        d.rectangle([x0, 28, x0 + 15, 34], fill=sh)
    # Glowing red-white paper chochin lanterns
    for lx in (22, 66, 110):
        shade_ellipse(d, [lx - 7, 32, lx + 7, 46], (244, 96, 64, 255), (255, 216, 128, 255), (186, 52, 36, 255))
        d.rectangle([lx - 4, 31, lx + 4, 33], fill=(42, 30, 22, 255))
        d.rectangle([lx - 4, 45, lx + 4, 47], fill=(42, 30, 22, 255))
    return add_outline(img)


def bake_bench():
    img = new_img(52, 30)
    d = ImageDraw.Draw(img)
    shade_rect(d, [6, 17, 12, 27], (104, 66, 38, 255), (138, 92, 54, 255), (68, 42, 24, 255))
    shade_rect(d, [39, 17, 45, 27], (104, 66, 38, 255), (138, 92, 54, 255), (68, 42, 24, 255))
    shade_rect(d, [3, 8, 48, 19], (166, 114, 68, 255), (206, 156, 102, 255), (112, 72, 40, 255))
    d.line([5, 13, 46, 13], fill=(124, 80, 44, 255))
    return add_outline(img)


# Save all baked high-craft sprites!
# Player 4 directions x 3 walk frames (idle, step1, step3) + rain idle
for d_name in ("down", "up", "left", "right"):
    for st in (0, 1, 3):
        bake_character("player", d_name, st, False).save(os.path.join(OUT_DIR, f"char_player_{d_name}_{st}.png"))
    bake_character("player", d_name, 0, True).save(os.path.join(OUT_DIR, f"char_player_rain_{d_name}.png"))

# NPCs
for npc in ("village_head", "old_lady", "peddler"):
    bake_character(npc, "down", 0, False).save(os.path.join(OUT_DIR, f"char_{npc}.png"))

# Pets
bake_shiba(True, 1, 0).save(os.path.join(OUT_DIR, "pet_shiba_r.png"))
bake_shiba(True, -1, 0).save(os.path.join(OUT_DIR, "pet_shiba_l.png"))
bake_shiba(False, 1, 0).save(os.path.join(OUT_DIR, "pet_shiba_stray.png"))
bake_calico_cat().save(os.path.join(OUT_DIR, "pet_cat.png"))

# Architectural & Landscape Props
bake_bridge(True).save(os.path.join(OUT_DIR, "bridge_repaired.png"))
bake_bridge(False).save(os.path.join(OUT_DIR, "bridge_broken.png"))
bake_fishing_pier().save(os.path.join(OUT_DIR, "fishing_pier.png"))
bake_koi_pond(True).save(os.path.join(OUT_DIR, "pond_restored.png"))
bake_koi_pond(False).save(os.path.join(OUT_DIR, "pond_dry.png"))
bake_stone_lantern(True).save(os.path.join(OUT_DIR, "prop_lantern_lit.png"))
bake_stone_lantern(False).save(os.path.join(OUT_DIR, "prop_lantern_off.png"))
bake_signpost().save(os.path.join(OUT_DIR, "prop_signpost.png"))
bake_hydrangea(True).save(os.path.join(OUT_DIR, "prop_hydrangea_bloom.png"))
bake_hydrangea(False).save(os.path.join(OUT_DIR, "prop_hydrangea_leaf.png"))
bake_doghouse().save(os.path.join(OUT_DIR, "prop_doghouse.png"))
bake_cardboard_box().save(os.path.join(OUT_DIR, "prop_box.png"))
bake_tall_grass(False).save(os.path.join(OUT_DIR, "prop_grass_green.png"))
bake_tall_grass(True).save(os.path.join(OUT_DIR, "prop_grass_autumn.png"))
bake_cedar_log().save(os.path.join(OUT_DIR, "prop_log.png"))
bake_mossy_rock().save(os.path.join(OUT_DIR, "prop_rock.png"))
bake_festival_stall().save(os.path.join(OUT_DIR, "prop_festival_stall.png"))
bake_bench().save(os.path.join(OUT_DIR, "prop_bench.png"))

# Build visual contact sheet so we inspect EVERY baked sprite on meadow green!
sheet = Image.new("RGB", (820, 440), (96, 136, 78))
items = [
    ("char_player_down_0.png", 16, 16), ("char_player_right_1.png", 64, 16), ("char_player_up_0.png", 112, 16),
    ("char_player_rain_down.png", 160, 16), ("char_village_head.png", 216, 16), ("char_old_lady.png", 268, 16),
    ("char_peddler.png", 320, 16), ("pet_shiba_r.png", 376, 28), ("pet_cat.png", 424, 30),
    ("prop_lantern_lit.png", 470, 16), ("prop_signpost.png", 516, 22), ("prop_hydrangea_bloom.png", 564, 22),
    ("prop_doghouse.png", 624, 18), ("prop_box.png", 688, 30), ("prop_grass_green.png", 734, 26),
    ("prop_log.png", 16, 92), ("prop_rock.png", 70, 88), ("prop_bench.png", 122, 90),
    ("fishing_pier.png", 16, 146), ("bridge_repaired.png", 108, 110), ("bridge_broken.png", 204, 110),
    ("pond_restored.png", 306, 110), ("pond_dry.png", 490, 110), ("prop_festival_stall.png", 672, 120),
]
for fname, x, y in items:
    im = Image.open(os.path.join(OUT_DIR, fname))
    sheet.paste(im, (x, y), im)

contact_path = os.path.join(ARTIFACT_DIR, "contact_sheet_v2.png")
sheet.save(contact_path)
print("Baked all high-craft sprites! Contact sheet:", contact_path)
