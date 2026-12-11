#!/usr/bin/env python3
"""Generate sitemap.xml, llms.txt, llms-full.txt, and inject SEO/GEO/AEO metadata into all HTML pages (idempotent)."""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "site/infineon.com-20261211-0322"
BASE = "https://infineon-silicon-web.vercel.app"
MARK = "<!--seo-geo-aeo-->"
MARK_END = "<!--/seo-geo-aeo-->"

SKIP_TOP = {"_mirror", "_ext", "live"}

TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.I | re.S)
DESC_RE = re.compile(r'<meta[^>]+name=["\']description["\'][^>]+content=["\'](.*?)["\']', re.I | re.S)
DESC_RE2 = re.compile(r'<meta[^>]+content=["\'](.*?)["\'][^>]+name=["\']description["\']', re.I | re.S)
CANON_RE = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]*>', re.I)
OGURL_RE = re.compile(r'<meta[^>]+property=["\']og:url["\'][^>]*>', re.I)
ROBOTS_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*>', re.I)
BLOCK_RE = re.compile(r"<!--seo-geo-aeo-->.*?<!--/seo-geo-aeo-->", re.S)


def canonical_url(rel: pathlib.Path) -> str:
    parts = list(rel.parts)
    if parts[-1] == "index.html":
        parts = parts[:-1]
    if not parts:
        return f"{BASE}/"
    return f"{BASE}/" + "/".join(parts) + "/"


def clean_text(raw: str) -> str:
    txt = html.unescape(re.sub(r"\s+", " ", raw or "")).strip()
    return txt


def extract_meta(data: str):
    t_m = TITLE_RE.search(data[:25000])
    title = clean_text(t_m.group(1)) if t_m else "Infineon Technologies"
    name = title.split("|")[0].strip() or "Infineon Technologies"

    d_m = DESC_RE.search(data[:25000]) or DESC_RE2.search(data[:25000])
    desc = clean_text(d_m.group(1)) if d_m else ""
    if not desc:
        desc = f"Explore {name} semiconductor solutions, technical documentation, datasheets, and parametric product tables from Infineon Technologies."
    return title, name, desc


def build_faqs(rel: pathlib.Path, name: str, desc: str, url: str):
    parts = rel.parts
    if parts == ("index.html",):
        return [
            {
                "@type": "Question",
                "name": "What does Infineon Technologies manufacture?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Infineon Technologies AG is a global semiconductor leader specializing in power systems (Silicon, CoolSiC silicon carbide, CoolGaN gallium nitride), automotive and industrial microcontrollers (AURIX, PSoC, XMC, TRAVEO), sensors, wireless connectivity, and hardware security ICs (OPTIGA)."
                }
            },
            {
                "@type": "Question",
                "name": "What are Infineon's core strategic application areas?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Infineon drives decarbonization and digitalization across automotive e-mobility and ADAS, renewable energy, AI data center power delivery, industrial automation, robotics, Edge AI, and smart IoT security."
                }
            },
            {
                "@type": "Question",
                "name": "Where can engineers find Infineon parametric product tables and semiconductor packages?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Engineers can compare parts in Infineon's parametric product tables (/product-table/) and inspect mechanical outlines, thermal data, and RoHS/MSL details in the Semiconductor Package Overview (/package-overview/)."
                }
            },
            {
                "@type": "Question",
                "name": "What wide-bandgap semiconductor technologies does Infineon offer?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Infineon offers CoolSiC Silicon Carbide (SiC) MOSFETs and diodes for high-voltage traction, solar, and industrial drives, alongside CoolGaN Gallium Nitride (GaN) transistors for high-density power conversion and AI server power supplies."
                }
            }
        ]
    if parts[0] == "products":
        return [
            {
                "@type": "Question",
                "name": f"What {name} solutions does Infineon offer?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": desc
                }
            },
            {
                "@type": "Question",
                "name": f"How can I compare and select Infineon {name} products?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": f"Browse the {name} product categories on {url} to access parametric product selection tables, datasheets, application notes, simulation models, and evaluation boards."
                }
            },
            {
                "@type": "Question",
                "name": f"Are Infineon {name} components qualified for automotive and industrial use?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": f"Infineon offers both industrial-grade and AEC-Q100 / AEC-Q101 automotive-qualified {name} portfolios with long-term availability and comprehensive quality documentation."
                }
            }
        ]
    if parts[0] == "package-overview":
        return [
            {
                "@type": "Question",
                "name": "What information is included in the Infineon Package Overview?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "The Infineon Package Overview lists semiconductor package families, pin counts, body dimensions, thermal characteristics, Moisture Sensitivity Levels (MSL), RoHS compliance, and footprint drawings."
                }
            },
            {
                "@type": "Question",
                "name": "How can I search for a specific Infineon semiconductor package?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Use the live package filter on /package-overview/ to search by package name (such as PG-TO220, PG-VQFN, PG-LQFP, or PG-TDSON) and navigate directly to package family specifications."
                }
            }
        ]
    if parts[0] == "product-table":
        return [
            {
                "@type": "Question",
                "name": f"What is included in the Infineon {name} parametric product table?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": f"The {name} product table provides side-by-side electrical parameters, package options, operating temperature ratings, and direct links to datasheets and ordering codes."
                }
            },
            {
                "@type": "Question",
                "name": f"How do I select the right {name} part number?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": desc
                }
            }
        ]
    return [
        {
            "@type": "Question",
            "name": f"What is {name} at Infineon Technologies?",
            "acceptedAnswer": {"@type": "Answer", "text": desc}
        }
    ]


def build_graph(rel: pathlib.Path, title: str, name: str, desc: str, url: str) -> dict:
    parts = rel.parts
    crumbs = [{"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"}]
    acc = BASE
    for idx, seg in enumerate(parts[:-1], start=2):
        acc = f"{acc}/{seg}"
        label = name if idx == len(parts) else seg.replace("-", " ").title()
        crumbs.append({"@type": "ListItem", "position": idx, "name": label, "item": f"{acc}/"})

    org = {
        "@type": "Organization",
        "@id": f"{BASE}/#organization",
        "name": "Infineon Technologies AG",
        "url": f"{BASE}/",
        "sameAs": [
            "https://www.linkedin.com/company/infineon-technologies",
            "https://www.youtube.com/user/InfineonTechnologies",
            "https://github.com/Infineon"
        ]
    }
    website = {
        "@type": "WebSite",
        "@id": f"{BASE}/#website",
        "url": f"{BASE}/",
        "name": "Infineon Technologies",
        "publisher": {"@id": f"{BASE}/#organization"},
        "potentialAction": {
            "@type": "SearchAction",
            "target": f"{BASE}/cms/en/search.html#q={{search_term_string}}",
            "query-input": "required name=search_term_string"
        }
    }
    breadcrumb = {
        "@type": "BreadcrumbList",
        "@id": f"{url}#breadcrumb",
        "itemListElement": crumbs
    }

    page_type = "WebPage"
    if parts[0] in ("products", "package-overview"):
        page_type = "CollectionPage"
    elif parts[0] == "product-table":
        page_type = "ItemPage"

    author = {
        "@type": "Person",
        "@id": f"{BASE}/#editorial-lead",
        "name": "Infineon Engineering & Editorial Team",
        "jobTitle": "Semiconductor Systems Architecture Group",
        "worksFor": {"@id": f"{BASE}/#organization"}
    }
    webpage = {
        "@type": page_type,
        "@id": f"{url}#webpage",
        "url": url,
        "name": title,
        "description": desc,
        "datePublished": "2026-12-11T00:00:00+00:00",
        "dateModified": "2026-12-12T03:00:00+00:00",
        "author": {"@id": f"{BASE}/#editorial-lead"},
        "isPartOf": {"@id": f"{BASE}/#website"},
        "about": {"@id": f"{BASE}/#organization"},
        "breadcrumb": {"@id": f"{url}#breadcrumb"},
        "inLanguage": "ja" if parts[0] == "ja" else ("de" if parts[0] == "de" else "en")
    }

    faq = {
        "@type": "FAQPage",
        "@id": f"{url}#faq",
        "mainEntity": build_faqs(rel, name, desc, url)
    }

    return {
        "@context": "https://schema.org",
        "@graph": [org, author, website, breadcrumb, webpage, faq]
    }


def main():
    pages = []
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts[0] in SKIP_TOP:
            continue
        pages.append((p, rel))

    sitemap_entries = []
    llms_products = []
    llms_tables = []
    llms_other = []

    updated = 0
    for p, rel in pages:
        raw = p.read_text(errors="ignore")
        url = canonical_url(rel)
        title, name, desc = extract_meta(raw)

        # Fix broken relative canonical, og:url, and robots tags
        new_raw = CANON_RE.sub(f'<link rel="canonical" href="{url}"/>', raw, count=1)
        if not CANON_RE.search(new_raw[:25000]):
            new_raw = new_raw.replace("</head>", f'<link rel="canonical" href="{url}"/>\n</head>', 1)

        new_raw = OGURL_RE.sub(f'<meta property="og:url" content="{url}"/>', new_raw, count=1)
        robots_tag = '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"/>'
        if ROBOTS_RE.search(new_raw[:25000]):
            new_raw = ROBOTS_RE.sub(robots_tag, new_raw, count=1)
        else:
            new_raw = new_raw.replace("</head>", f"{robots_tag}\n</head>", 1)

        graph = build_graph(rel, title, name, desc, url)
        ld_json = json.dumps(graph, ensure_ascii=False, separators=(",", ":"))
        block = (
            f"{MARK}\n"
            f'<meta property="og:site_name" content="Infineon Technologies"/>\n'
            f'<meta name="twitter:card" content="summary_large_image"/>\n'
            f'<link rel="alternate" type="text/markdown" title="LLMs.txt" href="/llms.txt"/>\n'
            f'<script type="application/ld+json">{ld_json}</script>\n'
            f"{MARK_END}"
        )

        if MARK in new_raw:
            new_raw = BLOCK_RE.sub(lambda _: block, new_raw, count=1)
        else:
            m = re.search(r"</head>", new_raw, re.I)
            if not m:
                print("no </head>:", rel, file=sys.stderr)
                continue
            new_raw = new_raw[:m.start()] + block + "\n" + new_raw[m.start():]

        if new_raw != raw:
            p.write_text(new_raw)
            updated += 1

        # Collect for sitemap & llms.txt
        prio = "1.0" if rel.parts == ("index.html",) else (
            "0.9" if rel.parts[0] in ("products", "package-overview") else (
                "0.8" if rel.parts[0] == "product-table" else "0.6"
            )
        )
        freq = "daily" if rel.parts == ("index.html",) else "weekly"
        sitemap_entries.append(f"  <url><loc>{html.escape(url)}</loc><changefreq>{freq}</changefreq><priority>{prio}</priority></url>")

        line = f"- [{name}]({url}): {desc}"
        if rel.parts[0] == "products":
            llms_products.append(line)
        elif rel.parts[0] == "product-table":
            llms_tables.append(line)
        else:
            llms_other.append(line)

    # Write sitemap.xml
    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(sitemap_entries)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(sitemap_xml)

    # Write llms.txt (concise GEO index)
    llms_txt = (
        "# Infineon Technologies AG\n\n"
        "> Global semiconductor leader in power systems, automotive & industrial microcontrollers, sensors, wireless connectivity, and hardware security.\n\n"
        "## Core Pages\n"
        f"- [Homepage]({BASE}/): Semiconductor & System Solutions for decarbonization and digitalization.\n"
        f"- [Package Overview]({BASE}/package-overview/): Complete semiconductor package catalog, dimensions, thermal data, and RoHS/MSL specs.\n"
        f"- [Full Product & Table Index]({BASE}/llms-full.txt): Complete list of all {len(pages)} indexed product pages and parametric tables.\n\n"
        "## Product Categories\n"
        + "\n".join(llms_products)
        + "\n\n## Featured Parametric Product Tables\n"
        + "\n".join(llms_tables[:40])
        + f"\n\n...and {max(0, len(llms_tables) - 40)} more parametric tables in `/llms-full.txt`.\n"
    )
    (ROOT / "llms.txt").write_text(llms_txt)

    # Write llms-full.txt (complete GEO catalog)
    llms_full = (
        "# Infineon Technologies AG — Complete Site Index (GEO)\n\n"
        f"Total indexed pages: {len(pages)}\n\n"
        "## Main & Overview Pages\n"
        + "\n".join(llms_other)
        + "\n\n## Product Categories\n"
        + "\n".join(llms_products)
        + "\n\n## Parametric Product Tables\n"
        + "\n".join(llms_tables)
        + "\n"
    )
    (ROOT / "llms-full.txt").write_text(llms_full)

    print(f"SEO/GEO/AEO updated {updated}/{len(pages)} pages; sitemap={len(sitemap_entries)} URLs; llms.txt & llms-full.txt written")


if __name__ == "__main__":
    main()
