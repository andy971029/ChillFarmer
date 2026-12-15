import os
from collections import deque
from PIL import Image, ImageDraw

ARTIFACT = r"C:\Users\andy9\.gemini\antigravity\brain\f99d1aee-c805-413b-8102-4bf27c8b62cf\villagers_pets_miko_sheet_1797320259320.jpg"
OUT_DIR = r"d:\Projects\ChillFarmer\assets"
WARM_OUTLINE = (58, 43, 32, 235)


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


sheet = Image.open(ARTIFACT).convert("RGBA")
sw, sh = sheet.size
print("Sheet size:", sw, sh)

# 2x3 grid coordinates (generous magenta padding around each cell)
cols = [(0.01, 0.33), (0.34, 0.66), (0.67, 0.99)]
rows = [(0.02, 0.49), (0.50, 0.98)]

portraits = [
    (0, 0, "portrait_village_head.png"),
    (0, 1, "portrait_peddler.png"),
    (0, 2, "portrait_miko.png"),
    (1, 0, "portrait_shiba.png"),
    (1, 1, "portrait_cat.png"),
]

for r, c, fname in portraits:
    x0, x1 = int(sw * cols[c][0]), int(sw * cols[c][1])
    y0, y1 = int(sh * rows[r][0]), int(sh * rows[r][1])
    cell = chroma_clean(sheet.crop((x0, y0, x1, y1)))
    bbox = cell.getbbox()
    if bbox:
        # Trim 4px inside the dark outer portrait frame so it fits cleanly inside .dialogue-portrait's border!
        bx0, by0, bx1, by1 = bbox
        cell = cell.crop((bx0 + 6, by0 + 6, bx1 - 6, by1 - 6))
    out = cell.resize((128, 128), Image.Resampling.LANCZOS).convert("RGB")
    out.save(os.path.join(OUT_DIR, fname), optimize=True)
    print(f"Saved {fname}: {out.size}")

# Slice full-body top-down Shrine Miko "Kaede" sprite (Row 1, Col 2) at uniform 56px human height!
mx0, mx1 = int(sw * cols[2][0]), int(sw * cols[2][1])
my0, my1 = int(sh * rows[1][0]), int(sh * rows[1][1])
miko_raw = chroma_clean(sheet.crop((mx0, my0, mx1, my1)))
mbbox = miko_raw.getbbox()
if mbbox:
    miko_raw = miko_raw.crop(mbbox)
mw, mh = miko_raw.size
th = 56
tw = max(1, round(mw * (th / mh)))
miko_sm = miko_raw.resize((tw, th), Image.Resampling.LANCZOS)
px = miko_sm.load()
for y in range(th):
    for x in range(tw):
        r, g, b, a = px[x, y]
        if a < 115 or is_magenta(r, g, b):
            px[x, y] = (0, 0, 0, 0)
        else:
            px[x, y] = (r, g, b, 255)
miko_sm.save(os.path.join(OUT_DIR, "char_miko.png"), optimize=True)
print("Saved char_miko.png:", miko_sm.size)

# Bake 2 crisp 16-bit M4 furnishing upgrades: prop_tea_set.png (Engawa Tea Set) & prop_garden_bonsai.png (Courtyard Pine Bonsai)
def add_outline(im, col=WARM_OUTLINE):
    w, h = im.size
    src = im.load()
    out = im.copy()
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

# 1. Engawa Tea Set Tray (prop_tea_set.png, 30x22)
ts = Image.new("RGBA", (30, 22), (0, 0, 0, 0))
d = ImageDraw.Draw(ts)
d.rounded_rectangle([3, 7, 27, 20], radius=3, fill=(108, 68, 38, 255))
d.rounded_rectangle([5, 9, 25, 18], radius=2, fill=(142, 96, 56, 255))
# Cast-iron Kyusu teapot + wooden handle
d.ellipse([7, 8, 16, 16], fill=(56, 54, 52, 255))
d.ellipse([9, 7, 14, 11], fill=(86, 82, 78, 255))
d.line([(15, 11), (19, 9)], fill=(154, 110, 62, 255), width=2)
# Two ceramic Yunomi green-tea cups
for cx in (19, 23):
    d.rounded_rectangle([cx - 2, 12, cx + 2, 17], radius=1, fill=(238, 230, 210, 255))
    d.rectangle([cx - 1, 13, cx + 1, 14], fill=(108, 164, 74, 255))
add_outline(ts).save(os.path.join(OUT_DIR, "prop_tea_set.png"), optimize=True)

# 2. Courtyard Aged Pine Bonsai on Stone Pedestal (prop_garden_bonsai.png, 44x44)
bs = Image.new("RGBA", (44, 44), (0, 0, 0, 0))
d = ImageDraw.Draw(bs)
# Stone stand + ceramic cobalt bonsai pot
d.rounded_rectangle([12, 34, 32, 42], radius=2, fill=(122, 118, 110, 255))
d.rectangle([13, 35, 31, 37], fill=(156, 152, 142, 255))
d.polygon([(11, 26), (33, 26), (30, 35), (14, 35)], fill=(62, 84, 112, 255))
d.rectangle([11, 25, 33, 28], fill=(82, 108, 140, 255))
# Moss mound + gnarled pine trunk
d.ellipse([14, 23, 30, 27], fill=(86, 132, 62, 255))
d.polygon([(20, 25), (24, 25), (25, 17), (19, 14), (17, 17)], fill=(108, 72, 46, 255))
d.line([(21, 17), (28, 13)], fill=(108, 72, 46, 255), width=3)
# Layered sculptural pine needle pads
for ex, ey, rx, ry in [(13, 15, 8, 5), (29, 14, 9, 5), (22, 8, 11, 6)]:
    d.ellipse([ex - rx, ey - ry, ex + rx, ey + ry], fill=(46, 98, 56, 255))
    d.ellipse([ex - rx + 2, ey - ry + 1, ex + rx - 2, ey + ry - 2], fill=(72, 134, 74, 255))
    d.ellipse([ex - rx + 4, ey - ry + 1, ex + rx - 4, ey], fill=(106, 168, 92, 255))
add_outline(bs).save(os.path.join(OUT_DIR, "prop_garden_bonsai.png"), optimize=True)
print("Saved prop_tea_set.png & prop_garden_bonsai.png")
