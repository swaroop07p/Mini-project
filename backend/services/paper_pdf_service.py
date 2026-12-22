"""
backend/services/paper_pdf_service.py - Open-Source ReportLab A4 PDF Generator for Smart Question Paper Studio.
Converts editable Tiptap HTML (headings, paragraphs, bold/italic/underline, lists, tables with colspans/rowspans,
USN/Register box grids, page breaks, margins, borders, headers & footers with Page X of Y) into crisp A4 PDFs.
Uses ReportLab (open-source BSD license) - zero paid APIs or external browser dependencies.
"""
import io
import re
from html import escape, unescape
from html.parser import HTMLParser
from typing import Dict, Any, List, Optional, Tuple
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    ListFlowable,
    ListItem,
    HRFlowable,
)
from reportlab.pdfgen import canvas


class _NumberedCanvas(canvas.Canvas):
    """Custom ReportLab Canvas drawing running header, optional page border, and Page X of N footer."""

    def __init__(self, *args, **kwargs):
        self._paper_cfg = kwargs.pop("paper_cfg", {})
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_chrome(num_pages)
            super().showPage()
        super().save()

    def _draw_chrome(self, page_count: int):
        w, h = A4
        margin_pt = self._paper_cfg.get("margin_mm", 14) * mm
        font_name = "Times-Roman" if self._paper_cfg.get("font_family", "serif") == "serif" else "Helvetica"
        page_border = self._paper_cfg.get("page_border", True)
        border_style = self._paper_cfg.get("border_style", "single")

        self.saveState()

        # Page Border
        if page_border and border_style != "none":
            inset = max(6 * mm, margin_pt - 5 * mm)
            bw = w - 2 * inset
            bh = h - 2 * inset
            self.setStrokeColor(colors.HexColor("#1e293b"))
            if border_style == "double":
                self.setLineWidth(1.2)
                self.rect(inset, inset, bw, bh, stroke=1, fill=0)
                self.setLineWidth(0.5)
                self.rect(inset + 2.5, inset + 2.5, bw - 5, bh - 5, stroke=1, fill=0)
            else:
                self.setLineWidth(0.85)
                self.rect(inset, inset, bw, bh, stroke=1, fill=0)

        # Running Top Header (if supplied)
        header_text = (self._paper_cfg.get("header_text") or "").strip()
        if header_text:
            self.setFont(font_name, 8)
            self.setFillColor(colors.HexColor("#475569"))
            self.drawRightString(w - margin_pt, h - margin_pt + 3 * mm, header_text[:100])

        # Footer & Page Numbers
        footer_y = max(7 * mm, margin_pt - 6 * mm)
        self.setFont(font_name, 8.5)
        self.setFillColor(colors.HexColor("#334155"))

        footer_left = (self._paper_cfg.get("footer_left") or "").strip()
        if footer_left:
            self.drawString(margin_pt, footer_y, footer_left[:90])

        footer_right = (self._paper_cfg.get("footer_right") or "").strip()
        show_nums = self._paper_cfg.get("show_page_numbers", True)
        page_str = f"Page {self._pageNumber:02d} of {page_count:02d}" if show_nums else ""
        combined_right = "   |   ".join([s for s in [footer_right, page_str] if s])
        if combined_right:
            self.drawRightString(w - margin_pt, footer_y, combined_right)

        self.restoreState()


def _parse_align(attrs: Dict[str, str], default_align: int = TA_LEFT) -> int:
    style = attrs.get("style", "") or ""
    cls = attrs.get("class", "") or ""
    m = re.search(r"text-align\s*:\s*(left|center|right|justify)", style, re.I)
    val = m.group(1).lower() if m else ""
    if not val:
        if "text-center" in cls or "qp-center" in cls:
            val = "center"
        elif "text-right" in cls or "qp-right" in cls:
            val = "right"
        elif "text-justify" in cls:
            val = "justify"
    return {
        "center": TA_CENTER,
        "right": TA_RIGHT,
        "justify": TA_JUSTIFY,
        "left": TA_LEFT,
    }.get(val, default_align)


def _extract_font_size(attrs: Dict[str, str]) -> Optional[float]:
    style = attrs.get("style", "") or ""
    m = re.search(r"font-size\s*:\s*(\d+(?:\.\d+)?)\s*(pt|px)?", style, re.I)
    if not m:
        return None
    val = float(m.group(1))
    unit = (m.group(2) or "pt").lower()
    if unit == "px":
        val = val * 0.75
    return max(7.0, min(val, 26.0))


class _HTMLToReportLabParser(HTMLParser):
    """Converts Tiptap question-paper HTML into structured ReportLab Flowables."""

    def __init__(self, base_font: str, base_size: float, avail_width: float, table_borders: bool):
        super().__init__(convert_charrefs=False)
        self.base_font = base_font
        self.bold_font = "Times-Bold" if base_font == "Times-Roman" else "Helvetica-Bold"
        self.italic_font = "Times-Italic" if base_font == "Times-Roman" else "Helvetica-Oblique"
        self.base_size = base_size
        self.avail_width = avail_width
        self.table_borders = table_borders

        self.flowables: List[Any] = []
        self._block_tag: Optional[str] = None
        self._block_attrs: Dict[str, str] = {}
        self._inline_buf: List[str] = []
        self._tag_stack: List[str] = []
        self._span_stack: List[Tuple[bool, Optional[float]]] = []

        # List handling
        self._list_type: Optional[str] = None  # 'ul' | 'ol'
        self._list_items: List[str] = []
        self._in_li = False

        # Table handling
        self._in_table = False
        self._table_attrs: Dict[str, str] = {}
        self._colgroup_widths_px: List[Optional[float]] = []
        self._rows: List[List[Dict[str, Any]]] = []
        self._cur_row: List[Dict[str, Any]] = []
        self._in_cell = False
        self._cell_attrs: Dict[str, str] = {}
        self._cell_is_header = False
        self._cell_blocks: List[str] = []

    def _make_style(self, tag: str = "p", align: int = TA_LEFT, size: Optional[float] = None, bold: bool = False) -> ParagraphStyle:
        fs = size or self.base_size
        leading = fs * 1.32
        fn = self.bold_font if bold else self.base_font
        space_after = 3
        if tag == "h1":
            fs = size or (self.base_size + 5)
            leading = fs * 1.25
            fn = self.bold_font
            space_after = 4
        elif tag == "h2":
            fs = size or (self.base_size + 3)
            leading = fs * 1.25
            fn = self.bold_font
            space_after = 3
        elif tag == "h3":
            fs = size or (self.base_size + 1.5)
            leading = fs * 1.25
            fn = self.bold_font
            space_after = 3
        return ParagraphStyle(
            f"qp_{tag}_{id(self)}_{len(self.flowables)}",
            fontName=fn,
            fontSize=fs,
            leading=leading,
            alignment=align,
            spaceBefore=1,
            spaceAfter=space_after,
            textColor=colors.HexColor("#0f172a"),
        )

    def _flush_inline_block(self):
        raw = "".join(self._inline_buf).strip()
        self._inline_buf = []
        if not raw:
            if self._block_tag in ("p", "h1", "h2", "h3"):
                self.flowables.append(Spacer(1, 4))
            return

        if self._in_cell:
            align = _parse_align(self._block_attrs)
            prefix = ""
            suffix = ""
            if align == TA_CENTER:
                prefix, suffix = '<para alignment="center">', "</para>"
            elif align == TA_RIGHT:
                prefix, suffix = '<para alignment="right">', "</para>"
            self._cell_blocks.append(f"{prefix}{raw}{suffix}")
            return

        if self._in_li:
            self._list_items.append(raw)
            return

        tag = self._block_tag or "p"
        align = _parse_align(self._block_attrs)
        fs = _extract_font_size(self._block_attrs)
        style = self._make_style(tag=tag, align=align, size=fs)
        self.flowables.append(Paragraph(raw, style))

    def _flush_list(self):
        if not self._list_items:
            return
        style = self._make_style(tag="p", align=TA_LEFT)
        bullet = "1" if self._list_type == "ol" else "bullet"
        items = [ListItem(Paragraph(item, style), leftIndent=14) for item in self._list_items]
        self.flowables.append(ListFlowable(items, bulletType=bullet, start=1, leftIndent=12, spaceBefore=2, spaceAfter=4))
        self._list_items = []
        self._list_type = None

    def _flush_table(self):
        if not self._rows:
            return

        # Determine number of visual columns accounting for colspan
        max_cols = 0
        for row in self._rows:
            col_cnt = sum(max(1, c["colspan"]) for c in row)
            if col_cnt > max_cols:
                max_cols = col_cnt
        if max_cols == 0:
            self._rows = []
            return

        table_cls = self._table_attrs.get("class", "") or ""
        is_box_grid = "qp-code-boxes" in table_cls or "qp-box-grid" in table_cls
        is_borderless = "qp-meta-grid" in table_cls

        # Build rectangular data matrix & SPAN commands
        num_rows = len(self._rows)
        grid = [["" for _ in range(max_cols)] for _ in range(num_rows)]
        occupied = [[False for _ in range(max_cols)] for _ in range(num_rows)]
        self._cell_colwidths_px: List[Optional[float]] = [None] * max_cols
        spans: List[Tuple[int, int, int, int]] = []
        cell_styles: List[Any] = []

        for r_idx, row in enumerate(self._rows):
            c_ptr = 0
            for cell in row:
                while c_ptr < max_cols and occupied[r_idx][c_ptr]:
                    c_ptr += 1
                if c_ptr >= max_cols:
                    break
                rs = max(1, min(cell["rowspan"], num_rows - r_idx))
                cs = max(1, min(cell["colspan"], max_cols - c_ptr))
                for rr in range(r_idx, r_idx + rs):
                    for cc in range(c_ptr, c_ptr + cs):
                        occupied[rr][cc] = True
                if rs > 1 or cs > 1:
                    spans.append((c_ptr, r_idx, c_ptr + cs - 1, r_idx + rs - 1))

                # Capture per-cell colwidth hints ("55,36,449") from Tiptap drag resizing
                raw_cw = cell["attrs"].get("colwidth") or ""
                if raw_cw:
                    parts = [p.strip() for p in str(raw_cw).split(",") if p.strip()]
                    while len(self._cell_colwidths_px) < max_cols:
                        self._cell_colwidths_px.append(None)
                    for idx_p, part in enumerate(parts):
                        if c_ptr + idx_p < max_cols and self._cell_colwidths_px[c_ptr + idx_p] is None:
                            try:
                                val_px = float(part)
                                if val_px > 0:
                                    self._cell_colwidths_px[c_ptr + idx_p] = val_px
                            except ValueError:
                                pass

                html_txt = "<br/>".join(cell["blocks"]) if cell["blocks"] else ""
                default_align = TA_CENTER if cell["is_header"] or is_box_grid else TA_LEFT
                align = _parse_align(cell["attrs"], default_align=default_align)
                cell_cls = cell["attrs"].get("class", "") or ""
                is_center_cell = (
                    cell["is_header"]
                    or "qp-or-cell" in cell_cls
                    or "qp-center" in cell_cls
                    or "text-center" in cell_cls
                    or is_box_grid
                )
                if is_center_cell and align == TA_LEFT:
                    align = TA_CENTER

                p_style = self._make_style(
                    tag="p",
                    align=align,
                    size=_extract_font_size(cell["attrs"]) or (self.base_size - 0.5),
                    bold=cell["is_header"],
                )
                grid[r_idx][c_ptr] = Paragraph(html_txt, p_style) if html_txt else ""

                if cell["is_header"] and not is_borderless and not is_box_grid:
                    cell_styles.append(
                        ("BACKGROUND", (c_ptr, r_idx), (c_ptr + cs - 1, r_idx + rs - 1), colors.HexColor("#f8fafc"))
                    )
                if "qp-or-cell" in cell_cls or "qp-module-cell" in cell_cls:
                    cell_styles.append(
                        ("BACKGROUND", (c_ptr, r_idx), (c_ptr + cs - 1, r_idx + rs - 1), colors.HexColor("#f1f5f9"))
                    )
                c_ptr += cs

        # Column widths: prefer dragged Tiptap <colgroup>/<colwidth> pixel widths when present
        custom_px: List[Optional[float]] = []
        for idx in range(max_cols):
            cg_val = self._colgroup_widths_px[idx] if idx < len(self._colgroup_widths_px) else None
            cell_val = self._cell_colwidths_px[idx] if idx < len(self._cell_colwidths_px) else None
            custom_px.append(cg_val or cell_val)
        col_widths = self._compute_col_widths(max_cols, table_cls, is_box_grid, custom_px)

        t = Table(grid, colWidths=col_widths, repeatRows=1 if not is_box_grid and not is_borderless and num_rows > 1 else 0)
        ts_cmds: List[Any] = [
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE" if is_box_grid else "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 3 if is_box_grid else 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3 if is_box_grid else 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 3 if is_box_grid else 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 3 if is_box_grid else 5),
        ]

        if is_box_grid or (self.table_borders and not is_borderless):
            ts_cmds.append(("GRID", (0, 0), (-1, -1), 0.7, colors.HexColor("#1e293b")))
        elif is_borderless:
            ts_cmds.extend([
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ])

        for sc in spans:
            ts_cmds.append(("SPAN", (sc[0], sc[1]), (sc[2], sc[3])))
        ts_cmds.extend(cell_styles)

        t.setStyle(TableStyle(ts_cmds))
        self.flowables.append(t)
        self.flowables.append(Spacer(1, 6))
        self._rows = []

    def _compute_col_widths(
        self,
        max_cols: int,
        table_cls: str,
        is_box_grid: bool,
        custom_px: Optional[List[Optional[float]]] = None,
    ) -> List[float]:
        w = self.avail_width
        if custom_px and len(custom_px) == max_cols and all(v and v > 0 for v in custom_px):
            if is_box_grid:
                pts = [max(14.0, float(v) * 0.72) for v in custom_px]
                total_pts = sum(pts)
                if total_pts > w and total_pts > 0:
                    scale = w / total_pts
                    return [p * scale for p in pts]
                return pts
            total_px = sum(float(v) for v in custom_px)
            if total_px > 0:
                return [max(18.0, (float(v) / total_px) * w) for v in custom_px]

        if is_box_grid:
            # First col label (USN / Register No) + equal character boxes
            if "qp-usn-has-label" in table_cls and max_cols > 2:
                label_w = 55
                box_w = min(22.0, (w - label_w) / (max_cols - 1))
                return [label_w] + [box_w] * (max_cols - 1)
            box_w = min(22.0, w / max_cols)
            return [box_w] * max_cols

        if "qp-vtu-table" in table_cls and max_cols == 5:
            # Q.No | sub | Question | Bloom | Marks
            return [w * 0.08, w * 0.05, w * 0.65, w * 0.13, w * 0.09]
        if "qp-vtu-mlc-table" in table_cls and max_cols == 6:
            # Q.No | sub | Question | M | L | C
            return [w * 0.08, w * 0.05, w * 0.66, w * 0.07, w * 0.07, w * 0.07]
        if "qp-coep-table" in table_cls and max_cols == 6:
            # Q.No | sub | Question | Marks | CO | PO
            return [w * 0.07, w * 0.05, w * 0.67, w * 0.07, w * 0.07, w * 0.07]
        if "qp-anna-parta" in table_cls and max_cols == 5:
            # Q.No | Question | Marks | CO | K-Level
            return [w * 0.07, w * 0.64, w * 0.08, w * 0.09, w * 0.12]
        if "qp-anna-partb" in table_cls and max_cols == 7:
            # Q.No | a/b | (i)/(ii) | Question | Marks | CO | K-Level
            return [w * 0.07, w * 0.05, w * 0.06, w * 0.54, w * 0.08, w * 0.08, w * 0.12]
        if "qp-meta-grid" in table_cls and max_cols == 3:
            return [w * 0.30, w * 0.40, w * 0.30]
        if max_cols == 2:
            return [w * 0.5, w * 0.5]
        if max_cols == 3:
            return [w * 0.09, w * 0.77, w * 0.14]
        return [w / max_cols] * max_cols

    def handle_starttag(self, tag: str, attrs_list):
        tag = tag.lower()
        attrs = {k.lower(): (v or "") for k, v in attrs_list}

        # Page break custom node or class
        if tag == "div" and (attrs.get("data-page-break") == "true" or "qp-page-break" in attrs.get("class", "")):
            self._flush_inline_block()
            if not self._in_table:
                self.flowables.append(PageBreak())
            return

        if tag == "hr":
            self._flush_inline_block()
            self.flowables.append(HRFlowable(width="100%", thickness=0.7, color=colors.HexColor("#94a3b8"), spaceBefore=4, spaceAfter=4))
            return

        if tag == "table":
            self._flush_inline_block()
            self._flush_list()
            self._in_table = True
            self._table_attrs = attrs
            self._colgroup_widths_px = []
            self._cell_colwidths_px = []
            self._rows = []
            return

        if tag == "col" and self._in_table:
            style = attrs.get("style", "") or ""
            m_w = re.search(r"(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)\s*px", style, re.I)
            if not m_w:
                raw_w = attrs.get("width", "")
                m_w = re.match(r"^\s*(\d+(?:\.\d+)?)", raw_w) if raw_w else None
            self._colgroup_widths_px.append(float(m_w.group(1)) if m_w else None)
            return

        if tag == "tr" and self._in_table:
            self._cur_row = []
            return

        if tag in ("td", "th") and self._in_table:
            self._in_cell = True
            self._cell_is_header = (tag == "th")
            self._cell_attrs = attrs
            self._cell_blocks = []
            self._inline_buf = []
            return

        if tag in ("ul", "ol") and not self._in_table:
            self._flush_inline_block()
            self._list_type = tag
            self._list_items = []
            return

        if tag == "li" and not self._in_table:
            self._in_li = True
            self._inline_buf = []
            return

        if tag in ("p", "h1", "h2", "h3", "h4"):
            self._block_tag = tag if tag in ("p", "h1", "h2", "h3") else "h3"
            self._block_attrs = attrs
            self._inline_buf = []
            return

        if tag == "br":
            self._inline_buf.append("<br/>")
            return

        # Inline styles supported safely by ReportLab XML parser
        if tag in ("strong", "b"):
            self._inline_buf.append("<b>")
            self._tag_stack.append("b")
        elif tag in ("em", "i"):
            self._inline_buf.append("<i>")
            self._tag_stack.append("i")
        elif tag == "u":
            self._inline_buf.append("<u>")
            self._tag_stack.append("u")
        elif tag == "span":
            fs = _extract_font_size(attrs)
            if fs:
                self._inline_buf.append(f'<font size="{fs:.1f}">')
                self._span_stack.append((True, fs))
            else:
                self._span_stack.append((False, None))

    def handle_endtag(self, tag: str):
        tag = tag.lower()
        if tag in ("strong", "b") and self._tag_stack and self._tag_stack[-1] == "b":
            self._inline_buf.append("</b>")
            self._tag_stack.pop()
        elif tag in ("em", "i") and self._tag_stack and self._tag_stack[-1] == "i":
            self._inline_buf.append("</i>")
            self._tag_stack.pop()
        elif tag == "u" and self._tag_stack and self._tag_stack[-1] == "u":
            self._inline_buf.append("</u>")
            self._tag_stack.pop()
        elif tag == "span" and self._span_stack:
            had_font, _ = self._span_stack.pop()
            if had_font:
                self._inline_buf.append("</font>")
        elif tag in ("p", "h1", "h2", "h3", "h4"):
            self._flush_inline_block()
            self._block_tag = None
        elif tag == "li" and not self._in_table:
            self._flush_inline_block()
            self._in_li = False
        elif tag in ("ul", "ol") and not self._in_table:
            self._flush_list()
        elif tag in ("td", "th") and self._in_table:
            self._flush_inline_block()
            colspan = int(self._cell_attrs.get("colspan") or 1)
            rowspan = int(self._cell_attrs.get("rowspan") or 1)
            self._cur_row.append({
                "blocks": self._cell_blocks,
                "attrs": self._cell_attrs,
                "is_header": self._cell_is_header,
                "colspan": colspan,
                "rowspan": rowspan,
            })
            self._in_cell = False
            self._cell_blocks = []
        elif tag == "tr" and self._in_table:
            if self._cur_row:
                self._rows.append(self._cur_row)
            self._cur_row = []
        elif tag == "table" and self._in_table:
            self._in_table = False
            self._flush_table()

    def handle_data(self, data: str):
        if data:
            self._inline_buf.append(escape(unescape(data)))

    def handle_entityref(self, name: str):
        self._inline_buf.append(escape(unescape(f"&{name};")))

    def handle_charref(self, name: str):
        self._inline_buf.append(escape(unescape(f"&#{name};")))


class PaperPdfService:
    @staticmethod
    def generate_a4_pdf(doc_data: Dict[str, Any]) -> bytes:
        """Generates a formatted A4 PDF matching editor preview, borders, page breaks, and headers/footers."""
        metadata = doc_data.get("metadata") or {}
        formatting = doc_data.get("formatting") or {}

        margin_mm = int(formatting.get("margin_mm", 14))
        margin_pt = margin_mm * mm
        font_family = formatting.get("font_family", "serif")
        base_font = "Times-Roman" if font_family == "serif" else "Helvetica"
        base_size = float(formatting.get("base_font_size", 11))
        table_borders = bool(formatting.get("table_borders", True))

        buffer = io.BytesIO()
        page_w, _ = A4
        avail_width = page_w - 2 * margin_pt

        top_pad = margin_pt + (4 * mm if metadata.get("header_text") else 0)
        bottom_pad = margin_pt + (5 * mm if (metadata.get("show_page_numbers", True) or metadata.get("footer_left") or metadata.get("footer_right")) else 0)

        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=margin_pt,
            rightMargin=margin_pt,
            topMargin=top_pad,
            bottomMargin=bottom_pad,
            title=doc_data.get("title", "Question Paper"),
        )

        parser = _HTMLToReportLabParser(
            base_font=base_font,
            base_size=base_size,
            avail_width=avail_width,
            table_borders=table_borders,
        )
        content_html = doc_data.get("content_html") or "<p></p>"
        parser.feed(content_html)
        parser.close()
        parser._flush_inline_block()
        parser._flush_list()
        if parser._in_table:
            parser._in_table = False
            parser._flush_table()

        flowables = parser.flowables or [Spacer(1, 12)]

        paper_cfg = {
            "margin_mm": margin_mm,
            "font_family": font_family,
            "page_border": bool(formatting.get("page_border", True)),
            "border_style": formatting.get("border_style", "single"),
            "header_text": metadata.get("header_text", ""),
            "footer_left": metadata.get("footer_left", ""),
            "footer_right": metadata.get("footer_right", ""),
            "show_page_numbers": bool(metadata.get("show_page_numbers", True)),
        }

        doc.build(
            flowables,
            canvasmaker=lambda *args, **kwargs: _NumberedCanvas(*args, paper_cfg=paper_cfg, **kwargs),
        )
        buffer.seek(0)
        return buffer.getvalue()


paper_pdf_service = PaperPdfService()
