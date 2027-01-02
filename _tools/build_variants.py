#!/usr/bin/env python3
"""Build every copy of the invitation from _tools/invite.html.

/rsvp is Anshul's two-day invitation, as /a/rsvp but without the Bhaat. Every copy has the photo section.

/k/rsvp is the copy Kishika's family sends: Kishika first, times say "onwards",
there is no Baraat (her guests join at the wedding), and no "Getting there" or
"Between celebrations" sections. /k/rsvp-full is the same with those two sections kept.
/k/rsvp-wedding is /k/rsvp with only the wedding, shown on its own without the road.
/a/rsvp is the copy Anshul's family sends: Anshul and the Chauhan family first, plus
the Bhaat on Thursday morning. /a/rsvp-wedding is Anshul's copy with only the
wedding day, Thursday 28 January: the Baraat and the wedding.
/a-h/rsvp and /a-h/rsvp-wedding are those two pages in Hindi.
All of them load the CSS, JS and pictures from /rsvp, so only the HTML is copied.

Edit _tools/invite.html, then run:  python3 _tools/build_variants.py
(The folder starts with "_" so GitHub Pages does not publish it.)
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = (ROOT / "_tools" / "invite.html").read_text(encoding="utf-8")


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


def shared(html, side, url):
    # pictures, CSS and JS live once, in /rsvp
    html = re.sub(r'(href|src|srcset)="assets/', r'\1="/rsvp/assets/', html)
    html = swap(html, 'href="site.css?', 'href="/rsvp/site.css?', 1)
    html = swap(html, 'src="site.js?', 'src="/rsvp/site.js?', 1)
    html = swap(html, 'content="https://kishuandanshul.com/rsvp/"', f'content="https://kishuandanshul.com/{url}/"', 1)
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


CONTACTS = (
    '    <div class="foot-contact">\n'
    '      <p class="foot-contact-title">For any questions</p>\n'
    '      <ul>\n'
    '        <li><span>Rajendra Kumar Chauhan</span><a href="tel:+919416467240">+91 94164 67240</a></li>\n'
    '        <li><span>Geeta Chauhan</span><a href="tel:+919466051569">+91 94660 51569</a></li>\n'
    '      </ul>\n'
    '    </div>\n'
)


def anshul_side(html, bhaat=True, contacts=True):
    """Anshul first, signed by his parents; with the Bhaat on Thursday morning unless bhaat=False."""
    html = swap(html, "Kishika and Anshul", "Anshul and Kishika")
    html = swap(html, "Kishika &amp; Anshul", "Anshul &amp; Kishika")
    html = swap(html, "With love, the Goyal and Chauhan families", "With love,<br>Geeta and Rajendra Kumar Chauhan", 2)
    # his parents' numbers in the footer, under the sign-off (tap to call)
    if contacts:
        html = swap(html, '    <button class="link-btn" type="button" id="replayEnv">',
                    CONTACTS + '    <button class="link-btn" type="button" id="replayEnv">', 1)
    # the two name blocks in the hero: Kishika's (name + parents), then Anshul's
    hero = (
        r'(?P<k>[ \t]*<p class="f-name"[^>]*>Kishika</p>\n[ \t]*<p class="f-par">daughter of .*?</p>\n)'
        r'(?P<amp>[ \t]*<p class="f-amp".*?</p>\n)'
        r'(?P<a>[ \t]*<p class="f-name"[^>]*>Anshul</p>\n[ \t]*<p class="f-par">son of .*?</p>\n)'
    )
    html = resub(html, hero, lambda m: m["a"] + m["amp"] + m["k"], "hero name blocks")
    # the photo checkerboard (where the page has it): his name on the first tile
    if 'class="photos"' in html:
        html = swap(html, '<span class="ph-name">Kishika</span>', '<span class="ph-name">@@</span>', 1)
        html = swap(html, '<span class="ph-name">Anshul</span>', '<span class="ph-name">Kishika</span>', 1)
        html = swap(html, '<span class="ph-name">@@</span>', '<span class="ph-name">Anshul</span>', 1)
    if not bhaat:
        return html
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
    # her grandparents just under her name, above her parents
    html = swap(html, '<p class="f-name" aria-hidden="true">Kishika</p>\n',
                '<p class="f-name" aria-hidden="true">Kishika</p>\n'
                '      <p class="f-par f-par--gp">granddaughter of <span>Mrs.&nbsp;Veena&nbsp;Goyal</span> &amp; <span>Late&nbsp;Er.&nbsp;Lajpat&nbsp;Rai&nbsp;Goyal</span></p>\n', 1)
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
    # the sign-off in the invitation and the footer breaks after "With love,"
    html = resub(html, r'(<p class="(?:blurb-sign|foot-love)">With love,) ', r'\1<br>', "sign-offs", expect=2)
    if "Baraat" in html:
        raise SystemExit("build_variants: /k still mentions the Baraat somewhere. Update this script.")
    return html


def one_day(html, side):
    """What every wedding-day-only page shares: Thursday 28 January, and a yes/no reply."""
    html = swap(html, f'<html lang="en" data-side="{side}">', f'<html lang="en" data-side="{side}" data-day="20270128">', 1)
    html = swap(html, "on 27 and 28 January 2027", "on 28 January 2027", 1)
    html = swap(html, 'content="27 and 28 January 2027, Chandigarh.', 'content="28 January 2027, Chandigarh.', 1)
    html = swap(html, "27 &amp; 28 January 2027, Chandigarh", "28 January 2027, Chandigarh", 1)
    # only one celebration left to choose, so the choice goes and the reply counts for the wedding
    return resub(html, r'[ \t]*<fieldset class="field">\s*<legend>Which celebrations\?</legend>.*?</fieldset>\n',
                 '          <input type="checkbox" name="events" value="Wedding" checked hidden>\n', "celebrations choice", flags=re.S)


def drop_stops(html, *events):
    for event in events:
        html = resub(html, rf'[ \t]*<li class="stop"[^>]*>(?:(?!</li>).)*?<h3>{event}</h3>.*?</li>\n', '', f"{event} stop", flags=re.S)
    return html


def wedding_day(html):
    # Anshul's copy cut down to Thursday 28 January: the Baraat, then the wedding
    html = one_day(html, "a")
    html = realternate(drop_stops(html, "Haldi", "Ring Ceremony", "Bhaat"))
    html = swap(html, "Two days of music, tradition and togetherness", "A day of music, tradition and togetherness", 1)
    html = swap(html, "From marigold blessings at the Haldi to the exchange of rings, the Bhaat, the Baraat and the wedding itself",
                "From the Baraat to the wedding itself", 1)
    html = swap(html, "Five celebrations over two days, from the Haldi to the wedding.",
                "Thursday, 28 January: the Baraat, and then the wedding.", 1)
    html = swap(html, "Add all five to your calendar", "Add both to your calendar", 1)
    html = swap(html, "Rowden Coast is at Roche Harbour, and Arzoo Resorts is next door, all on Ramgarh Road.",
                "Arzoo Resorts is next door to Roche Harbour, both on Ramgarh Road.", 1)
    html = resub(html, r'[ \t]*<li class="venue">(?:(?!</li>).)*?<h3>Rowden Coast</h3>.*?</li>\n', '', "Rowden Coast venue", flags=re.S)
    html = swap(html, "Ring Ceremony, Wednesday evening<br>Bhaat, Thursday morning<br>The Baraat sets off from here on Thursday evening",
                "The Baraat sets off from here on Thursday evening", 1)
    for gone in ("Haldi", "Ring Ceremony", "Bhaat", "Rowden", "27 January", "Wednesday"):
        if gone in html:
            raise SystemExit(f"build_variants: /a/rsvp-wedding still mentions {gone!r}. Update this script.")
    return html


def kishika_wedding(html):
    """Kishika's copy with only the wedding: one event, so no road or car; the wedding fills the section."""
    html = one_day(html, "k")
    html = drop_stops(html, "Haldi", "Ring Ceremony")
    html = swap(html, "Two days of music, tradition and togetherness", "An evening of music, tradition and togetherness", 1)
    html = swap(html, "From marigold blessings at the Haldi to the exchange of rings and the wedding itself, your presence",
                "From the varmala to the pheras, your presence", 1)
    # the road, the car and the list give way to the wedding alone, inside a palace arch
    m = re.search(r'<div class="stop-pin" aria-hidden="true">\s*(<svg.*?</svg>)\s*</div>.*?<article class="stop-body">(.*?)</article>',
                  html, re.S)
    if not m:
        raise SystemExit("build_variants: wedding stop not found. Update this script.")
    solo = ('    <div class="solo">\n'
            '      <div class="solo-arch">\n'
            f'        <div class="solo-pin" aria-hidden="true">{m[1]}</div>\n'
            f'        <article class="stop solo-body">{m[2]}</article>\n'
            '      </div>\n'
            '    </div>\n')
    html = resub(html, r'[ \t]*<div class="track" id="track">.*?</ol>\n    </div>\n', lambda _: solo, "road and stops", flags=re.S)
    html = swap(html, '<section class="journey" id="celebrations"', '<section class="journey journey--solo" id="celebrations"', 1)
    # the wedding's own name is the section's heading
    html = resub(html, r'[ \t]*<div class="journey-head">.*?</div>\n\n', '', "events heading", flags=re.S)
    html = swap(html, '<h3>The Wedding</h3>', '<h2 id="journeyTitle">The Wedding</h2>', 1)
    html = swap(html, "Add all three to your calendar", "Add it to your calendar", 1)
    html = resub(html, r'<symbol id="carArt".*?</symbol>\n', '', "car drawing", flags=re.S)
    html = without_travel(html)  # as on /k/rsvp
    for gone in ("Haldi", "Ring Ceremony", "Rowden", "27 January", "Wednesday", 'id="track"'):
        if gone in html:
            raise SystemExit(f"build_variants: /k/rsvp-wedding still has {gone!r}. Update this script.")
    return html


def from_her_parents(html):
    # Kishika's pages are signed by her parents, her uncle and aunt, and her brothers
    return swap(html, "With love,<br>the Goyal and Chauhan families",
                "With love,<br>Vibha and Jatinder Goyal<br>Rashmi and Gautam Goel<br>Dikshant, Tanav and Ashmit", 2)


def without_travel(html):
    # drop "Getting there" and "Between celebrations", and the Travel link in the header
    html = resub(html, r'[ \t]*<!-- =+ Getting there =+ -->.*?<section class="explore".*?</section>\n', '',
                 "travel-through-explore block", flags=re.S)
    return swap(html, '    <a href="#travel">Travel</a>\n', '', 1)


# ---------------- Hindi (/a-h/...) ----------------
# Each English text on the page, as written in _tools/invite.html, and its Hindi.
# Whole text runs are matched exactly, so form values and class names are never touched.
HINDI = {
    # page title, link preview and labels for screen readers
    "Anshul and Kishika · Wedding Invitation · Chandigarh": "अंशुल और किशिका · विवाह निमंत्रण · चंडीगढ़",
    "Anshul and Kishika are getting married in Chandigarh on 27 and 28 January 2027. See the celebrations and send your RSVP.":
        "अंशुल और किशिका का शुभ विवाह 27 और 28 जनवरी 2027 को चंडीगढ़ में। समारोहों का विवरण देखें और अपना RSVP भेजें।",
    "Anshul and Kishika are getting married in Chandigarh on 28 January 2027. See the celebrations and send your RSVP.":
        "अंशुल और किशिका का शुभ विवाह 28 जनवरी 2027 को चंडीगढ़ में। विवरण देखें और अपना RSVP भेजें।",
    "27 and 28 January 2027, Chandigarh. See the celebrations and send your RSVP.":
        "27 और 28 जनवरी 2027, चंडीगढ़। समारोहों का विवरण देखें और अपना RSVP भेजें।",
    "28 January 2027, Chandigarh. See the celebrations and send your RSVP.": "28 जनवरी 2027, चंडीगढ़। विवरण देखें और अपना RSVP भेजें।",
    "Wedding invitation": "विवाह निमंत्रण",
    "Tap the seal to open": "खोलने के लिए मुहर को छुएँ",
    "Open the invitation": "निमंत्रण खोलें",
    "Skip": "आगे बढ़ें",
    "Anshul and Kishika, back to top": "अंशुल और किशिका, ऊपर जाएँ",
    "Sections": "अनुभाग",
    "Play music": "संगीत चलाएँ",
    "Events": "कार्यक्रम",
    "Travel": "यात्रा",
    "Painting of Anshul and Kishika on a palace balcony, framed by a checkered wall and lotus flowers":
        "महल के झरोखे में अंशुल और किशिका की चित्रकारी, चारों ओर चौखाने की दीवार और कमल के फूल",
    # hero
    "The wedding invitation of": "शुभ विवाह निमंत्रण",
    "Anshul and Kishika": "अंशुल और किशिका",
    "Anshul": "अंशुल",
    "Kishika": "किशिका",
    "son of": "सुपुत्र",
    "daughter of": "सुपुत्री",
    "Mrs.&nbsp;Geeta": "श्रीमती&nbsp;गीता",
    "Mr.&nbsp;Rajendra&nbsp;Kumar&nbsp;Chauhan": "श्री&nbsp;राजेंद्र&nbsp;कुमार&nbsp;चौहान",
    "Mrs.&nbsp;Vibha": "श्रीमती&nbsp;विभा",
    "Mr.&nbsp;Jatinder&nbsp;Goyal": "श्री&nbsp;जतिंदर&nbsp;गोयल",
    "&amp;": "एवं",
    "See the celebrations": "समारोह देखें",
    # invitation
    "Two days of music, tradition and togetherness": "संगीत, परंपरा और अपनेपन के दो दिन",
    "A day of music, tradition and togetherness": "संगीत, परंपरा और अपनेपन का एक दिन",
    "We are overjoyed to invite our dearest family and friends to Chandigarh this January as Anshul and Kishika begin their life together. From marigold blessings at the Haldi to the exchange of rings, the Bhaat, the Baraat and the wedding itself, your presence is the greatest gift we could ask for.":
        "इस जनवरी, जब अंशुल और किशिका अपने जीवन की नई शुरुआत कर रहे हैं, हम अपने प्रिय परिवारजनों और मित्रों को हर्षपूर्वक चंडीगढ़ आमंत्रित करते हैं। हल्दी के आशीर्वाद से लेकर अंगूठी की रस्म, भात, बारात और विवाह तक, आपकी उपस्थिति ही हमारे लिए सबसे बड़ा उपहार है।",
    "We are overjoyed to invite our dearest family and friends to Chandigarh this January as Anshul and Kishika begin their life together. From the Baraat to the wedding itself, your presence is the greatest gift we could ask for.":
        "इस जनवरी, जब अंशुल और किशिका अपने जीवन की नई शुरुआत कर रहे हैं, हम अपने प्रिय परिवारजनों और मित्रों को हर्षपूर्वक चंडीगढ़ आमंत्रित करते हैं। बारात से लेकर विवाह तक, आपकी उपस्थिति ही हमारे लिए सबसे बड़ा उपहार है।",
    "With love,": "सप्रेम,",
    "For any questions": "किसी भी जानकारी के लिए",
    "Rajendra Kumar Chauhan": "राजेंद्र कुमार चौहान",
    "Geeta Chauhan": "गीता चौहान",
    "Geeta and Rajendra Kumar Chauhan": "गीता एवं राजेंद्र कुमार चौहान",
    # the celebrations
    "The celebrations": "समारोह",
    "Five celebrations over two days, from the Haldi to the wedding.": "दो दिनों में पाँच समारोह, हल्दी से विवाह तक।",
    "Thursday, 28 January: the Baraat, and then the wedding.": "गुरुवार, 28 जनवरी: पहले बारात, फिर विवाह।",
    "Rowden Coast": "राउडन कोस्ट",
    "Roche Harbour": "रोश हार्बर",
    "Arzoo Resorts": "आरज़ू रिसॉर्ट्स",
    "Rowden Coast, Roche Harbour": "राउडन कोस्ट, रोश हार्बर",
    "Wednesday, 27 January": "बुधवार, 27 जनवरी",
    "Thursday, 28 January": "गुरुवार, 28 जनवरी",
    "11:00 am": "सुबह 11:00 बजे",
    "7:00 pm": "शाम 7:00 बजे",
    "5:00 pm": "शाम 5:00 बजे",
    "8:00 pm": "रात 8:00 बजे",
    "Haldi": "हल्दी",
    "Ring Ceremony": "रिंग सेरेमनी",
    "Bhaat": "भात",
    "Baraat": "बारात",
    "The Wedding": "विवाह",
    "Get directions": "रास्ता देखें",
    "Get directions to Rowden Coast, Roche Harbour": "राउडन कोस्ट, रोश हार्बर का रास्ता देखें",
    "Get directions to Rowden Coast": "राउडन कोस्ट का रास्ता देखें",
    "Get directions to Roche Harbour": "रोश हार्बर का रास्ता देखें",
    "Get directions to Arzoo Resorts": "आरज़ू रिसॉर्ट्स का रास्ता देखें",
    "A sunny morning of turmeric, marigolds and blessings from both families.": "हल्दी, गेंदे के फूल और दोनों परिवारों के आशीर्वाद से सजी एक धूप भरी सुबह।",
    "Women: shades of yellow and ivory": "महिलाएँ: पीले और आइवरी रंग",
    "Men: pastel colours": "पुरुष: हल्के पेस्टल रंग",
    "Anshul and Kishika exchange rings, and then the evening turns into a cocktail party with music and dancing.":
        "अंशुल और किशिका एक-दूसरे को अंगूठी पहनाएँगे, और फिर शाम संगीत और नृत्य से भरी कॉकटेल पार्टी में बदल जाएगी।",
    "Wear your dancing shoes": "नाचने वाले जूते पहनकर आइए",
    "and a touch of sparkle": "और थोड़ी चमक भी",
    "Anshul's nanihal, led by his mama, arrives with gifts and blessings for the wedding.":
        "अंशुल का ननिहाल, मामा जी की अगुवाई में, विवाह के लिए उपहार और आशीर्वाद लेकर आएगा।",
    "From Roche Harbour to Arzoo Resorts": "रोश हार्बर से आरज़ू रिसॉर्ट्स तक",
    "Anshul sets out on the ghori to meet his bride, with family, friends and the beat of the dhol beside him.":
        "परिवार, दोस्तों और ढोल की थाप के साथ अंशुल घोड़ी पर अपनी दुल्हन से मिलने निकलेंगे।",
    "The varmala, a festive dinner, and the pheras as the night goes on.": "वरमाला, फिर भव्य रात्रिभोज, और रात ढलते-ढलते फेरे।",
    "Add all five to your calendar": "पाँचों कार्यक्रम अपने कैलेंडर में जोड़ें",
    # photos
    "A few of our favourite moments": "हमारे कुछ प्यारे पल",
    "Walking together down a forest path": "जंगल की पगडंडी पर साथ चलते हुए",
    "Twirling together under the tall pines": "ऊँचे चीड़ों के नीचे साथ झूमते हुए",
    "Sitting together on the grass": "घास पर साथ बैठे हुए",
    "Anshul and Kishika sitting on a log in a pine forest": "चीड़ के जंगल में लकड़ी के लट्ठे पर बैठे अंशुल और किशिका",
    "Add both to your calendar": "दोनों कार्यक्रम अपने कैलेंडर में जोड़ें",
    # RSVP
    "Will you join us?": "क्या आप पधारेंगे?",
    "Please reply by 10 January 2027. One reply for your whole family is perfect.": "कृपया 10 जनवरी 2027 तक उत्तर दें। पूरे परिवार के लिए एक ही उत्तर काफ़ी है।",
    "Your name": "आपका नाम",
    "Phone or email": "फ़ोन या ईमेल",
    "Will you attend?": "क्या आप आएँगे?",
    "Joyfully accept": "सहर्ष स्वीकार",
    "Regretfully decline": "खेद है, नहीं आ पाएँगे",
    "Which celebrations?": "किन समारोहों में आएँगे?",
    "Wednesday morning, Rowden Coast, Roche Harbour": "बुधवार सुबह, राउडन कोस्ट, रोश हार्बर",
    "Wednesday evening, Roche Harbour": "बुधवार शाम, रोश हार्बर",
    "Baraat and the Wedding": "बारात और विवाह",
    "Thursday evening, Roche Harbour and Arzoo Resorts": "गुरुवार शाम, रोश हार्बर और आरज़ू रिसॉर्ट्स",
    "How many of you, including you?": "आपको मिलाकर कुल कितने लोग?",
    "One fewer guest": "एक मेहमान कम",
    "One more guest": "एक मेहमान और",
    "A song for the dance floor": "डांस फ़्लोर के लिए कोई गाना",
    "(optional)": "(वैकल्पिक)",
    "A note for Anshul &amp; Kishika": "अंशुल और किशिका के लिए संदेश",
    "Send RSVP": "RSVP भेजें",
    "Thank you": "धन्यवाद",
    "Add to your calendar": "अपने कैलेंडर में जोड़ें",
    "Change your reply": "अपना उत्तर बदलें",
    # getting there
    "Getting there": "कैसे पहुँचें",
    "Rowden Coast is at Roche Harbour, and Arzoo Resorts is next door, all on Ramgarh Road.":
        "राउडन कोस्ट रोश हार्बर में ही है, और आरज़ू रिसॉर्ट्स उसके बगल में। सभी रामगढ़ रोड पर हैं।",
    "Arzoo Resorts is next door to Roche Harbour, both on Ramgarh Road.": "आरज़ू रिसॉर्ट्स रोश हार्बर के बगल में है। दोनों रामगढ़ रोड पर हैं।",
    "Haldi, Wednesday morning": "हल्दी, बुधवार सुबह",
    "At Roche Harbour": "रोश हार्बर में",
    "Ring Ceremony, Wednesday evening": "रिंग सेरेमनी, बुधवार शाम",
    "Bhaat, Thursday morning": "भात, गुरुवार सुबह",
    "The Baraat sets off from here on Thursday evening": "गुरुवार शाम बारात यहीं से निकलेगी",
    "The Wedding, Thursday evening": "विवाह, गुरुवार शाम",
    "Next door to Roche Harbour": "रोश हार्बर के बगल में",
    "By air": "हवाई मार्ग",
    "Chandigarh International Airport (IXC) has direct flights from most major Indian cities.":
        "भारत के अधिकांश बड़े शहरों से चंडीगढ़ अंतरराष्ट्रीय हवाई अड्डे (IXC) के लिए सीधी उड़ानें हैं।",
    "By train": "रेल मार्ग",
    "The Shatabdi from New Delhi reaches Chandigarh station in about three and a half hours.":
        "नई दिल्ली से शताब्दी एक्सप्रेस लगभग साढ़े तीन घंटे में चंडीगढ़ पहुँचती है।",
    "By road": "सड़क मार्ग",
    "Chandigarh is about five hours from Delhi on NH&nbsp;44.": "दिल्ली से NH&nbsp;44 द्वारा चंडीगढ़ लगभग पाँच घंटे का रास्ता है।",
    "Late January weather": "जनवरी के अंत का मौसम",
    "Days of 15&ndash;19&deg;C and cold evenings around 7&deg;C, with the odd foggy morning. Bring a warm shawl or jacket for the night events.":
        "दिन में 15&ndash;19&deg;C, ठंडी शामें (लगभग 7&deg;C), और कभी-कभी कोहरे वाली सुबह। रात के कार्यक्रमों के लिए गर्म शॉल या जैकेट साथ लाएँ।",
    # between celebrations
    "Between celebrations": "समारोहों के बीच",
    "If you have a free afternoon, these are our favourite corners of Chandigarh.": "अगर कोई दोपहर खाली हो, तो ये हैं चंडीगढ़ की हमारी पसंदीदा जगहें।",
    "Sukhna Lake": "सुखना झील",
    "A wide lake at the foot of the Shivalik hills, lovely for a morning walk or a boat ride.": "शिवालिक की तलहटी में एक विशाल झील, सुबह की सैर या नौका विहार के लिए बढ़िया।",
    "Map": "नक्शा",
    "Rock Garden": "रॉक गार्डन",
    "Nek Chand's sculpture garden, built from broken bangles, tiles and stone.": "नेकचंद का मूर्ति उद्यान, जो टूटी चूड़ियों, टाइलों और पत्थरों से बना है।",
    "Rose Garden": "रोज़ गार्डन",
    "Thirty acres of roses in Sector 16, one of the largest rose gardens in Asia.": "सेक्टर 16 में तीस एकड़ में फैला गुलाबों का बाग़, एशिया के सबसे बड़े रोज़ गार्डनों में से एक।",
    "Sector 17": "सेक्टर 17",
    "The city's open-air shopping plaza, with cafés and ethnic-wear shops for last-minute outfits.":
        "शहर का खुला शॉपिंग प्लाज़ा, जहाँ कैफ़े भी हैं और आख़िरी समय की ख़रीदारी के लिए पारंपरिक परिधानों की दुकानें भी।",
    # footer
    "Anshul &amp; Kishika": "अंशुल और किशिका",
    "27 &amp; 28 January 2027, Chandigarh": "27 और 28 जनवरी 2027, चंडीगढ़",
    "28 January 2027, Chandigarh": "28 जनवरी 2027, चंडीगढ़",
    "Open the envelope again": "लिफ़ाफ़ा फिर से खोलें",
}
# English that may stay on a Hindi page
HINDI_KEEP = re.compile(r"RSVP|IXC|NH&nbsp;44|&[a-z]+;")  # entities such as &nbsp; are not words


def hindi(html):
    """Anshul's page, written in Hindi."""
    html = swap(html, '<html lang="en"', '<html lang="hi"', 1)
    # Amita (names, headings), Laila (reading text) and Mukta (labels) carry the Devanagari text
    html = swap(html, "family=Tiro+Devanagari+Hindi&display=swap", "family=Tiro+Devanagari+Hindi&family=Amita:wght@400;700&family=Laila:wght@400;500&family=Mukta:wght@300;400;600&display=swap", 1)
    # between the two names: "अंशुल संग किशिका"
    html = swap(html, '<p class="f-amp" aria-hidden="true">&amp;</p>', '<p class="f-amp" aria-hidden="true">संग</p>', 1)

    def tr(text):
        lead, core, trail = re.match(r"(\s*)(.*?)(\s*)$", text, re.S).groups()
        return lead + HINDI.get(core, core) + trail

    # text between tags, outside <script> and <style>
    parts = re.split(r"(<script\b.*?</script>|<style\b.*?</style>)", html, flags=re.S)
    for i in range(0, len(parts), 2):
        parts[i] = re.sub(r">([^<>]+)<", lambda m: ">" + tr(m[1]) + "<", parts[i])
        parts[i] = re.sub(r'\b(alt|aria-label|content)="([^"]*)"', lambda m: f'{m[1]}="{tr(m[2])}"', parts[i])
    html = "".join(parts)

    # nothing a guest reads may still be in English
    body = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>", "", html, flags=re.S)
    texts = re.findall(r">([^<>]+)<", body) + re.findall(r'\b(?:alt|aria-label)="([^"]*)"', body)
    texts += re.findall(r'<meta (?:name="description"|property="og:(?:title|description)") content="([^"]*)"', body)
    left = sorted({x.strip() for x in texts if re.search(r"[A-Za-z]{2}", HINDI_KEEP.sub("", x))})
    if left:
        raise SystemExit("build_variants: no Hindi for: " + " | ".join(left))
    return html


def write(folder, html):
    out = ROOT / folder / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    banner = "<!-- Generated from _tools/invite.html by _tools/build_variants.py. Edit that file, not this one. -->\n"
    out.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1), encoding="utf-8")
    print("wrote", out.relative_to(ROOT))


def main_link(html):
    # /rsvp: guests who reply from it are told apart from /a/rsvp in the sheet
    return swap(html, '<html lang="en" data-side="a">', '<html lang="en" data-side="a" data-invited-by="Main link (/rsvp)">', 1)


def from_us(html):
    # /rsvp is Anshul's own link: signed by the couple, not his parents
    html = swap(html, "With love,<br>Geeta and Rajendra Kumar Chauhan", "With love,<br>Anshul and Kishika", 2)
    # the footer already shows our names above the date, so no sign-off there
    return swap(html, '    <p class="foot-love">With love,<br>Anshul and Kishika</p>\n', "", 1)


write("rsvp", from_us(main_link(anshul_side(shared(SOURCE, "a", "rsvp"), bhaat=False, contacts=False))))
write("k/rsvp", from_her_parents(without_travel(kishika_side(shared(SOURCE, "k", "k/rsvp")))))
write("k/rsvp-full", from_her_parents(kishika_side(shared(SOURCE, "k", "k/rsvp-full"))))
write("k/rsvp-wedding", from_her_parents(kishika_wedding(kishika_side(shared(SOURCE, "k", "k/rsvp-wedding")))))
write("a/rsvp", anshul_side(shared(SOURCE, "a", "a/rsvp")))
write("a/rsvp-wedding", wedding_day(anshul_side(shared(SOURCE, "a", "a/rsvp-wedding"))))
write("a-h/rsvp", hindi(anshul_side(shared(SOURCE, "a", "a-h/rsvp"))))
write("a-h/rsvp-wedding", hindi(wedding_day(anshul_side(shared(SOURCE, "a", "a-h/rsvp-wedding")))))
