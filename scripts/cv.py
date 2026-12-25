"""Turns the CV into the pictures and the text that the curtain shows (app/components/CvCurtain.tsx).

Run it from the project root every time public/Mohamed-Abdulaziz-CV.pdf changes:

    pip install pymupdf pillow
    python scripts/cv.py
"""

import hashlib
import json
from pathlib import Path

import pymupdf
from PIL import Image

PDF = Path("public/Mohamed-Abdulaziz-CV.pdf")
PICTURES = Path("app/assets/cv")
WIDTHS = (800, 1600)

pages = []
document = pymupdf.open(PDF)
for old in PICTURES.glob("page-*.webp"):
    old.unlink()
for number, page in enumerate(document, 1):
    box = page.rect
    for width in WIDTHS:
        zoom = width / box.width
        pixels = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        picture = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
        picture.save(PICTURES / f"page-{number}-{width}.webp", quality=82, method=6)
    percent = lambda value, whole: round(value / whole * 100, 2)
    pages.append({
        "ratio": round(box.width / box.height, 4),
        "text": [" ".join(block[4].split()) for block in page.get_text("blocks", sort=True) if block[6] == 0 and len(block[4].strip()) > 1],
        "links": [
            {
                "to": link["uri"],
                "label": " ".join(page.get_textbox(link["from"]).split()),
                "left": percent(link["from"].x0, box.width),
                "top": percent(link["from"].y0, box.height),
                "width": percent(link["from"].width, box.width),
                "height": percent(link["from"].height, box.height),
            }
            for link in page.get_links()
            if link.get("uri")
        ],
    })

data = {"sha256": hashlib.sha256(PDF.read_bytes()).hexdigest(), "pages": pages}
Path("app/data/cv.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
print(f"{len(pages)} pages, {sum(len(p['links']) for p in pages)} links")
