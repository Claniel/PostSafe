"""Draws the sample photo used by the "Try a sample photo" button.

The picture is made entirely by code: there is no real person, home or car in it.
It carries made-up hidden data (GPS pointing to a public park, a fictional
owner name and a fictional camera) so people can see what PostSafe finds.

    pip install cairocffi pillow piexif
    python3 scripts/make_sample.py
"""
import io
import math
import random
from pathlib import Path

import cairocffi as cairo
import piexif
from PIL import Image

W, H = 1600, 1067
OUT = Path(__file__).resolve().parent.parent / "web" / "samples" / "street.jpg"
random.seed(7)


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    c.close_path()


def text(c, s, x, y, size, color, font="DejaVu Sans", bold=True, center=False):
    c.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)
    ext = c.text_extents(s)
    if center:
        x -= ext[2] / 2 + ext[0]
    c.set_source_rgb(*rgb(color))
    c.move_to(x, y)
    c.show_text(s)


def draw():
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    c = cairo.Context(surf)

    # Sky
    g = cairo.LinearGradient(0, 0, 0, 420)
    g.add_color_stop_rgb(0, *rgb("#7fb6f0"))
    g.add_color_stop_rgb(1, *rgb("#dcecfb"))
    c.set_source(g)
    c.rectangle(0, 0, W, 420)
    c.fill()

    # Park behind the street
    g = cairo.LinearGradient(0, 360, 0, 760)
    g.add_color_stop_rgb(0, *rgb("#7fae6e"))
    g.add_color_stop_rgb(1, *rgb("#4f7d4a"))
    c.set_source(g)
    c.rectangle(0, 360, W, 400)
    c.fill()
    c.set_source_rgb(*rgb("#e9e4d8"))
    c.rectangle(1160, 700, W - 1160, 60)
    c.fill()
    c.set_source_rgb(*rgb("#7a6a55"))
    for x in range(1175, W, 46):
        c.rectangle(x, 640, 10, 120)
    c.rectangle(1160, 662, W - 1160, 8)
    c.rectangle(1160, 700, W - 1160, 8)
    c.fill()

    # Far trees
    c.set_source_rgb(*rgb("#5f8f63"))
    for i in range(14):
        x = i * 125 + random.randint(-20, 20)
        c.arc(x, 330, 90 + random.randint(-15, 25), 0, 2 * math.pi)
        c.fill()

    # Brick building
    g = cairo.LinearGradient(0, 140, 0, 780)
    g.add_color_stop_rgb(0, *rgb("#b8664c"))
    g.add_color_stop_rgb(1, *rgb("#9a523b"))
    c.set_source(g)
    c.rectangle(40, 140, 1120, 640)
    c.fill()
    c.set_source_rgba(0.35, 0.15, 0.1, 0.35)
    c.set_line_width(2)
    for row, y in enumerate(range(150, 780, 28)):
        c.move_to(40, y)
        c.line_to(1160, y)
        c.stroke()
        off = 0 if row % 2 else 40
        for x in range(40 + off, 1160, 80):
            c.move_to(x, y)
            c.line_to(x, y + 28)
            c.stroke()
    # Roof edge
    c.set_source_rgb(*rgb("#4a3a36"))
    c.rectangle(28, 120, 1144, 28)
    c.fill()

    # Cafe sign on the wall
    rrect(c, 640, 176, 470, 96, 16)
    c.set_source_rgb(*rgb("#1f2a44"))
    c.fill()
    text(c, "BLUE BEAN CAFE", 875, 222, 40, "#ffffff", font="DejaVu Sans", center=True)
    text(c, "(555) 555-0142", 875, 258, 26, "#ffd76a", center=True)

    # Window with reflection
    c.set_source_rgb(*rgb("#f1efe9"))
    c.rectangle(110, 250, 360, 300)
    c.fill()
    g = cairo.LinearGradient(120, 260, 460, 540)
    g.add_color_stop_rgb(0, *rgb("#a9cbe8"))
    g.add_color_stop_rgb(1, *rgb("#3e5f7e"))
    c.set_source(g)
    c.rectangle(126, 266, 328, 268)
    c.fill()
    c.set_source_rgba(1, 1, 1, 0.25)
    c.move_to(150, 534)
    c.line_to(300, 266)
    c.line_to(350, 266)
    c.line_to(200, 534)
    c.close_path()
    c.fill()
    c.set_source_rgb(*rgb("#f1efe9"))
    c.rectangle(286, 266, 8, 268)
    c.rectangle(126, 396, 328, 8)
    c.fill()

    # Door + house number
    c.set_source_rgb(*rgb("#2f5d50"))
    rrect(c, 560, 380, 200, 380, 8)
    c.fill()
    c.set_source_rgba(1, 1, 1, 0.12)
    c.rectangle(585, 410, 150, 140)
    c.rectangle(585, 575, 150, 150)
    c.fill()
    c.set_source_rgb(*rgb("#d9b44a"))
    c.arc(730, 580, 8, 0, 2 * math.pi)
    c.fill()
    rrect(c, 595, 306, 130, 60, 10)
    c.set_source_rgb(*rgb("#14213d"))
    c.fill()
    text(c, "1428", 660, 352, 44, "#ffffff", center=True)

    # Street sign on a pole
    c.set_source_rgb(*rgb("#6b7280"))
    c.rectangle(1352, 190, 16, 700)
    c.fill()
    rrect(c, 1180, 200, 360, 86, 10)
    c.set_source_rgb(*rgb("#11734b"))
    c.fill()
    c.set_source_rgb(1, 1, 1)
    c.set_line_width(4)
    rrect(c, 1188, 208, 344, 70, 7)
    c.stroke()
    text(c, "MAPLE AVE", 1360, 262, 50, "#ffffff", center=True)

    # Sidewalk and street
    c.set_source_rgb(*rgb("#c9c6bf"))
    c.rectangle(0, 760, W, 110)
    c.fill()
    c.set_source_rgba(0, 0, 0, 0.12)
    for x in range(0, W, 160):
        c.rectangle(x, 760, 3, 110)
    c.fill()
    g = cairo.LinearGradient(0, 870, 0, H)
    g.add_color_stop_rgb(0, *rgb("#3d3f45"))
    g.add_color_stop_rgb(1, *rgb("#26272b"))
    c.set_source(g)
    c.rectangle(0, 870, W, H - 870)
    c.fill()
    c.set_source_rgb(*rgb("#e8c547"))
    for x in range(60, W, 220):
        c.rectangle(x, 1040, 120, 10)
    c.fill()

    # Parcel on the doorstep with a shipping label
    c.set_source_rgb(*rgb("#c79a5b"))
    c.rectangle(790, 590, 330, 180)
    c.fill()
    c.set_source_rgb(*rgb("#b0844a"))
    c.rectangle(790, 590, 330, 22)
    c.fill()
    c.set_source_rgb(1, 1, 1)
    c.rectangle(810, 628, 292, 124)
    c.fill()
    text(c, "TO: J. MORGAN", 826, 660, 22, "#111111")
    text(c, "1428 MAPLE AVE", 826, 696, 22, "#111111")
    text(c, "SPRINGFIELD 12345", 826, 732, 22, "#111111")

    # Car with a license plate
    c.set_source_rgb(*rgb("#d7263d"))
    rrect(c, 70, 845, 600, 140, 40)
    c.fill()
    c.move_to(180, 850)
    c.line_to(250, 765)
    c.line_to(500, 765)
    c.line_to(580, 850)
    c.close_path()
    c.fill()
    c.set_source_rgb(*rgb("#9fc3dd"))
    c.move_to(215, 845)
    c.line_to(265, 785)
    c.line_to(370, 785)
    c.line_to(370, 845)
    c.close_path()
    c.move_to(385, 845)
    c.line_to(385, 785)
    c.line_to(485, 785)
    c.line_to(545, 845)
    c.close_path()
    c.fill()
    for wx in (190, 550):
        c.set_source_rgb(*rgb("#1b1b1f"))
        c.arc(wx, 985, 52, 0, 2 * math.pi)
        c.fill()
        c.set_source_rgb(*rgb("#9aa0a6"))
        c.arc(wx, 985, 22, 0, 2 * math.pi)
        c.fill()
    rrect(c, 270, 918, 210, 62, 8)
    c.set_source_rgb(*rgb("#f4f1e6"))
    c.fill()
    text(c, "8PSF 216", 375, 962, 36, "#15203f", center=True)

    # Soft light and a little sensor noise so it feels like a photo
    g = cairo.RadialGradient(1200, 80, 50, 1200, 80, 1300)
    g.add_color_stop_rgba(0, 1, 0.95, 0.8, 0.18)
    g.add_color_stop_rgba(1, 0, 0, 0, 0.12)
    c.set_source(g)
    c.paint()

    buf = io.BytesIO()
    surf.write_to_png(buf)
    img = Image.open(io.BytesIO(buf.getvalue())).convert("RGB")
    px = img.load()
    for _ in range(90000):
        x, y = random.randrange(W), random.randrange(H)
        r, gg, b = px[x, y]
        d = random.randint(-10, 10)
        px[x, y] = (max(0, min(255, r + d)), max(0, min(255, gg + d)), max(0, min(255, b + d)))
    return img


def to_dms(v):
    v = abs(v)
    d = int(v)
    m = int((v - d) * 60)
    s = round(((v - d) * 60 - m) * 60 * 100)
    return ((d, 1), (m, 1), (s, 100))


def exif_bytes():
    lat, lon = 40.7794, -73.9632  # Central Park, New York (a public park)
    zeroth = {
        piexif.ImageIFD.Make: b"PixelCam",
        piexif.ImageIFD.Model: b"PC-12 Pro",
        piexif.ImageIFD.Software: b"PhotoEdit 4.2",
        piexif.ImageIFD.Artist: b"Jamie Morgan",
        piexif.ImageIFD.DateTime: b"2026:06:14 18:42:07",
    }
    exif = {
        piexif.ExifIFD.DateTimeOriginal: b"2026:06:14 18:42:07",
        piexif.ExifIFD.BodySerialNumber: b"PCX12-0042-7781",
        piexif.ExifIFD.LensModel: b"PC-12 back camera 6.9mm f/1.8",
    }
    gps = {
        piexif.GPSIFD.GPSLatitudeRef: b"N" if lat >= 0 else b"S",
        piexif.GPSIFD.GPSLatitude: to_dms(lat),
        piexif.GPSIFD.GPSLongitudeRef: b"E" if lon >= 0 else b"W",
        piexif.GPSIFD.GPSLongitude: to_dms(lon),
        piexif.GPSIFD.GPSAltitudeRef: 0,
        piexif.GPSIFD.GPSAltitude: (41, 1),
    }
    return piexif.dump({"0th": zeroth, "Exif": exif, "GPS": gps})


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    draw().save(OUT, "JPEG", quality=90, exif=exif_bytes())
    print(f"wrote {OUT}")
