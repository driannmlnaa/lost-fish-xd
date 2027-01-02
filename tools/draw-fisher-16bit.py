#!/usr/bin/env python3
"""Lost Fish fisher 16-bit pixel art (builder-drawn, 2 Jan 2027).

Regenerate: python3 tools/draw-fisher-16bit.py
Writes three transparent layer sprites into
client/src/assets/pixel-fisher/:
  fisher-back-16bit.png   sail + mast + cooler (behind character)
  fisher-body-16bit.png   character head/torso, head smaller and proportional
                          to the torso (blue cap, fish logo,
                          face = two black eyes only, no legs)
  fisher-hull-16bit.png   wooden hull + rim + foam (front, covers
                          torso/cooler bottoms = sitting in the boat)

Local canvas coordinates match PixelSceneParts FisherBoat:
x 0..680, y 350..960, one pixel cell = 6 local units.
16-bit feel: every material gets a 6-8 tone ramp with spherical /
diagonal shading, dithered band transitions, rim light on the
right, ambient occlusion at the bottom, and a 1-cell dark outline.
Arms, hands and rod stay dynamic in FisherRod (pixel squares on a
continuous curve) so their motion is smooth while the character
and boat themselves never sway.
"""
import math
import os
from PIL import Image, ImageDraw

CELL = 6
OX, OY = 0, 350
W = math.ceil(680 / CELL)
H = math.ceil((960 - OY) / CELL)
OUTLINE = (36, 54, 94, 255)


def gx(x):
    return (x - OX) / CELL


def gy(y):
    return (y - OY) / CELL


def ramp(*hexes):
    out = []
    for h in hexes:
        h = h.lstrip("#")
        out.append(tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,))
    return out


SKIN = ramp("#fff6e6", "#ffe9cc", "#ffdcb4", "#ffd2a1", "#f8c48c", "#f0af74")
HAIR = ramp("#c08a52", "#a8743c", "#8f5c2a", "#7a4a22", "#68401e")
CAP = ramp("#a8d6ff", "#6db3f7", "#358fe9", "#1f73d6", "#185cb2", "#124a94")
JACKET = ramp("#9fd0ff", "#5ea9f2", "#2f86e6", "#1f6fd0", "#185cb2", "#124a94")
SAIL = ramp("#ffffff", "#fff6e8", "#f7ead0", "#eed9b4", "#e0c491", "#c9a76b")
WOOD = ramp("#d99a58", "#c98a52", "#b5763a", "#a56734", "#8f5527", "#77431d", "#5b3418")
RIM = ramp("#c98a52", "#a56734", "#7a4a26", "#5f3818", "#472812")
COOLER = ramp("#bfe4ff", "#7db8ff", "#4d97f2", "#2b7de0", "#1b5fb8", "#123f7d")
WHITE = ramp("#ffffff", "#f2f6ff", "#dbe6f7", "#b9c9e2")
MAST = ramp("#a06a3c", "#8a5a3a", "#6b3d22", "#54301e", "#3a2010")
FOAM = ramp("#ffffff", "#dff4ff", "#bfe9ff", "#8fd0f2")


class Layer:
    def __init__(self):
        self.img = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    def put(self, cx, cy, color):
        if 0 <= cx < W and 0 <= cy < H:
            self.img.putpixel((cx, cy), color)

    def fill(self, inside, tones, shade):
        """inside(x,y local)->bool; shade(x,y)->0..1 (0 lightest).
        Dither: checkerboard pushes half the boundary cells one
        tone lighter, the classic 16-bit smooth transition."""
        for cy in range(H):
            for cx in range(W):
                x = OX + (cx + 0.5) * CELL
                y = OY + (cy + 0.5) * CELL
                if not inside(x, y):
                    continue
                t = max(0.0, min(1.0, shade(x, y)))
                pos = t * (len(tones) - 1)
                idx = int(pos)
                frac = pos - idx
                if getattr(self, "dither", True) and frac > 0.45 and (cx + cy) % 2 == 0 and idx + 1 < len(tones):
                    idx += 1
                self.put(cx, cy, tones[idx])

    def outline(self):
        src = self.img.copy()
        for cy in range(H):
            for cx in range(W):
                if src.getpixel((cx, cy))[3]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < W and 0 <= ny < H and src.getpixel((nx, ny))[3]:
                        self.img.putpixel((cx, cy), OUTLINE)
                        break

    def save(self, name):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            "..", "client/src/assets/pixel-fisher", name)
        self.img.save(path)
        print("saved", name, self.img.size)


def ellipse(cx, cy, rx, ry):
    return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1


def rrect(x0, y0, x1, y1, r):
    def inside(x, y):
        if x < x0 or x > x1 or y < y0 or y > y1:
            return False
        qx = min(max(x, x0 + r), x1 - r)
        qy = min(max(y, y0 + r), y1 - r)
        return (x - qx) ** 2 + (y - qy) ** 2 <= r * r
    return inside


def sphere(cx, cy, rx, ry, lo=0.05, hi=0.95):
    """Light from upper-left-front: highlight offset to (-0.35,-0.4),
    terminator sweeping to a dark lower-right rim."""
    def shade(x, y):
        nx = (x - cx) / rx
        ny = (y - cy) / ry
        d = math.sqrt((nx + 0.38) ** 2 + (ny + 0.42) ** 2) / 1.85
        return lo + (hi - lo) * max(0.0, min(1.0, d))
    return shade


def diag(x0, y0, x1, y1, lo=0.08, hi=0.92):
    def shade(x, y):
        t = ((x - x0) * 0.45 + (y - y0) * 0.55) / max(1.0, (x1 - x0) * 0.45 + (y1 - y0) * 0.55)
        return lo + (hi - lo) * max(0.0, min(1.0, t))
    return shade


def both(a, b):
    return lambda x, y: a(x, y) or b(x, y)


def minus(a, b):
    return lambda x, y: a(x, y) and not b(x, y)


# ---------------------------------------------------------------- back
back = Layer()

# Sail: curved triangle, belly shading (bright centre-left fold,
# shadow fold right), seam curves darker.
def sail_inside(x, y):
    if y < 384 or y > 820:
        return False
    t = (y - 384) / 436
    left = 341 - 203 * (t ** 0.82)
    right = 341 + 204 * (t ** 0.82)
    return left <= x <= right


def sail_shade(x, y):
    t = (y - 384) / 436
    fold = abs(math.sin((x - 138) / 407 * math.pi * 2.2))
    base = 0.12 + 0.5 * t + 0.28 * max(0.0, (x - 350) / 200)
    seam = 0.35 if min(abs(y - (570 + 18 * math.sin((x - 341) / 160))),
                       abs(y - (700 + 24 * math.sin((x - 341) / 180)))) < 5 else 0
    return min(1.0, base + 0.14 * fold + seam)


back.fill(sail_inside, SAIL, sail_shade)

# Mast with cylindrical shading + top knob.
back.fill(rrect(333, 376, 350, 820, 8), MAST,
          lambda x, y: 0.15 + 0.75 * abs(x - 337) / 13)
back.fill(ellipse(341, 370, 15, 15), MAST, sphere(341, 370, 15, 15))

# Cooler: body, lid, latch, side highlight + AO bottom.
back.fill(rrect(100, 752, 250, 842, 14), COOLER, diag(100, 752, 250, 842))
back.fill(rrect(112, 764, 132, 826, 8), COOLER,
          lambda x, y: 0.02 + 0.2 * (y - 764) / 62)
back.fill(rrect(94, 730, 256, 768, 12), WHITE, diag(94, 730, 256, 768, 0.0, 0.75))
back.fill(rrect(160, 758, 190, 788, 6), CAP, diag(160, 758, 190, 788, 0.45, 0.95))
back.outline()
back.save("fisher-back-16bit.png")

# ---------------------------------------------------------------- body
body = Layer()
body.dither = False  # clean flat tones, no mottled/burnt-looking skin

# Neck in shadow under the head (narrower, proportional head).
body.fill(rrect(336, 700, 364, 742, 7), SKIN,
          lambda x, y: 0.42 + 0.18 * (y - 700) / 42)

# Torso jacket: rounded trapezoid wider than the head
# (shoulders 276..424 vs head 288..412), spherical chest
# shading, white zipper, collar V, hem AO (bottom hidden
# by hull = sitting, no legs).
def torso_inside(x, y):
    if y < 722 or y > 846:
        return False
    t = (y - 722) / 124
    half = 56 + 14 * t
    if abs(x - 350) > half:
        return False
    if y < 750 and ((x - 350) / 64) ** 2 + ((y - 750) / 28) ** 2 > 1 and abs(x - 350) > 40:
        return False
    return True


body.fill(torso_inside, JACKET, sphere(350, 782, 88, 92, 0.3, 0.85))
body.fill(ellipse(302, 762, 26, 32), JACKET, sphere(302, 762, 26, 32, 0.15, 0.72))
body.fill(ellipse(398, 762, 26, 32), JACKET, sphere(398, 762, 26, 32, 0.15, 0.72))
# Shoulder top light (rim from above).
body.fill(minus(ellipse(302, 748, 24, 17), ellipse(302, 757, 24, 17)), CAP,
          lambda x, y: 0.05)
body.fill(minus(ellipse(398, 748, 24, 17), ellipse(398, 757, 24, 17)), CAP,
          lambda x, y: 0.05)
# Zipper + collar.
body.fill(rrect(345, 734, 355, 846, 3), WHITE,
          lambda x, y: 0.05 + 0.5 * (y - 734) / 112)
def collar(x, y):
    return 720 <= y <= 754 and abs(x - 350) <= (754 - y) * 0.72 + 5 and y >= 720 + abs(x - 350) * 0.6
body.fill(collar, WHITE, diag(324, 720, 376, 754, 0.0, 0.7))

# Ears (small, tucked at the narrower head sides).
body.fill(ellipse(290, 668, 13, 16), SKIN, sphere(290, 668, 13, 16, 0.25, 0.6))
body.fill(ellipse(410, 668, 13, 16), SKIN, sphere(410, 668, 13, 16, 0.25, 0.6))
body.fill(ellipse(292, 668, 6, 8), SKIN, lambda x, y: 0.55)
body.fill(ellipse(408, 668, 6, 8), SKIN, lambda x, y: 0.55)

# Head: smaller and proportional to the torso (124 wide vs
# 148 shoulder span, was 188 wide), smooth 16-bit sphere
# shading, slight jaw taper via AO under the chin.
body.fill(ellipse(350, 660, 62, 56), SKIN, sphere(350, 660, 62, 56, 0.1, 0.58))
body.fill(minus(ellipse(350, 694, 48, 34), ellipse(350, 684, 48, 34)), SKIN,
          lambda x, y: 0.52)

# Hair: side locks + zigzag fringe, strand shading, scaled
# to the smaller head.
def hair_inside(x, y):
    if not ellipse(350, 652, 65, 60)(x, y):
        return False
    if y < 618:
        return True
    # fringe zigzag between y618..652
    if y <= 652:
        tooth = abs(((x - 292) % 30) - 15) / 15  # 0 centre, 1 edge
        return y <= 626 + 26 * tooth
    # side locks taper down to y686
    taper = 313 - max(0, y - 652) * 0.25
    return x < taper or x > 700 - taper


def hair_shade(x, y):
    strand = 0.05 * math.sin(x / 6.5)
    return max(0.0, min(1.0, 0.12 + 0.34 * (y - 592) / 96 + strand +
                        0.14 * max(0.0, (x - 372) / 44)))


body.fill(hair_inside, HAIR, hair_shade)

# Face: two black eyes only. Nothing else.
body.fill(ellipse(326, 682, 9, 14), [(24, 32, 52, 255)], lambda x, y: 0)
body.fill(ellipse(374, 682, 9, 14), [(24, 32, 52, 255)], lambda x, y: 0)

# Cap brim (to the right, slight tilt, not oversized)
# under dome front edge.
def brim_inside(x, y):
    xr = x - 416
    yr = (y - 620) + (x - 416) * 0.07
    return (xr / 42) ** 2 + (yr / 12) ** 2 <= 1


body.fill(brim_inside, CAP, lambda x, y: 0.3 + 0.42 * max(0.0, (y - 610) / 22))

# Cap dome: glossy sphere sized to the smaller head,
# panel seams, button, white fish logo.
def dome_inside(x, y):
    if y > 622:
        return False
    return ellipse(350, 616, 58, 58)(x, y) and y >= 558


def dome_shade(x, y):
    base = sphere(350, 616, 58, 58, 0.22, 0.8)(x, y)
    seam = 0.16 if min(abs(x - 320), abs(x - 380)) < 3.5 and y < 610 else 0
    band = 0.18 if y > 606 else 0
    return min(1.0, base + seam + band)


body.fill(dome_inside, CAP, dome_shade)
body.fill(ellipse(350, 560, 8, 7), CAP, sphere(350, 560, 8, 7, 0.25, 0.9))


def fish_logo(x, y):
    body_fish = ellipse(348, 592, 19, 10)(x, y)
    # forked tail: two triangles with a notch at the centre
    tail = 364 <= x <= 386 and abs(y - 592) <= (x - 364) * 0.5 + 2
    return body_fish or tail


body.fill(fish_logo, WHITE, lambda x, y: 0.02 + 0.35 * max(0.0, (y - 585) / 15))
body.fill(ellipse(343, 590, 3.5, 3.5), CAP, lambda x, y: 0.6)
body.outline()
# Eyes stay pure black even where outline pass touched them.
body.fill(ellipse(326, 682, 8, 13), [(24, 32, 52, 255)], lambda x, y: 0)
body.fill(ellipse(374, 682, 8, 13), [(24, 32, 52, 255)], lambda x, y: 0)
body.fill(ellipse(350, 712, 46, 18), SKIN, lambda x, y: 0.34)
body.fill(collar, WHITE, diag(324, 720, 376, 754, 0.0, 0.7))
body.fill(rrect(345, 734, 355, 846, 3), WHITE,
          lambda x, y: 0.05 + 0.5 * (y - 734) / 112)
body.save("fisher-body-16bit.png")

# ---------------------------------------------------------------- hull
hull = Layer()

# Foam under hull first (behind planks, in front of water).
for cx, cy, rx, ry in ((150, 940, 54, 10), (305, 947, 66, 11), (475, 940, 58, 10)):
    hull.fill(ellipse(cx, cy, rx, ry), FOAM,
              lambda x, y, cy=cy: 0.15 + 0.7 * max(0.0, (y - cy + 8) / 18))

# Hull trapezoid with plank bands, each plank cylindrical shading,
# grain streaks and nail dots.
def hull_inside(x, y):
    if y < 834 or y > 934:
        return False
    t = (y - 834) / 100
    left = 48 + 62 * t
    right = 632 - 62 * t
    if y > 916:
        # rounded bottom corners
        return ellipse(340, 884, 252, 52)(x, y) and left - 14 <= x <= right + 14
    return left <= x <= right


def hull_shade(x, y):
    plank = int((y - 834) // 32)
    within = ((y - 834) % 32) / 32
    grain = 0.1 * math.sin(x / 26 + plank * 2.1) + 0.06 * math.sin(x / 7 + y / 3)
    edge = 0.45 if within > 0.88 else (-0.18 if within < 0.14 else 0)
    side = 0.3 * max(0.0, (x - 470) / 160) - 0.12 * max(0.0, (210 - x) / 160)
    return max(0.0, min(1.0, 0.22 + plank * 0.16 + within * 0.22 + grain + edge + side))


hull.fill(hull_inside, WOOD, hull_shade)
for nx in (170, 300, 430, 540):
    hull.fill(ellipse(nx, 852, 5, 5), WOOD, lambda x, y: 0.95)
for nx in (220, 400):
    hull.fill(ellipse(nx, 884, 5, 5), WOOD, lambda x, y: 0.95)

# Thick dark rim with top highlight.
hull.fill(rrect(32, 804, 648, 842, 19), RIM,
          lambda x, y: 0.05 + 0.85 * max(0.0, (y - 806) / 36) +
          0.2 * max(0.0, (x - 500) / 148))
hull.fill(rrect(56, 810, 624, 820, 5), RIM, lambda x, y: 0.0)
hull.outline()
hull.save("fisher-hull-16bit.png")

# Preview composite on water blue, nearest-neighbour zoom.
prev = Image.new("RGBA", (W, H), (38, 110, 190, 255))
for layer in (back, body, hull):
    prev.alpha_composite(layer.img)
prev.resize((W * 8, H * 8), Image.NEAREST).convert("RGB").save("/tmp/fisher-16bit-zoom.png")
prev.resize((W * 3, H * 3), Image.NEAREST).convert("RGB").save("/tmp/fisher-16bit-small.png")
print("preview /tmp/fisher-16bit-zoom.png")
