#!/usr/bin/env python3
"""Original 8-bit fisher character v7 remodel (builder-drawn).

Regenerate: python3 tools/draw-character.py
(writes client/src/assets/pixel-fisher/character-8bit.png;
previews land in /tmp).

48x64 grid, displayed x205 y513 w288 h384 (6 units/cell),
sunk 24 units into the boat so the hull rim (local y~790)
cuts across the waist (cell row ~46) and the character
sits inside the boat instead of standing behind it.
Rod grip cell (35.8,45.4) = local (420,785.5), rear hand
cell (30.6,47.7), both fists drawn over the handle/rim
by FisherRod. No mouth (removed at Andrian's request).
v5 fixes "tangannya patah": the far hand used to sit below
the rim, so the boat sliced its arm and the rod overlay's
forearm stub + double cuff read as a broken, segmented arm.
Now both arms run parallel down-forward with one gentle
elbow each, one coral cuff per wrist in the sprite, and
FisherRod only draws the pixel fists over the handle.
"""
from PIL import Image, ImageDraw
import math, os

W, H = 48, 64
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

OUT = (35, 32, 74, 255)
SKIN = (255, 210, 161, 255)
SKIN_SH = (242, 169, 126, 255)
SKIN_DK = (214, 138, 96, 255)
HAIR = (91, 58, 41, 255)
HAIR_DK = (64, 38, 26, 255)
BEANIE = (31, 122, 140, 255)
BEANIE_SH = (22, 98, 115, 255)
BEANIE_LT = (74, 168, 186, 255)
BEANIE_XD = (16, 74, 92, 255)
CREAM = (255, 243, 214, 255)
CREAM_SH = (238, 214, 170, 255)
SWEATER = (245, 185, 63, 255)
SWEATER_SH = (224, 158, 44, 255)
SWEATER_DK = (199, 134, 34, 255)
SWEATER_LT = (255, 214, 110, 255)
SCARF = (232, 93, 93, 255)
SCARF_SH = (199, 66, 66, 255)
SCARF_LT = (255, 140, 120, 255)
DENIM = (43, 94, 167, 255)
DENIM_SH = (33, 74, 134, 255)
DENIM_LT = (84, 140, 205, 255)
YELLOW = (255, 220, 90, 255)
BLUSH = (255, 158, 158, 255)
EYE = (35, 32, 74, 255)
WHITE = (255, 255, 255, 255)


def ellipse(cx, cy, rx, ry, color):
    for y in range(H):
        for x in range(W):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                img.putpixel((x, y), color)


def rect(x0, y0, x1, y1, color):
    d.rectangle([x0, y0, x1, y1], fill=color)


def thick_line(x0, y0, x1, y1, width, color):
    steps = max(2, int(math.hypot(x1 - x0, y1 - y0) * 3))
    for i in range(steps + 1):
        t = i / steps
        ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t,
                width / 2, width / 2, color)


def arm(points, width, color):
    for wdt, col in ((width + 2, OUT), (width, color)):
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            thick_line(x0, y0, x1, y1, wdt, col)


def cuff(p0, p1, width):
    """Coral band across the forearm with dark edges."""
    thick_line(p0[0], p0[1], p1[0], p1[1], width + 1.8, OUT)
    thick_line(p0[0], p0[1], p1[0], p1[1], width, SCARF_SH)
    thick_line(p0[0], p0[1], p0[0] + (p1[0] - p0[0]) * 0.4,
               p0[1] + (p1[1] - p0[1]) * 0.4, width, SCARF)


def fist(cx, cy, rx, ry):
    """Sprite fist under the rod overlay: skin block, finger
    grooves along the bottom, thumb shade top-left."""
    ellipse(cx, cy, rx + 0.7, ry + 0.7, OUT)
    ellipse(cx, cy, rx, ry, SKIN)
    for gx in (cx - rx * 0.55, cx, cx + rx * 0.55):
        px(round(gx), round(cy + ry - 0.6), SKIN_DK)
        px(round(gx), round(cy + ry - 1.6), SKIN_SH)
    px(round(cx - rx + 0.4), round(cy - ry + 1.2), SKIN_SH)
    px(round(cx - rx + 0.4), round(cy - ry + 2.2), SKIN_SH)


def px(x, y, color):
    if 0 <= x < W and 0 <= y < H:
        img.putpixel((x, y), color)


# ---- legs (hidden behind boat) ----
rect(15, 49, 33, 57, DENIM)
rect(15, 55, 33, 57, DENIM_SH)
rect(23, 52, 24, 57, DENIM_SH)
ellipse(36, 55, 3.2, 2.4, SCARF)
ellipse(36.5, 54.4, 2.2, 1.4, SCARF_LT)

# ---- torso: short, rounded mustard sweater ----
ellipse(22, 40, 10.5, 10, SWEATER)
rect(12, 34, 32, 47, SWEATER)
ellipse(22, 34, 10.5, 3.5, SWEATER)
ellipse(22, 47, 10.5, 3.5, SWEATER)
rect(30, 36, 32, 46, SWEATER_SH)
rect(12, 36, 13, 46, SWEATER_SH)
thick_line(14, 35, 13.4, 44, 2.2, SWEATER_LT)
for yy in (37, 41, 45):
    for xx in (15, 19, 23, 27):
        px(xx, yy, SWEATER_SH)

# ---- overalls bib ----
rect(17, 39, 26, 50, DENIM)
rect(17, 39, 26, 40, DENIM_SH)
rect(24, 39, 26, 50, DENIM_SH)
rect(16, 34, 18, 40, DENIM)
rect(24, 34, 26, 40, DENIM)
px(17, 40, YELLOW); px(18, 40, YELLOW)
px(24, 40, YELLOW); px(25, 40, YELLOW)
rect(19, 44, 24, 48, DENIM_SH)
rect(19, 44, 24, 44, DENIM)
for xx in range(19, 25):
    px(xx, 44, DENIM_LT)
px(21, 46, YELLOW)

# ---- far arm: behind, parallel to near arm, darker ----
arm([(26.5, 38), (28.3, 42.8), (30.0, 46.6)], 4.8, SWEATER_DK)
thick_line(27.5, 39.5, 28.8, 43, 1.6, SWEATER_SH)
cuff((29.4, 45.0), (30.05, 46.7), 4.6)
fist(30.6, 47.7, 2.6, 2.3)

# ---- near arm: shoulder -> soft elbow -> main grip ----
arm([(29, 35.5), (32.8, 40.6), (35.3, 44.3)], 5.2, SWEATER)
thick_line(30, 36.8, 33, 41.2, 1.8, SWEATER_LT)
thick_line(34.2, 41.5, 35.2, 44, 1.8, SWEATER_SH)
cuff((34.7, 42.7), (35.35, 44.4), 5.0)
fist(35.8, 45.4, 2.8, 2.5)

# ---- scarf: wrap + knot + tail ----
ellipse(22, 29.5, 10, 3.2, SCARF)
rect(12, 28, 32, 31, SCARF)
rect(12, 28, 32, 28, SCARF_LT)
rect(12, 30, 32, 31, SCARF_SH)
for xx in range(14, 32, 4):
    rect(xx, 29, xx, 30, SCARF_SH)
ellipse(15, 32.5, 2.6, 2.2, SCARF_SH)
ellipse(15, 32.2, 2, 1.7, SCARF)
rect(13.4, 34, 16.4, 41, SCARF)
rect(13.4, 39, 16.4, 41, SCARF_SH)
px(14, 36, SCARF_LT); px(14, 38, SCARF_LT)
for xx in (13, 15, 16):
    px(xx, 42, SCARF_SH)

# ---- head: big chibi, rounded ----
ellipse(21.5, 19.5, 11, 10, SKIN)
for y in range(17, 28):
    # cheek shade only where inside the head ellipse
    if ((31.5 - 21.5) / 11) ** 2 + ((y + 0.5 - 19.5) / 10) ** 2 <= 1:
        px(31, y, SKIN_SH)
rect(19, 28, 24, 28, SKIN_SH)

# ---- beanie: dome + ribbed brim + pompom ----
ellipse(21.5, 10.5, 12, 7.5, BEANIE)
ellipse(16.5, 7, 4.6, 2.8, BEANIE_LT)
for y in range(5, 13):
    if ((32.5 - 21.5) / 12) ** 2 + ((y + 0.5 - 10.5) / 7.5) ** 2 <= 1:
        px(32, y, BEANIE_SH)
rect(10, 12, 33, 15, BEANIE_SH)
rect(10, 12, 33, 12, BEANIE)
ellipse(10.5, 13.5, 1.6, 2, BEANIE_SH)
ellipse(32.5, 13.5, 1.6, 2, BEANIE_SH)
for xx in range(12, 33, 3):
    rect(xx, 13, xx, 15, BEANIE_XD)
rect(10, 15, 33, 15, BEANIE_XD)
ellipse(11, 3.5, 3.6, 3.4, CREAM)
ellipse(10, 2.6, 2.2, 1.8, WHITE)
px(13, 5, CREAM_SH); px(14, 4, CREAM_SH); px(12, 6, CREAM_SH)

# ---- hair under brim ----
rect(12, 16, 31, 18, SKIN)
for x in range(12, 32):
    depth = 17 if (x // 3) % 2 == 0 else 16
    rect(x, 16, x, depth, HAIR)
rect(10, 14, 12, 25, HAIR)
rect(10, 14, 10, 25, HAIR_DK)
ellipse(11, 25, 1.8, 1.6, HAIR)
rect(31, 15, 32, 20, HAIR)
ellipse(9.8, 21, 1.4, 2, SKIN)
px(9, 21, SKIN_SH); px(9, 22, SKIN_SH)

# ---- face ----
for ex in (18, 25):
    rect(ex, 21, ex + 1, 24, EYE)
    px(ex + 1, 21, WHITE)
rect(18, 19, 20, 19, HAIR_DK)
rect(25, 19, 27, 19, HAIR_DK)
px(29, 24, SKIN_SH)
rect(14, 24, 15, 25, BLUSH)
rect(28, 24, 29, 25, BLUSH)


# ---- v7 remodel details ----
# beanie stripes + fish patch
for yy in (8, 10):
    for xx in range(12, 32):
        if img.getpixel((xx, yy)) in (BEANIE, BEANIE_LT, BEANIE_SH):
            px(xx, yy, BEANIE_LT if yy == 8 else BEANIE_XD)
rect(25, 12, 29, 15, CREAM)
px(26, 13, (31, 122, 140, 255)); px(27, 13, (31, 122, 140, 255)); px(28, 14, (31, 122, 140, 255))
px(25, 14, (31, 122, 140, 255))
# hair strands over forehead + side locks
for xx, ln in ((14, 20), (17, 19), (21, 20), (25, 19), (29, 20)):
    rect(xx, 16, xx, ln, HAIR)
    px(xx, ln + 1, HAIR_DK)
rect(10, 20, 11, 27, HAIR)
px(10, 28, HAIR_DK); px(11, 28, HAIR)
# bigger eyes: white, iris, double highlight, lashes
for ex in (17, 24):
    rect(ex, 20, ex + 3, 24, WHITE)
    rect(ex + 1, 21, ex + 2, 24, EYE)
    px(ex + 2, 21, WHITE); px(ex + 1, 23, (120, 200, 240, 255))
    rect(ex, 20, ex + 3, 20, EYE)
    px(ex - 1, 20, EYE); px(ex + 4, 20, EYE)
rect(17, 18, 20, 18, HAIR_DK)
rect(24, 18, 27, 18, HAIR_DK)
# nose shade only (still no mouth)
px(22, 25, SKIN_SH); px(22, 26, SKIN_SH)
# scarf stripes + fringe
for xx in range(13, 32, 5):
    rect(xx, 28, xx + 1, 31, SCARF_LT)
for xx in (13, 14, 15, 16):
    px(xx, 42, SCARF); px(xx, 43, SCARF_SH)
# sweater cable knit + chest pocket with bobber
for yy in range(35, 47, 2):
    px(14, yy, SWEATER_LT); px(15, yy + 1, SWEATER_SH)
    px(29, yy, SWEATER_SH); px(28, yy + 1, SWEATER_LT)
rect(18, 41, 25, 46, DENIM)
rect(18, 41, 25, 41, DENIM_LT)
for xx in range(18, 26):
    px(xx, 46, YELLOW)
ellipse(21.5, 43.5, 1.8, 1.8, SCARF)
rect(20, 42, 23, 43, CREAM)
# overall stitching + buttons shine
for yy in range(40, 50, 2):
    px(17, yy, YELLOW); px(26, yy, YELLOW)
px(17, 40, WHITE); px(24, 40, WHITE)
# arm shading stripes
thick_line(30.5, 37.5, 33.5, 41.5, 1.2, SWEATER_DK)
thick_line(27.8, 40, 29.2, 43.5, 1.2, SWEATER)

# ---- outer outline ----
src = img.copy()
for y in range(H):
    for x in range(W):
        if src.getpixel((x, y))[3] == 0:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and src.getpixel((nx, ny))[3] > 0:
                    img.putpixel((x, y), OUT)
                    break

img.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "client/src/assets/pixel-fisher/character-8bit.png"))
prev = Image.new("RGBA", (W * 12, H * 12), (38, 70, 140, 255))
prev.alpha_composite(img.resize((W * 12, H * 12), Image.NEAREST))
prev.convert("RGB").save("/tmp/character-v7-zoom.png")

# ---- composite with boat/cooler + NEW rod + pixel fists ----
base = os.path.expanduser(
    "~/workspace/ts-spaces/game-incremental-memancing/client/src/assets/pixel-fisher/")
comp = Image.new("RGBA", (760, 520), (64, 110, 190, 255))
cd = ImageDraw.Draw(comp)
cd.rectangle([0, 390, 760, 520], fill=(30, 90, 170, 255))
cooler = Image.open(base + "cooler.png").resize((152, 101), Image.NEAREST)
comp.alpha_composite(cooler, (108, 718 - 450))
comp.alpha_composite(img.resize((288, 384), Image.NEAREST), (205, 513 - 450))
boat = Image.open(base + "boat-8bit.png").resize((640, 180), Image.NEAREST)
comp.alpha_composite(boat, (15, 762 - 450))

# rod geometry in local coords: main grip (420,785.5), dir to tip
ang = math.radians(-23.4)
ux, uy = math.cos(ang), math.sin(ang)
px_, py_ = uy, -ux  # up-perp
G = (420, 785.5 - 450)
def along(s, perp=0):
    # s in rig units -> local = /0.52
    return (G[0] + (ux * s + px_ * perp) / 0.52,
            G[1] + (uy * s + py_ * perp) / 0.52)
def lw(rig_w):  # rig width -> local px
    return max(1, round(rig_w / 0.52))
U = 1.045  # len/250 home
# blank tapered segments (s from grip to tip ~244 rig)
segs = [(0, 70, 9, 5.8), (70, 140, 7.5, 4.8), (140, 195, 6, 3.8), (195, 244, 4.5, 2.6)]
for s0, s1, wo, wb in segs:
    cd.line([along(s0), along(s1)], fill=(27, 34, 80), width=lw(wo * U))
for s0, s1, wo, wb in segs:
    cd.line([along(s0), along(s1)], fill=(150, 95, 55), width=lw(wb * U))
# guides
for s in (105, 155, 205):
    p = along(s); q = along(s, -9 * U)
    cd.line([p, q], fill=(27, 34, 80), width=lw(3 * U))
    r = 4.2 * U / 0.52
    cd.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r],
               outline=(255, 201, 60), width=lw(3 * U))
# handle butt -> gripEnd
cd.line([along(-40 * U), along(26 * U)], fill=(27, 34, 80), width=lw(12.5 * U))
cd.line([along(-40 * U), along(26 * U)], fill=(93, 58, 34), width=lw(9.5 * U))
for s in (-36, -9.5, 10, 16, 22):
    cd.line([along(s * U, 5 * U), along(s * U, -5 * U)],
            fill=(255, 201, 60), width=lw(2.4 * U))
# butt cap
bp = along(-40 * U); r = 6 * U / 0.52
cd.ellipse([bp[0] - r, bp[1] - r, bp[0] + r, bp[1] + r],
           fill=(255, 201, 60), outline=(27, 34, 80), width=lw(3 * U))
# reel below blank at s=45
rp = along(45 * U, -20 * U)
cd.line([along(45 * U), rp], fill=(27, 34, 80), width=lw(5 * U))
r = 12 * U / 0.52
cd.ellipse([rp[0] - r, rp[1] - r, rp[0] + r, rp[1] + r],
           fill=(255, 201, 60), outline=(27, 34, 80), width=lw(3.6 * U))
r2 = 7 * U / 0.52
cd.ellipse([rp[0] - r2, rp[1] - r2, rp[0] + r2, rp[1] + r2], fill=(93, 58, 34))
r3 = 3 * U / 0.52
cd.ellipse([rp[0] - r3, rp[1] - r3, rp[0] + r3, rp[1] + r3], fill=(27, 34, 80))

FIST_FRONT = [
    ".SSKK..",
    "SSSSSK.",
    "SSSSSSK",
    "KSSSSSK",
    "KsSsSsK",
    ".KKKKK.",
]
FIST_REAR = [
    "..KKSS.",
    ".KSSSSS",
    "KSSSSSS",
    "KSSSSSK",
    "KsSsSsK",
    ".KKKKK.",
]
FCOL = {"K": (35, 32, 74), "S": (255, 210, 161), "s": (214, 138, 96)}
def draw_fist(center_s, fmap):
    c = along(center_s)
    unit = 6.0  # local px per cell
    for row_i, row in enumerate(fmap):
        for col_i, ch in enumerate(row):
            if ch == ".":
                continue
            # local fist coords: x along rod, y down-perp
            fx = (col_i - 3) * unit
            fy = (row_i - 2.5) * unit
            corners = []
            for dx, dy in ((0, 0), (unit, 0), (unit, unit), (0, unit)):
                lx, ly = fx + dx, fy + dy
                # rod frame: x along (ux,uy), y down = (-px_,-py_)
                wx = c[0] + lx * ux + ly * (-px_)
                wy = c[1] + lx * uy + ly * (-py_)
                corners.append((wx, wy))
            cd.polygon(corners, fill=FCOL[ch])
draw_fist(-17 * U, FIST_REAR)
draw_fist(0, FIST_FRONT)

comp.resize((1520, 1040), Image.NEAREST).convert("RGB").save(
    "/tmp/character-v7-composite.png")
print("saved v7")
