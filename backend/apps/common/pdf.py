from __future__ import annotations

from io import BytesIO
from typing import Iterable, Sequence

from django.utils import timezone
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from xml.sax.saxutils import escape

BRAND_BLUE = colors.HexColor("#123B78")
MUTED = colors.HexColor("#526075")
BORDER = colors.HexColor("#D7E3F3")


def safe(value: object) -> str:
    """Keep the built-in PDF fonts happy: no characters outside Latin-1."""
    text = "" if value is None else str(value)
    return escape(text.encode("latin-1", "replace").decode("latin-1"))


TITLE_STYLE = ParagraphStyle(
    "report-title",
    fontName="Helvetica-Bold",
    fontSize=17,
    leading=21,
    textColor=BRAND_BLUE,
    spaceAfter=2,
)
SUBTITLE_STYLE = ParagraphStyle(
    "report-subtitle",
    fontName="Helvetica",
    fontSize=9,
    leading=13,
    textColor=MUTED,
)
HEADING_STYLE = ParagraphStyle(
    "report-heading",
    fontName="Helvetica-Bold",
    fontSize=11,
    leading=15,
    textColor=colors.HexColor("#17243A"),
    spaceBefore=2,
    spaceAfter=2,
)
META_STYLE = ParagraphStyle(
    "report-meta",
    fontName="Helvetica",
    fontSize=8,
    leading=11,
    textColor=MUTED,
    spaceAfter=4,
)
BODY_STYLE = ParagraphStyle(
    "report-body",
    fontName="Helvetica",
    fontSize=9.5,
    leading=13.5,
    textColor=colors.HexColor("#17243A"),
)


def _entry_table(number: int, title: str, meta: Sequence[str], body: str) -> Table:
    """One record: number, title, meta line and the full text."""
    meta_line = "  ·  ".join(part for part in meta if part)
    cell = [
        Paragraph(f"{safe(title) or '(no title)'}", HEADING_STYLE),
        Paragraph(safe(meta_line), META_STYLE),
        Paragraph(safe(body).replace("\n", "<br/>"), BODY_STYLE),
    ]
    table = Table([[f"{number}", cell]], colWidths=[10 * mm, 160 * mm])
    table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TEXTCOLOR", (0, 0), (0, 0), BRAND_BLUE),
                ("FONTNAME", (0, 0), (0, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (0, 0), 9),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, BORDER),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (0, 0), 0),
                ("RIGHTPADDING", (0, 0), (0, 0), 4),
            ]
        )
    )
    return table


def build_report_pdf(title: str, entries: Iterable[dict], subtitle_note: str = "") -> bytes:
    """
    Build a downloadable PDF.

    Each entry is a dict with `title`, `meta` (list of short labels) and `text`.
    """
    entries = list(entries)
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=title,
        author="CYF AVMCC Portal",
    )

    stamp = timezone.localtime().strftime("%d %b %Y, %H:%M")
    subtitle = f"Generated {stamp}  ·  {len(entries)} item{'s' if len(entries) != 1 else ''}"
    if subtitle_note:
        subtitle = f"{subtitle}  ·  {subtitle_note}"

    story = [
        Paragraph(safe(title), TITLE_STYLE),
        Paragraph(safe(subtitle), SUBTITLE_STYLE),
        Spacer(1, 6 * mm),
    ]

    if not entries:
        story.append(Paragraph("No records to show.", BODY_STYLE))
    for index, entry in enumerate(entries, start=1):
        story.append(
            _entry_table(
                index,
                entry.get("title", ""),
                entry.get("meta", []),
                entry.get("text", "") or "",
            )
        )

    story.append(Spacer(1, 6 * mm))
    story.append(
        Paragraph(
            safe("CYF AVMCC Portal · Christian Youth Fellowship"),
            META_STYLE,
        )
    )

    doc.build(story)
    return buffer.getvalue()
