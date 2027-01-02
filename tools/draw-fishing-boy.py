#!/usr/bin/env python3
"""Fishing boy 16-bit sprites for Lost Fish (2 Jan 2027).

Adapted from Andrian's supplied generator
(workspace/your_files/fishing-boy-16bit/fishing-boy-16bit-code.py):
same palette, same boy (blue cap with fish logo, brown fringe,
face = eyes only), same three companions (orange cat, EPIC
seagull, LEGENDARY baby walrus). The supplied file draws one
static scene per variant (boy + companion + rod + boat + water);
the game needs layers, so this writes transparent PNG sprites:

  fishing-boy.png            boy only (no arms/hands/rod: the
                             dynamic FisherRod draws hands only,
                             no arms, gripping the equipped rod,
                             plus the reel)
  pet-cat-16bit.png          orange cat companion
  pet-seagull-epic.png       EPIC seagull companion
  pet-walrus-legendary.png   LEGENDARY baby walrus companion

Companions share one 36x36 canvas in source coordinates
(x 0..35, y 27..62) so their relative sizes stay as drawn:
cat smaller, epic/legendary bigger. Boy crop is source
x 19..64, y 8..61 (46x54 cells).

Regenerate: python3 tools/draw-fishing-boy.py
"""
import os
from PIL import Image

W = H = 76
OUTLINE = "#26324a"
SKIN, SKIN_D, CHEEK = "#ffd9b3", "#f2b98a", "#ffb3a0"
HAIR, HAIR_D = "#7a4a21", "#5d3717"
CAP, CAP_D, CAP_L = "#2470d8", "#1853a8", "#4d97ec"
EYE, EYE_D, WHITE = "#1d4e9e", "#122c5c", "#ffffff"
JACK, JACK_D, JACK_L = "#2470d8", "#1853a8", "#4d97ec"
WATER_L = "#7fd1dd"
CAT, CAT_D = "#f2a65a", "#d9822b"
GULL, GULL_D, BEAK = "#ffffff", "#c9d4e0", "#f59e0b"
EPIC, EPIC_L = "#9333ea", "#d8b4fe"
WALRUS, WALRUS_D, MUZZLE = "#b07a4e", "#8a5a34", "#f0d7b8"
GOLD, GOLD_L = "#f5b301", "#ffe08a"
PINK = "#e87a8a"


class Canvas:
    def __init__(self):
        self.g = [[None] * W for _ in range(H)]

    def put(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.g[y][x] = c

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c)

    def ellipse(self, cx, cy, rx, ry, c):
        for y in range(H):
            for x in range(W):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    self.put(x, y, c)

    def tri(self, x0, y0, x1, y1, x2, y2, c):
        def sign(ax, ay, bx, by, cx, cy):
            return (ax - cx) * (by - cy) - (bx - cx) * (ay - cy)
        for y in range(H):
            for x in range(W):
                d1, d2, d3 = (sign(x, y, x0, y0, x1, y1),
                              sign(x, y, x1, y1, x2, y2),
                              sign(x, y, x2, y2, x0, y0))
                if not (((d1 < 0) or (d2 < 0) or (d3 < 0)) and
                        ((d1 > 0) or (d2 > 0) or (d3 > 0))):
                    self.put(x, y, c)

    def line(self, x0, y0, x1, y1, c):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            self.put(round(x0 + (x1 - x0) * i / steps),
                     round(y0 + (y1 - y0) * i / steps), c)

    def sparkle(self, x, y, c):
        for dx, dy in ((0, -2), (0, -1), (0, 0), (0, 1), (0, 2),
                       (-2, 0), (-1, 0), (1, 0), (2, 0)):
            self.put(x + dx, y + dy, c)

    def outline(self, color=OUTLINE):
        filled = {(x, y) for y in range(H) for x in range(W) if self.g[y][x]}
        for x, y in filled:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in filled:
                    self.put(x + dx, y + dy, color)


def draw_cat(cv):
    cv.tri(10, 49, 12, 42, 16, 49, CAT)
    cv.tri(18, 49, 22, 42, 25, 49, CAT)
    cv.ellipse(17, 52, 7, 6, CAT)
    cv.rect(11, 54, 24, 58, CAT_D)
    cv.put(14, 50, OUTLINE); cv.put(15, 50, OUTLINE)
    cv.put(20, 50, OUTLINE); cv.put(21, 50, OUTLINE)
    cv.rect(16, 53, 18, 53, PINK)


def draw_epic_seagull(cv):
    cv.ellipse(14, 54, 8, 5, GULL)
    cv.ellipse(18, 46, 6, 6, GULL)
    cv.ellipse(11, 55, 5, 3, GULL_D)
    cv.tri(7, 52, 13, 54, 8, 58, EPIC)
    cv.tri(14, 41, 12, 36, 17, 40, EPIC)
    cv.tri(18, 40, 18, 35, 22, 39, EPIC_L)
    cv.tri(23, 45, 23, 48, 29, 46, BEAK)
    cv.rect(18, 44, 20, 46, OUTLINE)
    cv.put(19, 44, WHITE)
    cv.line(13, 51, 20, 53, GOLD)
    cv.put(16, 54, GOLD_L)


def draw_legendary_baby_walrus(cv):
    cv.ellipse(16, 51, 9, 8, WALRUS)
    cv.ellipse(8, 56, 3, 2, WALRUS_D)
    cv.ellipse(24, 56, 3, 2, WALRUS_D)
    cv.ellipse(16, 53, 6, 4, MUZZLE)
    cv.tri(12, 55, 14, 55, 13, 59, WHITE)
    cv.tri(18, 55, 20, 55, 19, 59, WHITE)
    cv.rect(10, 46, 11, 48, OUTLINE); cv.put(10, 46, WHITE)
    cv.rect(21, 46, 22, 48, OUTLINE); cv.put(21, 46, WHITE)
    cv.ellipse(8, 50, 2, 1, CHEEK)
    cv.ellipse(24, 50, 2, 1, CHEEK)
    cv.rect(15, 50, 17, 51, PINK)
    cv.rect(11, 42, 21, 44, GOLD)
    cv.tri(11, 42, 13, 42, 12, 38, GOLD)
    cv.tri(15, 42, 17, 42, 16, 37, GOLD)
    cv.tri(19, 42, 21, 42, 20, 38, GOLD)
    cv.put(16, 43, "#e11d48")
    cv.put(12, 43, EPIC_L); cv.put(20, 43, WATER_L)


SPARKLES = {
    "cat": [],
    "epic-seagull": [(5, 42, EPIC_L), (8, 33, EPIC_L), (4, 58, EPIC)],
    "legendary-baby-walrus": [(4, 44, GOLD_L), (8, 34, GOLD_L), (5, 60, GOLD)],
}

COMPANIONS = {
    "cat": draw_cat,
    "epic-seagull": draw_epic_seagull,
    "legendary-baby-walrus": draw_legendary_baby_walrus,
}


def build_boy():
    """Boy only: jacket, head (eyes only), hair, cap + fish logo.
    No companion, no rod, no hands, no boat, no water."""
    cv = Canvas()
    cv.rect(24, 41, 51, 60, JACK)
    cv.rect(24, 41, 28, 60, JACK_D)
    cv.rect(47, 41, 51, 60, JACK_D)
    cv.rect(28, 43, 31, 58, JACK_L)
    cv.rect(37, 41, 38, 60, WHITE)
    cv.rect(31, 40, 44, 43, JACK_D)
    cv.ellipse(23, 33, 3, 4, SKIN)
    cv.ellipse(52, 33, 3, 4, SKIN)
    cv.rect(25, 20, 50, 39, SKIN)
    cv.ellipse(37, 38, 13, 4, SKIN)
    cv.rect(25, 35, 27, 39, SKIN_D)
    cv.rect(48, 35, 50, 39, SKIN_D)
    cv.ellipse(29, 36, 3, 2, CHEEK)
    cv.ellipse(46, 36, 3, 2, CHEEK)
    for ex in (30, 42):
        cv.rect(ex, 30, ex + 4, 36, EYE)
        cv.rect(ex, 34, ex + 4, 36, EYE_D)
        cv.rect(ex + 1, 31, ex + 2, 32, WHITE)
        cv.put(ex + 3, 35, WHITE)
    cv.rect(24, 18, 51, 23, HAIR)
    for x in range(24, 52, 4):
        cv.tri(x, 23, x + 4, 23, x + 2, 27, HAIR)
    cv.rect(23, 20, 26, 34, HAIR)
    cv.rect(49, 20, 52, 34, HAIR)
    cv.rect(23, 20, 24, 34, HAIR_D)
    cv.rect(51, 20, 52, 34, HAIR_D)
    cv.ellipse(37, 17, 14, 8, CAP)
    cv.rect(23, 16, 51, 20, CAP)
    cv.rect(23, 19, 51, 20, CAP_D)
    cv.rect(27, 11, 34, 14, CAP_L)
    cv.rect(48, 19, 62, 21, CAP)
    cv.rect(52, 22, 60, 22, CAP_D)
    cv.ellipse(61, 20, 2, 1, CAP)
    cv.rect(35, 14, 40, 16, WHITE)
    cv.tri(40, 13, 40, 17, 43, 15, WHITE)
    cv.put(36, 15, CAP_D)
    cv.outline()
    return cv


def build_companion(name):
    cv = Canvas()
    COMPANIONS[name](cv)
    cv.outline()
    for sx, sy, sc in SPARKLES[name]:
        cv.sparkle(sx, sy, sc)
    return cv


def save_crop(cv, name, x0, y0, x1, y1):
    img = Image.new("RGBA", (x1 - x0 + 1, y1 - y0 + 1), (0, 0, 0, 0))
    px = img.load()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = cv.g[y][x]
            if c:
                px[x - x0, y - y0] = tuple(
                    int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "..", "client/src/assets/pixel-fisher", name)
    img.save(path)
    print("saved", name, img.size)
    return img


if __name__ == "__main__":
    boy = save_crop(build_boy(), "fishing-boy.png", 19, 8, 64, 61)
    pets = {}
    for name, file in (("cat", "pet-cat-16bit.png"),
                       ("epic-seagull", "pet-seagull-epic.png"),
                       ("legendary-baby-walrus", "pet-walrus-legendary.png")):
        pets[name] = save_crop(build_companion(name), file, 0, 27, 35, 62)
    # Preview: boy + each companion on water blue, nearest zoom.
    for name, pet in pets.items():
        prev = Image.new("RGBA", (76, 76), (58, 166, 185, 255))
        prev.alpha_composite(pet, (0, 27))
        prev.alpha_composite(boy, (19, 8))
        prev.resize((76 * 8, 76 * 8), Image.NEAREST).convert("RGB").save(
            f"/tmp/fishing-boy-{name}-zoom.png")
    print("previews /tmp/fishing-boy-*-zoom.png")
