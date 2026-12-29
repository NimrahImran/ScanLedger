"""Draws the four sample documents used by the "Try a sample" buttons.

All businesses here are fictional. The fuel receipt has a deliberate mistake in its printed total,
so the demo can show the math check catching it.
Run: python3 scripts/make-samples.py  (writes public/samples/*.jpg)
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public" / "samples"
OUT.mkdir(parents=True, exist_ok=True)
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
random.seed(7)


def font(path, size):
    return ImageFont.truetype(path, size)


def thermal(lines, width=620):
    """lines: list of (kind, text|tuple). Returns a receipt image with a torn bottom edge."""
    f = font(MONO, 24)
    fb = font(MONO_B, 26)
    big = font(MONO_B, 36)
    h = 90 + sum(52 if k == "title" else 34 for k, _ in lines) + 80
    img = Image.new("RGB", (width, h), (250, 249, 245))
    d = ImageDraw.Draw(img)
    y = 50
    for kind, val in lines:
        if kind == "title":
            w = d.textlength(val, font=big)
            d.text(((width - w) / 2, y), val, font=big, fill=(28, 26, 30))
            y += 52
        elif kind == "center":
            w = d.textlength(val, font=f)
            d.text(((width - w) / 2, y), val, font=f, fill=(55, 52, 58))
            y += 34
        elif kind == "rule":
            d.text((36, y), "-" * 40, font=f, fill=(120, 116, 122))
            y += 34
        elif kind == "row":
            left, right = val
            d.text((36, y), left, font=f, fill=(35, 33, 38))
            w = d.textlength(right, font=f)
            d.text((width - 36 - w, y), right, font=f, fill=(35, 33, 38))
            y += 34
        elif kind == "bold":
            left, right = val
            d.text((36, y), left, font=fb, fill=(20, 18, 22))
            w = d.textlength(right, font=fb)
            d.text((width - 36 - w, y), right, font=fb, fill=(20, 18, 22))
            y += 34
        elif kind == "sub":
            d.text((56, y), val, font=font(MONO, 21), fill=(90, 86, 94))
            y += 34
    # thermal fade and grain
    noise = Image.effect_noise((width, h), 10).convert("L")
    img = Image.composite(img, Image.new("RGB", (width, h), (236, 233, 228)), noise.point(lambda p: 255 if p > 70 else 225))
    # torn bottom
    mask = Image.new("L", (width, h), 255)
    md = ImageDraw.Draw(mask)
    pts = [(0, h - 30)]
    for x in range(0, width + 20, 20):
        pts.append((x, h - 30 + (14 if (x // 20) % 2 else 0)))
    pts += [(width, h), (0, h)]
    md.polygon(pts, fill=0)
    img.putalpha(mask)
    return img


def invoice():
    w, h = 1000, 1300
    img = Image.new("RGB", (w, h), (255, 255, 255))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, 150], fill=(32, 54, 78))
    d.text((60, 45), "BLUECREST", font=font(SANS_B, 52), fill=(255, 255, 255))
    d.text((62, 104), "DESIGN STUDIO", font=font(SANS, 24), fill=(196, 214, 232))
    d.text((690, 52), "INVOICE", font=font(SANS_B, 50), fill=(255, 255, 255))
    s = font(SANS, 24); sb = font(SANS_B, 24)
    d.text((60, 190), "14 Harbour Road, Clifton, Karachi", font=s, fill=(60, 64, 72))
    d.text((60, 222), "NTN: 4471893-2", font=s, fill=(60, 64, 72))
    d.text((620, 190), "Invoice no:", font=s, fill=(100, 104, 112)); d.text((790, 190), "INV-2026-0418", font=sb, fill=(20, 24, 30))
    d.text((620, 222), "Date:", font=s, fill=(100, 104, 112)); d.text((790, 222), "15 Dec 2026", font=sb, fill=(20, 24, 30))
    d.text((620, 254), "Due:", font=s, fill=(100, 104, 112)); d.text((790, 254), "29 Dec 2026", font=sb, fill=(20, 24, 30))
    d.text((60, 300), "BILL TO", font=sb, fill=(32, 54, 78))
    d.text((60, 334), "Harbor Leaf Cafe", font=s, fill=(30, 30, 36))
    d.text((60, 366), "Block 5, Shahrah-e-Faisal, Karachi", font=s, fill=(60, 64, 72))
    y = 450
    d.rectangle([60, y, w - 60, y + 56], fill=(236, 241, 246))
    for x, t in [(80, "DESCRIPTION"), (560, "QTY"), (660, "RATE"), (820, "AMOUNT")]:
        d.text((x, y + 15), t, font=sb, fill=(32, 54, 78))
    rows = [("Logo design and brand mark", "1", "450.00", "450.00"),
            ("Menu layout (2 pages)", "2", "120.00", "240.00"),
            ("Social media starter kit", "1", "310.00", "310.00")]
    y += 70
    for a, q, r, amt in rows:
        d.text((80, y), a, font=s, fill=(30, 30, 36))
        d.text((572, y), q, font=s, fill=(30, 30, 36))
        d.text((660, y), r, font=s, fill=(30, 30, 36))
        d.text((820, y), amt, font=s, fill=(30, 30, 36))
        y += 52
        d.line([60, y - 12, w - 60, y - 12], fill=(226, 230, 236), width=2)
    y += 30
    for label, val, bold in [("Subtotal", "1,000.00", False), ("Discount", "-50.00", False), ("Sales tax (8%)", "76.00", False), ("TOTAL (USD)", "$1,026.00", True)]:
        f = font(SANS_B, 30) if bold else s
        d.text((520 if bold else 600, y), label, font=f, fill=(30, 30, 36))
        tw = d.textlength(val, font=f)
        d.text((w - 80 - tw, y), val, font=f, fill=(32, 54, 78) if bold else (30, 30, 36))
        y += 48 if not bold else 60
    d.text((60, h - 170), "Payment: Bank transfer within 14 days.", font=s, fill=(80, 84, 92))
    d.text((60, h - 136), "Thank you for your business.", font=s, fill=(80, 84, 92))
    img = img.convert("RGBA")
    return img


def photo(doc, name, bg=((206, 236, 226), (176, 220, 206)), angle=-3.0, scale=1.0):
    doc = doc.rotate(angle, expand=True, resample=Image.BICUBIC)
    if scale != 1.0:
        doc = doc.resize((int(doc.width * scale), int(doc.height * scale)), Image.LANCZOS)
    W = int(doc.width * 1.22); H = int(doc.height * 1.12)
    base = Image.new("RGB", (W, H), bg[0])
    g = ImageDraw.Draw(base)
    for i in range(H):  # soft gradient table surface
        t = i / H
        c = tuple(int(bg[0][k] * (1 - t) + bg[1][k] * t) for k in range(3))
        g.line([0, i, W, i], fill=c)
    ox = (W - doc.width) // 2; oy = (H - doc.height) // 2
    shadow = Image.new("L", (W, H), 0)
    shadow.paste(doc.split()[-1], (ox + 14, oy + 22))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    base = Image.composite(Image.new("RGB", (W, H), (70, 90, 84)), base, shadow.point(lambda p: int(p * 0.42)))
    base.paste(doc, (ox, oy), doc)
    # light falloff
    vign = Image.new("L", (W, H), 0)
    vd = ImageDraw.Draw(vign)
    vd.ellipse([-W * 0.2, -H * 0.2, W * 1.2, H * 1.2], fill=255)
    vign = vign.filter(ImageFilter.GaussianBlur(120))
    base = Image.composite(base, Image.new("RGB", (W, H), (150, 176, 168)), vign)
    if base.height > 1500:
        r = 1500 / base.height
        base = base.resize((int(base.width * r), 1500), Image.LANCZOS)
    base.save(OUT / f"{name}.jpg", quality=86, optimize=True, progressive=True)
    thumb = base.copy(); thumb.thumbnail((360, 480), Image.LANCZOS)
    thumb.save(OUT / f"{name}-thumb.jpg", quality=82, optimize=True)
    print(name, base.size)


grocery = thermal([
    ("title", "AL-NOOR MART"),
    ("center", "Gulshan-e-Iqbal, Block 13-D"),
    ("center", "Karachi  |  NTN 3328190-7"),
    ("rule", ""),
    ("row", ("Date: 12/11/2026", "18:42")),
    ("row", ("Receipt: 004817", "Till 2")),
    ("rule", ""),
    ("row", ("Basmati Rice 5kg", "1,850.00")), ("sub", "1 x 1,850.00"),
    ("row", ("Cooking Oil 1L", "620.00")), ("sub", "2 x 310.00"),
    ("row", ("Black Tea 450g", "980.00")), ("sub", "1 x 980.00"),
    ("row", ("Sugar 2kg", "420.00")), ("sub", "1 x 420.00"),
    ("row", ("Eggs (dozen)", "330.00")), ("sub", "1 x 330.00"),
    ("row", ("Fresh Milk 1L", "660.00")), ("sub", "3 x 220.00"),
    ("rule", ""),
    ("row", ("SUBTOTAL", "4,860.00")),
    ("row", ("GST 5%", "243.00")),
    ("bold", ("TOTAL Rs", "5,103.00")),
    ("row", ("CASH", "5,500.00")),
    ("row", ("CHANGE", "397.00")),
    ("rule", ""),
    ("center", "Thank you! Visit again"),
])

restaurant = thermal([
    ("title", "SAFFRON TABLE"),
    ("center", "Al Barsha 1, Dubai, UAE"),
    ("center", "TRN 100234567800003"),
    ("center", "TAX INVOICE"),
    ("rule", ""),
    ("row", ("Date: 08/12/2026", "21:15")),
    ("row", ("Table 7", "Covers 3")),
    ("rule", ""),
    ("row", ("2 Chicken Biryani", "84.00")),
    ("row", ("1 Mutton Karahi", "68.00")),
    ("row", ("4 Garlic Naan", "24.00")),
    ("row", ("3 Mint Lemonade", "54.00")),
    ("rule", ""),
    ("row", ("Subtotal", "230.00")),
    ("row", ("Service charge 10%", "23.00")),
    ("row", ("VAT 5%", "11.50")),
    ("bold", ("TOTAL AED", "264.50")),
    ("row", ("VISA ****4417", "264.50")),
    ("rule", ""),
    ("center", "Shukran! See you soon"),
])

fuel = thermal([
    ("title", "CITY FUELS"),
    ("center", "Shahrah-e-Faisal, Karachi"),
    ("center", "Station 112  |  NTN 2209914-1"),
    ("rule", ""),
    ("row", ("Date: 20/12/2026", "09:07")),
    ("row", ("Pump 4", "Slip 88213")),
    ("rule", ""),
    ("row", ("Super Petrol", "6,767.70")), ("sub", "25.50 L x 265.40"),
    ("rule", ""),
    ("bold", ("TOTAL Rs", "6,776.70")),
    ("row", ("CARD ****9021", "6,776.70")),
    ("rule", ""),
    ("center", "Drive safe"),
])

photo(grocery, "grocery-karachi", angle=-2.5)
photo(restaurant, "restaurant-dubai", bg=((222, 214, 232), (200, 188, 214)), angle=2.0)
photo(invoice(), "invoice-design-studio", bg=((214, 232, 226), (190, 214, 206)), angle=-1.2, scale=0.82)
photo(fuel, "fuel-karachi", bg=((236, 222, 230), (214, 196, 208)), angle=3.0)
