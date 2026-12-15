import math
import os
import random
from collections import deque
from PIL import Image, ImageDraw, ImageEnhance, ImageOps

ARTIFACT_DIR = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"
os.makedirs(OUT_DIR, exist_ok=True)

WARM_OUTLINE = (58, 43, 32, 235)
STONE_OUTLINE = (62, 58, 52, 225)
LEAF_OUTLINE = (38, 58, 30, 220)

kominka_int = Image.open(os.path.join(ARTIFACT_DIR, "kominka_interior_1797297812234.jpg")).convert("RGBA")
kominka_rep = Image.open(os.path.join(ARTIFACT_DIR, "kominka_repaired_clean_1797297827482.jpg")).convert("RGBA")
kominka_brk = Image.open(os.path.join(ARTIFACT_DIR, "kominka_broken_1797297815242.jpg")).convert("RGBA")
dagashiya = Image.open(os.path.join(ARTIFACT_DIR, "dagashiya_1797297833253.jpg")).convert("RGBA")
stone_well = Image.open(os.path.join(ARTIFACT_DIR, "stone_well_1797297845866.jpg")).convert("RGBA")
bell_tower = Image.open(os.path.join(ARTIFACT_DIR, "bell_tower_1797297843818.jpg")).convert("RGBA")
shrine_inari = Image.open(os.path.join(ARTIFACT_DIR, "shrine_inari_1797297831045.jpg")).convert("RGBA")
tree_bamboo_raw = Image.open(os.path.join(ARTIFACT_DIR, "tree_bamboo_1797297827756.jpg")).convert("RGBA")

tree_sakura_spring = Image.open(os.path.join(OUT_DIR, "tree_sakura_spring.png")).convert("RGBA")
tree_sakura_summer = Image.open(os.path.join(OUT_DIR, "tree_sakura_summer.png")).convert("RGBA")


def is_magenta(r, g, b):
    return r > 140 and b > 140 and g < min(r, b) - 42 and abs(r - b) < 90


def chroma_clean(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    vis = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_magenta(*px[x, y][:3]):
                vis[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not vis[y][x] and is_magenta(*px[x, y][:3]):
                vis[y][x] = True
                q.append((x, y))
    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not vis[ny][nx] and is_magenta(*px[nx, ny][:3]):
                vis[ny][nx] = True
                q.append((nx, ny))
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and r > 175 and b > 175 and g < 115 and (min(r, b) - g) > 75:
                px[x, y] = (0, 0, 0, 0)
    for _ in range(2):
        clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0:
                    if min(r, b) - g > 28 and r > 105 and b > 105:
                        clear.append((x, y))
        for x, y in clear:
            px[x, y] = (0, 0, 0, 0)
    return rgba


def harden_alpha(img: Image.Image, thresh=120) -> Image.Image:
    im = img.convert("RGBA")
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < thresh:
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (r, g, b, 255)
    return im


def add_subtle_outline(img: Image.Image, col=WARM_OUTLINE) -> Image.Image:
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


# 100% MAGENTA-FREE pure weathered engawa wood strip from inside kominka_interior (1152x864)!
# In kominka_interior, the smooth horizontal engawa floorboards span x: 250..895, y: 618..678
PURE_ENGAWA = kominka_int.crop((250, 618, 895, 678)).convert("RGBA")
PURE_PILLAR = bell_tower.crop((313, 520, 343, 770)).convert("RGBA")


# =====================================================================
# 1. CLEAN FIREWOOD STACK (prop_log.png) — ONLY the neat log pile, zero wall strip!
# =====================================================================
def build_firewood():
    # In kominka_interior (1152x864), the neat pyramid of firewood logs sits strictly at x: 238..292, y: 382..424
    crop = kominka_int.crop((238, 382, 292, 424)).copy()
    w, h = crop.size
    px = crop.load()

    def is_bg_pixel(x, y, r, g, b):
        avg = (r + g + b) / 3.0
        sat = max(r, g, b) - min(r, g, b)
        if 105 <= avg <= 172 and sat < 34:
            return True
        # Outside triangular firewood pyramid silhouette near top corners
        if y < 22 and (x < 21 - y * 0.85 or x > w - 21 + y * 0.85):
            return True
        return False

    vis = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_pixel(x, y, *px[x, y][:3]):
                vis[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not vis[y][x] and is_bg_pixel(x, y, *px[x, y][:3]):
                vis[y][x] = True
                q.append((x, y))
    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not vis[ny][nx]:
                if is_bg_pixel(nx, ny, *px[nx, ny][:3]):
                    vis[ny][nx] = True
                    q.append((nx, ny))
    for y in range(20):
        for x in range(w):
            if x < 21 - y * 0.9 or x > w - 21 + y * 0.9:
                px[x, y] = (0, 0, 0, 0)

    bbox = crop.getbbox()
    if bbox:
        crop = crop.crop(bbox)
    tw = 38
    th = max(1, round(crop.height * (tw / crop.width)))
    out = add_subtle_outline(harden_alpha(crop.resize((tw, th), Image.Resampling.LANCZOS), 120), WARM_OUTLINE)
    out.save(os.path.join(OUT_DIR, "prop_log.png"), optimize=True)
    print("Built prop_log.png:", out.size)


# =====================================================================
# 2. MOSSY GARDEN ROCK (prop_rock.png)
# =====================================================================
def build_mossy_rock():
    sw_w, sw_h = stone_well.size
    stone_patch = stone_well.crop((int(sw_w * 0.30), int(sw_h * 0.72), int(sw_w * 0.70), int(sw_h * 0.87))).convert("RGBA")
    moss_patch = stone_well.crop((int(sw_w * 0.54), int(sw_h * 0.80), int(sw_w * 0.68), int(sw_h * 0.87))).convert("RGBA")
    W, H = 44, 34
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    def paste_stone_lobe(dest, cx, cy, rx, ry, tex, seed_shift=0):
        mask = Image.new("L", (W, H), 0)
        pts = []
        rng = random.Random(seed_shift)
        for i in range(18):
            ang = (math.pi * 2 * i) / 18
            r_mod = 0.88 + rng.uniform(0.0, 0.22)
            if math.sin(ang) > 0.35:
                r_mod *= 0.84
            pts.append((cx + math.cos(ang) * rx * r_mod, cy + math.sin(ang) * ry * r_mod))
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        st = tex.resize((W, H), Image.Resampling.LANCZOS).copy()
        spx = st.load()
        mpx = mask.load()
        for y in range(H):
            for x in range(W):
                if mpx[x, y] == 0:
                    continue
                dy = (y - cy) / max(1, ry)
                dx = (x - cx) / max(1, rx)
                r, g, b, _ = spx[x, y]
                light = 1.12 - dy * 0.24 - dx * 0.08
                spx[x, y] = (
                    min(255, max(0, int(r * light))),
                    min(255, max(0, int(g * light))),
                    min(255, max(0, int(b * light))),
                    255,
                )
        dest.paste(st, (0, 0), mask)

    paste_stone_lobe(im, 30, 19, 11, 9, stone_patch, 17)
    paste_stone_lobe(im, 18, 19, 15, 11, stone_patch, 42)
    paste_stone_lobe(im, 33, 25, 6, 4, moss_patch, 9)
    moss_cap = Image.new("L", (W, H), 0)
    ImageDraw.Draw(moss_cap).polygon([(10, 12), (16, 9), (24, 10), (26, 14), (19, 15), (12, 14)], fill=185)
    moss_tex = tree_sakura_summer.crop((34, 34, 84, 74)).resize((W, H), Image.Resampling.LANCZOS)
    im.paste(moss_tex, (0, 0), moss_cap)
    out = add_subtle_outline(harden_alpha(im, 120), STONE_OUTLINE)
    out.save(os.path.join(OUT_DIR, "prop_rock.png"), optimize=True)


# =====================================================================
# 3. LUSH BOTANICAL WILD TALL GRASS (prop_grass_green/autumn.png)
# =====================================================================
def build_tall_grass():
    bam_clean = chroma_clean(tree_bamboo_raw)
    bw, bh = bam_clean.size
    spray_l = bam_clean.crop((int(bw * 0.19), int(bh * 0.23), int(bw * 0.42), int(bh * 0.44)))
    spray_r = bam_clean.crop((int(bw * 0.56), int(bh * 0.18), int(bw * 0.80), int(bh * 0.40)))
    spray_t = bam_clean.crop((int(bw * 0.36), int(bh * 0.08), int(bw * 0.62), int(bh * 0.30)))

    W, H = 44, 36
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    def place(src, angle, tw, th, x, y, bright=1.0):
        s = src.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        bbox = s.getbbox()
        if bbox:
            s = s.crop(bbox)
        s = s.resize((tw, th), Image.Resampling.LANCZOS)
        if bright != 1.0:
            s = ImageEnhance.Brightness(s).enhance(bright)
        base.alpha_composite(s, (x, y))

    place(spray_l, 24, 24, 24, 0, 10, 0.82)
    place(spray_r, -22, 24, 24, 20, 10, 0.84)
    place(spray_t, 8, 26, 26, 9, 2, 0.96)
    place(spray_l, -6, 22, 22, 6, 12, 1.02)
    place(spray_r, 12, 22, 22, 16, 12, 1.08)
    place(spray_t, -10, 20, 20, 12, 11, 1.12)

    bpx = base.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = bpx[x, y]
            if a < 105:
                bpx[x, y] = (0, 0, 0, 0)
            else:
                root_shade = 0.78 if y > 28 else (0.90 if y > 24 else 1.04)
                bpx[x, y] = (
                    min(255, int(r * 0.92 * root_shade)),
                    min(255, int(g * 1.05 * root_shade)),
                    min(255, int(b * 0.84 * root_shade)),
                    255,
                )
    d = ImageDraw.Draw(base)
    d.rectangle([13, 15, 14, 16], fill=(252, 248, 214, 255))
    d.rectangle([28, 17, 29, 18], fill=(252, 248, 214, 255))
    d.rectangle([20, 22, 21, 23], fill=(246, 224, 122, 255))
    base.save(os.path.join(OUT_DIR, "prop_grass_green.png"), optimize=True)

    aut = base.copy()
    apx = aut.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = apx[x, y]
            if a > 0 and g > r - 10:
                apx[x, y] = (min(255, int(g * 1.18)), min(255, int(g * 0.94)), int(b * 0.58), a)
    aut.save(os.path.join(OUT_DIR, "prop_grass_autumn.png"), optimize=True)


# =====================================================================
# 4. HAND-LAID MOSSY STONE GARDEN KOI POND (smooth sunlit water + real boulders!)
# =====================================================================
def build_garden_pond(restored=True):
    W, H = 180, 140
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sw_w, sw_h = stone_well.size
    stone_wall = stone_well.crop((int(sw_w * 0.28), int(sw_h * 0.70), int(sw_w * 0.72), int(sw_h * 0.87))).convert("RGBA")
    doma_src = kominka_int.crop((int(kominka_int.width * 0.25), int(kominka_int.height * 0.50), int(kominka_int.width * 0.43), int(kominka_int.height * 0.67))).convert("RGB")

    cx, cy = W / 2.0, H / 2.0 + 2
    def pond_radius(ang):
        wob = 1.0 + 0.06 * math.sin(ang * 2 - 0.6) + 0.045 * math.cos(ang * 3 + 0.8) - 0.03 * math.sin(ang * 5)
        return 72.0 * wob, 50.0 * wob

    inner_pts = []
    for i in range(64):
        a = (math.pi * 2 * i) / 64
        rx, ry = pond_radius(a)
        inner_pts.append((cx + math.cos(a) * (rx - 6), cy + math.sin(a) * (ry - 5)))

    basin_mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(basin_mask).polygon(inner_pts, fill=255)

    if restored:
        # Smooth organic turquoise water matching stone_well's exact water palette (NO stepped horizontal stripes!)
        wt = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        wpx = wt.load()
        mpx = basin_mask.load()
        for y in range(H):
            for x in range(W):
                if mpx[x, y] == 0:
                    continue
                nx = (x - cx) / 70.0
                ny = (y - cy) / 48.0
                d = math.hypot(nx, ny)
                # Palette sampled directly from stone_well: deep (45,102,124) -> mid (68,144,168) -> sunlit (102,178,198)
                t = max(0.0, min(1.0, (ny + 0.85) * 0.55 + (1.0 - d) * 0.45))
                # Gentle natural dappled caustics (soft low-frequency sine blend)
                wave = math.sin(x * 0.12 + y * 0.08) * math.cos(y * 0.16 - x * 0.05)
                t = max(0.0, min(1.0, t + wave * 0.07))
                # Darken right under northern overhanging stones for real 3D depth
                if ny < -0.58:
                    t *= 0.58
                elif d > 0.82:
                    t *= 0.78
                r = int(42 + t * 56)
                g = int(96 + t * 78)
                b = int(118 + t * 76)
                wpx[x, y] = (r, g, b, 255)
        # Subtle soft sunlit water glints
        wd = ImageDraw.Draw(wt)
        for gx, gy, gw in [(62, 76, 16), (92, 62, 12), (76, 92, 14), (118, 56, 10)]:
            wd.line([(gx, gy), (gx + gw, gy)], fill=(156, 214, 224, 150), width=1)
        im.paste(wt, (0, 0), basin_mask)
    else:
        dt = doma_src.resize((W, H), Image.Resampling.LANCZOS).convert("RGBA")
        dpx = dt.load()
        mpx = basin_mask.load()
        for y in range(H):
            for x in range(W):
                if mpx[x, y] == 0:
                    continue
                nx = (x - cx) / 70.0
                ny = (y - cy) / 48.0
                d2 = nx * nx + ny * ny
                r, g, b, _ = dpx[x, y]
                shade = 0.74 if ny < -0.52 else (0.88 if d2 > 0.72 else 1.0)
                dpx[x, y] = (int(r * shade), int(g * shade), int(b * shade), 255)
        im.paste(dt, (0, 0), basin_mask)

    rng = random.Random(2026)
    stone_items = []
    for i in range(30):
        a = (math.pi * 2 * i) / 30 + rng.uniform(-0.04, 0.04)
        rx, ry = pond_radius(a)
        stone_items.append((cy + math.sin(a) * ry, cx + math.cos(a) * rx, rng.randint(15, 23), rng.randint(11, 16), i))
    stone_items.sort(key=lambda t: t[0])

    for sy, sx, sw_s, sh_s, idx in stone_items:
        ux = int((idx * 53) % max(1, stone_wall.width - 90))
        uy = int((idx * 29) % max(1, stone_wall.height - 60))
        st_crop = stone_wall.crop((ux, uy, ux + 90, uy + 60)).resize((sw_s, sh_s), Image.Resampling.LANCZOS)
        smask = Image.new("L", (sw_s, sh_s), 0)
        pts = []
        r2 = random.Random(idx * 97 + 13)
        for k in range(12):
            ka = (math.pi * 2 * k) / 12
            rm = 0.84 + r2.uniform(0, 0.16)
            pts.append((sw_s / 2 + math.cos(ka) * (sw_s / 2 - 1) * rm, sh_s / 2 + math.sin(ka) * (sh_s / 2 - 1) * rm))
        ImageDraw.Draw(smask).polygon(pts, fill=255)

        rock = Image.new("RGBA", (sw_s, sh_s), (0, 0, 0, 0))
        rpx = st_crop.load()
        mpx = smask.load()
        dk = rock.load()
        for y in range(sh_s):
            for x in range(sw_s):
                if mpx[x, y] == 0:
                    continue
                r, g, b, _ = rpx[x, y]
                t = y / max(1, sh_s - 1)
                lf = 1.15 - t * 0.36
                dk[x, y] = (min(255, int(r * lf)), min(255, int(g * lf)), min(255, int(b * lf)), 255)
        if idx % 3 == 0:
            for mx in range(3, sw_s - 4):
                for my in range(2, min(sh_s - 2, 6)):
                    if dk[mx, my][3] > 0 and r2.random() < 0.55:
                        dk[mx, my] = (92, 134, 68, 255)
        rock = add_subtle_outline(rock, STONE_OUTLINE)
        im.alpha_composite(rock, (int(sx - sw_s / 2), int(sy - sh_s / 2)))

    if restored:
        def draw_lilypad(px0, py0, rw, rh, notch_angle):
            lp = Image.new("RGBA", (rw + 4, rh + 4), (0, 0, 0, 0))
            ld = ImageDraw.Draw(lp)
            ld.ellipse([2, 2, rw + 1, rh + 1], fill=(74, 134, 64, 255))
            ld.ellipse([4, 3, rw - 2, rh - 3], fill=(102, 164, 82, 255))
            cxp, cyp = rw / 2 + 2, rh / 2 + 2
            ld.polygon([
                (cxp, cyp),
                (cxp + math.cos(notch_angle - 0.25) * rw, cyp + math.sin(notch_angle - 0.25) * rh),
                (cxp + math.cos(notch_angle + 0.25) * rw, cyp + math.sin(notch_angle + 0.25) * rh),
            ], fill=(0, 0, 0, 0))
            im.alpha_composite(add_subtle_outline(lp, (36, 68, 42, 210)), (px0, py0))

        draw_lilypad(46, 54, 22, 16, 0.6)
        draw_lilypad(112, 74, 18, 13, 2.4)
        draw_lilypad(100, 44, 15, 11, -0.7)
        lotus = tree_sakura_spring.crop((52, 34, 78, 58)).resize((13, 11), Image.Resampling.LANCZOS)
        lmask = Image.new("L", (13, 11), 0)
        ImageDraw.Draw(lmask).ellipse([1, 1, 11, 9], fill=255)
        lot_im = Image.new("RGBA", (13, 11), (0, 0, 0, 0))
        lot_im.paste(lotus, (0, 0), lmask)
        im.alpha_composite(add_subtle_outline(lot_im, (132, 68, 84, 200)), (51, 53))
    else:
        d = ImageDraw.Draw(im)
        for lx, ly, col in [(62, 66, (152, 102, 58, 255)), (108, 78, (136, 92, 54, 255)), (84, 54, (162, 114, 62, 255))]:
            d.ellipse([lx, ly, lx + 6, ly + 4], fill=col)

    im.save(os.path.join(OUT_DIR, "pond_restored.png" if restored else "pond_dry.png"), optimize=True)


# =====================================================================
# 5. 100% MAGENTA-FREE CEDAR BRIDGE & FISHING PIER (from PURE_ENGAWA!)
# =====================================================================
def build_bridge_and_pier():
    def build_bridge(repaired=True):
        W, H = 84, 198
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        rng = random.Random(77 if repaired else 99)
        y = 8
        idx = 0
        while y < H - 14:
            ph = 11
            if not repaired and 76 <= y <= 116:
                y += ph
                idx += 1
                continue
            sx = rng.randint(0, PURE_ENGAWA.width - 260)
            sy = rng.randint(0, PURE_ENGAWA.height - 24)
            plank = PURE_ENGAWA.crop((sx, sy, sx + 260, sy + 22)).resize((66, ph), Image.Resampling.LANCZOS)
            plank = ImageEnhance.Brightness(plank).enhance(0.93 + (idx % 3) * 0.045)
            ppx = plank.load()
            for x in range(66):
                r, g, b, _ = ppx[x, ph - 1]
                ppx[x, ph - 1] = (int(r * 0.56), int(g * 0.53), int(b * 0.50), 255)
                r0, g0, b0, _ = ppx[x, 0]
                ppx[x, 0] = (min(255, int(r0 * 1.07)), min(255, int(g0 * 1.06)), min(255, int(b0 * 1.04)), 255)
            # Clean jagged broken timber break ONLY at the gap edge (y=74 is top edge of gap, y=118 is bottom edge!)
            if not repaired and (y == 74 or y == 118):
                for x in range(18, 48):
                    step = (x * 7) % 5
                    yrange = range(ph - 2 - (step % 3), ph) if y == 74 else range(0, 2 + (step % 3))
                    for yy in yrange:
                        ppx[x, yy] = (0, 0, 0, 0)
            im.alpha_composite(plank, (9, y))
            y += ph
            idx += 1

        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        if repaired:
            sd.rectangle([10, 10, 15, H - 12], fill=(42, 28, 18, 55))
            sd.rectangle([W - 16, 10, W - 11, H - 12], fill=(42, 28, 18, 42))
        im.alpha_composite(sh)

        rail_tex = PURE_PILLAR.resize((8, 92), Image.Resampling.LANCZOS)
        for rx in (4, W - 12):
            if repaired:
                im.alpha_composite(rail_tex, (rx, 8))
                im.alpha_composite(rail_tex, (rx, 96))
            else:
                im.alpha_composite(rail_tex.crop((0, 0, 8, 68)), (rx, 8))
                im.alpha_composite(rail_tex.crop((0, 0, 8, 68)), (rx, 120))
            d = ImageDraw.Draw(im)
            if repaired:
                d.rectangle([rx, 8, rx + 7, H - 11], outline=WARM_OUTLINE)
            else:
                d.rectangle([rx, 8, rx + 7, 75], outline=WARM_OUTLINE)
                d.rectangle([rx, 120, rx + 7, H - 11], outline=WARM_OUTLINE)
            post_ys = (5, 58, 128, H - 17) if repaired else (5, 64, 122, H - 17)
            for py in post_ys:
                d.rectangle([rx - 1, py, rx + 8, py + 9], fill=(96, 65, 41, 255), outline=WARM_OUTLINE)
                d.rectangle([rx, py + 1, rx + 6, py + 3], fill=(134, 94, 58, 255))
                d.rectangle([rx + 1, py - 2, rx + 6, py + 1], fill=(208, 174, 96, 255), outline=(92, 68, 34, 230))
        return im

    build_bridge(True).save(os.path.join(OUT_DIR, "bridge_repaired.png"), optimize=True)
    build_bridge(False).save(os.path.join(OUT_DIR, "bridge_broken.png"), optimize=True)

    pier = Image.new("RGBA", (76, 102), (0, 0, 0, 0))
    rng = random.Random(314)
    for row in range(7):
        y = 5 + row * 11
        sx = rng.randint(0, PURE_ENGAWA.width - 240)
        sy = rng.randint(0, PURE_ENGAWA.height - 24)
        plank = PURE_ENGAWA.crop((sx, sy, sx + 240, sy + 22)).resize((62, 11), Image.Resampling.LANCZOS)
        plank = ImageEnhance.Brightness(plank).enhance(0.93 + (row % 3) * 0.04)
        ppx = plank.load()
        for x in range(62):
            r, g, b, _ = ppx[x, 10]
            ppx[x, 10] = (int(r * 0.56), int(g * 0.53), int(b * 0.50), 255)
        pier.alpha_composite(plank, (7, y))

    post = PURE_PILLAR.resize((8, 32), Image.Resampling.LANCZOS)
    ppx_post = post.load()
    for y in range(20, 32):
        for x in range(8):
            r, g, b, a = ppx_post[x, y]
            ppx_post[x, y] = (int(r * 0.68), int(g * 0.74), int(b * 0.72), a)
    pier.alpha_composite(post, (5, 68))
    pier.alpha_composite(post, (63, 68))
    dp = ImageDraw.Draw(pier)
    dp.rectangle([6, 4, 69, 82], outline=WARM_OUTLINE)
    dp.rectangle([5, 68, 12, 99], outline=WARM_OUTLINE)
    dp.rectangle([63, 68, 70, 99], outline=WARM_OUTLINE)
    dp.ellipse([12, 66, 23, 75], fill=(184, 152, 98, 255), outline=(104, 80, 48, 230))
    dp.ellipse([15, 69, 20, 72], fill=(122, 94, 58, 255))
    pier.save(os.path.join(OUT_DIR, "fishing_pier.png"), optimize=True)


# =====================================================================
# 6. BENCH, PUPPY BOX (ZERO MAGENTA!), SYMMETRICAL DOGHOUSE, YATAI STALL, HYDRANGEA
# =====================================================================
def build_remaining_props():
    # A) prop_bench.png (zero magenta!)
    bench = Image.new("RGBA", (54, 28), (0, 0, 0, 0))
    seat_top = PURE_ENGAWA.crop((40, 8, 380, 38)).resize((48, 12), Image.Resampling.LANCZOS)
    seat_front = ImageEnhance.Brightness(PURE_ENGAWA.crop((40, 14, 380, 30)).resize((48, 4), Image.Resampling.LANCZOS)).enhance(0.74)
    leg = PURE_PILLAR.resize((6, 10), Image.Resampling.LANCZOS)
    bench.alpha_composite(leg, (7, 16))
    bench.alpha_composite(leg, (41, 16))
    bench.alpha_composite(seat_top, (3, 4))
    bench.alpha_composite(seat_front, (3, 15))
    bar = ImageEnhance.Brightness(PURE_ENGAWA.crop((80, 16, 320, 28)).resize((32, 3), Image.Resampling.LANCZOS)).enhance(0.72)
    bench.alpha_composite(bar, (11, 20))
    add_subtle_outline(harden_alpha(bench, 120), WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_bench.png"), optimize=True)

    # B) prop_box.png (100% magenta-free warm cardboard puppy box!)
    box = Image.new("RGBA", (38, 28), (0, 0, 0, 0))
    wall_tex = ImageEnhance.Brightness(PURE_ENGAWA.crop((100, 10, 380, 48)).resize((30, 14), Image.Resampling.LANCZOS)).enhance(1.18)
    wall_tex = ImageEnhance.Color(wall_tex).enhance(0.74)
    bd = ImageDraw.Draw(box)
    bd.polygon([(6, 6), (32, 6), (34, 13), (4, 13)], fill=(86, 62, 40, 255))
    box.alpha_composite(wall_tex, (4, 12))
    flap_l = ImageEnhance.Brightness(wall_tex.crop((0, 0, 10, 7))).enhance(1.12)
    flap_r = ImageEnhance.Brightness(wall_tex.crop((18, 0, 28, 7))).enhance(1.08)
    box.alpha_composite(flap_l.rotate(18, expand=True), (0, 5))
    box.alpha_composite(flap_r.rotate(-18, expand=True), (26, 5))
    bd.line([(5, 13), (33, 13)], fill=(122, 88, 54, 220), width=1)
    bd.rectangle([13, 16, 25, 21], fill=(230, 216, 186, 255), outline=(142, 114, 78, 220))
    add_subtle_outline(harden_alpha(box, 120), WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_box.png"), optimize=True)

    # C) prop_doghouse.png (Symmetrical front-facing Japanese tiled roof from bell_tower!)
    dh = Image.new("RGBA", (58, 56), (0, 0, 0, 0))
    bt_clean = chroma_clean(bell_tower)
    # Symmetrical peaked roof of bell_tower: x 175..850, y 75..450
    roof_sm = harden_alpha(bt_clean.crop((175, 75, 850, 450)).resize((56, 31), Image.Resampling.LANCZOS), 110)
    siding = kominka_rep.crop((230, 540, 315, 700)).resize((38, 27), Image.Resampling.LANCZOS)
    dh.alpha_composite(siding, (10, 25))
    dd = ImageDraw.Draw(dh)
    dd.rounded_rectangle([20, 33, 38, 52], radius=8, fill=(42, 28, 20, 255), outline=(112, 76, 46, 255), width=2)
    dd.rectangle([22, 27, 36, 32], fill=(214, 184, 128, 255), outline=WARM_OUTLINE)
    dh.alpha_composite(roof_sm, (1, 1))
    add_subtle_outline(harden_alpha(dh, 115), WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_doghouse.png"), optimize=True)

    # D) prop_festival_stall.png (already looks awesome — keep clean!)
    dag_clean = chroma_clean(dagashiya)
    stall_counter = dag_clean.crop((245, 515, 510, 760)).resize((104, 90), Image.Resampling.LANCZOS)
    stall_awning = dag_clean.crop((232, 480, 775, 560)).resize((124, 24), Image.Resampling.LANCZOS)
    st = Image.new("RGBA", (132, 112), (0, 0, 0, 0))
    post_l = PURE_PILLAR.resize((8, 78), Image.Resampling.LANCZOS)
    st.alpha_composite(post_l, (8, 26))
    st.alpha_composite(post_l, (116, 26))
    st.alpha_composite(harden_alpha(stall_counter, 110), (14, 18))
    sd = ImageDraw.Draw(st)
    for i in range(12):
        col = (196, 56, 46, 255) if i % 2 == 0 else (246, 236, 214, 255)
        sd.rectangle([6 + i * 10, 24, 15 + i * 10, 33], fill=col, outline=(88, 36, 30, 180))
    st.alpha_composite(harden_alpha(stall_awning, 110), (4, 6))
    for lx in (14, 108):
        sd.rounded_rectangle([lx, 32, lx + 10, 44], radius=3, fill=(238, 82, 54, 255), outline=WARM_OUTLINE)
        sd.rectangle([lx + 2, 34, lx + 8, 41], fill=(255, 226, 134, 255))
        sd.rectangle([lx + 2, 31, lx + 8, 33], fill=(56, 38, 28, 255))
        sd.rectangle([lx + 2, 43, lx + 8, 45], fill=(56, 38, 28, 255))
    add_subtle_outline(harden_alpha(st, 115), WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_festival_stall.png"), optimize=True)


# =====================================================================
# 7. CRISP 16-BIT WILDLIFE, FORAGEABLES & KOI SPRITES (replacing crude 4-rect px() blocks!)
# =====================================================================
def build_wildlife_and_forage():
    # A) Kingfisher (wildlife_kingfisher.png, 26x22) — perched Japanese Kawasemi!
    kf = Image.new("RGBA", (26, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(kf)
    # Tail & azure back wing
    d.polygon([(3, 14), (11, 11), (10, 16)], fill=(26, 98, 134, 255))
    d.ellipse([6, 7, 19, 17], fill=(32, 138, 174, 255))
    d.ellipse([8, 8, 17, 14], fill=(64, 182, 206, 255))  # sunlit turquoise sheen
    # Warm chestnut-orange belly
    d.ellipse([9, 12, 18, 18], fill=(224, 126, 54, 255))
    d.ellipse([11, 13, 16, 17], fill=(242, 158, 82, 255))
    # Head + white cheek patch + bright dark eye + sharp black beak
    d.ellipse([13, 4, 21, 12], fill=(30, 132, 168, 255))
    d.rectangle([14, 9, 16, 11], fill=(246, 242, 228, 255))
    d.rectangle([17, 6, 18, 7], fill=(24, 20, 18, 255))
    d.polygon([(20, 7), (25, 8), (20, 9)], fill=(54, 48, 44, 255))
    # Tiny orange feet
    d.line([(12, 18), (12, 20)], fill=(198, 92, 48, 255))
    d.line([(15, 18), (15, 20)], fill=(198, 92, 48, 255))
    add_subtle_outline(kf, WARM_OUTLINE).save(os.path.join(OUT_DIR, "wildlife_kingfisher.png"), optimize=True)

    # B) Tanuki (wildlife_tanuki.png, 32x26) — cute fluffy Japanese raccoon dog!
    tn = Image.new("RGBA", (32, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(tn)
    # Fluffy striped tail
    d.ellipse([2, 12, 12, 20], fill=(124, 92, 62, 255))
    d.rectangle([4, 14, 7, 19], fill=(74, 52, 36, 255))
    # Round warm-brown body + cream belly
    d.ellipse([8, 10, 25, 22], fill=(142, 108, 74, 255))
    d.ellipse([11, 11, 22, 18], fill=(168, 132, 92, 255))
    d.ellipse([12, 15, 21, 22], fill=(224, 206, 174, 255))
    # Round head + ears + classic dark eye mask
    d.ellipse([15, 4, 28, 16], fill=(154, 118, 82, 255))
    d.ellipse([16, 2, 20, 6], fill=(116, 84, 56, 255))
    d.ellipse([23, 2, 27, 6], fill=(116, 84, 56, 255))
    d.ellipse([17, 8, 22, 12], fill=(64, 46, 34, 255))
    d.ellipse([23, 8, 27, 12], fill=(64, 46, 34, 255))
    d.ellipse([20, 10, 25, 14], fill=(234, 220, 192, 255))
    d.point([(19, 9), (24, 9)], fill=(252, 248, 240, 255))
    d.rectangle([22, 11, 23, 12], fill=(42, 30, 24, 255))
    # Little dark paws
    d.rectangle([11, 21, 14, 24], fill=(64, 46, 34, 255))
    d.rectangle([20, 21, 23, 24], fill=(64, 46, 34, 255))
    add_subtle_outline(tn, WARM_OUTLINE).save(os.path.join(OUT_DIR, "wildlife_tanuki.png"), optimize=True)

    # C) Owl (wildlife_owl.png, 26x28)
    ow = Image.new("RGBA", (26, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(ow)
    d.ellipse([5, 9, 21, 24], fill=(138, 110, 84, 255))
    d.ellipse([8, 13, 18, 23], fill=(214, 198, 170, 255))
    for sy in (15, 18, 21):
        d.point([(10, sy), (13, sy), (16, sy)], fill=(124, 96, 72, 255))
    d.ellipse([6, 4, 20, 15], fill=(150, 122, 94, 255))
    d.polygon([(6, 6), (8, 2), (10, 6)], fill=(118, 92, 68, 255))
    d.polygon([(20, 6), (18, 2), (16, 6)], fill=(118, 92, 68, 255))
    d.ellipse([8, 7, 13, 12], fill=(234, 224, 202, 255))
    d.ellipse([13, 7, 18, 12], fill=(234, 224, 202, 255))
    d.rectangle([10, 9, 11, 10], fill=(238, 188, 56, 255))
    d.rectangle([15, 9, 16, 10], fill=(238, 188, 56, 255))
    d.polygon([(12, 11), (14, 11), (13, 13)], fill=(196, 146, 68, 255))
    add_subtle_outline(ow, WARM_OUTLINE).save(os.path.join(OUT_DIR, "wildlife_owl.png"), optimize=True)

    # D) Forageables (forage_bamboo_shoot, forage_mushroom, forage_persimmon, forage_sansai)
    # Bamboo shoot
    bs = Image.new("RGBA", (24, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(bs)
    d.polygon([(12, 3), (5, 22), (19, 22)], fill=(144, 108, 66, 255))
    d.polygon([(12, 5), (7, 21), (15, 21)], fill=(174, 136, 86, 255))
    d.polygon([(12, 3), (9, 11), (15, 11)], fill=(134, 174, 78, 255))
    d.line([(7, 16), (16, 14)], fill=(96, 68, 42, 255))
    d.line([(8, 20), (17, 18)], fill=(96, 68, 42, 255))
    add_subtle_outline(bs, WARM_OUTLINE).save(os.path.join(OUT_DIR, "forage_bamboo_shoot.png"), optimize=True)

    # Forest Matsutake / Shiitake Mushroom cluster
    ms = Image.new("RGBA", (28, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(ms)
    d.rounded_rectangle([9, 12, 16, 21], radius=2, fill=(228, 214, 188, 255))
    d.ellipse([4, 5, 21, 15], fill=(166, 94, 58, 255))
    d.ellipse([6, 6, 18, 12], fill=(198, 126, 82, 255))
    d.rounded_rectangle([18, 15, 23, 21], radius=2, fill=(218, 204, 178, 255))
    d.ellipse([15, 10, 26, 17], fill=(154, 84, 52, 255))
    d.ellipse([17, 11, 24, 14], fill=(186, 114, 74, 255))
    add_subtle_outline(ms, WARM_OUTLINE).save(os.path.join(OUT_DIR, "forage_mushroom.png"), optimize=True)

    # Autumn Persimmon (Kaki)
    ps = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(ps)
    d.ellipse([4, 7, 20, 21], fill=(218, 106, 36, 255))
    d.ellipse([6, 8, 17, 17], fill=(238, 138, 54, 255))
    d.ellipse([8, 9, 12, 12], fill=(252, 188, 102, 255))
    d.polygon([(8, 7), (12, 4), (16, 7), (12, 9)], fill=(78, 124, 54, 255))
    add_subtle_outline(ps, WARM_OUTLINE).save(os.path.join(OUT_DIR, "forage_persimmon.png"), optimize=True)

    # Mountain Sansai wild fern greens
    sn = Image.new("RGBA", (26, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(sn)
    for cx0, cy0, rx, ry, col in [(9, 15, 6, 5, (72, 134, 62, 255)), (17, 15, 6, 5, (64, 122, 56, 255)), (13, 10, 7, 6, (96, 162, 74, 255))]:
        d.ellipse([cx0 - rx, cy0 - ry, cx0 + rx, cy0 + ry], fill=col)
    d.ellipse([10, 7, 15, 11], fill=(138, 198, 98, 255))
    add_subtle_outline(sn, LEAF_OUTLINE).save(os.path.join(OUT_DIR, "forage_sansai.png"), optimize=True)
    print("Built wildlife & forage sprites")


def build_contact_sheet():
    bg = Image.new("RGB", (980, 580), (96, 134, 76))
    items = [
        ("char_player.png", 16, 16, None),
        ("char_village_head.png", 72, 16, None),
        ("pet_shiba_r.png", 132, 38, None),
        ("prop_box.png", 178, 44, None),
        ("prop_doghouse.png", 228, 16, None),
        ("prop_log.png", 298, 34, None),
        ("prop_rock.png", 350, 38, None),
        ("prop_bench.png", 408, 44, None),
        ("prop_grass_green.png", 476, 36, None),
        ("prop_grass_autumn.png", 530, 36, None),
        ("prop_hydrangea_leaf.png", 588, 28, None),
        ("prop_hydrangea_bloom.png", 654, 28, None),
        ("prop_lantern_lit.png", 724, 18, None),
        ("wildlife_kingfisher.png", 764, 46, None),
        ("wildlife_tanuki.png", 796, 42, None),
        ("wildlife_owl.png", 834, 40, None),
        ("forage_bamboo_shoot.png", 868, 42, None),
        ("forage_mushroom.png", 898, 44, None),
        ("forage_persimmon.png", 932, 44, None),
        # Row 2
        ("bridge_repaired.png", 16, 124, None),
        ("bridge_broken.png", 112, 124, None),
        ("fishing_pier.png", 210, 152, None),
        ("pond_restored.png", 304, 140, None),
        ("pond_dry.png", 500, 140, None),
        ("prop_festival_stall.png", 700, 152, None),
        ("stone_well.png", 848, 136, (108, 114)),
        # Row 3
        ("kominka_repaired.png", 16, 356, (280, 200)),
        ("dagashiya.png", 316, 356, (260, 200)),
        ("tree_sakura_spring.png", 596, 372, (165, 178)),
        ("tree_pine_green.png", 780, 372, (158, 178)),
    ]
    for fname, x, y, sz in items:
        p = os.path.join(OUT_DIR, fname)
        if not os.path.exists(p):
            continue
        im = Image.open(p).convert("RGBA")
        if sz:
            im = im.resize(sz, Image.Resampling.LANCZOS)
        bg.paste(im, (x, y), im)
    out_path = os.path.join(ARTIFACT_DIR, "contact_sheet_v6.png")
    bg.save(out_path, optimize=True)
    print("Saved", out_path)


def build_signpost_and_well_broken():
    # 1. Pre-bake weathered/unrepaired stone_well_broken.png (eliminates per-frame ctx.filter!)
    well_im = Image.open(os.path.join(OUT_DIR, "stone_well.png")).convert("RGBA")
    rgb = well_im.convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(0.55)
    rgb = ImageEnhance.Brightness(rgb).enhance(0.84)
    broken = rgb.convert("RGBA")
    broken.putalpha(well_im.getchannel("A"))
    broken.save(os.path.join(OUT_DIR, "stone_well_broken.png"), optimize=True)

    # 2. Add subtle carved Japanese brush-stroke lettering onto prop_signpost.png (not blank wood!)
    sp_path = os.path.join(OUT_DIR, "prop_signpost.png")
    if os.path.exists(sp_path):
        sp = Image.open(sp_path).convert("RGBA")
        w, h = sp.size
        d = ImageDraw.Draw(sp)
        ink = (82, 56, 36, 210)
        # Two crisp subtle horizontal carved script lines + directional arrow notch inside signboard
        y1 = int(h * 0.34)
        y2 = int(h * 0.46)
        x0 = int(w * 0.27)
        x1 = int(w * 0.72)
        d.line([(x0, y1), (x0 + 5, y1)], fill=ink, width=1)
        d.line([(x0 + 7, y1), (x1, y1)], fill=ink, width=1)
        d.line([(x0 + 2, y2), (x0 + 8, y2)], fill=ink, width=1)
        d.line([(x0 + 10, y2), (x1 - 2, y2)], fill=ink, width=1)
        sp.save(sp_path, optimize=True)
    print("Built stone_well_broken.png & carved prop_signpost.png")


def build_m2_kominka_props():
    sw_w, sw_h = stone_well.size
    stone_patch = stone_well.crop((int(sw_w * 0.30), int(sw_h * 0.72), int(sw_w * 0.68), int(sw_h * 0.87))).convert("RGBA")

    # 1. prop_stone_mill.png (34x34) — Traditional Japanese granite Ishiusu (脫穀石臼)
    sm = Image.new("RGBA", (34, 34), (0, 0, 0, 0))
    # Lower stone base cylinder
    base_m = Image.new("L", (34, 34), 0)
    bd = ImageDraw.Draw(base_m)
    bd.ellipse([4, 16, 28, 30], fill=255)
    bd.rectangle([4, 14, 28, 24], fill=255)
    st_low = ImageEnhance.Brightness(stone_patch.resize((34, 34), Image.Resampling.LANCZOS)).enhance(0.84)
    sm.paste(st_low, (0, 0), base_m)
    # Upper rotating granite wheel
    top_m = Image.new("L", (34, 34), 0)
    td = ImageDraw.Draw(top_m)
    td.ellipse([5, 6, 27, 19], fill=255)
    td.rectangle([5, 11, 27, 17], fill=255)
    st_hi = ImageEnhance.Brightness(stone_patch.resize((34, 34), Image.Resampling.LANCZOS)).enhance(1.06)
    sm.paste(st_hi, (0, 0), top_m)
    d = ImageDraw.Draw(sm)
    # Stone seam & milled white-rice dust rim
    d.arc([5, 13, 27, 23], 15, 165, fill=(238, 230, 210, 220), width=2)
    d.ellipse([6, 7, 26, 17], outline=(98, 94, 86, 220), width=1)
    # Center grain hopper hole with golden paddy rice
    d.ellipse([13, 10, 19, 14], fill=(64, 58, 52, 255))
    d.ellipse([14, 11, 18, 13], fill=(224, 184, 78, 255))
    # Side wooden turning handle peg
    d.rectangle([25, 4, 29, 14], fill=(138, 92, 54, 255), outline=WARM_OUTLINE)
    d.rectangle([26, 5, 28, 9], fill=(176, 126, 78, 255))
    add_subtle_outline(harden_alpha(sm, 120), STONE_OUTLINE).save(os.path.join(OUT_DIR, "prop_stone_mill.png"), optimize=True)

    # 2. prop_shimenawa.png (48x24) — Sacred braided straw New Year Shimenawa with white shide & daidai orange!
    sh = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    # Tapered thick braided straw rope arch
    d.polygon([(4, 7), (14, 4), (34, 4), (44, 7), (42, 11), (32, 13), (16, 13), (6, 11)], fill=(192, 152, 78, 255))
    d.polygon([(8, 6), (24, 5), (40, 6), (34, 9), (14, 9)], fill=(224, 188, 108, 255))
    for rx in range(10, 39, 5):
        d.line([(rx, 5), (rx - 2, 12)], fill=(132, 98, 46, 220), width=1)
    # Pine sprigs tucked behind rope
    d.polygon([(14, 3), (20, 1), (22, 6)], fill=(62, 118, 54, 255))
    d.polygon([(34, 3), (28, 1), (26, 6)], fill=(62, 118, 54, 255))
    # 4 crisp white zigzag paper Shide streamers
    for sx in (11, 18, 28, 35):
        d.polygon([(sx, 11), (sx + 3, 11), (sx + 1, 16), (sx + 4, 16), (sx + 2, 21), (sx - 1, 21), (sx + 1, 16), (sx - 1, 15)], fill=(248, 244, 232, 255))
    # Center Daidai bitter orange
    d.ellipse([21, 7, 27, 13], fill=(234, 124, 38, 255))
    d.point([(23, 9), (24, 9)], fill=(255, 192, 110, 255))
    add_subtle_outline(sh, WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_shimenawa.png"), optimize=True)

    # 3. prop_kotatsu.png (48x38) — Cozy Japanese Tatami Kotatsu with crimson quilt & bowl of tangerines!
    kt = Image.new("RGBA", (48, 38), (0, 0, 0, 0))
    d = ImageDraw.Draw(kt)
    # Puffy quilted blanket skirt
    d.rounded_rectangle([3, 7, 45, 35], radius=8, fill=(166, 56, 46, 255))
    d.rounded_rectangle([5, 9, 43, 31], radius=6, fill=(194, 74, 58, 255))
    # Subtle woven kimono check pattern on blanket hem
    for gx in range(8, 42, 6):
        d.line([(gx, 28), (gx, 34)], fill=(136, 42, 34, 180), width=1)
    d.line([(6, 31), (42, 31)], fill=(224, 178, 112, 160), width=1)
    # Warm cedar wood tabletop using PURE_ENGAWA!
    top_tex = PURE_ENGAWA.crop((60, 10, 340, 52)).resize((30, 19), Image.Resampling.LANCZOS)
    tmask = Image.new("L", (30, 19), 0)
    ImageDraw.Draw(tmask).rounded_rectangle([0, 0, 29, 18], radius=3, fill=255)
    kt.paste(top_tex, (9, 8), tmask)
    d.rounded_rectangle([9, 8, 38, 26], radius=3, outline=WARM_OUTLINE, width=1)
    # Ceramic tray + 3 bright winter tangerines (mikan) + teacup!
    d.ellipse([18, 13, 30, 22], fill=(238, 232, 214, 255), outline=(146, 134, 114, 220))
    for mx, my in [(20, 15), (24, 14), (23, 17)]:
        d.ellipse([mx, my, mx + 4, my + 4], fill=(238, 136, 36, 255))
        d.point([(mx + 1, my + 1)], fill=(255, 206, 118, 255))
    d.ellipse([12, 16, 16, 20], fill=(78, 116, 84, 255), outline=WARM_OUTLINE)
    add_subtle_outline(kt, WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_kotatsu.png"), optimize=True)

    # 4. prop_shishi_odoshi.png (34x30) — Mossy stone garden basin + emerald bamboo water clapper!
    so = Image.new("RGBA", (34, 30), (0, 0, 0, 0))
    bm = Image.new("L", (34, 30), 0)
    ImageDraw.Draw(bm).ellipse([5, 14, 29, 27], fill=255)
    so.paste(stone_patch.resize((34, 30), Image.Resampling.LANCZOS), (0, 0), bm)
    d = ImageDraw.Draw(so)
    d.ellipse([9, 17, 25, 24], fill=(64, 144, 168, 255))
    d.ellipse([11, 18, 22, 22], fill=(102, 178, 198, 255))
    # Bamboo support posts + angled rocking bamboo tube
    d.rectangle([16, 6, 19, 19], fill=(82, 136, 58, 255), outline=LEAF_OUTLINE)
    d.polygon([(6, 12), (24, 5), (26, 9), (8, 16)], fill=(106, 168, 72, 255))
    d.line([(7, 13), (24, 6)], fill=(154, 206, 108, 220), width=1)
    # Trickling spring water spout
    d.rectangle([24, 2, 29, 8], fill=(78, 132, 54, 255))
    d.line([(24, 7), (22, 12)], fill=(166, 228, 244, 220), width=1)
    add_subtle_outline(so, WARM_OUTLINE).save(os.path.join(OUT_DIR, "prop_shishi_odoshi.png"), optimize=True)

    # 5. prop_dust.png (28x20) — Soft shaded 16-bit Kominka dust bunny / cobweb mound
    du = Image.new("RGBA", (28, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(du)
    d.ellipse([3, 7, 25, 18], fill=(124, 114, 102, 255))
    d.ellipse([6, 4, 20, 15], fill=(152, 142, 128, 255))
    d.ellipse([11, 6, 23, 16], fill=(140, 130, 116, 255))
    d.ellipse([9, 6, 16, 11], fill=(182, 174, 160, 255))
    d.point([(7, 13), (18, 12), (14, 8)], fill=(208, 200, 186, 255))
    add_subtle_outline(du, (78, 70, 62, 210)).save(os.path.join(OUT_DIR, "prop_dust.png"), optimize=True)

    # 6. prop_drying_rack.png (fresh orange persimmons) & prop_drying_rack_ready.png (frosted amber dried persimmons!)
    for ready in (False, True):
        dr = Image.new("RGBA", (42, 34), (0, 0, 0, 0))
        d = ImageDraw.Draw(dr)
        # Bamboo horizontal pole & twin cedar posts
        d.rectangle([4, 6, 7, 31], fill=(116, 78, 46, 255), outline=WARM_OUTLINE)
        d.rectangle([35, 6, 38, 31], fill=(116, 78, 46, 255), outline=WARM_OUTLINE)
        d.rectangle([2, 7, 40, 11], fill=(104, 152, 68, 255), outline=LEAF_OUTLINE)
        d.line([(3, 8), (39, 8)], fill=(150, 198, 102, 220), width=1)
        # 4 hanging hemp cords with persimmons!
        col_main = (156, 76, 32, 255) if ready else (232, 116, 38, 255)
        col_hi = (242, 232, 216, 220) if ready else (252, 186, 98, 255)  # sugar frost when ready!
        for idx, hx in enumerate((11, 18, 25, 32)):
            d.line([(hx, 11), (hx, 25)], fill=(196, 174, 124, 230), width=1)
            for py in (14 + (idx % 2) * 2, 22 + ((idx + 1) % 2) * 2):
                d.ellipse([hx - 3, py, hx + 3, py + 6], fill=col_main, outline=WARM_OUTLINE)
                d.point([(hx - 1, py + 2), (hx, py + 2)], fill=col_hi)
        fname = "prop_drying_rack_ready.png" if ready else "prop_drying_rack.png"
        add_subtle_outline(dr, WARM_OUTLINE).save(os.path.join(OUT_DIR, fname), optimize=True)

    # 7. Pre-bake honest unlit kominka_interior_cold.png (cold grey ash & charred wood in Irori pit before Milestone 4!)
    ki = Image.open(os.path.join(OUT_DIR, "kominka_interior.png")).convert("RGBA")
    ki_cold = ki.copy()
    kw, kh = ki_cold.size
    kpx = ki_cold.load()
    # Inside the Tatami Irori pit (rel x: 0.675..0.775, rel y: 0.555..0.635), quench all glowing orange/yellow/red fire pixels into cold ash & dark charcoal!
    for y in range(int(kh * 0.555), int(kh * 0.635)):
        for x in range(int(kw * 0.675), int(kw * 0.775)):
            r, g, b, a = kpx[x, y]
            if a < 100:
                continue
            # Detect warm fire glow / orange flames / red embers / bright hearth illumination
            if r > b + 28 and r > 115:
                lum = int((r * 0.25 + g * 0.45 + b * 0.30) * 0.55)
                kpx[x, y] = (max(48, min(112, lum + 6)), max(46, min(108, lum + 4)), max(44, min(104, lum)), a)
    ki_cold.save(os.path.join(OUT_DIR, "kominka_interior_cold.png"), optimize=True)

    print("Built M2 Kominka props (stone_mill, shimenawa, kotatsu, shishi_odoshi, dust, drying_rack, kominka_interior_cold)")


if __name__ == "__main__":
    build_firewood()
    build_mossy_rock()
    build_tall_grass()
    build_garden_pond(True)
    build_garden_pond(False)
    build_bridge_and_pier()
    build_remaining_props()
    build_wildlife_and_forage()
    build_signpost_and_well_broken()
    build_m2_kominka_props()
    build_contact_sheet()
