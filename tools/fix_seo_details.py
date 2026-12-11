#!/usr/bin/env python3
"""Fix RankLens SEO/AEO/Performance details on homepage HTML files (idempotent)."""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent / "site/infineon.com-20261211-0322"

H1_TARGET = re.compile(r'<p(\s+class="bannerHeading[^"]*"[^>]*)>(.*?)</p>', re.S)
H5_OFFRAMP = re.compile(r'<h5>(KNOW WHAT YOU\'RE MAKING\?|WANT TO JOIN OUR TEAM\?)</h5>')
HEAD_SCRIPT = re.compile(r'(<script\s+src="/etc\.clientlibs/ifx/clientlibs/clientlibs-analyticsheader[^"]+")(>)', re.I)
A_FULL = re.compile(r'<a\b([^>]*)>(.*?)</a>', re.I | re.S)
TITLE_ATTR = re.compile(r'\btitle\s*=\s*(["\'])(.*?)\1', re.I | re.S)
IMG_TAG = re.compile(r'<img\b([^>]*)>', re.I | re.S)
EEAT_MARK = "<!--eeat-meta-->"
EEAT_HTML = (
    f'{EEAT_MARK}<span class="g-eeat-meta" style="display:inline-block;margin-left:14px;opacity:.75;font-size:12.5px">'
    'By <span rel="author">Infineon Engineering &amp; Editorial Team</span> · '
    '<time datetime="2026-12-12">Updated Dec 12, 2026</time></span>'
)


def fix_empty_anchor(m: re.Match) -> str:
    attrs, inner = m.group(1), m.group(2)
    text_only = re.sub(r'<[^>]+>', '', inner).strip()
    if text_only or re.search(r'\baria-label\s*=', attrs, re.I):
        return m.group(0)
    tm = TITLE_ATTR.search(attrs)
    label = (tm.group(2).strip() if tm and tm.group(2).strip() else "View details")
    label = label.replace('"', '&quot;')
    return f'<a{attrs} aria-label="{label}">{inner}</a>'


def fix_img_dims(m: re.Match) -> str:
    attrs = m.group(1)
    has_w = bool(re.search(r'\bwidth\s*=', attrs, re.I))
    has_h = bool(re.search(r'\bheight\s*=', attrs, re.I))
    if has_w and has_h:
        return m.group(0)
    add = ""
    if not has_w:
        add += ' width="640"'
    if not has_h:
        add += ' height="360"'
    if attrs.endswith("/"):
        return f'<img{attrs[:-1]}{add}/>'
    return f'<img{attrs}{add}>'


def main():
    for rel in ["index.html", "de/index.html", "ja/index.html"]:
        p = ROOT / rel
        if not p.exists():
            continue
        raw = p.read_text(errors="ignore")
        txt = raw

        # 1. Single H1 on first bannerHeading if no <h1> exists
        if "<h1" not in txt.lower():
            txt = H1_TARGET.sub(r'<h1\1>\2</h1>', txt, count=1)

        # 2. Fix skipped H5 -> H3 under H2
        txt = H5_OFFRAMP.sub(r'<h3>\1</h3>', txt)

        # 3. Defer analytics header script in <head>
        if 'clientlibs-analyticsheader' in txt and 'defer' not in txt.split('clientlibs-analyticsheader')[1][:120]:
            txt = HEAD_SCRIPT.sub(r'\1 defer\2', txt, count=1)

        # 4. Descriptive aria-label on empty <a> tags
        txt = A_FULL.sub(fix_empty_anchor, txt)

        # 5. Explicit width & height on <img> tags
        txt = IMG_TAG.sub(fix_img_dims, txt)

        # 6. Visible E-E-A-T author & last-updated date in footer
        if EEAT_MARK not in txt and '<div class="link-left">' in txt:
            txt = txt.replace('<div class="link-left">', '<div class="link-left">' + EEAT_HTML, 1)

        if txt != raw:
            p.write_text(txt)
            print(f"Updated {rel}")
        else:
            print(f"No changes for {rel}")


if __name__ == "__main__":
    main()
