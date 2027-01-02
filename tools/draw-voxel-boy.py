#!/usr/bin/env python3
"""Voxel/blocky boy sprite for Lost Fish (2 Jan 2027).

Andrian's reference (workspace/user/files/211264_9_lw72.jpg):
neat clean voxel/blocky character, brown block hair, blue
jacket over a white tee, face = eyes only (no nose/mouth/
brows). Adapted to the game: same 46x54 canvas and placement
as the previous sprite, sitting in the boat (jacket hem at
the boat rim, no legs), NO arms and NO hands in the sprite —
the dynamic FisherRod draws only the two hands gripping
the equipped rod. Character is static, never wobbles.

Facing the viewer (2 Jan 2027, "oke buat character
menghadap kesini"): front-facing toward the camera/player,
both black vertical-rectangle eyes visible, ears peeking out
under the hair cube on both sides, white tee centered in the
open blue jacket. Still eyes only: no nose, mouth, or brows
drawn. Face shading/shadow stays on the LEFT side of the
face (Andrian's earlier correction), right side bright.
Body stays slim (agak kurus) and the dynamic hands keep
their dark outline ring as the dividing line from the body.

Blue cap (2 Jan 2027, "pakaikan topi biru menutupi
setengah keatas rambutnya", then "bikin topi kek gini
🧢 jangan bulat aja ada depanannya ngadep kanan"): a
voxel blue baseball cap worn over the upper half of the
hair — a stepped dome crown (not a flat round slab)
plus a real front brim/visor jutting out to the RIGHT
like the 🧢 emoji, well past the right edge of the head,
with a lighter top surface and a darker stepped
underside. The lower half of the hair (fringe row +
sideburn blocks) stays visible under the crown. Left
side of the cap shaded to match the face shadow.

Voxel read comes from flat facets: lighter top face of
the hair cube, darker left planes (hair, jacket), stepped
block corners, one-cell soft edge instead of a heavy outline.

Regenerate: python3 tools/draw-voxel-boy.py
Writes client/src/assets/pixel-fisher/voxel-boy.png
"""
import os
from PIL import Image

W, H = 46, 54
OUT = os.path.join(os.path.dirname(__file__), "..",
                   "client/src/assets/pixel-fisher/voxel-boy.png")

HAIR_TOP = "#7a4a2b"   # top face of the hair cube
HAIR = "#5d3a22"       # hair front/top mass
HAIR_D = "#472b18"     # left plane / shadow
HAIR_L = "#8a5a34"     # sparse highlight blocks
SKIN = "#f6c79b"       # face
SKIN_SIDE = "#e8ae7e"  # left face shadow / jaw shade
SKIN_D = "#d99a68"     # ear inner / neck shade
EYE = "#20242e"
JACK_L = "#4a86c8"     # shoulder top / highlight
JACK = "#2f6db3"       # jacket front
JACK_R = "#26598f"     # jacket side panels
JACK_D = "#1d4775"     # collar, inner edge, hem
TEE = "#f5f7f9"
TEE_D = "#d9e2ea"
CAP_TOP = "#5ea6e6"    # cap crown top face
CAP = "#2b7cd3"        # cap crown front (bright blue)
CAP_D = "#1f5fa8"      # cap left plane / seams
CAP_BRIM = "#1d5aa0"   # brim front edge
EDGE = "#2e3440"       # soft one-cell silhouette edge

g = [[None] * W for _ in range(H)]


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= x < W and 0 <= y < H:
                g[y][x] = c


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = c


# ---- head facing the viewer (menghadap kesini) ----
# face block x14-31, jaw steps in at the bottom
rect(14, 12, 31, 25, SKIN)           # forehead + cheeks
rect(15, 26, 30, 27, SKIN)           # jaw
rect(17, 28, 28, 28, SKIN)           # chin
rect(17, 28, 28, 28, SKIN_SIDE)      # chin shadow row
# face shading/shadow on the LEFT side of the face
# (Andrian 2 Jan 2027: shadow di kiri muka, bukan kanan)
rect(14, 12, 16, 27, SKIN_SIDE)      # left face shadow
rect(17, 12, 17, 25, SKIN_SIDE)      # soft shadow edge
# ears peeking out under the hair, both sides
rect(11, 18, 13, 23, SKIN_SIDE)      # left ear, in shadow
rect(12, 19, 13, 22, SKIN_D)         # left ear inner
rect(32, 18, 34, 23, SKIN)           # right ear, bright
rect(32, 19, 33, 22, SKIN_D)         # right ear inner

# hair cube: stepped top face, straight fringe over the
# forehead, side blocks stepping down beside the face
rect(15, 2, 30, 2, HAIR_TOP)
rect(13, 3, 32, 3, HAIR_TOP)
rect(11, 4, 34, 4, HAIR_TOP)
rect(11, 5, 34, 10, HAIR)            # top hair mass
rect(11, 11, 34, 11, HAIR)           # fringe row over the brow
rect(11, 5, 13, 17, HAIR_D)          # left hair plane (shadow)
rect(32, 5, 34, 17, HAIR)            # right hair plane
rect(33, 5, 34, 17, HAIR_D)          # right plane outer shade
rect(11, 12, 13, 17, HAIR_D)         # left sideburn block
rect(32, 12, 34, 17, HAIR)           # right sideburn block
rect(17, 6, 20, 7, HAIR_L)           # highlight blocks
rect(26, 8, 28, 9, HAIR_L)
rect(12, 14, 13, 16, HAIR)           # left plane facet

# blue baseball cap 🧢 over the upper half of the hair:
# stepped DOME crown (y0-6, narrow top widening down —
# not a flat round slab) + a front brim/visor jutting
# out to the RIGHT (ngadep kanan) past the head's right
# edge (x34) to x43, lighter top surface, darker stepped
# underside sloping down toward the tip. The lower half
# of the hair — mass rows y9-11, the fringe, and both
# sideburn blocks — stays visible under the crown.
rect(19, 1, 26, 1, CAP_TOP)          # dome top step
rect(15, 2, 30, 2, CAP_TOP)          # dome upper step
rect(12, 3, 33, 3, CAP_TOP)          # dome top face
rect(10, 4, 35, 6, CAP)              # crown front band
rect(10, 4, 13, 6, CAP_D)            # left plane (shadow side)
rect(33, 4, 35, 6, CAP_D)            # right plane outer shade
rect(22, 1, 23, 6, CAP_D)            # center panel seam
rect(21, 1, 24, 1, CAP)              # crown button
rect(16, 3, 16, 6, CAP_D)            # left panel seam
rect(29, 3, 29, 6, CAP_D)            # right panel seam
# front brim/visor facing RIGHT: thick like the 🧢 emoji,
# top surface catches the light, underside darker, tip
# stepped round, jutting well past the head (x34 -> x42)
rect(24, 7, 25, 7, CAP_D)            # brim root into the band
rect(26, 7, 39, 7, CAP_TOP)          # brim top surface
rect(24, 8, 42, 8, CAP)              # brim body jutting right
rect(28, 9, 42, 9, CAP_BRIM)         # brim underside
put(39, 7, CAP)                      # tip top shade
rect(10, 7, 23, 7, CAP_D)            # crown bottom band, left
rect(10, 8, 23, 8, CAP_BRIM)         # band shadow row, left

# eyes only: two black vertical rectangles, nothing else
rect(18, 16, 20, 21, EYE)            # left eye
rect(26, 16, 28, 21, EYE)            # right eye

# neck, centered under the chin
rect(20, 29, 25, 31, SKIN_D)
rect(20, 29, 21, 31, SKIN_SIDE)      # left neck shadow

# ---- torso facing the viewer, slim (agak kurus):
# jacket x13-32, white tee centered, no arms. Hands are
# dynamic (FisherRod) with a dark outline ring as the
# dividing line from the body.
rect(14, 32, 31, 32, JACK_L)         # shoulder top face
rect(13, 33, 32, 52, JACK)           # jacket front slab
rect(13, 33, 15, 52, JACK_R)         # left panel (shadow side)
rect(30, 33, 32, 52, JACK_R)         # right panel
rect(20, 36, 25, 50, TEE)            # white tee, centered
rect(20, 36, 20, 50, TEE_D)          # tee inner shade
rect(19, 36, 19, 50, JACK_D)         # left jacket opening edge
rect(26, 36, 26, 50, JACK_D)         # right jacket opening edge
rect(18, 32, 27, 35, JACK_D)         # collar
rect(20, 33, 25, 34, TEE)            # tee crew neckline
rect(16, 34, 18, 40, JACK_L)         # left chest facet (no arm)
rect(16, 34, 18, 35, JACK)           # chest facet shade row
rect(27, 36, 27, 50, JACK_L)         # right highlight column
rect(15, 45, 17, 45, JACK_D)         # left pocket flap
rect(28, 45, 30, 45, JACK_D)         # right pocket flap
rect(13, 51, 32, 53, JACK_D)         # jacket hem at boat rim
rect(20, 51, 25, 53, TEE_D)          # tee hem

# soft one-cell silhouette edge (voxel-clean, not heavy)
filled = {(x, y) for y in range(H) for x in range(W) if g[y][x]}
for x, y in filled:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if (nx, ny) not in filled and 0 <= nx < W and 0 <= ny < H \
                and g[ny][nx] is None:
            g[ny][nx] = EDGE

img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
px = img.load()
for y in range(H):
    for x in range(W):
        c = g[y][x]
        if c:
            px[x, y] = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
img.save(os.path.normpath(OUT))
print("wrote", os.path.normpath(OUT), img.size)
