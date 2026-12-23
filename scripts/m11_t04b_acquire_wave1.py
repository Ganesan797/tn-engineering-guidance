#!/usr/bin/env python3
"""
Reusable M11-T04B official primary document discovery & downloader.
Probes official college domains ONLY (never competitor/review/forum sites).
Never bypasses HTTP 403/anti-bot blocks; records every HTTP status honestly.

Usage:
  python scripts/m11_t04b_acquire_wave1.py <output_dir>
"""
from __future__ import annotations

import json
import pathlib
import re
import ssl
import sys
import urllib.parse
import urllib.request

WAVE_1_SITES = [
    ("1", "CEG", "https://ceg.annauniv.edu/", ["/nirf", "/"]),
    ("2", "ACT", "https://www.annauniv.edu/act/", ["/"]),
    ("3", "SAP", "https://www.annauniv.edu/", ["/nirf/"]),
    ("4", "MIT", "https://mitindia.edu/", ["/en/nirf", "/en/"]),
    ("5", "FEAT", "https://annamalaiuniversity.ac.in/", ["/nirf.php", "/"]),
    ("1013", "AUCEV", "http://www.aucev.edu.in/", ["/nirf.php", "/index.html"]),
    ("1026", "AUCEK", "https://www.aucek.in/", ["/nirf", "/"]),
    ("1211", "REC", "https://www.rajalakshmi.org/", ["/nirf.php", "/"]),
    ("1399", "CITCHN", "https://www.citchennai.edu.in/", ["/nirf/", "/"]),
    ("1432", "RIT", "https://www.ritchennai.org/", ["/nirf.php", "/"]),
    ("1450", "LICET", "https://licet.ac.in/", ["/nirf/", "/"]),
    ("2005", "GCT", "https://gct.ac.in/", ["/nirf", "/"]),
    ("2006", "PSGTECH", "https://www.psgtech.edu/", ["/nirf.php", "/"]),
    ("2007", "CITCBE", "https://www.cit.edu.in/", ["/nirf", "/"]),
    ("2377", "PSGITECH", "https://www.psgitech.ac.in/", ["/nirf", "/"]),
    ("2603", "GCEBARGUR", "https://gcebargur.ac.in/", ["/nirf", "/"]),
    ("2615", "GCESALEM", "https://gcesalem.edu.in/", ["/nirf", "/"]),
    ("2709", "GCEE", "https://www.gcee.ac.in/", ["/nirf.php", "/"]),
    ("2712", "KCT", "https://www.kct.ac.in/", ["/nirf/", "/"]),
    ("2739", "SECE", "https://sece.ac.in/", ["/nirf/", "/"]),
    ("2764", "KPRIET", "https://www.kpriet.ac.in/", ["/nirf", "/"]),
    ("4023", "UCEN", "https://www.ucen.ac.in/", ["/nirf", "/"]),
    ("4974", "GCETLY", "https://www.gcetly.ac.in/", ["/nirf", "/"]),
    ("5008", "TCE", "https://www.tce.edu/", ["/nirf", "/"]),
    ("5012", "CECRI", "https://www.cecri.res.in/", ["/"]),
]

PDF_RE = re.compile(r"""href=["']([^"']*\.pdf(?:\?[^"']*)?)["']""", re.I)
LINK_RE = re.compile(r"""href=["']([^"']*(?:nirf|fee|hostel|placement|naac|nba)[^"']*)["']""", re.I)
RELEVANCE_RE = re.compile(r"nirf|ir-e|eng|2024|2025|2026|fee|hostel|placement|annual|report|naac|nba", re.I)


def fetch_url(url: str, ctx: ssl.SSLContext, timeout: int = 8, max_bytes: int = 350_000) -> tuple[int, str, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; TN-Guidance-Audit/1.0)"})
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        ctype = resp.headers.get("Content-Type", "")
        data = resp.read(max_bytes)
        return resp.status, ctype, data.decode("utf-8", "ignore")


def main() -> int:
    out_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(".")
    out_dir.mkdir(parents=True, exist_ok=True)
    ctx = ssl.create_default_context()
    report = []

    for code, label, base, paths in WAVE_1_SITES:
        entry = {
            "code": code,
            "label": label,
            "base": base,
            "attempts": [],
            "nirfPdfLinks": [],
            "otherRelevantPdfs": [],
            "nirfPageLinks": [],
        }
        seen_pdfs = set()
        for rel in paths:
            url = urllib.parse.urljoin(base, rel)
            try:
                status, ctype, body = fetch_url(url, ctx)
                entry["attempts"].append({"url": url, "status": status, "contentType": ctype[:40]})
                for raw_href in PDF_RE.findall(body):
                    abs_url = urllib.parse.urljoin(url, raw_href)
                    if abs_url in seen_pdfs:
                        continue
                    seen_pdfs.add(abs_url)
                    if re.search(r"nirf|ir-e|ir-o", abs_url, re.I):
                        entry["nirfPdfLinks"].append(abs_url)
                    elif RELEVANCE_RE.search(abs_url):
                        entry["otherRelevantPdfs"].append(abs_url)
                for raw_href in LINK_RE.findall(body):
                    abs_url = urllib.parse.urljoin(url, raw_href)
                    if not abs_url.lower().endswith(".pdf") and "nirf" in abs_url.lower():
                        if abs_url not in entry["nirfPageLinks"] and len(entry["nirfPageLinks"]) < 5:
                            entry["nirfPageLinks"].append(abs_url)
            except Exception as exc:
                entry["attempts"].append({"url": url, "status": "ERR", "error": f"{type(exc).__name__}: {str(exc)[:80]}"})
        entry["nirfPdfLinks"] = entry["nirfPdfLinks"][:10]
        entry["otherRelevantPdfs"] = entry["otherRelevantPdfs"][:10]
        report.append(entry)
        print(f"{code:>4} {label:<10} nirf_pdfs={len(entry['nirfPdfLinks'])} other_pdfs={len(entry['otherRelevantPdfs'])} pages={len(entry['nirfPageLinks'])} last={entry['attempts'][-1].get('status')}", flush=True)

    (out_dir / "wave1_discovery.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
