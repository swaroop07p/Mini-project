"""
backend/services/report_service.py - CSV and PDF Report Generation.
Conforming to prompt.md Section 18 (Reports and Exports).
"""
import io
import csv
from datetime import datetime, timezone
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

class ReportService:
    @staticmethod
    def generate_csv_report(records: List[Dict[str, Any]]) -> bytes:
        """
        Exports analysis results to structured CSV.
        """
        output = io.StringIO()
        writer = csv.writer(output)

        headers = [
            "Index", "Question Text", "Predicted Bloom Level", "Bloom Category",
            "Confidence", "Status", "Branch", "Subject", "Topic", "Marks"
        ]
        writer.writerow(headers)

        for idx, r in enumerate(records, 1):
            pred = r.get("prediction", r)
            eng = pred.get("engineering_analysis", {})
            writer.writerow([
                idx,
                r.get("question_text", pred.get("question_text", "")),
                pred.get("predicted_bloom_level", ""),
                pred.get("predicted_bloom_name", ""),
                f"{pred.get('confidence', 0.0):.2%}",
                pred.get("status", ""),
                eng.get("branch", "") if eng else "",
                eng.get("subject", "") if eng else "",
                eng.get("topic", "") if eng else "",
                r.get("marks", pred.get("marks", ""))
            ])

        return output.getvalue().encode("utf-8")

    @staticmethod
    def generate_pdf_report(summary_data: Dict[str, Any], title: str = "Assessment Analytics Report") -> bytes:
        """
        Generates a professionally styled PDF report using ReportLab.
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Heading1"],
            fontSize=18,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=10
        )
        subtitle_style = ParagraphStyle(
            "ReportSubtitle",
            parent=styles["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#64748b"),
            spaceAfter=15
        )
        h2_style = ParagraphStyle(
            "Heading2Style",
            parent=styles["Heading2"],
            fontSize=12,
            textColor=colors.HexColor("#0f172a"),
            spaceBefore=12,
            spaceAfter=8
        )
        body_style = ParagraphStyle(
            "Body",
            parent=styles["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#334155")
        )
        table_cell_style = ParagraphStyle(
            "TableCell",
            parent=styles["Normal"],
            fontSize=8,
            textColor=colors.HexColor("#1e293b")
        )

        elements = []

        # Title & Metadata
        elements.append(Paragraph(f"Question Intelligence System — {title}", title_style))
        now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        elements.append(Paragraph(f"Generated: {now_str} | Model Version: 2.0.0 (Multi-Domain & Engineering)", subtitle_style))
        elements.append(Spacer(1, 10))

        # 1. Summary Statistics Table
        elements.append(Paragraph("1. Executive Summary & Bloom Distribution", h2_style))

        bloom_dist = summary_data.get("bloom_distribution", {})
        total_q = summary_data.get("valid_questions", len(summary_data.get("results", [])))
        
        sum_rows = [["Bloom Category", "Level", "Question Count", "Percentage"]]
        levels = [("Remember", 1), ("Understand", 2), ("Apply", 3), ("Analyze", 4), ("Evaluate", 5), ("Create", 6)]
        for name, lvl in levels:
            c = bloom_dist.get(name, 0)
            pct = (c / total_q * 100.0) if total_q > 0 else 0.0
            sum_rows.append([name, str(lvl), str(c), f"{pct:.1f}%"])

        t_summary = Table(sum_rows, colWidths=[140, 60, 120, 100])
        t_summary.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor("#0f172a")),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ]))
        elements.append(t_summary)
        elements.append(Spacer(1, 15))

        # 2. Detailed Question Results Table
        elements.append(Paragraph("2. Question-Level Analysis Breakdown", h2_style))
        q_rows = [["#", "Question", "Bloom Level", "Conf", "Branch", "Subject"]]

        results_list = summary_data.get("results", [])
        for idx, item in enumerate(results_list[:50], 1): # Top 50 questions
            pred = item.get("prediction", item) if isinstance(item, dict) else getattr(item, "prediction", item)
            if hasattr(pred, "dict"):
                pred = pred.dict()
            eng = pred.get("engineering_analysis") or {}

            q_text = item.get("question_text", "") if isinstance(item, dict) else getattr(item, "question_text", "")
            if len(q_text) > 80:
                q_text = q_text[:77] + "..."

            b_name = pred.get("predicted_bloom_name", "Unknown")
            conf = pred.get("confidence", 0.0)
            branch = eng.get("branch", "CSE")
            subj = eng.get("subject", "General")
            if len(subj) > 20:
                subj = subj[:18] + ".."

            q_rows.append([
                str(idx),
                Paragraph(q_text, table_cell_style),
                b_name,
                f"{conf:.1%}",
                branch,
                subj
            ])

        if len(q_rows) > 1:
            t_questions = Table(q_rows, colWidths=[20, 240, 70, 50, 50, 110])
            t_questions.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#e2e8f0")),
                ('ALIGN', (0, 0), (0, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ]))
            elements.append(t_questions)

        # Methodology Note & Disclaimer
        elements.append(Spacer(1, 20))
        disclaimer_text = (
            "<b>Methodology Note:</b> Bloom's Taxonomy predictions estimate suggested cognitive demand "
            "based on calibrated machine learning models. These estimates assist educators and should not "
            "replace professional pedagogical judgment or act as definitive measures of student difficulty."
        )
        elements.append(Paragraph(disclaimer_text, subtitle_style))

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()

report_service = ReportService()
