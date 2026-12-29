#!/usr/bin/env python3
"""Build /a/rsvp and /k/rsvp from rsvp/index.html.

/k/rsvp is the copy Kishika's family sends (Kishika first, same as /rsvp).
/a/rsvp is the copy Anshul's family sends (Anshul first, the Chauhan family first).
Both load the CSS, JS and pictures from /rsvp, so only the HTML is copied.

Edit rsvp/index.html, then run:  python3 _tools/build_variants.py
(The folder starts with "_" so GitHub Pages does not publish it.)
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = (ROOT / "rsvp" / "index.html").read_text(encoding="utf-8")


def swap(text, old, new, expect=None):
    """Replace old with new, failing loudly if the source no longer has it."""
    n = text.count(old)
    if n == 0 or (expect is not None and n != expect):
        raise SystemExit(f"build_variants: expected {expect or 'some'} of {old!r}, found {n}. Update this script.")
    return text.replace(old, new)


def shared(html, side):
    # pictures, CSS and JS live once, in /rsvp
    html = re.sub(r'(href|src|srcset)="assets/', r'\1="/rsvp/assets/', html)
    html = swap(html, 'href="site.css?', 'href="/rsvp/site.css?', 1)
    html = swap(html, 'src="site.js?', 'src="/rsvp/site.js?', 1)
    html = swap(html, 'content="https://kishuandanshul.com/rsvp/"', f'content="https://kishuandanshul.com/{side}/rsvp/"', 1)
    html = swap(html, '<html lang="en">', f'<html lang="en" data-side="{side}">', 1)
    return html


def anshul_first(html):
    html = swap(html, "Kishika and Anshul", "Anshul and Kishika")
    html = swap(html, "Kishika &amp; Anshul", "Anshul &amp; Kishika")
    html = swap(html, "the Goyal and Chauhan families", "the Chauhan and Goyal families")
    # the two name blocks in the hero: Kishika's (name + parents), then Anshul's
    hero = re.compile(
        r'(?P<k>[ \t]*<p class="f-name"[^>]*>Kishika</p>\n[ \t]*<p class="f-par">daughter of .*?</p>\n)'
        r'(?P<amp>[ \t]*<p class="f-amp".*?</p>\n)'
        r'(?P<a>[ \t]*<p class="f-name"[^>]*>Anshul</p>\n[ \t]*<p class="f-par">son of .*?</p>\n)'
    )
    html, n = hero.subn(lambda m: m["a"] + m["amp"] + m["k"], html)
    if n != 1:
        raise SystemExit("build_variants: couldn't find the hero name blocks. Update this script.")
    return html


def write(side, html):
    out = ROOT / side / "rsvp" / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    banner = "<!-- Generated from rsvp/index.html by _tools/build_variants.py. Edit that file, not this one. -->\n"
    out.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1), encoding="utf-8")
    print("wrote", out.relative_to(ROOT))


write("k", shared(SOURCE, "k"))
write("a", anshul_first(shared(SOURCE, "a")))
