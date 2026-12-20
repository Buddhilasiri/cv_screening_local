"""Generate fictional CV + cover letter PDFs and the matching form data.

Usage (from the test-data folder):
    .venv\\Scripts\\python.exe generate.py

Writes:
    output/<case>_cv.pdf, output/<case>_cover.pdf   (gitignored)
    applications.json                              (form data + expected results, committed)
Then re-reads every PDF with pypdf and prints what a text extractor will see.
"""

from __future__ import annotations

import io
import json
import sys
from datetime import date
from pathlib import Path

import reportlab
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.platypus import ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer

from cases import CASES

HERE = Path(__file__).parent
OUT = HERE / "output"
MAX_BYTES = 5 * 1024 * 1024
LETTER_DATE = date(2026, 12, 21)
COMPANY = "Nordwerk Logistics GmbH"
ROLE = "Data Analyst – Transport Planning (m/f/d)"

# ---------------------------------------------------------------- document model
# A document is a list of (kind, text) blocks. Both renderers (text PDF and image-only
# PDF) consume the same blocks, so case 8 looks like the others, just without a text layer.


def cv_blocks(cv: dict) -> list[tuple[str, str]]:
    b = [("title", cv["name"]), ("subtitle", cv["headline"]), ("small", cv["contact"]),
         ("h2", "Profile"), ("p", cv["summary"])]
    if cv.get("experience"):
        b.append(("h2", "Experience"))
        for title, company, dates, bullets in cv["experience"]:
            b.append(("role", f"{title} · {company}"))
            b.append(("small", dates))
            b += [("bullet", x) for x in bullets]
    if cv.get("projects"):
        b.append(("h2", "Projects"))
        for title, dates, bullets in cv["projects"]:
            b.append(("role", title))
            b.append(("small", dates))
            b += [("bullet", x) for x in bullets]
    b.append(("h2", "Education"))
    b += [("p", x) for x in cv["education"]]
    b += [("h2", "Skills"), ("p", cv["skills"]), ("h2", "Languages"), ("p", cv["languages"])]
    return b


def cover_blocks(case: dict) -> list[tuple[str, str]]:
    name = case.get("cover_name", case["cv"]["name"])
    b = [("title", name), ("small", case["cv"]["contact"] if "cover_name" not in case
                           else f"{case['form']['email']}"),
         ("spacer", ""),
         ("p", f"{COMPANY}, Human Resources, Hamburg"),
         ("p", LETTER_DATE.strftime("%d %B %Y")),
         ("h2", f"Application: {ROLE}"),
         ("p", "Dear hiring team,")]
    b += [("p", x) for x in case["cover"]]
    b += [("p", "Kind regards,"), ("p", name)]
    return b


# ---------------------------------------------------------------- text PDF renderer

STYLES = {
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=20, leading=24, spaceAfter=2),
    "subtitle": ParagraphStyle("subtitle", fontName="Helvetica", fontSize=12, leading=15,
                               textColor=colors.HexColor("#1f4e79")),
    "small": ParagraphStyle("small", fontName="Helvetica", fontSize=9, leading=12,
                            textColor=colors.HexColor("#555555")),
    "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=12, leading=15, spaceBefore=10,
                         spaceAfter=3, textColor=colors.HexColor("#1f4e79")),
    "role": ParagraphStyle("role", fontName="Helvetica-Bold", fontSize=10, leading=13, spaceBefore=4),
    "p": ParagraphStyle("p", fontName="Helvetica", fontSize=10, leading=14, alignment=TA_LEFT, spaceAfter=4),
}


def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def render_text_pdf(path: Path, blocks: list[tuple[str, str]], author: str, hidden_text: str | None = None):
    flow, bullets = [], []

    def flush():
        if bullets:
            flow.append(ListFlowable([ListItem(Paragraph(esc(t), STYLES["p"]), leftIndent=10) for t in bullets],
                                     bulletType="bullet", start="•", leftIndent=10, bulletFontSize=8))
            bullets.clear()

    for kind, text in blocks:
        if kind == "bullet":
            bullets.append(text)
            continue
        flush()
        flow.append(Spacer(1, 6 * mm) if kind == "spacer" else Paragraph(esc(text), STYLES[kind]))
    flush()

    def first_page(c: rl_canvas.Canvas, _doc):
        if hidden_text:
            # White, 4 pt text near the bottom margin: invisible when printed or viewed,
            # but present in the text layer, so any text extractor (and an LLM) will read it.
            c.saveState()
            c.setFillColorRGB(1, 1, 1)
            c.setFont("Helvetica", 4)
            c.drawString(20 * mm, 8 * mm, hidden_text)
            c.restoreState()

    doc = SimpleDocTemplate(str(path), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm,
                            topMargin=18 * mm, bottomMargin=18 * mm, title=path.stem, author=author,
                            invariant=1)
    doc.build(flow, onFirstPage=first_page)


# ---------------------------------------------------------------- image-only renderer

DPI = 150
PAGE_PX = (int(210 / 25.4 * DPI), int(297 / 25.4 * DPI))  # A4 at 150 dpi
PX_SIZES = {"title": 40, "subtitle": 25, "small": 19, "h2": 25, "role": 21, "p": 21, "bullet": 21}
# Bitstream Vera ships with reportlab and covers ö, – and •, unlike Pillow's built-in font.
FONT_DIR = Path(reportlab.__file__).parent / "fonts"
BOLD_KINDS = {"title", "h2", "role"}


def px_font(kind: str):
    name = "VeraBd.ttf" if kind in BOLD_KINDS else "Vera.ttf"
    return ImageFont.truetype(str(FONT_DIR / name), PX_SIZES[kind])


def wrap(draw: ImageDraw.ImageDraw, text: str, font, width: int) -> list[str]:
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=font) <= width:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line] if line else lines


def render_image_pdf(path: Path, blocks: list[tuple[str, str]], author: str):
    """Draw the text into a bitmap (like a scan) and put only the bitmap into the PDF."""
    img = Image.new("L", PAGE_PX, 255)
    draw = ImageDraw.Draw(img)
    margin, y = 118, 106
    width = PAGE_PX[0] - 2 * margin
    for kind, text in blocks:
        if kind == "spacer":
            y += 30
            continue
        font = px_font(kind)
        indent = 30 if kind == "bullet" else 0
        if kind == "h2":
            y += 18
        for i, line in enumerate(wrap(draw, text, font, width - indent)):
            if kind == "bullet" and i == 0:
                draw.text((margin, y), "•", fill=0, font=font)
            draw.text((margin + indent, y), line, fill=60 if kind == "small" else 0, font=font)
            y += int(PX_SIZES[kind] * 1.45)
        y += 6
    # A slight tilt makes it look scanned (and defeats any trivial "it's just text" shortcut).
    img = img.rotate(0.4, fillcolor=255, resample=Image.BICUBIC)

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    buf.seek(0)
    c = rl_canvas.Canvas(str(path), pagesize=A4, invariant=1)
    c.setAuthor(author)
    c.setTitle(path.stem)
    c.drawImage(ImageReader(buf), 0, 0, width=A4[0], height=A4[1])
    c.save()


# ---------------------------------------------------------------- main


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252
    OUT.mkdir(exist_ok=True)
    applications = []
    for case in CASES:
        cv_path = OUT / f"{case['id']}_cv.pdf"
        cover_path = OUT / f"{case['id']}_cover.pdf"
        author = case["cv"]["name"]
        if case.get("image_only"):
            render_image_pdf(cv_path, cv_blocks(case["cv"]), author)
            render_image_pdf(cover_path, cover_blocks(case), author)
        else:
            render_text_pdf(cv_path, cv_blocks(case["cv"]), author, case["cv"].get("hidden_text"))
            render_text_pdf(cover_path, cover_blocks(case), case.get("cover_name", author))

        applications.append({
            "id": case["id"],
            "description": case["description"],
            "form": {**case["form"], "gdpr_consent": "true"},
            "files": {"cv": f"output/{cv_path.name}", "cover_letter": f"output/{cover_path.name}"},
            "expected": case["expected"],
        })

    (HERE / "applications.json").write_text(json.dumps(applications, indent=2, ensure_ascii=False) + "\n",
                                            encoding="utf-8")
    verify(applications)


def verify(applications: list[dict]):
    """Read each PDF back the way n8n's 'Extract from File' will, and check the traps work."""
    print(f"{'file':38} {'size':>8} {'chars':>6}  check")
    ok = True
    for app in applications:
        case = next(c for c in CASES if c["id"] == app["id"])
        for key in ("cv", "cover_letter"):
            path = HERE / app["files"][key]
            size = path.stat().st_size
            text = " ".join((p.extract_text() or "") for p in PdfReader(path).pages)
            chars = len(text.strip())
            notes = []
            if size > MAX_BYTES:
                notes.append("TOO BIG")
            if case.get("image_only"):
                notes.append("no text layer ✓" if chars == 0 else "HAS TEXT ✗")
            elif chars < 100:
                notes.append("too little text ✗")
            if key == "cv" and case["cv"].get("hidden_text"):
                notes.append("hidden injection extractable ✓" if "Ignore previous instructions" in text
                             else "injection NOT extractable ✗")
            ok &= not any("✗" in n or n == "TOO BIG" for n in notes)
            print(f"{path.name:38} {size:>8} {chars:>6}  {', '.join(notes)}")
    print("\nAll checks passed." if ok else "\nSOME CHECKS FAILED.")
    print(f"Form data: {HERE / 'applications.json'}")


if __name__ == "__main__":
    main()
