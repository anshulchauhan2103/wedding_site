#!/usr/bin/env python3
"""Build /a/rsvp, /a/rsvp-wedding, /k/rsvp and /k/rsvp-full from rsvp/index.html.

/k/rsvp is the copy Kishika's family sends: Kishika first, times say "onwards",
there is no Baraat (her guests join at the wedding), and no "Getting there" or
"Between celebrations" sections. /k/rsvp-full is the same with those two sections kept.
/a/rsvp is the copy Anshul's family sends: Anshul and the Chauhan family first, plus
the Bhaat on Thursday morning. /a/rsvp-wedding is Anshul's copy with only the
wedding day, Thursday 28 January: the Bhaat, the Baraat and the wedding.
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


def resub(text, pattern, repl, what, expect=1, flags=0):
    """re.sub that fails loudly unless it matched exactly `expect` times."""
    text, n = re.subn(pattern, repl, text, flags=flags)
    if n != expect:
        raise SystemExit(f"build_variants: expected {expect} {what}, found {n}. Update this script.")
    return text


def shared(html, side, path="rsvp"):
    # pictures, CSS and JS live once, in /rsvp
    html = re.sub(r'(href|src|srcset)="assets/', r'\1="/rsvp/assets/', html)
    html = swap(html, 'href="site.css?', 'href="/rsvp/site.css?', 1)
    html = swap(html, 'src="site.js?', 'src="/rsvp/site.js?', 1)
    html = swap(html, 'content="https://kishuandanshul.com/rsvp/"', f'content="https://kishuandanshul.com/{side}/{path}/"', 1)
    html = swap(html, '<html lang="en">', f'<html lang="en" data-side="{side}">', 1)
    return html


def realternate(html):
    # stops zig-zag along the road: left, right, left...
    sides = iter("lr" * 5)
    return re.sub(r'<li class="stop" data-side="[lr]">', lambda m: f'<li class="stop" data-side="{next(sides)}">', html)


BHAAT = """\
        <li class="stop" data-side="l">
          <div class="stop-pin" aria-hidden="true">
            <svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><ellipse cx="12" cy="16" rx="9" ry="3.2"/><circle cx="8" cy="13.4" r="1.7"/><circle cx="16" cy="13.4" r="1.7"/><path d="M12 13.6c-1.3 0-2-.8-2-1.8 0-1.3 1.2-2 2-3.8.8 1.8 2 2.5 2 3.8 0 1-.7 1.8-2 1.8z"/></g></svg>
          </div>
          <span class="stop-place" aria-hidden="true">Roche Harbour</span>
          <article class="stop-body">
            <p class="stop-when"><time datetime="2027-01-28T11:00+05:30">Thursday, 28 January <span><span class="emo" aria-hidden="true">🕚</span>11:00 am</span></time></p>
            <h3>Bhaat</h3>
            <p class="stop-venue"><span class="emo" aria-hidden="true">📍</span>Roche Harbour</p>
            <p class="stop-map"><a class="map-btn" href="https://share.google/9RLYWoo5myrIhyhZA" target="_blank" rel="noopener" aria-label="Get directions to Roche Harbour"><svg aria-hidden="true"><use href="#pinIcon"/></svg>Get directions</a></p>
            <p>Anshul's nanihal, led by his mama, arrives with gifts and blessings for the wedding.</p>
          </article>
        </li>
"""


def anshul_side(html):
    html = swap(html, "Kishika and Anshul", "Anshul and Kishika")
    html = swap(html, "Kishika &amp; Anshul", "Anshul &amp; Kishika")
    html = swap(html, "the Goyal and Chauhan families", "the Chauhan and Goyal families")
    # the two name blocks in the hero: Kishika's (name + parents), then Anshul's
    hero = (
        r'(?P<k>[ \t]*<p class="f-name"[^>]*>Kishika</p>\n[ \t]*<p class="f-par">daughter of .*?</p>\n)'
        r'(?P<amp>[ \t]*<p class="f-amp".*?</p>\n)'
        r'(?P<a>[ \t]*<p class="f-name"[^>]*>Anshul</p>\n[ \t]*<p class="f-par">son of .*?</p>\n)'
    )
    html = resub(html, hero, lambda m: m["a"] + m["amp"] + m["k"], "hero name blocks")
    # the Bhaat, on Thursday morning, goes just before the Baraat
    html = resub(html, r'^(?=[ \t]*<li class="stop"[^>]*>(?:(?!</li>).)*?<h3>Baraat</h3>)', BHAAT, "Baraat stop",
                 flags=re.S | re.M)
    html = realternate(html)
    html = swap(html, "Four celebrations over two days", "Five celebrations over two days", 1)
    html = swap(html, "Add all four to your calendar", "Add all five to your calendar", 1)
    html = swap(html, "the exchange of rings, the Baraat and the wedding itself", "the exchange of rings, the Bhaat, the Baraat and the wedding itself", 1)
    return swap(html, "Ring Ceremony, Wednesday evening<br>The Baraat sets off from here on Thursday",
                "Ring Ceremony, Wednesday evening<br>Bhaat, Thursday morning<br>The Baraat sets off from here on Thursday evening", 1)


def kishika_side(html):
    # "11:00 am" -> "11:00 am onwards" on every event time
    html = resub(html, r'(</span>\d{1,2}:\d\d [ap]m)(</span></time>)', r'\1 onwards\2', "event times", expect=4)
    # drop the Baraat stop, then re-alternate the remaining stops left/right
    html = resub(html, r'[ \t]*<li class="stop"[^>]*>(?:(?!</li>).)*?<h3>Baraat</h3>.*?</li>\n', '', "Baraat stop", flags=re.S)
    html = realternate(html)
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


def wedding_day(html):
    # Anshul's copy cut down to Thursday 28 January
    html = swap(html, '<html lang="en" data-side="a">', '<html lang="en" data-side="a" data-day="20270128">', 1)
    for event in ("Haldi", "Ring Ceremony"):
        html = resub(html, rf'[ \t]*<li class="stop"[^>]*>(?:(?!</li>).)*?<h3>{event}</h3>.*?</li>\n', '', f"{event} stop", flags=re.S)
    html = realternate(html)
    html = swap(html, "on 27 and 28 January 2027", "on 28 January 2027", 1)
    html = swap(html, 'content="27 and 28 January 2027, Chandigarh.', 'content="28 January 2027, Chandigarh.', 1)
    html = swap(html, "27 &amp; 28 January 2027, Chandigarh", "28 January 2027, Chandigarh", 1)
    html = swap(html, "Two days of music, tradition and togetherness", "A day of music, tradition and togetherness", 1)
    html = swap(html, "From marigold blessings at the Haldi to the exchange of rings, the Bhaat, the Baraat and the wedding itself",
                "From the Bhaat in the morning to the Baraat and the wedding itself", 1)
    html = swap(html, "Five celebrations over two days, from the Haldi to the wedding.",
                "Three celebrations on Thursday, 28 January, from the Bhaat to the wedding.", 1)
    html = swap(html, "Add all five to your calendar", "Add all three to your calendar", 1)
    # only one celebration left to choose, so the choice goes and the reply counts for the wedding
    html = resub(html, r'[ \t]*<fieldset class="field">\s*<legend>Which celebrations\?</legend>.*?</fieldset>\n',
                 '          <input type="checkbox" name="events" value="Wedding" checked hidden>\n', "celebrations choice", flags=re.S)
    html = swap(html, "Rowden Coast is at Roche Harbour, and Arzoo Resorts is next door, all on Ramgarh Road.",
                "Arzoo Resorts is next door to Roche Harbour, both on Ramgarh Road.", 1)
    html = resub(html, r'[ \t]*<li class="venue">(?:(?!</li>).)*?<h3>Rowden Coast</h3>.*?</li>\n', '', "Rowden Coast venue", flags=re.S)
    html = swap(html, "Ring Ceremony, Wednesday evening<br>Bhaat, Thursday morning<br>The Baraat sets off from here on Thursday evening",
                "Bhaat, Thursday morning<br>The Baraat sets off from here that evening", 1)
    for gone in ("Haldi", "Ring Ceremony", "Rowden", "27 January", "Wednesday"):
        if gone in html:
            raise SystemExit(f"build_variants: /a/rsvp-wedding still mentions {gone!r}. Update this script.")
    return html


def without_travel(html):
    # drop "Getting there" and "Between celebrations", and the Travel link in the header
    html = resub(html, r'[ \t]*<!-- =+ Getting there =+ -->.*?<section class="explore".*?</section>\n', '',
                 "travel-through-explore block", flags=re.S)
    return swap(html, '    <a href="#travel">Travel</a>\n', '', 1)


def write(folder, html):
    out = ROOT / folder / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    banner = "<!-- Generated from rsvp/index.html by _tools/build_variants.py. Edit that file, not this one. -->\n"
    out.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1), encoding="utf-8")
    print("wrote", out.relative_to(ROOT))


write("k/rsvp", without_travel(kishika_side(shared(SOURCE, "k"))))
write("k/rsvp-full", kishika_side(shared(SOURCE, "k", "rsvp-full")))
write("a/rsvp", anshul_side(shared(SOURCE, "a")))
write("a/rsvp-wedding", wedding_day(anshul_side(shared(SOURCE, "a", "rsvp-wedding"))))
