"""Build the demo video assets: title/end cards, per-frame composites and the
frame sequence used by ffmpeg. Run after scripts/capture.cjs.

    python3 scripts/demo.py            # writes .frames/comp and .frames/seq + list
"""
import os
import shutil

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAMES = os.path.join(ROOT, ".frames")
COMP = os.path.join(FRAMES, "comp")
COMP16 = os.path.join(FRAMES, "comp16")

BG = (18, 15, 12)
AMBER = (240, 166, 60)
PAPER = (243, 230, 203)
MUTED = (176, 159, 131)
DIM = (120, 106, 88)

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def tracked(draw, xy, text, f, fill, spacing):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=f, fill=fill)
        x += draw.textlength(ch, font=f) + spacing
    return x


def tracked_width(draw, text, f, spacing):
    return sum(draw.textlength(c, font=f) for c in text) + spacing * (len(text) - 1)


def glow(img, centre, radius, colour, alpha, blur=90):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(
        (centre[0] - radius, centre[1] - radius, centre[0] + radius, centre[1] + radius),
        fill=colour + (alpha,),
    )
    return Image.alpha_composite(img, layer.filter(ImageFilter.GaussianBlur(blur)))


def card(width, height):
    img = Image.new("RGBA", (width, height), BG + (255,))
    return glow(img, (width // 2, height // 2 - int(height * 0.03)), int(height * 0.22), AMBER, 34)


def centred(draw, text, f, fill, y, width):
    w = draw.textlength(text, font=f)
    draw.text(((width - w) / 2, y), text, font=f, fill=fill)


def block(img, items, cy_bias=0.0):
    """Draw a vertically centred stack of (text, font, fill, gap_before)."""
    d = ImageDraw.Draw(img)
    heights = []
    for text, f, _fill, gap in items:
        ascent, descent = f.getmetrics()
        heights.append((ascent + descent, gap))
    total = sum(h + g for h, g in heights)
    y = int((img.height - total) / 2 - img.height * cy_bias)
    for (text, f, fill, gap), (h, _g) in zip(items, heights):
        y += gap
        w = d.textlength(text, font=f)
        d.text(((img.width - w) / 2, y), text, font=f, fill=fill)
        y += h
    return d


def title_card(width, height):
    s = min(width, height) / 1080
    img = card(width, height)
    items = [
        ("W A N D E R", font(BOLD, int(30 * s)), AMBER, 0),
        ("Three lanterns.", font(BOLD, int(100 * s)), PAPER, int(46 * s)),
        ("One gate.", font(BOLD, int(100 * s)), PAPER, int(4 * s)),
        ("A new maze every day.", font(REG, int(42 * s)), AMBER, int(26 * s)),
        ("Light all three. Reach the gate.", font(REG, int(33 * s)), MUTED, int(52 * s)),
        ("Finish as close to par as you can.", font(REG, int(33 * s)), MUTED, int(10 * s)),
        ("built with Devvit Web", font(REG, int(26 * s)), DIM, int(70 * s)),
    ]
    block(img, items, cy_bias=0.0)
    return img.convert("RGB")


def end_card(width, height):
    s = min(width, height) / 1080
    img = card(width, height)
    items = [
        ("W A N D E R", font(BOLD, int(28 * s)), AMBER, 0),
        ("A new maze", font(BOLD, int(92 * s)), PAPER, int(40 * s)),
        ("every day at midnight UTC", font(REG, int(40 * s)), AMBER, int(12 * s)),
        ("same puzzle for everyone", font(REG, int(30 * s)), MUTED, int(50 * s)),
        ("par is the exact shortest route", font(REG, int(30 * s)), MUTED, int(10 * s)),
        ("reddit.com/r/WanderDaily", font(BOLD, int(32 * s)), AMBER, int(46 * s)),
        ("Game of the Day · Devvit Web", font(REG, int(24 * s)), DIM, int(40 * s)),
    ]
    block(img, items, cy_bias=0.0)
    return img.convert("RGB")


def fill_background(src, size):
    """Blurred, darkened cover crop of src at size."""
    w, h = size
    sw, sh = src.size
    scale = max(w / sw, h / sh)
    big = src.resize((max(w, int(sw * scale)), max(h, int(sh * scale))), Image.LANCZOS)
    left = (big.width - w) // 2
    top = (big.height - h) // 2
    cover = big.crop((left, top, left + w, top + h)).filter(ImageFilter.GaussianBlur(48))
    veil = Image.new("RGB", size, BG)
    return Image.blend(cover, veil, 0.55)


def portrait(src):
    canvas = fill_background(src, (1080, 1920))
    scale = 1920 / src.height
    app = src.resize((int(src.width * scale + 0.5), 1920), Image.LANCZOS)
    canvas.paste(app, ((1080 - app.width) // 2, 0))
    return canvas


def fade_bottom(img, start, end):
    """Fade the lower part of the frame into the background."""
    mask = Image.new("L", (1, img.height), 0)
    px = mask.load()
    for y in range(img.height):
        if y <= start:
            v = 0
        elif y >= end:
            v = 255
        else:
            t = (y - start) / (end - start)
            v = int(255 * t * t * (3 - 2 * t))
        px[0, y] = v
    mask = mask.resize(img.size)
    return Image.composite(Image.new("RGB", img.size, BG), img, mask)


def win_frame(src):
    canvas = portrait(src)
    return fade_bottom(canvas, 1130, 1460)


def panel(stage):
    img = card(1920, 1080)
    d = ImageDraw.Draw(img)
    x = 150

    f_eye = font(BOLD, 22)
    d.text((x, 250), "W A N D E R", font=f_eye, fill=AMBER)

    f_title = font(BOLD, 86)
    f_sub = font(REG, 34)
    f_body = font(REG, 27)

    if stage == "win":
        lines = ["Perfect route.", "78 steps. Three stars."]
        sub = "par 78 · 1-day streak"
    else:
        lines = ["Three lanterns.", "One gate."]
        sub = "A new maze every day at midnight UTC"

    d.text((x, 310), lines[0], font=f_title, fill=PAPER)
    d.text((x, 310 + 104), lines[1], font=f_title, fill=PAPER)
    d.text((x, 530), sub, font=f_sub, fill=AMBER)

    d.line((x, 610, x + 120, 610), fill=AMBER, width=3)

    bullets = [
        "One shared maze for everyone",
        "Par is the exact shortest route",
        "Stars, streaks, community stats",
    ]
    y = 660
    for line in bullets:
        d.ellipse((x, y + 12, x + 8, y + 20), fill=AMBER)
        d.text((x + 26, y), line, font=f_body, fill=MUTED)
        y += 52

    f_foot = font(REG, 22)
    d.text((x, 900), "reddit.com/r/WanderDaily", font=f_foot, fill=DIM)
    return img


PANEL = {k: panel(k) for k in ("play", "win")}


def landscape(src, stage):
    canvas = PANEL[stage].copy()
    scale = 1080 / src.height
    app = src.resize((int(src.width * scale + 0.5), 1080), Image.LANCZOS)

    # soft shadow behind the phone
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    x0 = 1296
    sd.rounded_rectangle((x0 - 10, 16, x0 + app.width + 10, 1080 - 16), radius=28, fill=(0, 0, 0, 190))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), shadow.filter(ImageFilter.GaussianBlur(28))).convert("RGB")

    canvas.paste(app, (x0, 0))
    return canvas


def win_crop(src):
    """Punch in on the solved card; drops the stale stats line below it."""
    crop = src.crop((0, 0, src.width, int(src.height * 0.655)))
    return crop


def sequence():
    """[(source frame name, hold frames)]"""
    seq = [("title", 78), ("f000", 66), ("f001", 30)]
    steps = [f"f{i:03d}" for i in range(2, 80)]
    seq += [(name, 5) for name in steps]
    seq += [("win", 105), ("end", 90)]
    return seq


def main():
    for d in (COMP, COMP16):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)

    sources = {f"f{i:03d}": Image.open(os.path.join(FRAMES, f"f{i:03d}.png")).convert("RGB") for i in range(0, 81)}
    win = sources["f080"]

    builds = {
        "title": (title_card(1080, 1920), title_card(1920, 1080)),
        "end": (end_card(1080, 1920), end_card(1920, 1080)),
        "win": (win_frame(win), landscape(win, "win")),
    }

    for name, src in sources.items():
        builds[name] = (portrait(src), landscape(src, "play"))

    for name, (p, l) in builds.items():
        p.save(os.path.join(COMP, name + ".png"))
        l.save(os.path.join(COMP16, name + ".png"))

    seq = sequence()
    for directory in (COMP, COMP16):
        seqdir = os.path.join(FRAMES, "seq" if directory == COMP else "seq16")
        shutil.rmtree(seqdir, ignore_errors=True)
        os.makedirs(seqdir)
        n = 0
        for name, hold in seq:
            src = os.path.join(directory, name + ".png")
            for _ in range(hold):
                os.link(src, os.path.join(seqdir, f"{n:05d}.png"))
                n += 1
        print(directory, n, "frames", round(n / 30, 2), "s")


if __name__ == "__main__":
    main()
