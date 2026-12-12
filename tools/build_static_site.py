#!/usr/bin/env python3
"""Refresh static English pages, blog pagination, and bilingual SEO metadata."""

import html
import json
import math
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "jet-host-upload"
DOMAIN = "https://ax-capital.eu"
PAGE_SIZE = 6
MONTHS = ["януари", "февруари", "март", "април", "май", "юни",
          "юли", "август", "септември", "октомври", "ноември", "декември"]
EN_MONTHS = ["January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]


def load_translations():
    source = (ROOT / "assets/site-translations.js").read_text(encoding="utf-8")
    initial = re.search(r"window\.AX_TRANSLATIONS = (\{.*?\n\});", source, re.S)
    if not initial:
        raise ValueError("Missing translation dictionary")
    obj = re.sub(r'(?m)^  (text|attributes):', r'  "\1":', initial.group(1))
    translations = json.loads(obj)
    matches = list(re.finditer(
        r"Object\.assign\(window\.AX_TRANSLATIONS\.(text|attributes),\s*(\{.*?\n\})\);",
        source, re.S,
    ))
    if len(matches) != source.count("Object.assign(window.AX_TRANSLATIONS."):
        raise ValueError("Could not parse every translation update")
    for match in matches:
        translations[match.group(1)].update(json.loads(match.group(2)))
    return translations


def page_path(page):
    parent = page.relative_to(ROOT).parent.as_posix()
    return "/" if parent == "." else f"/{parent}/"


def post_card(post, english=False):
    escape = lambda value: html.escape(str(value), quote=True)
    title = post["title_en"] if english else post["title"]
    excerpt = post["excerpt_en"] if english else post["excerpt"]
    category = post["category_en"] if english else post["category"]
    sentiment = post.get("sentiment_en") if english else post.get("sentiment")
    year, month, day = map(int, post["date"].split("-"))
    date = f"{EN_MONTHS[month-1]} {day}, {year}" if english else f"{day} {MONTHS[month-1]} {year} г."
    label = "min read" if english else "мин. четене"
    prefix = "/en" if english else ""
    sentiment_html = f'<span class="post-sentiment">{escape(sentiment)}</span>' if sentiment else ""
    reading = post.get("reading_minutes")
    reading_html = f'<div class="post-card-footer"><span class="post-read-time">{int(reading)} {label}</span></div>' if reading else ""
    return (
        f'<article class="post-card"><a href="{prefix}/blog/{escape(post["slug"])}/" aria-label="{escape(title)}">'
        f'<div class="post-cover"><img src="{escape(post["cover"])}" alt="" loading="lazy"></div>'
        f'<div class="post-content"><div class="post-meta"><span class="post-tag">{escape(category)}</span>'
        f'{sentiment_html}<time datetime="{escape(post["date"])}">{date}</time></div>'
        f'<h2>{escape(title)}</h2><p>{escape(excerpt)}</p>{reading_html}</div></a></article>'
    )


def pagination(number, count, english=False):
    prefix = "/en" if english else ""
    lang = "en" if english else "bg"
    previous = "Previous page" if english else "Предишна страница"
    following = "Next page" if english else "Следваща страница"

    def link(n, content, label):
        target = "/blog/" if n == 1 else f"/blog/page/{n}/"
        current = ' aria-current="page"' if n == number else ""
        return f'<a href="{prefix}{target}" aria-label="{label}"{current}>{content}</a>'

    start = ((number - 1) // 6) * 6 + 1
    labels = [link(i, str(i), f'{"Page" if english else "Страница"} {i}') for i in range(start, min(start + 6, count + 1))]
    prev = link(number - 1, "&laquo;", previous) if number > 1 else '<span class="pagination-disabled" aria-disabled="true">&laquo;</span>'
    next_ = link(number + 1, "&raquo;", following) if number < count else '<span class="pagination-disabled" aria-disabled="true">&raquo;</span>'
    label = "Blog pages" if english else "Страници на блога"
    return f'<nav class="blog-pagination" data-post-pagination aria-label="{label}">{prev}{"".join(labels)}{next_}</nav>'


def metadata(doc, path, indexable=True):
    en_path = "/en" + path
    doc = re.sub(r'\s*<link rel="alternate" hreflang="(?:bg|en)" href="[^"]+">', "", doc)
    doc = re.sub(r'<link rel="canonical" href="[^"]+">', f'<link rel="canonical" href="{DOMAIN}{path}">', doc)
    if indexable:
        pair = (f'<link rel="alternate" hreflang="bg" href="{DOMAIN}{path}">\n'
                f'  <link rel="alternate" hreflang="en" href="{DOMAIN}{en_path}">')
        doc = doc.replace(f'<link rel="canonical" href="{DOMAIN}{path}">',
                          f'<link rel="canonical" href="{DOMAIN}{path}">\n  {pair}')
    doc = re.sub(r'(<meta property="og:url" content=")[^"]+(">)', rf'\g<1>{DOMAIN}{path}\2', doc)
    return doc


class EnglishHTML(HTMLParser):
    def __init__(self, translations, paths):
        super().__init__(convert_charrefs=True)
        self.translations = translations
        self.paths = paths
        self.out = []
        self.in_script = False

    def handle_starttag(self, tag, attrs):
        raw = self.get_starttag_text()
        if tag in {"script", "style"}:
            self.in_script = True
        if tag == "html":
            raw = raw.replace('lang="bg"', 'lang="en"')

        def attribute(match):
            name, value = match.group(1), html.unescape(match.group(2))
            if name in {"aria-label", "placeholder", "title", "alt", "content"}:
                value = self.translations["attributes"].get(value, self.translations["text"].get(value, value))
            elif name == "href":
                path, mark, query = value.partition("?")
                if path in self.paths:
                    value = "/en" + path + (mark + query if mark else "")
            return f'{name}="{html.escape(value, quote=True)}"'

        raw = re.sub(r'\b(href|aria-label|placeholder|title|alt|content)="([^"]*)"', attribute, raw)
        self.out.append(raw)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        self.out.append(f"</{tag}>")
        if tag in {"script", "style"}:
            self.in_script = False

    def handle_data(self, data):
        if not self.in_script:
            trimmed = data.strip()
            translated = self.translations["text"].get(trimmed)
            if translated is not None:
                data = data[:len(data) - len(data.lstrip())] + translated + data[len(data.rstrip()):]
            data = html.escape(data, quote=False)
        self.out.append(data)

    def handle_entityref(self, name):
        self.out.append(f"&{name};")

    def handle_charref(self, name):
        self.out.append(f"&#{name};")

    def handle_decl(self, decl):
        self.out.append(f"<!{decl}>")

    def handle_comment(self, data):
        self.out.append(f"<!--{data}-->")


def english_page(doc, path, translations, paths, indexable):
    parser = EnglishHTML(translations, paths)
    parser.feed(doc)
    result = "".join(parser.out)
    result = result.replace(f'{DOMAIN}{path}"', f'{DOMAIN}/en{path}"')
    if indexable:
        result = result.replace(f'hreflang="bg" href="{DOMAIN}/en{path}"', f'hreflang="bg" href="{DOMAIN}{path}"')
    result = re.sub(r'<a class="language-toggle"[^>]*>EN</a>',
                    f'<a class="language-toggle" data-language-toggle href="{path}" aria-label="Switch to Bulgarian">BG</a>', result)

    def schema(match):
        data = json.loads(match.group(1))
        if data.get("@type") == "Article":
            data["headline"] = translations["text"].get(data["headline"], data["headline"])
            data["description"] = translations["attributes"].get(data["description"], translations["text"].get(data["description"], data["description"]))
            data["mainEntityOfPage"] = DOMAIN + "/en" + path
            data["author"]["name"] = "AX Capital Team"
        return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>"

    result = re.sub(r'<script type="application/ld\+json">(.*?)</script>', schema, result, flags=re.S)
    return result


def main():
    translations = load_translations()
    posts = json.loads((ROOT / "blog/posts.json").read_text(encoding="utf-8"))
    posts = sorted(posts, key=lambda post: post["date"], reverse=True)
    if not posts:
        raise ValueError("Cannot generate pagination without articles")
    pages = [p for p in ROOT.rglob("index.html")
             if not p.relative_to(ROOT).as_posix().startswith(("en/", "blog/page/"))]
    paths = {page_path(page) for page in pages}
    count = math.ceil(len(posts) / PAGE_SIZE)
    paths.update(f"/blog/page/{n}/" for n in range(2, count + 1))
    sitemap_paths = set()
    source_blog = (ROOT / "blog/index.html").read_text(encoding="utf-8")
    work = [(page, page_path(page), page.read_text(encoding="utf-8")) for page in pages if page_path(page) != "/blog/"]
    for number in range(1, count + 1):
        path = "/blog/" if number == 1 else f"/blog/page/{number}/"
        file = ROOT / path.lstrip("/") / "index.html"
        doc = source_blog
        selected = posts[(number - 1) * PAGE_SIZE:number * PAGE_SIZE]
        grid = f'<div class="post-grid" data-post-list data-page-size="6" data-page-current="{number}">' + "".join(post_card(p) for p in selected) + "</div>"
        doc, replaced = re.subn(r'<div class="post-grid" data-post-list[^>]*>.*?</div>\s*<nav class="blog-pagination"[^>]*>.*?</nav>\s*</main>',
                                lambda m: grid + "\n    " + pagination(number, count) + "\n  </main>",
                                doc, count=1, flags=re.S)
        if replaced != 1:
            raise ValueError("Cannot replace blog grid")
        if number > 1:
            title = f"Крипто анализи и статии — страница {number} | AX Capital"
            doc = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", doc, count=1)
            doc = re.sub(r'(<meta property="og:title" content=")[^"]*(">)', rf'\g<1>{title}\2', doc)
        work.append((file, path, doc))

    for file, path, doc in work:
        indexable = 'content="noindex' not in doc and path != "/markets/coin/"
        doc = re.sub(r'<(?:button|a) class="language-toggle"[^>]*>.*?</(?:button|a)>',
                     f'<a class="language-toggle" data-language-toggle href="/en{path}" aria-label="Switch to English">EN</a>', doc, count=1)
        doc = re.sub(r'/assets/site\.js\?v=\d+', '/assets/site.js?v=19', doc)
        doc = re.sub(r'/assets/site-translations\.js\?v=\d+', '/assets/site-translations.js?v=15', doc)
        doc = re.sub(r'/assets/consent\.js\?v=\d+', '/assets/consent.js?v=2', doc)
        doc = re.sub(r'/assets/site\.css\?v=\d+', '/assets/site.css?v=16', doc)
        doc = metadata(doc, path, indexable)
        english = english_page(doc, path, translations, paths, indexable)
        page_match = re.fullmatch(r"/blog/page/(\d+)/", path)
        if path == "/blog/" or page_match:
            number = int(page_match.group(1)) if page_match else 1
            bg_description = f"Страница {number} от {count} в блога на AX Capital: крипто анализи, пазарни обзори и образователни статии."
            en_description = f"Page {number} of {count} on the AX Capital blog: crypto analysis, market reviews and educational articles."
            doc = re.sub(r'(<meta name="description" content=")[^"]*(">)',
                         lambda m: m.group(1) + html.escape(bg_description, quote=True) + m.group(2), doc, count=1)
            doc = re.sub(r'(<meta property="og:description" content=")[^"]*(">)',
                         lambda m: m.group(1) + html.escape(bg_description, quote=True) + m.group(2), doc, count=1)
            english = re.sub(r'(<meta name="description" content=")[^"]*(">)',
                             lambda m: m.group(1) + html.escape(en_description, quote=True) + m.group(2), english, count=1)
            english = re.sub(r'(<meta property="og:description" content=")[^"]*(">)',
                             lambda m: m.group(1) + html.escape(en_description, quote=True) + m.group(2), english, count=1)
        if page_match:
            number = int(page_match.group(1))
            title = f"Crypto Analysis and Articles — Page {number} | AX Capital"
            english = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", english, count=1)
            english = re.sub(r'(<meta property="og:title" content=")[^"]*(">)', rf'\g<1>{title}\2', english)
        if path == "/blog/" or page_match:
            number = int(page_match.group(1)) if page_match else 1
            selected = posts[(number - 1) * PAGE_SIZE:number * PAGE_SIZE]
            grid = f'<div class="post-grid" data-post-list data-page-size="6" data-page-current="{number}">' + "".join(post_card(p, True) for p in selected) + "</div>"
            english = re.sub(r'<div class="post-grid" data-post-list[^>]*>.*?</div>\s*<nav class="blog-pagination".*?</nav>',
                             lambda _: grid + "\n    " + pagination(number, count, True), english, count=1, flags=re.S)
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(doc, encoding="utf-8")
        en_file = ROOT / "en" / path.lstrip("/") / "index.html"
        en_file.parent.mkdir(parents=True, exist_ok=True)
        en_file.write_text(english, encoding="utf-8")
        if indexable:
            sitemap_paths.update([path, "/en" + path])

    namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ET.register_namespace("", namespace)
    urlset = ET.Element(f"{{{namespace}}}urlset")
    for path in sorted(sitemap_paths):
        url = ET.SubElement(urlset, f"{{{namespace}}}url")
        ET.SubElement(url, f"{{{namespace}}}loc").text = DOMAIN + path
    ET.indent(urlset, space="  ")
    ET.ElementTree(urlset).write(ROOT / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    print(f"Generated {len(work)} Bulgarian and {len(work)} English pages; {len(sitemap_paths)} sitemap URLs.")


if __name__ == "__main__":
    main()
