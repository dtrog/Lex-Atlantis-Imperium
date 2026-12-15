#!/usr/bin/env python3
"""Wave 22 doc asset: docs/screenshots/office-crests-wave22.png

Contact sheet of the six wordless heraldic crests added in Wave 22 (five
playable offices + the Chancery of Markus Vellus). Pure asset collage from the
512x512 JPEGs in src/assets/images/crests/ — no browser needed.

Usage:
  <bundled python with Pillow> tests/e2e/capture-wave22-crests.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CREST_DIR = REPO_ROOT / "src" / "assets" / "images" / "crests"
OUT_FILE = REPO_ROOT / "docs" / "screenshots" / "office-crests-wave22.png"

ENTRIES = [
    ("office_crest_eugenicist.jpg", "Eugenicist", "Magister Generis"),
    ("office_crest_chemist.jpg", "Chemist", "Magister Chemiae"),
    ("office_crest_psychiatrist.jpg", "Psychiatrist", "Medicus Mentis"),
    ("office_crest_executioner.jpg", "Executioner", "Carnifex Imperii"),
    ("office_crest_libitinarius.jpg", "Libitinarius", "Undertaker of the Marble"),
    ("office_crest_chancery_markus.jpg", "The Chancery", "Markus Vellus, Shadow Chancellor"),
]

COLS = 3
CELL_W = 300
CELL_H = 300
IMG_SIZE = 224
GAP = 22
TITLE_H = 100
BG = (13, 11, 16)
PANEL = (22, 19, 26)
GOLD = (200, 155, 84)
CREAM = (245, 219, 160)
MUTED = (163, 152, 135)


def load_font(size, bold=False):
    for candidate in (
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Georgia.ttf",
        "/Library/Fonts/Arial.ttf",
    ):
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            continue
    return ImageFont.load_default()


rows = (len(ENTRIES) + COLS - 1) // COLS
W = GAP + COLS * (CELL_W + GAP)
H = TITLE_H + GAP + rows * (CELL_H + GAP)
sheet = Image.new("RGB", (W, H), BG)
draw = ImageDraw.Draw(sheet)

title_font = load_font(38, bold=True)
sub_font = load_font(16)
name_font = load_font(22, bold=True)
latin_font = load_font(15)

draw.text((GAP, 22), "WAVE 22 — OFFICE CRESTS", font=title_font, fill=CREAM)
draw.text(
    (GAP, 68),
    "Six wordless heraldic crests · 512×512 · five Doctrinal Offices and the Chancery of Markus Vellus",
    font=sub_font,
    fill=MUTED,
)

for index, (filename, name, latin) in enumerate(ENTRIES):
    col = index % COLS
    row = index // COLS
    x = GAP + col * (CELL_W + GAP)
    y = TITLE_H + GAP + row * (CELL_H + GAP)
    draw.rounded_rectangle((x, y, x + CELL_W, y + CELL_H), radius=14, fill=PANEL, outline=(74, 59, 44), width=2)
    image = Image.open(CREST_DIR / filename).convert("RGB").resize((IMG_SIZE, IMG_SIZE), Image.LANCZOS)
    # Circular medallion, matching the in-game rounded-full crests.
    mask = Image.new("L", (IMG_SIZE, IMG_SIZE), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, IMG_SIZE - 1, IMG_SIZE - 1), fill=255)
    ix = x + (CELL_W - IMG_SIZE) // 2
    iy = y + 14
    draw.ellipse((ix - 3, iy - 3, ix + IMG_SIZE + 2, iy + IMG_SIZE + 2), outline=GOLD, width=3)
    sheet.paste(image, (ix, iy), mask)
    name_w = draw.textlength(name, font=name_font)
    draw.text((x + (CELL_W - name_w) / 2, iy + IMG_SIZE + 14), name, font=name_font, fill=CREAM)
    latin_w = draw.textlength(latin, font=latin_font)
    draw.text((x + (CELL_W - latin_w) / 2, iy + IMG_SIZE + 44), latin, font=latin_font, fill=GOLD)

OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
sheet.save(OUT_FILE, "PNG", optimize=True)
print(f"[capture] saved {OUT_FILE.relative_to(REPO_ROOT)} ({OUT_FILE.stat().st_size} bytes, {W}x{H}, crests={len(ENTRIES)})")
