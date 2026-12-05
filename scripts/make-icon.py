from PIL import Image, ImageDraw, ImageFilter

S = 2048  # supersample
im = Image.new('RGBA', (S, S), (18, 15, 12, 255))
d = ImageDraw.Draw(im)

# parchment board
pad = 300
board = (pad, pad, S - pad, S - pad)
d.rounded_rectangle(board, radius=290, fill=(243, 230, 203, 255),
                    outline=(42, 31, 22, 255), width=36)

# maze walls (stylised, symmetric-ish corridor pattern)
ink = (42, 31, 22, 255)
x0, y0, x1, y1 = pad + 130, pad + 130, S - pad - 130, S - pad - 130
step = (x1 - x0) / 4

segments = [
    ((x0, y0 + step), (x0 + step * 2, y0 + step)),
    ((x0 + step * 3, y0), (x0 + step * 3, y0 + step)),
    ((x0, y0 + step * 3), (x0 + step, y0 + step * 3)),
    ((x0 + step * 2, y0 + step * 2), (x0 + step * 4, y0 + step * 2)),
    ((x0 + step, y0 + step * 3), (x0 + step, y1)),
    ((x0 + step * 3, y0 + step * 3), (x0 + step * 4, y0 + step * 3)),
    ((x0 + step * 2, y0 + step * 3), (x0 + step * 2, y1)),
    ((x0, y0 + step * 4), (x0 + step, y0 + step * 4)),
    ((x0 + step * 3, y0 + step * 4), (x0 + step * 4, y0 + step * 4)),
]
for a, b in segments:
    d.line([a, b], fill=ink, width=30)

# lantern glow
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
cx, cy = S // 2, S // 2
for radius, alpha in ((330, 60), (260, 90), (200, 120)):
    gd.ellipse((cx - radius, cy - radius, cx + radius, cy + radius),
               fill=(240, 166, 60, alpha))
glow = glow.filter(ImageFilter.GaussianBlur(60))
im = Image.alpha_composite(im, glow)
d = ImageDraw.Draw(im)

# lantern body
r = 150
d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(240, 166, 60, 255),
          outline=(201, 122, 28, 255), width=16)
d.ellipse((cx - r + 44, cy - r + 30, cx + r - 44, cy + r - 70),
          fill=(255, 214, 148, 255))
d.ellipse((cx - 34, cy - 40, cx + 34, cy + 60), fill=(255, 245, 220, 255))

im = im.resize((1024, 1024), Image.LANCZOS)
im.save('assets/icon.png')
print('wrote assets/icon.png', im.size)
