import os
import colorsys
from collections import deque
from PIL import Image, ImageDraw

ARTIFACT_DIR = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"
os.makedirs(OUT_DIR, exist_ok=True)


def is_magenta_bg(r, g, b, strict=False):
    # Pure magenta #FF00FF with tolerance for JPEG compression around edges
    min_rb = min(r, b)
    if strict:
        return r > 185 and b > 185 and g < 110 and (min_rb - g) > 95
    return r > 145 and b > 145 and g < min_rb - 45 and abs(r - b) < 85


def chroma_key_clean(img: Image.Image, remove_interior_holes=True) -> Image.Image:
    """Flood-fill magenta removal + interior hole removal + magenta despill for zero pink halos."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * w for _ in range(h)]
    q = deque()

    # Seed from all border pixels
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_magenta_bg(r, g, b):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, a = px[x, y]
                if is_magenta_bg(r, g, b):
                    visited[y][x] = True
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, a = px[nx, ny]
                if is_magenta_bg(r, g, b):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Also remove enclosed pure-magenta holes (e.g. between Torii legs, bamboo stalks, well posts)
    if remove_interior_holes:
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a > 0 and is_magenta_bg(r, g, b, strict=True):
                    px[x, y] = (0, 0, 0, 0)

    # 2-pass edge cleanup: remove 1px magenta-tinted fringe & despill remaining border pixels
    for _ in range(2):
        to_clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                # Check if touching transparency
                adj_trans = (
                    px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or
                    px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0
                )
                if adj_trans:
                    min_rb = min(r, b)
                    if min_rb - g > 32 and r > 110 and b > 110:
                        to_clear.append((x, y))
                    elif min_rb > g + 16 and r > 90 and b > 90:
                        # Despill magenta tint cleanly into dark brown outline
                        px[x, y] = (int(r * 0.45), int(g * 0.55), int(b * 0.40), 255)
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)

    # Crop tightly to non-transparent content with 2px padding
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def resize_pixel_crisp(img: Image.Image, target_w: int) -> Image.Image:
    w, h = img.size
    target_h = max(1, round(h * (target_w / w)))
    # Use BOX/LANCZOS for clean high-res->sprite downscale, then harden alpha threshold so no blurry semi-alpha fringe
    small = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
    px = small.load()
    for y in range(target_h):
        for x in range(target_w):
            r, g, b, a = px[x, y]
            if a < 115:
                px[x, y] = (0, 0, 0, 0)
            else:
                # Extra despill safeguard
                if r > 130 and b > 130 and g < min(r, b) - 42:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    px[x, y] = (r, g, b, 255)
    return small


def recolor_foliage(img: Image.Image, mode: str) -> Image.Image:
    """Create seasonal variants of Sakura/Maple while keeping brown bark trunk intact."""
    out = img.copy()
    w, h = out.size
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            hh, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
            # Detect pink sakura or red/orange maple foliage vs brown wood trunk
            is_sakura_leaf = (hh > 0.80 or hh < 0.05) and v > 0.48 and (r > g + 14) and y < h * 0.72
            is_maple_leaf = (hh < 0.14 or hh > 0.92) and s > 0.35 and v > 0.34 and y < h * 0.74
            if mode == "sakura_summer" and is_sakura_leaf:
                nh = 0.29 + (hh - 0.92) * 0.08 if hh > 0.8 else 0.31
                ns = min(0.62, s * 1.35 + 0.15)
                nv = v * 0.76
                nr, ng, nb = colorsys.hsv_to_rgb(nh % 1.0, ns, nv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
            elif mode == "sakura_autumn" and is_sakura_leaf:
                nh = 0.08
                ns = min(0.75, s * 1.45 + 0.2)
                nv = v * 0.86
                nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
            elif mode == "sakura_winter" and is_sakura_leaf:
                # Frosted pale snow-covered canopy
                nh = 0.56
                ns = 0.10
                nv = min(0.96, v * 0.98 + 0.06)
                nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
            elif mode == "maple_spring" and is_maple_leaf:
                nh = 0.28 + hh * 0.25
                ns = min(0.62, s * 0.82)
                nv = min(0.88, v * 0.94)
                nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
            elif mode == "maple_winter" and is_maple_leaf:
                nh = 0.56
                ns = 0.12
                nv = min(0.95, v * 0.95 + 0.14)
                nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return out


JOBS = [
    ("kominka_repaired_clean_1797297827482.jpg", "kominka_repaired.png", 320, True),
    ("kominka_broken_1797297815242.jpg", "kominka_broken.png", 320, True),
    ("kominka_interior_1797297812234.jpg", "kominka_interior.png", 360, False),
    ("dagashiya_1797297833253.jpg", "dagashiya.png", 260, True),
    ("shrine_inari_1797297831045.jpg", "shrine_inari.png", 210, True),
    ("torii_gate_1797297830506.jpg", "torii_gate.png", 150, True),
    ("bell_tower_1797297843818.jpg", "bell_tower.png", 160, True),
    ("stone_well_1797297845866.jpg", "stone_well.png", 92, True),
    ("tree_sakura_1797297832612.jpg", "tree_sakura_spring.png", 148, True),
    ("tree_maple_1797297826779.jpg", "tree_maple_autumn.png", 140, True),
    ("tree_bamboo_1797297827756.jpg", "tree_bamboo.png", 120, True),
]

for src_name, dst_name, target_w, holes in JOBS:
    src_path = os.path.join(ARTIFACT_DIR, src_name)
    img = Image.open(src_path)
    cleaned = chroma_key_clean(img, remove_interior_holes=holes)
    final = resize_pixel_crisp(cleaned, target_w)
    final.save(os.path.join(OUT_DIR, dst_name), optimize=True)
    print(f"Saved {dst_name}: {final.size}")

# Generate seasonal tree variants from Sakura & Maple
sakura = Image.open(os.path.join(OUT_DIR, "tree_sakura_spring.png"))
for var in ("sakura_summer", "sakura_autumn", "sakura_winter"):
    recolor_foliage(sakura, var).save(os.path.join(OUT_DIR, f"tree_{var}.png"), optimize=True)
    print(f"Saved tree_{var}.png")

maple = Image.open(os.path.join(OUT_DIR, "tree_maple_autumn.png"))
for var in ("maple_spring", "maple_winter"):
    recolor_foliage(maple, var).save(os.path.join(OUT_DIR, f"tree_{var}.png"), optimize=True)
    print(f"Saved tree_{var}.png")

# Title hero & Old Lady portrait (direct clean resize, no magenta)
title_img = Image.open(os.path.join(ARTIFACT_DIR, "title_hero_1797297810076.jpg")).convert("RGB")
title_img.resize((1280, 720), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "title_hero.jpg"), quality=88, optimize=True)
print("Saved title_hero.jpg: (1280, 720)")

portrait_ol = Image.open(os.path.join(ARTIFACT_DIR, "portrait_old_lady_1797297844552.jpg")).convert("RGB")
portrait_ol.resize((160, 160), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "portrait_old_lady.png"), optimize=True)
print("Saved portrait_old_lady.png: (160, 160)")

# Build a contact sheet over a dark-sage background to verify zero magenta halos!
sheet = Image.new("RGB", (960, 620), (88, 128, 72))
preview_files = [
    ("kominka_repaired.png", 10, 10),
    ("kominka_broken.png", 340, 10),
    ("dagashiya.png", 670, 10),
    ("shrine_inari.png", 10, 270),
    ("torii_gate.png", 230, 290),
    ("bell_tower.png", 390, 270),
    ("stone_well.png", 560, 320),
    ("tree_sakura_spring.png", 660, 270),
    ("tree_sakura_summer.png", 805, 270),
    ("tree_maple_autumn.png", 10, 470),
    ("tree_bamboo.png", 170, 460),
    ("tree_sakura_winter.png", 310, 465),
]
for fname, px_x, px_y in preview_files:
    im = Image.open(os.path.join(OUT_DIR, fname))
    sheet.paste(im, (px_x, px_y), im)

contact_path = os.path.join(ARTIFACT_DIR, "contact_sheet_v1.png")
sheet.save(contact_path)
print("Contact sheet saved to:", contact_path)
