#!/usr/bin/env python3
"""Site-wide link, HTTPS, security rel, and accessibility alt repair (idempotent)."""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent / "site/infineon.com-20261211-0322"
SKIP_TOP = {"_mirror", "_ext", "live"}

# 1. Protocol-relative //www.infineon.cn/ -> https://www.infineon.cn/
PROTO_CN_RE = re.compile(r'href=(["\'])//www\.infineon\.cn', re.I)
# 2. http://www.infineon.com -> https://www.infineon.com
HTTP_IFX_RE = re.compile(r'href=(["\'])http://www\.infineon\.com', re.I)
# 3. Internal authoring URLs http://content/ifx/.../part.<ID> -> https://www.infineon.com/part/<ID>
AUTHOR_PART_RE = re.compile(r'href=(["\'])http://content/[^"\']*?/part\.([^/"\'.]+)(?:\.html)?\1', re.I)
# 4. javascript:void(0); on hero controls -> #bannerSection with role="button"
JS_VOID_RE = re.compile(r'href=(["\'])javascript:void\(0\);?\1', re.I)
# 5. target="_blank" without rel="...noopener..."
A_TAG_RE = re.compile(r'<a\b([^>]*)>', re.I | re.S)
TARGET_BLANK_RE = re.compile(r'\btarget\s*=\s*["\']_blank["\']', re.I)
REL_RE = re.compile(r'\brel\s*=\s*(["\'])(.*?)\1', re.I | re.S)
# 6. <img> missing alt attribute
IMG_TAG_RE = re.compile(r'<img\b([^>]*)>', re.I | re.S)
TITLE_ATTR_RE = re.compile(r'\btitle\s*=\s*(["\'])(.*?)\1', re.I | re.S)
# 7. Viewport meta blocking zoom (maximum-scale=1)
VP_RE = re.compile(r'<meta\s+name=(["\'])viewport\1\s+content=(["\'])[^"\']*maximum-scale=1[^"\']*\2\s*/?>', re.I)


def fix_a_tag(m: re.Match) -> str:
    attrs = m.group(1)
    if not TARGET_BLANK_RE.search(attrs):
        return m.group(0)
    rm = REL_RE.search(attrs)
    if rm:
        val = rm.group(2)
        tokens = val.split()
        changed = False
        for req in ("noopener", "noreferrer"):
            if req not in [t.lower() for t in tokens]:
                tokens.append(req)
                changed = True
        if not changed:
            return m.group(0)
        new_rel = f'rel="{" ".join(tokens)}"'
        attrs = attrs[:rm.start()] + new_rel + attrs[rm.end():]
        return f"<a{attrs}>"
    return f'<a{attrs} rel="noopener noreferrer">'


def fix_img_tag(m: re.Match) -> str:
    attrs = m.group(1)
    if re.search(r'\balt\s*=', attrs, re.I):
        return m.group(0)
    tm = TITLE_ATTR_RE.search(attrs)
    alt_val = tm.group(2).strip() if tm else ""
    if attrs.endswith("/"):
        return f'<img{attrs[:-1]} alt="{alt_val}"/>'
    return f'<img{attrs} alt="{alt_val}">'


def main():
    pages = [
        p for p in sorted(ROOT.rglob("*.html"))
        if p.relative_to(ROOT).parts[0] not in SKIP_TOP
    ]
    modified = 0
    counts = {
        "proto_cn": 0,
        "http_ifx": 0,
        "author_part": 0,
        "js_void": 0,
        "noopener": 0,
        "img_alt": 0,
    }

    for p in pages:
        raw = p.read_text(errors="ignore")
        txt = raw

        txt, n = PROTO_CN_RE.subn(r'href=\1https://www.infineon.cn', txt)
        counts["proto_cn"] += n

        txt, n = HTTP_IFX_RE.subn(r'href=\1https://www.infineon.com', txt)
        counts["http_ifx"] += n

        txt, n = AUTHOR_PART_RE.subn(r'href=\1https://www.infineon.com/part/\2\1', txt)
        counts["author_part"] += n

        txt, n = JS_VOID_RE.subn(r'href="#bannerSection" role="button"', txt)
        counts["js_void"] += n

        new_txt = A_TAG_RE.sub(fix_a_tag, txt)
        if new_txt != txt:
            counts["noopener"] += 1
            txt = new_txt

        new_txt = IMG_TAG.sub(fix_img_tag, txt) if "IMG_TAG" in globals() else IMG_TAG_RE.sub(fix_img_tag, txt)
        if new_txt != txt:
            counts["img_alt"] += 1
            txt = new_txt

        txt, n = VP_RE.subn('<meta name="viewport" content="width=device-width, initial-scale=1.0"/>', txt)
        counts["viewport"] = counts.get("viewport", 0) + n

        if txt != raw:
            p.write_text(txt)
            modified += 1

    print(f"Repaired {modified}/{len(pages)} pages:", counts)


if __name__ == "__main__":
    main()
