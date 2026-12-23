#!/usr/bin/env python3
"""
Reusable M11-T04B official primary document hop-discovery & PDF downloader.
Reads wave1_discovery.json (from m11_t04b_acquire_wave1.py), follows 1 hop into
discovered NIRF pages on the SAME official college domain, downloads official
PDFs, and verifies PDF magic bytes (%PDF) + SHA-256 hash.

Usage:
  python scripts/m11_t04b_download_wave_pdfs.py <work_dir>
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import ssl
import sys
import urllib.parse
import urllib.request

PDF_RE = re.compile(r"""href=["']([^"']*\.pdf(?:\?[^"']*)?)["']""", re.I)
SKIP_RE = re.compile(r"over|inn|arch|mgmt|mba|sdg|agri|pharma|law|med|dental|research|state", re.I)


def http_get(url: str, ctx: ssl.SSLContext, timeout: int = 12, max_bytes: int = 6_000_000) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; TN-Guidance-Audit/1.0)"})
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read(max_bytes)


def main() -> int:
    work_dir = pathlib.Path(sys.argv[1])
    disc = json.loads((work_dir / "wave1_discovery.json").read_text(encoding="utf-8"))
    ctx = ssl.create_default_context()
    downloaded = []
    errors = []

    for entry in disc:
        same_host = urllib.parse.urlparse(entry["base"]).hostname or ""
        for purl in entry.get("nirfPageLinks", []):
            phost = urllib.parse.urlparse(purl).hostname or ""
            if same_host and phost and not (phost.endswith(same_host.replace("www.", "")) or same_host.endswith(phost.replace("www.", ""))):
                continue
            try:
                body = http_get(purl, ctx, timeout=10, max_bytes=400_000).decode("utf-8", "ignore")
                for h in PDF_RE.findall(body):
                    au = urllib.parse.urljoin(purl, h)
                    if re.search(r"nirf|ir-e|eng|2024|2025|2026", au, re.I) and au not in entry["nirfPdfLinks"]:
                        entry["nirfPdfLinks"].append(au)
            except Exception as exc:
                errors.append({"code": entry["code"], "stage": "hop", "url": purl, "err": f"{type(exc).__name__}: {str(exc)[:60]}"})

        # Sort PDFs preferring 2026 > 2025 > 2024 and Engineering/IR-E
        def rank_url(u: str) -> tuple:
            is_eng = 0 if re.search(r"eng|ir-e", u, re.I) else 1
            is_skip = 1 if SKIP_RE.search(u) else 0
            yr = 0 if "2026" in u else 1 if "2025" in u else 2 if "2024" in u else 3
            return (is_skip, is_eng, yr)

        sorted_pdfs = sorted(entry["nirfPdfLinks"], key=rank_url)
        picks = [u for u in sorted_pdfs if not SKIP_RE.search(u)][:2]
        if not picks and sorted_pdfs:
            picks = sorted_pdfs[:1]

        for idx, url in enumerate(picks):
            fname = f"{entry['code']}_{entry['label']}_{idx}.pdf"
            fpath = work_dir / fname
            try:
                data = http_get(url, ctx, timeout=15, max_bytes=6_000_000)
                if data[:4] == b"%PDF":
                    fpath.write_bytes(data)
                    sha = hashlib.sha256(data).hexdigest()
                    downloaded.append({
                        "code": entry["code"],
                        "label": entry["label"],
                        "file": fname,
                        "url": url,
                        "bytes": len(data),
                        "sha256": sha,
                    })
                    print(f"OK   {fname:<24} {len(data):>8}B  {url}", flush=True)
                else:
                    errors.append({"code": entry["code"], "stage": "not_pdf", "url": url, "bytes": len(data)})
                    print(f"SKIP {fname:<24} non-PDF ({len(data)}B) {url}", flush=True)
            except Exception as exc:
                errors.append({"code": entry["code"], "stage": "dl", "url": url, "err": f"{type(exc).__name__}: {str(exc)[:60]}"})
                print(f"ERR  {fname:<24} {type(exc).__name__}: {str(exc)[:50]}", flush=True)

    (work_dir / "downloaded_pdfs.json").write_text(json.dumps({"downloaded": downloaded, "errors": errors}, indent=2), encoding="utf-8")
    print(f"TOTAL_DOWNLOADED={len(downloaded)} TOTAL_ERRORS={len(errors)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
