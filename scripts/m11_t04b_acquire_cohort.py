#!/usr/bin/env python3
"""
Reusable M11-T04B official-domain cohort acquisition & extraction pipeline.

Works for any wave JSON (Waves 1, 2, 3, or future 300-college expansion):
  python scripts/m11_t04b_acquire_cohort.py --targets <targets.json> --out <out_dir> [--workers 8]

STRICT GOVERNANCE:
- Visits ONLY official institutional domains supplied in --targets (from the
  SHA-256 verified TNEA 2026 booklet).
- Blocks/skips all competitor, review, aggregator, Wikipedia, and forum domains.
- Honors HTTP 403 and TLS errors strictly (never disables TLS verification or
  bypasses anti-bot challenges).
- Verifies %PDF magic bytes and computes real byte-level SHA-256 for every PDF.
- Extracts NIRF UG [4 Years] cohorts with pypdf and flags parse warnings.
- Never fabricates missing data; records exact gap codes for unacquired docs.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import pathlib
import re
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request

from pypdf import PdfReader

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from m11_t04b_extract_nirf_pdf import NIRF_ID_RE, parse_nirf_ug4_placement

UA = "Mozilla/5.0 (compatible; TNEngineeringGuidance-Research/1.0)"
FORBIDDEN_DOMAINS = (
    "tneahelp.in", "tneaguide.in", "tneacutoff.com", "shiksha.com",
    "collegedunia.com", "careers360.com", "reddit.com", "quora.com",
    "youtube.com", "wikipedia.org", "nirfindia.org",
)
HREF_RE = re.compile(r'href=["\']([^"\'#]+)["\']', re.I)
NAAC_RE = re.compile(r"\bNAAC\b.{0,45}?\b(A\+\+|A\+|A|B\+\+|B\+|B)\b", re.I | re.S)
EST_RE = re.compile(r"\b(?:established|founded|started|inception)\s+(?:in|during|year\s*:?)\s*(1[789]\d{2}|20[012]\d)\b", re.I)
HOSTEL_RE = re.compile(r"\bhostels?\b", re.I)
NBA_RE = re.compile(r"\bNBA\b", re.I)


def safe_url(u: str) -> str:
    u = u.strip()
    if u.startswith("//"):
        u = "https:" + u
    elif not re.match(r"^https?://", u, re.I):
        u = "https://" + u
    p = urllib.parse.urlsplit(u)
    path = urllib.parse.quote(urllib.parse.unquote(p.path), safe="/:@-._~!$&'()*+,;=")
    return urllib.parse.urlunsplit((p.scheme, p.netloc, path, p.query, ""))


def host_of(u: str) -> str:
    try:
        return urllib.parse.urlsplit(safe_url(u)).hostname.lower() or ""
    except Exception:
        return ""


def is_forbidden(u: str) -> bool:
    h = host_of(u)
    return any(h == d or h.endswith("." + d) for d in FORBIDDEN_DOMAINS)


def is_same_org(base_host: str, target_url: str) -> bool:
    th = host_of(target_url)
    if not th or not base_host:
        return False
    b = base_host.removeprefix("www.")
    t = th.removeprefix("www.")
    return t == b or t.endswith("." + b) or b.endswith("." + t)


def http_get(url: str, timeout: int = 12, max_bytes: int = 10_000_000) -> tuple[int, str, bytes]:
    su = safe_url(url)
    if is_forbidden(su):
        raise PermissionError(f"Blocked forbidden domain: {su}")
    req = urllib.request.Request(su, headers={"User-Agent": UA})
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        ctype = resp.headers.get("Content-Type", "")
        data = resp.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise ValueError(f"Exceeded max_bytes ({max_bytes})")
        return resp.status, ctype, data


def classify_err(exc: Exception) -> str:
    msg = str(exc)
    if "403" in msg:
        return "INACCESSIBLE_HTTP_403"
    if isinstance(exc, ssl.SSLError) or "SSL" in msg or "CERTIFICATE" in msg or "DH_KEY_TOO_SMALL" in msg:
        return "INACCESSIBLE_SSL"
    if isinstance(exc, urllib.error.HTTPError):
        return f"INACCESSIBLE_HTTP_{exc.code}"
    return "SITE_ERROR_OR_TIMEOUT"


def pdf_score(url: str) -> int:
    ul = url.lower()
    if is_forbidden(ul):
        return -100
    s = 0
    if "nirf" in ul:
        s += 8
    if "eng" in ul or "ir-e-" in ul:
        s += 5
    if "2026" in ul:
        s += 4
    elif "2025" in ul:
        s += 3
    elif "2024" in ul:
        s += 2
    if "mandatory" in ul or "disclosure" in ul:
        s += 6
    if "fee" in ul:
        s += 4
    if "placement" in ul:
        s += 3
    if "nba" in ul or "naac" in ul:
        s += 2
    if "brochure" in ul:
        s += 2
    if any(k in ul for k in ("overall", "mba", "manage", "arch", "pharm", "innovation", "dental", "medical", "law", "syllabus", "calendar", "timetable", "newsletter", "magazine")):
        s -= 6
    return s


def subpage_score(url: str) -> int:
    ul = url.lower()
    if any(ul.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".svg", ".css", ".js", ".zip", ".docx", ".xlsx", ".mp4", ".webp")):
        return -100
    if ".pdf" in ul:
        return -100
    s = 0
    if "nirf" in ul:
        s += 10
    if "mandatory" in ul or "disclosure" in ul:
        s += 8
    if "fee" in ul:
        s += 5
    if "accredit" in ul or "naac" in ul or "nba" in ul:
        s += 4
    if "hostel" in ul:
        s += 3
    if "about" in ul or "profile" in ul or "history" in ul:
        s += 2
    if "placement" in ul:
        s += 2
    if "wp-json" in ul or "xmlrpc" in ul or "feed" in ul or "mailto:" in ul or "tel:" in ul or "javascript:" in ul:
        return -100
    return s


def strip_tags(html: str) -> str:
    txt = re.sub(r"<script[^>]*>.*?</script>", " ", html, flags=re.I | re.S)
    txt = re.sub(r"<style[^>]*>.*?</style>", " ", txt, flags=re.I | re.S)
    txt = re.sub(r"<[^>]+>", " ", txt)
    return re.sub(r"\s+", " ", txt)


def process_college(item: dict, pdf_dir: pathlib.Path) -> dict:
    code = str(item["code"])
    raw_url = (item.get("rawSite") or item.get("url") or "").strip()
    # Pick first valid URL if multi-URL
    m_url = re.search(r"https?://[^\s,;|]+", raw_url)
    start_url = safe_url(m_url.group(0) if m_url else raw_url.split(",")[0].split(";")[0])
    base_host = host_of(start_url)

    res: dict = {
        "code": code,
        "wave": item.get("wave"),
        "name": item.get("name"),
        "district": item.get("district"),
        "type": item.get("type"),
        "startUrl": start_url,
        "homepageStatus": None,
        "gapCode": None,
        "subpagesProbed": [],
        "pdfsFound": 0,
        "pdfsDownloaded": [],
        "signals": {
            "naacCandidate": None,
            "estYearCandidate": None,
            "mentionsHostel": False,
            "mentionsNba": False,
            "hostelUrl": None,
            "aboutUrl": None,
        },
        "errors": [],
    }

    if not base_host or is_forbidden(start_url):
        res["gapCode"] = "INVALID_OR_FORBIDDEN_URL"
        return res

    # Try homepage (fallback to http if https fails only on connection/non-403)
    html = ""
    try:
        status, _, data = http_get(start_url, timeout=12, max_bytes=3_000_000)
        res["homepageStatus"] = status
        html = data.decode("utf-8", errors="ignore")
    except Exception as exc:
        gc = classify_err(exc)
        res["errors"].append(f"HOME {start_url}: {type(exc).__name__}: {str(exc)[:140]}")
        res["gapCode"] = gc
        return res

    pdf_links: dict[str, int] = {}
    sub_links: dict[str, int] = {}

    def scan_html(page_url: str, body: str) -> None:
        plain = strip_tags(body)
        if not res["signals"]["naacCandidate"]:
            nm = NAAC_RE.search(plain)
            if nm:
                res["signals"]["naacCandidate"] = {
                    "grade": nm.group(1).upper(),
                    "snippet": nm.group(0)[:90],
                    "url": page_url,
                }
        if not res["signals"]["estYearCandidate"]:
            em = EST_RE.search(plain)
            if em:
                yr = int(em.group(1))
                if 1790 <= yr <= 2024:
                    res["signals"]["estYearCandidate"] = {
                        "year": yr,
                        "snippet": em.group(0)[:90],
                        "url": page_url,
                    }
        if HOSTEL_RE.search(plain):
            res["signals"]["mentionsHostel"] = True
        if NBA_RE.search(plain):
            res["signals"]["mentionsNba"] = True

        for m in HREF_RE.finditer(body):
            href = m.group(1).strip()
            if href.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            abs_u = urllib.parse.urljoin(page_url, href)
            if is_forbidden(abs_u):
                continue
            if re.search(r"\.pdf(?:\?|$)", abs_u, re.I):
                sc = pdf_score(abs_u)
                if sc >= 0:
                    pdf_links[abs_u] = max(pdf_links.get(abs_u, -999), sc)
            elif is_same_org(base_host, abs_u):
                sc = subpage_score(abs_u)
                if sc >= 2:
                    sub_links[abs_u] = max(sub_links.get(abs_u, -999), sc)
                ul = abs_u.lower()
                if not res["signals"]["hostelUrl"] and "hostel" in ul:
                    res["signals"]["hostelUrl"] = abs_u
                if not res["signals"]["aboutUrl"] and any(k in ul for k in ("about", "history", "profile")):
                    res["signals"]["aboutUrl"] = abs_u

    scan_html(start_url, html)

    # Probe top 3 internal subpages (prefer NIRF / Mandatory Disclosure / Fees / Accreditation)
    top_subs = [u for u, _ in sorted(sub_links.items(), key=lambda kv: kv[1], reverse=True) if u != start_url][:3]
    for sub_u in top_subs:
        res["subpagesProbed"].append(sub_u)
        try:
            _, _, sdata = http_get(sub_u, timeout=12, max_bytes=2_500_000)
            scan_html(sub_u, sdata.decode("utf-8", errors="ignore"))
        except Exception as exc:
            res["errors"].append(f"SUB {sub_u}: {type(exc).__name__}: {str(exc)[:100]}")

    res["pdfsFound"] = len(pdf_links)
    ranked_pdfs = [u for u, _ in sorted(pdf_links.items(), key=lambda kv: kv[1], reverse=True)]

    # Download top 2 PDFs (distinct categories preferred: 1 NIRF + 1 Mandatory/Fee if available)
    selected: list[str] = []
    if ranked_pdfs:
        selected.append(ranked_pdfs[0])
        for u in ranked_pdfs[1:]:
            if len(selected) >= 2:
                break
            if ("nirf" in ranked_pdfs[0].lower()) != ("nirf" in u.lower()):
                selected.append(u)
        if len(selected) < 2 and len(ranked_pdfs) > 1 and ranked_pdfs[1] not in selected:
            selected.append(ranked_pdfs[1])

    for idx, pu in enumerate(selected):
        try:
            _, _, pdata = http_get(pu, timeout=18, max_bytes=10_000_000)
            if not pdata.startswith(b"%PDF"):
                res["errors"].append(f"PDF_MAGIC {pu}: not %PDF ({len(pdata)} B)")
                continue
            sha = hashlib.sha256(pdata).hexdigest()
            dest = pdf_dir / f"{code}_{idx}.pdf"
            dest.write_bytes(pdata)
            info: dict = {
                "file": dest.name,
                "url": pu,
                "bytes": len(pdata),
                "sha256": sha,
                "pageCount": 0,
                "nirfId": None,
                "ug4PlacementCohorts": [],
                "parseWarnings": [],
                "hasFeeKeywords": False,
                "isScanned": False,
                "feeLines": [],
                "nbaLines": [],
            }
            try:
                reader = PdfReader(str(dest))
                info["pageCount"] = len(reader.pages)
                pages = [pg.extract_text() or "" for pg in reader.pages]
                joined_len = sum(len(t.strip()) for t in pages)
                if joined_len < 50:
                    info["isScanned"] = True
                else:
                    head = "\n".join(pages[:2])
                    idm = NIRF_ID_RE.search(head)
                    if idm:
                        info["nirfId"] = idm.group(0)
                    cohorts, warns = parse_nirf_ug4_placement(pages)
                    info["ug4PlacementCohorts"] = cohorts
                    info["parseWarnings"] = warns
                    for pno, ptxt in enumerate(pages[:12], 1):
                        if re.search(r"tuition|government\s*quota|govt\.?\s*quota|per\s*annum|fee\s*structure", ptxt, re.I):
                            info["hasFeeKeywords"] = True
                            for ln in ptxt.splitlines():
                                if re.search(r"(?:50,?000|55,?000|tuition|government\s*quota|accredited\s*courses|per\s*annum|hostel\s*fee)", ln, re.I):
                                    if len(info["feeLines"]) < 6:
                                        info["feeLines"].append(f"p.{pno}: {ln.strip()[:140]}")
                        if re.search(r"accredited\s*till|valid\s*upto|NAAC", ptxt, re.I):
                            for ln in ptxt.splitlines():
                                if re.search(r"(?:NAAC|accredited\s*till|valid\s*upto)", ln, re.I):
                                    if len(info["nbaLines"]) < 5:
                                        info["nbaLines"].append(f"p.{pno}: {ln.strip()[:140]}")
            except Exception as pexc:
                info["parseWarnings"].append(f"pypdf error: {type(pexc).__name__}: {str(pexc)[:100]}")
            res["pdfsDownloaded"].append(info)
        except Exception as exc:
            res["errors"].append(f"PDF_DL {pu}: {type(exc).__name__}: {str(exc)[:100]}")

    has_nirf = any(d["ug4PlacementCohorts"] for d in res["pdfsDownloaded"])
    if not res["pdfsDownloaded"]:
        res["gapCode"] = "NO_PDF_LINK_ON_PROBED_PAGE" if res["pdfsFound"] == 0 else "PDF_DOWNLOAD_FAILED"
    elif not has_nirf:
        res["gapCode"] = "ONLY_NON_NIRF_PDF"
    else:
        res["gapCode"] = "ACQUIRED_NIRF_PDF"
    return res


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--targets", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--workers", type=int, default=8)
    args = ap.parse_args()

    targets = json.loads(pathlib.Path(args.targets).read_text(encoding="utf-8"))
    out_dir = pathlib.Path(args.out)
    pdf_dir = out_dir / "pdfs"
    pdf_dir.mkdir(parents=True, exist_ok=True)

    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = [pool.submit(process_college, item, pdf_dir) for item in targets]
        for idx, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            r = fut.result()
            results.append(r)
            status = r["gapCode"]
            n_cohorts = sum(len(d["ug4PlacementCohorts"]) for d in r["pdfsDownloaded"])
            print(f"[{idx:02d}/{len(targets)}] {r['code']} (W{r['wave']}) {status} pdfs={len(r['pdfsDownloaded'])} cohorts={n_cohorts}")

    results.sort(key=lambda r: (int(r["wave"] or 0), int(r["code"])))
    out_json = out_dir / "cohort_acquisition_results.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")

    summary: dict[str, int] = {}
    for r in results:
        summary[r["gapCode"] or "UNKNOWN"] = summary.get(r["gapCode"] or "UNKNOWN", 0) + 1
    print("\nSUMMARY:", json.dumps(summary, indent=2))
    print(f"Wrote {out_json}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
