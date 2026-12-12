import json
import math
import re
import struct
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "jet-host-upload"


class SeoIntegrityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.posts = json.loads((ROOT / "blog/posts.json").read_text(encoding="utf-8"))

    def test_static_blog_links_cover_the_post_index(self):
        slugs = [post["slug"] for post in self.posts]
        page_count = math.ceil(len(slugs) / 6)
        for prefix in ("", "en/"):
            links = []
            for number in range(1, page_count + 1):
                path = ROOT / prefix / "blog" / ("page/" + str(number) if number > 1 else "") / "index.html"
                text = path.read_text(encoding="utf-8")
                cards = re.findall(r'<article class="post-card"><a href="/(?:en/)?blog/([^/]+)/"', text)
                self.assertLessEqual(len(cards), 6)
                self.assertIn(f'data-page-current="{number}"', text)
                self.assertIn(f'aria-current="page">{number}</a>', text)
                links.extend(cards)
            self.assertEqual(len(links), len(set(links)))
            self.assertEqual(set(links), set(slugs))

    def test_blog_pagination_has_unique_descriptions(self):
        page_count = math.ceil(len(self.posts) / 6)
        for prefix in ("", "en/"):
            descriptions = []
            for number in range(1, page_count + 1):
                path = ROOT / prefix / "blog" / ("page/" + str(number) if number > 1 else "") / "index.html"
                text = path.read_text(encoding="utf-8")
                match = re.search(r'<meta name="description" content="([^"]+)">', text)
                self.assertIsNotNone(match)
                descriptions.append(match.group(1))
            self.assertEqual(len(descriptions), len(set(descriptions)))

    def test_english_terminal_and_market_titles_are_localized(self):
        page_paths = (
            "terminal",
            "markets/binancecoin",
            "markets/zcash",
            "markets/tron",
            "markets/usd-coin",
            "markets/tether",
            "markets/hyperliquid",
        )
        for path in page_paths:
            with self.subTest(path=path):
                bg = (ROOT / path / "index.html").read_text(encoding="utf-8")
                en = (ROOT / "en" / path / "index.html").read_text(encoding="utf-8")
                bg_title = re.search(r"<title>(.*?)</title>", bg).group(1)
                en_title = re.search(r"<title>(.*?)</title>", en).group(1)
                self.assertNotEqual(bg_title, en_title)
                self.assertNotRegex(en_title, r"[\u0400-\u04ff]")

    def test_dedicated_market_pages_are_indexable(self):
        for slug in ("binancecoin", "bitcoin", "ethereum", "hyperliquid", "ripple",
                     "solana", "tether", "tron", "usd-coin", "zcash"):
            for prefix in ("", "en/"):
                with self.subTest(slug=slug, language=prefix or "bg"):
                    text = (ROOT / prefix / "markets" / slug / "index.html").read_text(encoding="utf-8")
                    self.assertNotRegex(text, r'<meta name="robots" content="[^"]*noindex')
                    self.assertIn(f'<link rel="canonical" href="https://ax-capital.eu/{prefix}markets/{slug}/">', text)

    def test_sitemap_canonicals_and_reciprocal_languages(self):
        namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        sitemap = ET.parse(ROOT / "sitemap.xml")
        urls = {node.text for node in sitemap.findall("s:url/s:loc", namespace)}
        domain = "https://ax-capital.eu"
        for url in urls:
            with self.subTest(url=url):
                self.assertTrue(url.startswith(domain + "/"))
                path = url[len(domain):]
                text = (ROOT / path.lstrip("/") / "index.html").read_text(encoding="utf-8")
                self.assertIn(f'<link rel="canonical" href="{url}">', text)
                bg_path = path[3:] if path.startswith("/en/") else path
                en_path = "/en" + bg_path
                for lang, target in (("bg", bg_path), ("en", en_path)):
                    self.assertIn(domain + target, urls)
                    self.assertIn(f'hreflang="{lang}" href="{domain}{target}"', text)
                other = bg_path if path.startswith("/en/") else en_path
                self.assertRegex(text, rf'data-language-toggle href="{re.escape(other)}"')

    def test_articles_have_consistent_author_images_and_sources(self):
        for post in self.posts:
            for prefix, author in (("", "Екип на AX Capital"), ("en/", "AX Capital Team")):
                with self.subTest(slug=post["slug"], language=prefix or "bg"):
                    slug = post["slug"]
                    text = (ROOT / prefix / "blog" / slug / "index.html").read_text(encoding="utf-8")
                    script = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
                    self.assertIsNotNone(script)
                    data = json.loads(script.group(1))
                    self.assertEqual(data["author"]["name"], author)
                    self.assertIn(f'<span class="article-author">{author}</span>', text)
                    self.assertEqual(data["datePublished"], post["date"])
                    self.assertEqual(data["mainEntityOfPage"], f"https://ax-capital.eu/{prefix}blog/{slug}/")
                    self.assertIn('class="article-support"', text)
                    image_url = f"https://ax-capital.eu/assets/blog-social/{slug}.png"
                    self.assertEqual(data["image"], image_url)
                    self.assertIn(f'<meta property="og:image" content="{image_url}">', text)
                    image = (ROOT / "assets/blog-social" / f"{slug}.png").read_bytes()
                    self.assertEqual(image[:8], b"\x89PNG\r\n\x1a\n")
                    self.assertEqual(struct.unpack(">II", image[16:24]), (1200, 630))
                    for report in re.findall(r'href="/assets/reports/([^"]+)"', text):
                        self.assertTrue((ROOT / "assets/reports" / report).is_file())

    def test_market_pages_have_headings_without_consent(self):
        markets = ROOT / "markets"
        for page in markets.glob("*/index.html"):
            if page.parent.name == "coin":
                self.assertIn('<meta name="robots" content="noindex, follow">', page.read_text(encoding="utf-8"))
                continue
            with self.subTest(page=page.parent.name):
                text = page.read_text(encoding="utf-8")
                self.assertIn('data-coin-detail', text)
                self.assertEqual(len(re.findall(r"<h1(?:\s[^>]*)?>", text)), 1)
                self.assertIn('<p class="page-lead">', text)

    def test_english_market_credit_is_translated(self):
        text = (ROOT / "en/markets/index.html").read_text(encoding="utf-8")
        self.assertIn("Data is provided by CoinGecko.", text)
        self.assertNotIn("Данните се предоставят от CoinGecko.", text)


if __name__ == "__main__":
    unittest.main()
