#!/usr/bin/env python3
"""Build /a/rsvp, /k/rsvp and /k/rsvp-full from rsvp/index.html.

/k/rsvp is the copy Kishika's family sends: Kishika first, times say "onwards",
there is no Baraat (her guests join at the wedding), and no "Getting there" or
"Between celebrations" sections. /k/rsvp-full is the same with those two sections kept.
/a/rsvp is the copy Anshul's family sends (Anshul first, the Chauhan family first).
All of them load the CSS, JS and pictures from /rsvp, so only the HTML is copied.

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


def shared(html, side, path="rsvp"):
    # pictures, CSS and JS live once, in /rsvp
    html = re.sub(r'(href|src|srcset)="assets/', r'\1="/rsvp/assets/', html)
    html = swap(html, 'href="site.css?', 'href="/rsvp/site.css?', 1)
    html = swap(html, 'src="site.js?', 'src="/rsvp/site.js?', 1)
    html = swap(html, 'content="https://kishuandanshul.com/rsvp/"', f'content="https://kishuandanshul.com/{side}/{path}/"', 1)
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


def kishika_side(html):
    # "11:00 am" -> "11:00 am onwards" on every event time
    html, n = re.subn(r'(</span>\d{1,2}:\d\d [ap]m)(</span></time>)', r'\1 onwards\2', html)
    if n != 4:
        raise SystemExit(f"build_variants: expected 4 event times, found {n}. Update this script.")
    # drop the Baraat stop, then re-alternate the remaining stops left/right
    html, n = re.subn(r'[ \t]*<li class="stop"[^>]*>(?:(?!</li>).)*?<h3>Baraat</h3>.*?</li>\n', '', html, flags=re.S)
    if n != 1:
        raise SystemExit("build_variants: couldn't find the Baraat stop. Update this script.")
    sides = iter("lr" * 4)
    html = re.sub(r'<li class="stop" data-side="[lr]">', lambda m: f'<li class="stop" data-side="{next(sides)}">', html)
    html = swap(html, "Four celebrations over two days", "Three celebrations over two days", 1)
    html = swap(html, "Add all four to your calendar", "Add all three to your calendar", 1)
    html = swap(html, "the exchange of rings, the Baraat and the wedding itself", "the exchange of rings and the wedding itself", 1)
    html = swap(html, "<b>Baraat and the Wedding</b><small>Thursday evening, Roche Harbour and Arzoo Resorts</small>",
                "<b>The Wedding</b><small>Thursday evening, Arzoo Resorts</small>", 1)
    html = swap(html, "Ring Ceremony, Wednesday evening<br>The Baraat sets off from here on Thursday",
                "Ring Ceremony, Wednesday evening", 1)
    if "Baraat" in html:
        raise SystemExit("build_variants: /k still mentions the Baraat somewhere. Update this script.")
    return html


def without_travel(html):
    # drop "Getting there" and "Between celebrations", and the Travel link in the header
    html, n = re.subn(r'[ \t]*<!-- =+ Getting there =+ -->.*?<section class="explore".*?</section>\n', '', html, flags=re.S)
    if n != 1:
        raise SystemExit("build_variants: couldn't find the travel and explore sections. Update this script.")
    return swap(html, '    <a href="#travel">Travel</a>\n', '', 1)


def write(folder, html):
    out = ROOT / folder / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    banner = "<!-- Generated from rsvp/index.html by _tools/build_variants.py. Edit that file, not this one. -->\n"
    out.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1), encoding="utf-8")
    print("wrote", out.relative_to(ROOT))


write("k/rsvp", without_travel(kishika_side(shared(SOURCE, "k"))))
write("k/rsvp-full", kishika_side(shared(SOURCE, "k", "rsvp-full")))
write("a/rsvp", anshul_first(shared(SOURCE, "a")))
