#!/usr/bin/env python3
"""Sprite pixel 16-bit buatan builder sendiri (permintaan
Andrian 1 Jan 2027: "remodel characternya lagi buat sangat
mirip shape-nya, kotaknya itu nggak ngotak banget" +
"rebuild improve game assets 16-bit pixel, character
shape tidak ngotak, boat rod cooler pets terpisah").

Grid lebih halus dari versi 8-bit sebelumnya (character
96x128, boat 320x76, cooler 96x56, pet 96x96 masing-
masing berkas terpisah) dan siluetnya membulat mengikuti
referensi kiriman Andrian: kepala besar bulat chibi,
topi biru panel putih + lidah ke kanan, rambut cokelat
berjumbai di sisi, wajah peach mata garis vertikal tanpa
mulut, jaket biru ritsleting putih, celana pendek navy.
Boat kayu cokelat lambung melengkung bermotor tempel +
percikan air; cooler biru tutup putih sudut membulat;
pet terpisah: kucing abu jubah merah, camar putih paruh
oranye, anjing laut putih jubah biru bermahkota emas.
Outline hitam 2px dari siluet (dilasi mask), bayangan
dua tingkat di tiap permukaan. Lengan kanan character
hanya sampai bahu: lengan + tangan digambar dinamis 50
bentuk di FisherRod mengikuti angkat-turun rod.
Jalankan: python3 tools/draw-pixel-sprites.py
"""
from PIL import Image, ImageDraw, ImageFilter
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   "..", "client/src/assets/pixel-fisher")
K = (18, 18, 22, 255)
SKIN = (255, 215, 174, 255)
SKIN_D = (242, 182, 132, 255)
BLUSH = (255, 170, 150, 255)
HAIR = (112, 64, 36, 255)
HAIR_D = (78, 42, 24, 255)
BLUE = (16, 110, 235, 255)
BLUE_D = (10, 72, 176, 255)
BLUE_L = (92, 172, 255, 255)
WHITE = (255, 255, 255, 255)
NAVY = (30, 38, 84, 255)
WOOD = (176, 106, 52, 255)
WOOD_L = (214, 144, 78, 255)
WOOD_D = (128, 72, 34, 255)
WOOD_XD = (92, 50, 24, 255)
GREY = (148, 160, 178, 255)
GREY_D = (96, 108, 128, 255)
RED = (216, 40, 48, 255)
RED_D = (160, 24, 36, 255)
GOLD = (255, 196, 44, 255)
ORANGE = (245, 140, 32, 255)
CAT = (148, 156, 172, 255)
CAT_D = (104, 112, 132, 255)
PINK = (255, 170, 190, 255)
WATER = (32, 140, 240, 255)
WATER_L = (140, 216, 255, 255)


def outlined(img, width=2):
    """Outline hitam mengikuti siluet membulat apa adanya."""
    mask = img.split()[3].point(lambda a: 255 if a > 0 else 0)
    grown = mask.filter(ImageFilter.MaxFilter(width * 2 + 1))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0))
    base.paste(Image.new("RGBA", img.size, K), (0, 0), grown)
    base.alpha_composite(img)
    return base


def save(img, name):
    img.save(os.path.join(OUT, name))
    print(name, img.size)


def character():
    """Duduk tanpa kaki (2 Jan 2027, permintaan Andrian:
    "characternya buat tanpa kaki soalnya kakinya
    ketutupan sampan dan dia duduk, jangan buat topinya
    kegedean"). Sprite hanya kepala + badan duduk:
    topi kecil pas kepala (lidah pendek), dua mata hitam
    saja tanpa mulut/blush, jaket biru ritsleting putih,
    lengan kiri turun beristirahat, pinggang/hem jaket
    berakhir di bibir sampan (sel y~110) — tidak ada
    paha, lutut, betis, atau sepatu sama sekali karena
    semuanya di dalam sampan. Bahu kanan sel ~(68,66):
    lengan + tangan dinamis 50 bentuk menyambung dari
    sana ke gagang rod."""
    img = Image.new("RGBA", (96, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # lengan kiri turun beristirahat di sisi badan
    d.polygon([(33, 64), (23, 72), (20, 95), (28, 99),
               (32, 82)], fill=BLUE)
    d.polygon([(23, 72), (20, 95), (24, 97), (27, 78)],
              fill=BLUE_D)
    d.ellipse([19, 93, 29, 100], fill=WHITE)       # manset
    d.ellipse([19, 98, 30, 110], fill=SKIN)        # tangan
    d.line([(23, 104), (23, 108)], fill=SKIN_D, width=2)
    d.line([(26, 104), (26, 108)], fill=SKIN_D, width=2)
    # badan duduk: bahu membulat, pinggang ramping,
    # hem jaket berakhir di bibir sampan, tanpa kaki
    d.polygon([(31, 64), (65, 64), (63, 112), (33, 112)],
              fill=BLUE)
    d.ellipse([29, 58, 67, 74], fill=BLUE)          # bahu
    d.polygon([(31, 64), (37, 62), (36, 112), (33, 112)],
              fill=BLUE_D)
    d.polygon([(59, 62), (65, 64), (63, 112), (60, 112)],
              fill=BLUE_D)
    d.ellipse([33, 59, 54, 67], fill=BLUE_L)        # cahaya bahu
    d.rectangle([46, 68, 50, 104], fill=WHITE)      # ritsleting
    d.rectangle([33, 100, 63, 105], fill=WHITE)     # strip hem
    d.rectangle([46, 100, 50, 105], fill=BLUE_D)
    d.rectangle([34, 105, 62, 112], fill=BLUE_D)    # bawah jaket
    d.rounded_rectangle([40, 58, 56, 66], 3, fill=WHITE)  # kerah
    d.rectangle([36, 84, 43, 86], fill=BLUE_D)      # kantong
    # bahu + lengan atas kanan (lengan bawah dinamis
    # 50 bentuk dari bahu sel ~(68,66) ke gagang rod)
    d.polygon([(60, 62), (72, 67), (74, 78), (64, 81),
               (60, 72)], fill=BLUE)
    d.polygon([(67, 65), (74, 78), (68, 80), (63, 71)],
              fill=BLUE_D)
    # leher + kepala membulat
    d.rectangle([43, 52, 53, 62], fill=SKIN_D)
    d.ellipse([25, 38, 33, 49], fill=SKIN)          # telinga kiri
    d.ellipse([63, 38, 71, 49], fill=SKIN)          # telinga kanan
    d.ellipse([29, 24, 67, 58], fill=SKIN)
    d.ellipse([54, 27, 67, 56], fill=SKIN_D)        # bayangan kanan
    d.ellipse([30, 25, 63, 57], fill=SKIN)
    # rambut cokelat: sisi + poni tipis bawah topi
    d.ellipse([27, 32, 36, 50], fill=HAIR)
    d.ellipse([60, 32, 69, 48], fill=HAIR_D)
    for x, y, w, h in [(34, 31, 9, 7), (43, 30, 9, 7),
                       (52, 31, 9, 7)]:
        d.ellipse([x, y, x + w, y + h], fill=HAIR)
    # dua mata hitam saja: tanpa mulut, hidung, blush
    d.rounded_rectangle([38, 40, 41, 49], 2, fill=K)
    d.rounded_rectangle([54, 40, 57, 49], 2, fill=K)
    # topi KECIL pas kepala: kubah rendah selebar kepala,
    # panel depan putih, lidah pendek ke kanan
    d.ellipse([54, 29, 79, 38], fill=BLUE)          # lidah
    d.ellipse([58, 29, 79, 34], fill=BLUE_L)
    d.pieslice([28, 12, 68, 40], 180, 360, fill=BLUE)
    d.rectangle([28, 26, 68, 33], fill=BLUE)
    d.pieslice([44, 14, 66, 38], 180, 360, fill=WHITE)
    d.rectangle([46, 26, 66, 33], fill=WHITE)
    d.pieslice([28, 12, 46, 40], 180, 305, fill=BLUE_L)
    d.ellipse([45, 10, 51, 15], fill=BLUE_D)        # kancing
    d.rectangle([28, 31, 64, 35], fill=BLUE_D)      # pita bawah
    return outlined(img)


def boat_back():
    """Lapis belakang sampan panjang lebar (384x92):
    bibir jauh, interior lebar, lantai papan, bangku
    duduk (utama di bawah character), motor buritan.
    Digambar sebelum character: character duduk DI DALAM
    sampan, bukan di belakangnya."""
    img = Image.new("RGBA", (384, 92), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # dinding buritan/haluan naik di ujung interior
    d.polygon([(8, 34), (30, 16), (52, 14), (44, 40),
               (24, 46), (12, 44)], fill=WOOD)
    d.polygon([(378, 18), (362, 8), (332, 12), (340, 40),
               (362, 44)], fill=WOOD)
    # interior lebar: dinding dalam + lantai papan
    d.polygon([(28, 20), (150, 13), (312, 13), (360, 17),
               (346, 40), (292, 48), (84, 48), (38, 40)],
              fill=WOOD_D)
    d.polygon([(46, 30), (292, 27), (338, 34), (292, 46),
               (84, 46)], fill=WOOD_XD)
    for x in range(70, 320, 34):
        d.line([(x, 30), (x + 6, 45)], fill=(70, 38, 18, 255), width=3)
    # bangku duduk: utama di bawah character, haluan, buritan
    for bx0, bx1 in [(34, 94), (108, 292), (302, 350)]:
        d.rounded_rectangle([bx0, 17, bx1, 31], 3, fill=WOOD_XD)
        d.rounded_rectangle([bx0 + 2, 14, bx1 - 2, 28], 3, fill=WOOD_L)
        d.rectangle([bx0 + 5, 17, bx0 + 11, 26], fill=WOOD)
        d.rectangle([bx1 - 11, 17, bx1 - 5, 26], fill=WOOD)
        d.line([(bx0 + 4, 21), (bx1 - 4, 21)], fill=WOOD, width=2)
    # bibir jauh tebal terang
    d.line([(8, 34), (30, 16), (150, 10), (310, 10),
            (362, 8), (378, 18)], fill=WOOD_L, width=7,
           joint="curve")
    d.line([(30, 21), (150, 15), (310, 15), (356, 14)],
           fill=(240, 190, 120, 255), width=3, joint="curve")
    # motor tempel abu di buritan
    d.rounded_rectangle([18, 0, 44, 26], 7, fill=GREY)
    d.rounded_rectangle([23, 22, 39, 52], 5, fill=GREY_D)
    d.rectangle([28, 5, 35, 19], fill=GREY_D)
    d.ellipse([23, 48, 41, 62], fill=GREY)
    return outlined(img)


def boat_front():
    """Lapis depan sampan (384x92): lambung panjang
    dalam + bibir dekat + percikan air. Digambar sesudah
    character menutup betis/sepatu yang duduk."""
    img = Image.new("RGBA", (384, 92), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for x in range(6, 372, 20):
        d.ellipse([x, 76, x + 30, 90], fill=WATER)
        d.ellipse([x + 5, 76, x + 21, 83], fill=WATER_L)
    hull = [(10, 38), (60, 32), (200, 30), (330, 32),
            (372, 36), (356, 52), (312, 72), (240, 81),
            (110, 81), (48, 72), (16, 56)]
    d.polygon(hull, fill=WOOD)
    for i, (yy, col) in enumerate([(44, WOOD_L), (56, WOOD),
                                   (67, WOOD_D), (76, WOOD_XD)]):
        pts = [(14 + i * 7, yy - 8), (80, yy), (260, yy),
               (350 - i * 12, yy - 10), (358 - i * 14, yy - 2),
               (306, yy + 9), (110, yy + 9), (38 + i * 5, yy + 4)]
        d.polygon(pts, fill=col)
    for x in range(70, 330, 42):
        d.line([(x, 42), (x - 4, 74)], fill=WOOD_XD, width=3)
    # bibir dekat tebal terang di atas lambung depan
    d.line([(10, 38), (60, 32), (200, 30), (330, 32),
            (372, 36)], fill=WOOD_L, width=8, joint="curve")
    d.line([(24, 35), (200, 29), (356, 33)],
           fill=(240, 190, 120, 255), width=3, joint="curve")
    return outlined(img)


def cooler():
    img = Image.new("RGBA", (96, 56), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([4, 14, 92, 52], 8, fill=BLUE)
    d.rounded_rectangle([4, 34, 92, 52], 8, fill=BLUE_D)
    d.rectangle([10, 20, 22, 46], fill=BLUE_L)
    d.rounded_rectangle([2, 4, 94, 20], 7, fill=WHITE)
    d.rounded_rectangle([2, 14, 94, 20], 3, fill=(214, 228, 244, 255))
    d.rounded_rectangle([40, 16, 56, 30], 3, fill=BLUE_D)
    d.rounded_rectangle([44, 19, 52, 26], 2, fill=BLUE_L)
    return outlined(img)


def pet_cat():
    img = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([6, 44, 30, 84], fill=CAT_D)            # ekor
    d.ellipse([10, 40, 28, 62], fill=CAT)
    d.ellipse([24, 48, 78, 92], fill=CAT)             # badan
    d.ellipse([38, 58, 68, 92], fill=WHITE)           # dada putih
    d.polygon([(20, 50), (52, 42), (84, 52), (88, 92),
               (64, 84), (52, 90), (40, 84), (16, 92)],
              fill=RED)                              # jubah merah
    d.polygon([(20, 50), (52, 42), (84, 52), (82, 64),
               (52, 56), (22, 62)], fill=RED_D)
    d.ellipse([44, 62, 60, 76], fill=GOLD)            # medali
    # kepala bulat + telinga segitiga membulat
    d.polygon([(26, 34), (28, 10), (46, 24)], fill=CAT)
    d.polygon([(58, 24), (76, 10), (78, 34)], fill=CAT)
    d.polygon([(31, 30), (33, 17), (42, 25)], fill=PINK)
    d.polygon([(62, 25), (71, 17), (73, 30)], fill=PINK)
    d.ellipse([22, 16, 82, 66], fill=CAT)
    d.ellipse([34, 34, 74, 66], fill=WHITE)           # moncong putih
    d.rounded_rectangle([40, 38, 45, 50], 2, fill=K)
    d.rounded_rectangle([60, 38, 65, 50], 2, fill=K)
    d.polygon([(49, 52), (56, 52), (52, 57)], fill=PINK)
    d.ellipse([30, 84, 46, 94], fill=WHITE)           # kaki
    d.ellipse([58, 84, 74, 94], fill=WHITE)
    return outlined(img)


def pet_seagull():
    img = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(38, 78), (34, 90), (44, 90), (46, 78)], fill=ORANGE)
    d.polygon([(56, 78), (54, 90), (64, 90), (62, 78)], fill=ORANGE)
    d.ellipse([30, 86, 48, 94], fill=ORANGE)
    d.ellipse([50, 86, 68, 94], fill=ORANGE)
    d.ellipse([14, 34, 76, 84], fill=WHITE)           # badan bulat
    d.polygon([(16, 52), (4, 66), (20, 72), (30, 60)], fill=CAT_D)
    d.ellipse([24, 44, 62, 74], fill=CAT)             # sayap abu
    d.ellipse([28, 46, 56, 62], fill=(196, 204, 218, 255))
    d.ellipse([46, 8, 84, 50], fill=WHITE)            # kepala bulat
    d.polygon([(76, 26), (95, 32), (76, 40)], fill=ORANGE)  # paruh
    d.rounded_rectangle([66, 22, 71, 34], 2, fill=K)
    d.ellipse([58, 34, 68, 40], fill=BLUSH)
    return outlined(img)


def pet_seal():
    img = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([4, 62, 34, 88], fill=(214, 224, 238, 255))  # ekor/sirip
    d.polygon([(16, 44), (58, 36), (88, 62), (82, 92),
               (24, 92), (6, 70)], fill=BLUE)         # jubah biru
    d.polygon([(16, 44), (58, 36), (88, 62), (84, 72),
               (42, 56), (14, 62)], fill=GOLD)        # lis emas
    d.ellipse([28, 26, 88, 84], fill=WHITE)           # badan bulat
    d.ellipse([44, 48, 84, 84], fill=(238, 244, 252, 255))
    d.rounded_rectangle([62, 44, 67, 56], 2, fill=K)  # mata
    d.ellipse([72, 54, 84, 62], fill=BLUSH)
    d.ellipse([78, 50, 86, 57], fill=PINK)            # hidung
    d.ellipse([52, 78, 74, 92], fill=(214, 224, 238, 255))  # sirip
    # mahkota emas
    d.polygon([(38, 30), (38, 12), (48, 22), (56, 8),
               (64, 22), (74, 12), (74, 30)], fill=GOLD)
    d.rectangle([38, 26, 74, 32], fill=(232, 164, 24, 255))
    d.ellipse([52, 18, 60, 27], fill=BLUE)
    return outlined(img)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    save(character(), "character-pixel.png")
    save(boat_back(), "boat-back-pixel.png")
    save(boat_front(), "boat-pixel.png")
    save(cooler(), "cooler-pixel.png")
    save(pet_cat(), "pet-cat.png")
    save(pet_seagull(), "pet-seagull.png")
    save(pet_seal(), "pet-seal.png")
