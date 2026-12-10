#!/usr/bin/env python3
"""Build redesign/glass.css and link the theme into every page (idempotent)."""
import pathlib, re, shutil, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / "site/infineon.com-20261211-0322"
MARK = b"<!--glass-redesign-->"
TAG = MARK + b'<link rel="stylesheet" href="/redesign/glass.css"><script src="/redesign/glass.js" defer></script>'

css = "\n".join(p.read_text() for p in sorted((ROOT / "redesign/css").glob("*.css")))
(ROOT / "redesign/glass.css").write_text(css)

# The root index.html was a frozen snapshot (dead carousel); serve the scripted document instead.
snap = ROOT / "_mirror/index-snapshot.html"
if not snap.exists():
    shutil.copy2(ROOT / "index.html", snap)
    live = (ROOT / "live/index.html").read_bytes()
    (ROOT / "index.html").write_bytes(live.replace(b'="../', b'="./').replace(b"url(../", b"url(./"))

done = skipped = 0
for page in ROOT.rglob("*.html"):
    rel = page.relative_to(ROOT)
    if rel.parts[0] == "_mirror" or (rel.parts[0] == "_ext" and rel.parts[1] != "www.infineon.cn"):
        continue
    data = page.read_bytes()
    if MARK in data:
        skipped += 1; continue
    m = re.search(rb"</head>", data, re.I)
    if not m:
        print("no </head>:", rel, file=sys.stderr); continue
    page.write_bytes(data[:m.start()] + TAG + data[m.start():]); done += 1
print(f"linked {done}, already linked {skipped}, css {len(css)} bytes")
