import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '.frames')
os.makedirs(OUT, exist_ok=True)

W, H = 1080, 1920
BG = (18, 15, 12)
AMBER = (240, 166, 60)
PAPER = (243, 230, 203)
MUTED = (183, 166, 137)

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def tracked(draw, xy, text, font, fill, spacing):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing
    return x


def glow(img, centre, radius, colour, alpha):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(
        (centre[0] - radius, centre[1] - radius, centre[0] + radius, centre[1] + radius),
        fill=colour + (alpha,),
    )
    return Image.alpha_composite(img, layer.filter(ImageFilter.GaussianBlur(90)))


def card(eyebrow, title, subtitle, lines, footer):
    img = Image.new("RGBA", (W, H), BG + (255,))
    img = glow(img, (W // 2, H // 2 - 60), 420, AMBER, 34)
    d = ImageDraw.Draw(img)

    f_eyebrow = ImageFont.truetype(BOLD, 34)
    f_title = ImageFont.truetype(BOLD, 104)
    f_sub = ImageFont.truetype(REG, 46)
    f_body = ImageFont.truetype(REG, 36)
    f_foot = ImageFont.truetype(REG, 30)

    eye_w = sum(d.textlength(c, font=f_eyebrow) + 14 for c in eyebrow) - 14
    tracked(d, ((W - eye_w) / 2, 690), eyebrow, f_eyebrow, AMBER, 14)

    tw = d.textlength(title, font=f_title)
    d.text(((W - tw) / 2, 760), title, font=f_title, fill=PAPER)

    sw = d.textlength(subtitle, font=f_sub)
    d.text(((W - sw) / 2, 900), subtitle, font=f_sub, fill=AMBER)

    y = 1085
    for line in lines:
        lw = d.textlength(line, font=f_body)
        d.text(((W - lw) / 2, y), line, font=f_body, fill=MUTED)
        y += 62

    fw = d.textlength(footer, font=f_foot)
    d.text(((W - fw) / 2, 1640), footer, font=f_foot, fill=(120, 106, 88))
    return img.convert("RGB")


card(
    "W A N D E R",
    "Three lanterns.",
    "One gate. A new maze every day.",
    ["Light all three. Reach the gate.", "Finish as close to par as you can."],
    "built with Devvit Web",
).save(os.path.join(OUT, "title.png"))

card(
    "WANDER",
    "A new maze",
    "every day at midnight UTC",
    ["same puzzle for everyone", "par is the exact shortest route"],
    "reddit.com/r/WanderDaily",
).save(os.path.join(OUT, "end.png"))

print("wrote title.png and end.png")
