import os
from collections import deque
from PIL import Image, ImageDraw, ImageEnhance, ImageOps

ARTIFACT_DIR = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"
os.makedirs(OUT_DIR, exist_ok=True)
OUTLINE = (46, 32, 24, 255)


def is_magenta_bg(r, g, b, strict=False):
    min_rb = min(r, b)
    if strict:
        return r > 180 and b > 180 and g < 115 and (min_rb - g) > 85
    return r > 140 and b > 140 and g < min_rb - 42 and abs(r - b) < 90


def chroma_clean_rgba(img: Image.Image, remove_holes=True) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            if is_magenta_bg(*px[x, y][:3]):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x] and is_magenta_bg(*px[x, y][:3]):
                visited[y][x] = True
                q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                if is_magenta_bg(*px[nx, ny][:3]):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    if remove_holes:
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a > 0 and is_magenta_bg(r, g, b, strict=True):
                    px[x, y] = (0, 0, 0, 0)

    for _ in range(2):
        to_clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                adj_trans = (
                    px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or
                    px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0
                )
                if adj_trans:
                    min_rb = min(r, b)
                    if min_rb - g > 30 and r > 110 and b > 110:
                        to_clear.append((x, y))
                    elif min_rb > g + 16 and r > 90 and b > 90:
                        px[x, y] = (int(r * 0.45), int(g * 0.52), int(b * 0.38), 255)
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
    return rgba


def crisp_resize_by_height(img: Image.Image, target_h: int) -> Image.Image:
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    w, h = img.size
    target_w = max(1, round(w * (target_h / h)))
    small = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
    px = small.load()
    for y in range(target_h):
        for x in range(target_w):
            r, g, b, a = px[x, y]
            if a < 115 or (r > 135 and b > 135 and g < min(r, b) - 42):
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (r, g, b, 255)
    return small


def add_outline(img, col=OUTLINE):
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
                    dst[x, y] = col
                    break
    return out


# 1. SLICE ALL 8 NANO BANANA CHARACTERS/PETS/PROPS AT UNIFORM PROPORTIONAL HEIGHTS!
sheet = Image.open(os.path.join(ARTIFACT_DIR, "rural_characters_pets_sheet_1797302743348.jpg"))
sw, sh = sheet.size
r1_y0, r1_y1 = int(sh * 0.05), int(sh * 0.56)
r2_y0, r2_y1 = int(sh * 0.56), int(sh * 0.96)
cols = [(0.0, 0.28), (0.28, 0.51), (0.51, 0.72), (0.72, 1.0)]

# All 4 human characters share exact uniform height (56px)!
for idx, (name, th) in enumerate([
    ("char_player", 56),
    ("char_village_head", 56),
    ("char_old_lady", 56),
    ("char_peddler", 56),
]):
    x0, x1 = int(sw * cols[idx][0]), int(sw * cols[idx][1])
    clean = chroma_clean_rgba(sheet.crop((x0, r1_y0, x1, r1_y1)), remove_holes=True)
    final = crisp_resize_by_height(clean, th)
    final.save(os.path.join(OUT_DIR, f"{name}.png"), optimize=True)
    if name == "char_player":
        final.transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(os.path.join(OUT_DIR, "char_player_flip.png"), optimize=True)
    print(f"Normalized {name}.png -> {final.size}")

for idx, (name, th) in enumerate([
    ("pet_shiba", 34),
    ("pet_cat", 28),
    ("prop_lantern_lit", 54),
    ("prop_signpost", 44),
]):
    x0, x1 = int(sw * cols[idx][0]), int(sw * cols[idx][1])
    clean = chroma_clean_rgba(sheet.crop((x0, r2_y0, x1, r2_y1)), remove_holes=(name != "prop_lantern_lit"))
    if name == "prop_lantern_lit":
        cpx = clean.load()
        cw, ch = clean.size
        for y in range(int(ch * 0.25), int(ch * 0.65)):
            for x in range(int(cw * 0.30), int(cw * 0.70)):
                r, g, b, a = cpx[x, y]
                if a > 0 and r > 150 and b > 100 and r > g + 20:
                    cpx[x, y] = (255, 206, 98, 255)
    final = crisp_resize_by_height(clean, th)
    final.save(os.path.join(OUT_DIR, f"{name}.png"), optimize=True)
    if name == "pet_shiba":
        final.transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(os.path.join(OUT_DIR, "pet_shiba_l.png"), optimize=True)
        final.save(os.path.join(OUT_DIR, "pet_shiba_r.png"), optimize=True)
        final.save(os.path.join(OUT_DIR, "pet_shiba_stray.png"), optimize=True)
    elif name == "prop_lantern_lit":
        off = final.copy()
        opx = off.load()
        ow, oh = off.size
        for y in range(int(oh * 0.3), int(oh * 0.6)):
            for x in range(int(ow * 0.3), int(ow * 0.7)):
                r, g, b, a = opx[x, y]
                if a > 0 and r > 170 and g > 130 and b < 140:
                    opx[x, y] = (86, 82, 74, 255)
        off.save(os.path.join(OUT_DIR, "prop_lantern_off.png"), optimize=True)
    print(f"Normalized {name}.png -> {final.size}")

# 2. CLEAN REAL NANO BANANA WATER, BRIDGE, PIER, POND, HYDRANGEA, TALL GRASS!
kominka_int = Image.open(os.path.join(ARTIFACT_DIR, "kominka_interior_1797297812234.jpg")).convert("RGBA")
stone_well_raw = Image.open(os.path.join(ARTIFACT_DIR, "stone_well_1797297845866.jpg")).convert("RGBA")
bell_tower_raw = Image.open(os.path.join(ARTIFACT_DIR, "bell_tower_1797297843818.jpg")).convert("RGBA")

iw, ih = kominka_int.size
sww, swh = stone_well_raw.size
bw, bh = bell_tower_raw.size

# Pure blue water center of stone_well (zero bucket/rim!)
water_patch = stone_well_raw.crop((int(sww * 0.39), int(swh * 0.61), int(sww * 0.50), int(swh * 0.68))).convert("RGB")
whalf = water_patch.resize((32, 32), Image.Resampling.LANCZOS)
water_tile = Image.new("RGB", (64, 64))
water_tile.paste(whalf, (0, 0))
water_tile.paste(ImageOps.mirror(whalf), (32, 0))
water_tile.paste(ImageOps.flip(whalf), (0, 32))
water_tile.paste(ImageOps.flip(ImageOps.mirror(whalf)), (32, 32))
water_tile.save(os.path.join(OUT_DIR, "tile_water.png"), optimize=True)

# Clean cedar pillar strip strictly INSIDE the wooden column (zero magenta!)
engawa_strip = kominka_int.crop((int(iw * 0.25), int(ih * 0.70), int(iw * 0.75), int(ih * 0.79))).convert("RGBA")
pillar_clean = bell_tower_raw.crop((int(bw * 0.305), int(bh * 0.50), int(bw * 0.335), int(bh * 0.76))).convert("RGBA")

def build_clean_bridge(repaired=True):
    W, H = 84, 198
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    plank_block = engawa_strip.resize((68, 38), Image.Resampling.LANCZOS)
    for y in range(8, H - 12, 34):
        if not repaired and 70 <= y <= 108:
            continue
        im.paste(plank_block, (8, y))
    rail_seg = pillar_clean.resize((9, 88), Image.Resampling.LANCZOS)
    for rx in (3, W - 12):
        if repaired:
            im.paste(rail_seg, (rx, 8))
            im.paste(rail_seg, (rx, 96))
        else:
            im.paste(rail_seg.crop((0, 0, 9, 68)), (rx, 8))
            im.paste(rail_seg.crop((0, 0, 9, 66)), (rx, 122))
    d = ImageDraw.Draw(im)
    for rx in (3, W - 12):
        d.rectangle([rx, 8, rx + 8, H - 10] if repaired else [rx, 8, rx + 8, 75], outline=OUTLINE)
        if not repaired:
            d.rectangle([rx, 122, rx + 8, H - 10], outline=OUTLINE)
        for py in (6, 62, 124, H - 16):
            d.rectangle([rx - 1, py, rx + 9, py + 9], fill=(82, 54, 34, 255), outline=OUTLINE)
            d.rectangle([rx + 1, py - 2, rx + 7, py + 1], fill=(198, 168, 96, 255), outline=OUTLINE)
    return im

build_clean_bridge(True).save(os.path.join(OUT_DIR, "bridge_repaired.png"), optimize=True)
build_clean_bridge(False).save(os.path.join(OUT_DIR, "bridge_broken.png"), optimize=True)

pier = Image.new("RGBA", (76, 102), (0, 0, 0, 0))
pblk = engawa_strip.resize((64, 42), Image.Resampling.LANCZOS)
pier.paste(pblk, (6, 4))
pier.paste(pblk, (6, 44))
post = pillar_clean.resize((9, 34), Image.Resampling.LANCZOS)
pier.paste(post, (3, 66))
pier.paste(post, (64, 66))
dp = ImageDraw.Draw(pier)
dp.rectangle([5, 3, 70, 86], outline=OUTLINE)
dp.rectangle([3, 66, 11, 99], outline=OUTLINE)
dp.rectangle([64, 66, 72, 99], outline=OUTLINE)
pier.save(os.path.join(OUT_DIR, "fishing_pier.png"), optimize=True)

# Clean Koi Pond using pure water_tile + stone_well stone rim!
doma_patch = kominka_int.crop((int(iw * 0.26), int(ih * 0.50), int(iw * 0.41), int(ih * 0.65))).convert("RGB")
def build_clean_pond(restored=True):
    W, H = 176, 136
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    stone_tex = stone_well_raw.crop((int(sww * 0.28), int(swh * 0.70), int(sww * 0.72), int(swh * 0.86))).convert("RGBA")
    fill_src = water_tile.resize((W, H), Image.Resampling.LANCZOS).convert("RGBA") if restored else doma_patch.resize((W, H), Image.Resampling.LANCZOS).convert("RGBA")
    inner_mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(inner_mask).ellipse([18, 20, W - 18, H - 16], fill=255)
    ring_mask = Image.new("L", (W, H), 0)
    rd = ImageDraw.Draw(ring_mask)
    rd.ellipse([6, 8, W - 6, H - 6], fill=255)
    rd.ellipse([20, 22, W - 20, H - 18], fill=0)
    im.paste(stone_tex.resize((W, H), Image.Resampling.LANCZOS), (0, 0), ring_mask)
    im.paste(fill_src, (0, 0), inner_mask)
    d = ImageDraw.Draw(im)
    d.ellipse([6, 8, W - 6, H - 6], outline=OUTLINE, width=2)
    d.ellipse([19, 21, W - 19, H - 17], outline=(44, 38, 32, 220), width=2)
    if restored:
        bam = Image.open(os.path.join(OUT_DIR, "tree_bamboo.png")).convert("RGBA")
        sak = Image.open(os.path.join(OUT_DIR, "tree_sakura_spring.png")).convert("RGBA")
        leaf_sq = bam.crop((35, 25, 75, 65)).resize((28, 22), Image.Resampling.LANCZOS)
        lmask = Image.new("L", (28, 22), 0)
        ImageDraw.Draw(lmask).ellipse([1, 1, 26, 20], fill=255)
        im.paste(leaf_sq, (44, 52), lmask)
        im.paste(leaf_sq.resize((22, 16)), (110, 74), lmask.resize((22, 16)))
        lotus = sak.crop((48, 32, 82, 64)).resize((15, 13), Image.Resampling.LANCZOS)
        pmask = Image.new("L", (15, 13), 0)
        ImageDraw.Draw(pmask).ellipse([1, 1, 13, 11], fill=255)
        im.paste(lotus, (50, 54), pmask)
    return im

build_clean_pond(True).save(os.path.join(OUT_DIR, "pond_restored.png"), optimize=True)
build_clean_pond(False).save(os.path.join(OUT_DIR, "pond_dry.png"), optimize=True)

# Organic rounded Hydrangea bush (bumpy multi-lobe cloud mask + warm dark-brown pixel outline!)
sak_img = Image.open(os.path.join(OUT_DIR, "tree_sakura_spring.png")).convert("RGBA")
blos_tex = sak_img.crop((28, 22, 118, 92)).resize((52, 42), Image.Resampling.LANCZOS)
bpx = blos_tex.load()
for y in range(42):
    for x in range(52):
        r, g, b, a = bpx[x, y]
        if a > 0 and r > g + 8:
            bpx[x, y] = (int(g * 0.84), int(g * 0.98 + 18), min(255, int(r * 1.05 + 15)), a)
hmask = Image.new("L", (52, 42), 0)
hd = ImageDraw.Draw(hmask)
for ex, ey, ew, eh in ((4, 14, 24, 22), (24, 14, 24, 22), (12, 5, 28, 24), (16, 18, 22, 20)):
    hd.ellipse([ex, ey, ex + ew, ey + eh], fill=255)
hyd = Image.new("RGBA", (52, 42), (0, 0, 0, 0))
hyd.paste(blos_tex, (0, 0), hmask)
add_outline(hyd).save(os.path.join(OUT_DIR, "prop_hydrangea_bloom.png"), optimize=True)

# Organic jagged meadow grass clump using real NB foliage texture from tree_sakura_summer!
sum_img = Image.open(os.path.join(OUT_DIR, "tree_sakura_summer.png")).convert("RGBA")
g_tex = sum_img.crop((32, 24, 108, 86)).resize((36, 32), Image.Resampling.LANCZOS)
gmask = Image.new("L", (36, 32), 0)
gd = ImageDraw.Draw(gmask)
for x0, y0, x1, y1 in ((9, 29, 4, 11), (13, 30, 10, 5), (18, 30, 18, 3), (22, 30, 26, 6), (26, 29, 32, 12)):
    gd.polygon([(x0 - 3, y0), (x0 + 3, y0), (x1, y1)], fill=255)
gd.ellipse([7, 20, 29, 30], fill=255)
gr_im = Image.new("RGBA", (36, 32), (0, 0, 0, 0))
gr_im.paste(g_tex, (0, 0), gmask)
gr_im = add_outline(gr_im)
gr_im.save(os.path.join(OUT_DIR, "prop_grass_green.png"), optimize=True)
# Autumn grass clump
ag = gr_im.copy()
apx = ag.load()
for y in range(32):
    for x in range(36):
        r, g, b, a = apx[x, y]
        if a > 0 and g > r:
            apx[x, y] = (min(255, int(g * 1.15)), int(g * 0.92), int(b * 0.55), a)
ag.save(os.path.join(OUT_DIR, "prop_grass_autumn.png"), optimize=True)

# Contact sheet v4 over clean sage meadow green!
qa = Image.new("RGB", (920, 520), (98, 138, 76))
preview = [
    ("char_player.png", 20, 20), ("char_village_head.png", 76, 20), ("char_old_lady.png", 126, 20),
    ("char_peddler.png", 176, 20), ("pet_shiba.png", 232, 42), ("pet_cat.png", 276, 48),
    ("prop_lantern_lit.png", 320, 22), ("prop_signpost.png", 368, 32), ("prop_log.png", 422, 38),
    ("prop_rock.png", 476, 40), ("prop_bench.png", 526, 42), ("prop_hydrangea_bloom.png", 592, 30),
    ("prop_grass_green.png", 658, 38), ("stone_well.png", 718, 10),
    ("bridge_repaired.png", 20, 115), ("bridge_broken.png", 120, 115), ("fishing_pier.png", 220, 145),
    ("pond_restored.png", 320, 125), ("pond_dry.png", 516, 125), ("tree_pine_green.png", 720, 140),
    ("kominka_repaired.png", 20, 325), ("dagashiya.png", 360, 325), ("tree_sakura_spring.png", 640, 335),
]
for fn, x, y in preview:
    p_im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
    qa.paste(p_im, (x, y), p_im)
qa_path = os.path.join(ARTIFACT_DIR, "contact_sheet_v4.png")
qa.save(qa_path)
print("Saved spotless contact sheet v4:", qa_path)
