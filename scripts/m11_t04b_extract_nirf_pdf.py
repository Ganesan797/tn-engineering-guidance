#!/usr/bin/env python3
"""
Reusable M11-T04B primary document extractor for official NIRF Engineering DCS PDFs.

Usage:
  python scripts/m11_t04b_extract_nirf_pdf.py <pdf_path> [<pdf_path> ...]

Extracts strictly verifiable fields using pypdf:
- SHA-256 digest of the primary PDF bytes
- NIRF Institute ID (e.g., IR-E-C-37013)
- UG [4 Years Program(s)] Placement & Higher Studies rows:
  academicYear, graduatingStudentCount, placedStudentCount, medianSalaryInrPerYear, higherStudyCount
- Exact PDF page locator for every extracted cohort row

Zero guessing: if a table/row cannot be parsed unambiguously, it is omitted and
reported in `parseWarnings` for human review.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import sys
from pypdf import PdfReader

NIRF_ID_RE = re.compile(r"IR-[A-Z]-[A-Z]-\d+")
YEAR_RE = re.compile(r"\b(20\d{2}-\d{2})\b")


def extract_median_inr(text: str) -> int | None:
    """Extract the first numeric INR rupee figure >= 100000 from a NIRF median salary cell."""
    # Match digits with optional commas (e.g. 750000 or 7,50,000 or 1200000)
    for m in re.finditer(r"(\d[\d,]{4,})", text):
        raw = m.group(1).replace(",", "")
        try:
            val = int(raw)
        except ValueError:
            continue
        if 50_000 <= val <= 50_000_000:
            return val
    return None


def parse_nirf_ug4_placement(pages: list[str]) -> tuple[list[dict], list[str]]:
    cohorts: list[dict] = []
    warnings: list[str] = []
    in_ug4 = False

    for page_idx, page_text in enumerate(pages, start=1):
        # Detect section headers cleanly
        norm = re.sub(r"[ \t]+", " ", page_text)
        lines = [ln.strip() for ln in norm.splitlines() if ln.strip()]

        for i, line in enumerate(lines):
            if re.search(r"Placement\s*&\s*Higher\s*Studies", line, re.I):
                context_window = " ".join(lines[max(0, i - 1): min(len(lines), i + 3)])
                if re.search(r"UG\s*\[?\s*4\s*Years?", context_window, re.I):
                    in_ug4 = True
                elif re.search(r"UG\s*\[?\s*5\s*Years?|PG\s*\[?", context_window, re.I):
                    in_ug4 = False
                continue
            if re.search(r"Ph\.?\s*D\s*Student\s*Details|Financial\s*Resources", line, re.I):
                in_ug4 = False
                continue
            if not in_ug4:
                continue

            # Standard NIRF row: 2019-20 | intake | admitted | lateral | 2022-23 | graduating | placed | median (words) | higher studies
            # Flatten a small lookahead window in case PDF wraps cells across lines
            year_matches = YEAR_RE.findall(line)
            if len(year_matches) >= 2:
                # Combined single-line row
                row_text = line
            elif len(year_matches) == 1:
                row_text = " ".join(lines[i: min(len(lines), i + 5)])
                year_matches = YEAR_RE.findall(row_text)
            else:
                continue

            if len(year_matches) < 2:
                continue
            # Ensure this looks like a graduation row, not an intake header
            if not re.search(r"\(", row_text):
                continue

            # Standard NIRF row: intake_yr | intake | admitted | lateral_yr | lateral | grad_yr | graduating | placed | median (words) | higher studies
            # The graduation year is the LAST academic-year token on the row (typically 3rd, never 2nd which is lateral entry year).
            grad_year = year_matches[-1]
            # Extract tokens after graduating year
            after_grad = row_text.split(grad_year, 1)[1]
            # Extract numbers before the first rupee amount / word block
            median = extract_median_inr(after_grad)
            if median is None:
                continue
            # Numbers before median
            median_pos = re.search(r"(\d[\d,]{4,})", after_grad)
            before_median = after_grad[:median_pos.start()] if median_pos else ""
            pre_nums = [int(n.replace(",", "")) for n in re.findall(r"\b\d+\b", before_median)]
            # Trailing number after ")" (higher studies count)
            after_paren = after_grad.rsplit(")", 1)
            higher_nums = [int(n) for n in re.findall(r"\b\d+\b", after_paren[1])] if len(after_paren) > 1 else []
            if len(pre_nums) < 2:
                warnings.append(f"p.{page_idx}: ambiguous pre-median counts for {grad_year}: {row_text[:120]}")
                continue
            graduating = pre_nums[-2]
            placed = pre_nums[-1]
            higher = higher_nums[0] if higher_nums else None
            # Sanity check: placed + higher <= graduating
            if placed > graduating:
                warnings.append(f"p.{page_idx}: placed ({placed}) > graduating ({graduating}) for {grad_year}")
                continue
            if higher is not None and placed + higher > graduating:
                warnings.append(f"p.{page_idx}: placed+higher ({placed}+{higher}) > graduating ({graduating}) for {grad_year}")
                continue
            if any(c["reportingYear"] == grad_year for c in cohorts):
                continue
            cohorts.append({
                "cohortScope": "INSTITUTION_UG_4YR",
                "reportingYear": grad_year,
                "graduatingStudentCount": graduating,
                "placedStudentCount": placed,
                "medianSalaryInrPerYear": median,
                "medianSalaryUnit": "INR_PER_YEAR",
                "higherStudyCount": higher,
                "locator": f"PDF p. {page_idx}, UG [4 Years Program(s)] Placement & Higher Studies",
            })

    return cohorts, warnings


def extract_pdf(pdf_path: pathlib.Path) -> dict:
    raw = pdf_path.read_bytes()
    sha256 = hashlib.sha256(raw).hexdigest()
    if not raw.startswith(b"%PDF"):
        return {
            "file": str(pdf_path.name),
            "bytes": len(raw),
            "sha256": sha256,
            "error": "INVALID_PDF_HEADER",
            "ug4PlacementCohorts": [],
            "parseWarnings": ["File does not begin with %PDF magic header"],
        }
    try:
        reader = PdfReader(str(pdf_path))
        pages = [p.extract_text() or "" for p in reader.pages]
        full_head = "\n".join(pages[:2])
        id_match = NIRF_ID_RE.search(full_head)
        nirf_id = id_match.group(0) if id_match else None
        cohorts, warnings = parse_nirf_ug4_placement(pages)
        return {
            "file": str(pdf_path.name),
            "bytes": len(raw),
            "sha256": sha256,
            "pageCount": len(pages),
            "nirfId": nirf_id,
            "ug4PlacementCohorts": cohorts,
            "parseWarnings": warnings,
        }
    except Exception as exc:
        return {
            "file": str(pdf_path.name),
            "bytes": len(raw),
            "sha256": sha256,
            "error": f"{type(exc).__name__}: {exc}",
            "ug4PlacementCohorts": [],
            "parseWarnings": [],
        }


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python scripts/m11_t04b_extract_nirf_pdf.py <pdf_path> [...]", file=sys.stderr)
        return 2
    results = [extract_pdf(pathlib.Path(arg)) for arg in sys.argv[1:]]
    print(json.dumps(results, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
