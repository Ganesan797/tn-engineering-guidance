#!/usr/bin/env python3
"""
Second-hop official PDF discovery & downloader for M11-T04B Wave 1 colleges.
Follows only official college NIRF / fee subpages discovered in wave1_discovery.json.
Never accesses competitor/aggregator sites and never bypasses TLS/HTTP blocks.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import ssl
import urllib.parse
import urllib.request

OUT_DIR = pathlib.Path(
    r"C:\Users\Ganesan S\.gemini\antigravity\brain\0e24cc46-ffdd-4e8e-8959-0f7952d4db5c\scratch\t04b-pdfs"
)
UA = "Mozilla/5.0 (compatible; TNEngineeringGuidance-Research/1.0)"
PDF_HREF_RE = re.compile(r'href=["\']([^"\']+\.pdf(?:\?[^"\']*)?)["\']', re.I)

SUBPAGES = [
    ("1_4_AU", "https://www.annauniv.edu/nirf.php"),
    ("1211_REC", "https://www.rajalakshmi.org/nirf"),
    ("1399_CITCHN", "https://www.citchennai.edu.in/nirf"),
    ("1450_LICET", "https://licet.ac.in/nirf/"),
    ("2005_GCT", "https://gct.ac.in/nirf"),
    ("2007_CITCBE", "https://cit.edu.in/others/nirf"),
    ("2712_KCT", "https://kct.ac.in/nirf-nba/"),
    ("2764_KPRIET", "https://www.kpriet.ac.in/accreditation/nirf"),
    ("2739_SECE", "https://sece.ac.in/nirf/"),
    ("1432_RIT", "https://ritchennai.org/nirf/"),
    ("5_CEG_FEES", "https://www.annauniv.edu/fees.php"),
]

DIRECT_PDFS = [
    ("2007_CITCBE_fees_2627.pdf", "https://cit.edu.in/uploads/file_manger/1796267806_26-27_Even_Sem_Fees_Circular.pdf"),
]


def safe_url(u: str) -> str:
    p = urllib.parse.urlsplit(u)
    path = urllib.parse.quote(urllib.parse.unquote(p.path), safe="/:@-._~!$&'()*+,;=")
    return urllib.parse.urlunsplit((p.scheme, p.netloc, path, p.query, ""))


def fetch(url: str, timeout: int = 20) -> bytes:
    req = urllib.request.Request(safe_url(url), headers={"User-Agent": UA})
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read()


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    log: list[dict] = []

    for fname, url in DIRECT_PDFS:
        try:
            data = fetch(url, timeout=25)
            is_pdf = data.startswith(b"%PDF")
            if is_pdf:
                dest = OUT_DIR / fname
                dest.write_bytes(data)
                sha = hashlib.sha256(data).hexdigest()
                log.append({"file": fname, "url": url, "status": "OK", "bytes": len(data), "sha256": sha})
                print(f"DIRECT_OK {fname} ({len(data)} B) {sha[:12]}")
            else:
                log.append({"file": fname, "url": url, "status": "NOT_PDF", "bytes": len(data)})
                print(f"DIRECT_NOT_PDF {fname} ({len(data)} B)")
        except Exception as exc:
            log.append({"file": fname, "url": url, "status": f"ERR: {type(exc).__name__}: {exc}"})
            print(f"DIRECT_ERR {fname}: {type(exc).__name__}: {exc}")

    for tag, page_url in SUBPAGES:
        print(f"\n=== {tag}: {page_url} ===")
        try:
            html = fetch(page_url, timeout=20).decode("utf-8", errors="ignore")
        except Exception as exc:
            log.append({"tag": tag, "pageUrl": page_url, "status": f"PAGE_ERR: {type(exc).__name__}: {exc}"})
            print(f"  PAGE_ERR: {type(exc).__name__}: {exc}")
            continue

        raw_pdfs = []
        seen = set()
        for m in PDF_HREF_RE.finditer(html):
            abs_u = urllib.parse.urljoin(page_url, m.group(1).strip())
            if abs_u not in seen:
                seen.add(abs_u)
                raw_pdfs.append(abs_u)

        # Prefer Engineering / 2026 / 2025 / 2024 / fee / mandatory / placement PDFs
        def score(u: str) -> int:
            ul = u.lower()
            s = 0
            if "eng" in ul:
                s += 5
            if "2026" in ul:
                s += 4
            elif "2025" in ul:
                s += 3
            elif "2024" in ul:
                s += 2
            if "nirf" in ul:
                s += 3
            if "fee" in ul or "hostel" in ul or "placement" in ul or "nba" in ul or "mandatory" in ul:
                s += 2
            if "overall" in ul or "manage" in ul or "mba" in ul or "arch" in ul or "pharm" in ul or "innovation" in ul:
                s -= 4
            return s

        ranked = sorted(raw_pdfs, key=score, reverse=True)
        print(f"  found {len(ranked)} PDF links; top 6:")
        for u in ranked[:6]:
            print(f"    [{score(u)}] {u}")

        saved = 0
        for idx, pdf_u in enumerate(ranked[:8]):
            if saved >= 3:
                break
            if score(pdf_u) < 0:
                continue
            fname = f"hop2_{tag}_{saved}.pdf"
            try:
                data = fetch(pdf_u, timeout=25)
                if not data.startswith(b"%PDF"):
                    print(f"    SKIP_NOT_PDF {pdf_u} ({len(data)} B)")
                    continue
                if len(data) > 15_000_000:
                    print(f"    SKIP_LARGE {pdf_u} ({len(data)} B)")
                    continue
                dest = OUT_DIR / fname
                dest.write_bytes(data)
                sha = hashlib.sha256(data).hexdigest()
                log.append({
                    "tag": tag,
                    "pageUrl": page_url,
                    "pdfUrl": pdf_u,
                    "file": fname,
                    "status": "OK",
                    "bytes": len(data),
                    "sha256": sha,
                })
                print(f"    SAVED {fname} ({len(data)} B) {sha[:12]} <- {pdf_u}")
                saved += 1
            except Exception as exc:
                print(f"    DL_ERR {pdf_u}: {type(exc).__name__}: {exc}")
                log.append({"tag": tag, "pdfUrl": pdf_u, "status": f"DL_ERR: {type(exc).__name__}: {exc}"})

    (OUT_DIR / "hop2_downloaded.json").write_text(json.dumps(log, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
