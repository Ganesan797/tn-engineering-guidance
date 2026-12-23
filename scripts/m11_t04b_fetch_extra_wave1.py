#!/usr/bin/env python3
"""Second-pass official PDF downloader fixing URL-space quoting and checking AU/KPRIET/GCT/REC/LICET."""
import hashlib, json, pathlib, re, ssl, sys, urllib.parse, urllib.request

def quote_url(u: str) -> str:
    p = urllib.parse.urlsplit(u)
    return urllib.parse.urlunsplit((p.scheme, p.netloc, urllib.parse.quote(urllib.parse.unquote(p.path)), urllib.parse.quote(p.query, safe="=&"), ""))

work = pathlib.Path(sys.argv[1])
disc = json.loads((work / "wave1_discovery.json").read_text(encoding="utf-8"))
ctx = ssl.create_default_context()
extra = []

for entry in disc:
    if entry["code"] in ("2", "2764", "2005", "1211", "1399", "1450", "2006", "2007", "2712"):
        print(f"=== {entry['code']} {entry['label']} ===")
        print("  nirfPageLinks:", entry.get("nirfPageLinks", []))
        print("  nirfPdfLinks:", entry.get("nirfPdfLinks", [])[:5])
        print("  otherRelevantPdfs:", entry.get("otherRelevantPdfs", [])[:5])

# Fetch quoted URLs for ACT (Anna Univ) and KPRIET, plus try common official NIRF paths for GCT/PSG/CIT
candidates = [
    ("2", "ACT_AU", [u for e in disc if e["code"]=="2" for u in e["nirfPdfLinks"][:3]]),
    ("2764", "KPRIET", [u for e in disc if e["code"]=="2764" for u in e["nirfPdfLinks"][:3]]),
    ("2005", "GCT", [
        "https://gct.ac.in/sites/default/files/NIRF_2025.pdf",
        "https://gct.ac.in/sites/default/files/NIRF_2026.pdf",
    ]),
    ("2006", "PSGTECH", [
        "https://www.psgtech.edu/nirf/NIRF2026_Engineering.pdf",
        "https://www.psgtech.edu/nirf/NIRF2025_Engineering.pdf",
        "https://www.psgtech.edu/NIRF/Engineering2025.pdf",
    ]),
]
for code, label, urls in candidates:
    for idx, u in enumerate(urls):
        qu = quote_url(u)
        fname = f"{code}_{label}_{idx}.pdf"
        try:
            req = urllib.request.Request(qu, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=12, context=ctx) as r:
                data = r.read(6_000_000)
                if data[:4] == b"%PDF":
                    (work / fname).write_bytes(data)
                    extra.append({"code": code, "label": label, "file": fname, "url": qu, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
                    print(f"EXTRA_OK {fname} ({len(data)}B) <- {qu}")
        except Exception as e:
            print(f"EXTRA_ERR {fname}: {type(e).__name__} {str(e)[:60]} <- {qu}")

(work / "extra_pdfs.json").write_text(json.dumps(extra, indent=2), encoding="utf-8")
