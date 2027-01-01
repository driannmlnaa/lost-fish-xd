#!/usr/bin/env python3
"""Original 8-bit boat (builder-drawn, remodel 1 Jan 2027).

Regenerate: python3 tools/draw-boat.py
(writes client/src/assets/pixel-fisher/boat-8bit.png;
preview lands in /tmp).

160x45 grid, displayed x15 y762 w640 h180 (4 units/cell).
Hull rim top at row 7 = local y790, so the character's
waist (sunk to y513) is cut by the rim and the fisher
sits inside the boat. Wooden hull with plank bands and
ribs, teal trim, raised bow/stern posts, stern lantern,
bench seat, rope coil, splash + reflection streaks.
"""
from PIL import Image, ImageDraw
import os

W, H = 160, 45
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

OUT = (27, 34, 80, 255)
WOOD = (154, 96, 54, 255)
WOOD_LT = (196, 132, 74, 255)
WOOD_DK = (116, 68, 38, 255)
WOOD_XD = (84, 47, 28, 255)
RIM = (222, 166, 96, 255)
RIM_LT = (245, 201, 130, 255)
TEAL = (31, 122, 140, 255)
TEAL_LT = (74, 168, 186, 255)
CREAM = (255, 243, 214, 255)
GOLD = (255, 201, 60, 255)
CORAL = (232, 93, 93, 255)
INNER = (70, 42, 30, 255)
WATER = (140, 212, 242, 255)
WATER_LT = (234, 247, 255, 255)


def rect(x0, y0, x1, y1, color):
    d.rectangle([x0, y0, x1, y1], fill=color)


def px(x, y, color):
    if 0 <= x < W and 0 <= y < H:
        img.putpixel((x, y), color)


def hull_span(y):
    """Left/right hull edge per row: rim wide, bottom narrow,
    bow (right) sweeps up higher than stern (left)."""
    if y < 7 or y > 36:
        return None
    t = (y - 7) / 29
    left = 6 + int(30 * t * t)
    right = 153 - int(24 * t * t)
    return left, right


# ---- hull body with plank bands ----
for y in range(7, 37):
    span = hull_span(y)
    if not span:
        continue
    left, right = span
    band = (y - 7) // 5
    color = WOOD if band % 2 == 0 else WOOD_DK
    if y >= 33:
        color = WOOD_XD
    rect(left, y, right, y, color)
    # plank seam + grain
    if (y - 7) % 5 == 4:
        rect(left, y, right, y, WOOD_XD)
    for x in range(left + 6, right - 4, 17):
        px(x + (y % 3), y, WOOD_LT if band % 2 == 0 else WOOD)

# ---- vertical ribs ----
for x in range(22, 150, 16):
    for y in range(12, 34):
        span = hull_span(y)
        if span and span[0] + 2 <= x <= span[1] - 2:
            px(x, y, WOOD_XD)
            px(x + 1, y, WOOD_LT)

# ---- teal waterline stripe + coral accent ----
for y in (27, 28):
    span = hull_span(y)
    if span:
        rect(span[0], y, span[1], y, TEAL)
        for x in range(span[0] + 4, span[1] - 2, 12):
            px(x, y, TEAL_LT)
span = hull_span(29)
if span:
    rect(span[0], 29, span[1], 29, CORAL)

# ---- inner hull shadow + bench seat ----
rect(14, 7, 146, 10, INNER)
rect(14, 7, 146, 7, WOOD_XD)
for x in range(20, 145, 14):
    rect(x, 8, x + 8, 9, WOOD_DK)
rect(52, 10, 108, 11, RIM)
rect(52, 11, 108, 11, WOOD_DK)

# ---- rim rail ----
rect(4, 5, 155, 6, RIM)
rect(4, 5, 155, 5, RIM_LT)
rect(4, 6, 155, 6, WOOD_DK)
for x in range(10, 155, 12):
    px(x, 5, WOOD)
    px(x, 6, WOOD_XD)

# ---- stern post (left) + lantern ----
rect(3, 0, 7, 8, WOOD_DK)
rect(3, 0, 4, 8, WOOD)
rect(2, 0, 8, 1, RIM)
rect(9, 2, 13, 6, OUT)
rect(10, 3, 12, 5, GOLD)
px(11, 3, CREAM)
px(8, 3, WOOD_XD)

# ---- bow post (right) + flag ----
rect(150, 1, 155, 9, WOOD_DK)
rect(154, 1, 155, 9, WOOD)
rect(149, 1, 156, 2, RIM)
rect(155, 0, 155, 4, WOOD_XD)
for i, wdt in enumerate((7, 6, 4, 2)):
    rect(156, i, 155 + wdt, i, CORAL)
px(156, 0, CREAM)

# ---- rope coil + bucket on deck ----
for (x, y) in [(118, 9), (119, 8), (121, 8), (123, 9), (119, 10),
               (121, 10), (120, 9)]:
    px(x, y, CREAM)
rect(34, 6, 40, 11, TEAL)
rect(34, 6, 40, 7, TEAL_LT)
rect(35, 4, 39, 4, OUT)
px(35, 5, OUT); px(39, 5, OUT)

# ---- name plate ----
rect(70, 17, 90, 21, CREAM)
rect(70, 17, 90, 17, RIM)
for x in (73, 76, 79, 82, 85, 88):
    rect(x, 19, x + 1, 20, TEAL)

# ---- splash + reflection ----
for (x, y) in [(18, 38), (30, 40), (48, 39), (70, 41), (96, 40),
               (120, 39), (138, 38), (58, 43), (108, 43)]:
    rect(x, y, x + 5, y, WATER_LT)
    px(x + 2, y - 1, WATER)
for (x, y, wdt) in [(38, 42, 16), (82, 44, 22), (124, 42, 14)]:
    rect(x, y, x + wdt, y, WATER)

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

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..",
                   "client/src/assets/pixel-fisher/boat-8bit.png")
img.save(out)
prev = Image.new("RGBA", (W * 8, H * 8), (64, 110, 190, 255))
prev.alpha_composite(img.resize((W * 8, H * 8), Image.NEAREST))
prev.convert("RGB").save("/tmp/boat-8bit-zoom.png")
print("saved boat")
