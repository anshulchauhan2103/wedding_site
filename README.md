# kishuandanshul.com — Save the Date 💍

Save-the-date website for Kishika & Anshul's wedding — **27–28 January 2027, Chandigarh**.

Hosted on GitHub Pages at [kishuandanshul.com](https://kishuandanshul.com).

## Pages

| Path | What it is |
|---|---|
| `/` | Save-the-date, links guests on to the invitation |
| `/rsvp` | Anshul's two-day invitation, as `/a/rsvp` but without the Bhaat |
| `/a/rsvp` | The copy Anshul's family sends: Anshul and the Chauhan family first, plus the Bhaat on Thursday at 11 am (`/a` opens it) |
| `/a/rsvp-wedding` | Anshul's copy with only the wedding day, Thursday 28 January: Baraat and Wedding (no Bhaat) |
| `/a-h/rsvp` | `/a/rsvp` in Hindi (`/a-h` opens it) |
| `/a-h/rsvp-wedding` | `/a/rsvp-wedding` in Hindi |
| `/k/rsvp` | The copy Kishika's family sends: Kishika first, times say "onwards", no Baraat, no travel or Chandigarh sections (`/k` opens it) |
| `/k/rsvp-full` | Kishika's copy with the "Getting there" and "Between celebrations" sections kept |
| `/k/rsvp-wedding` | Kishika's copy with only the wedding (Thursday 28 January, Arzoo Resorts), shown on its own in an arch instead of the road; yes/no RSVP |
| `/invite` | The earlier one-page invitation (gold timeline style) |
| `/rsvp-old` | Copy of the RSVP site before the December 2026 redesign |

Every invitation page, `/rsvp` included, is built from `_tools/invite.html` and shares `rsvp/site.css`, `rsvp/site.js` and `rsvp/assets/` (photos in `rsvp/assets/photos/`); bump the `?v=` on the CSS and JS links in `_tools/invite.html` after editing them so phones load the new files. Every invitation has the photo section (checkerboard of the pre-wedding shoot, then one photo in a palace arch) before the celebrations. Background music is `rsvp/assets/music/song.m4a` (Vaaroon); it starts with the tap that opens the envelope and the note button in the header turns it off. RSVPs go to the Google Sheet through `rsvp/apps-script.gs`: Anshul's pages (`/rsvp`, `/a`, `/a-h`) to the tab "anshul", Kishika's pages (`/k`) to the tab "kishika"; the "Invited by" column says which link the guest used.

`rsvp/`, `a/rsvp/`, `a/rsvp-wedding/`, `a-h/rsvp/`, `a-h/rsvp-wedding/`, `k/rsvp/`, `k/rsvp-full/` and `k/rsvp-wedding/` are generated. After editing `_tools/invite.html`, run `python3 _tools/build_variants.py` to rebuild them. The Hindi text lives in the `HINDI` table in that script; the build stops if any English is left untranslated.

## Editing the save-the-date

| What | Where |
|---|---|
| Names, dates, city, message | `index.html` |
| Colors, fonts, layout | `style.css` |
| Countdown target date | `script.js` (`WEDDING` constant) |
| Background photo | `bg.jpg` (desktop) / `bg-mobile.jpg` (phones) |
| WhatsApp link-preview card | `og-image.png` |

Push to `main` and GitHub Pages redeploys automatically in about a minute.

## Preview locally

```bash
python3 -m http.server 8642
# open http://localhost:8642
```

Photo: [Unsplash](https://unsplash.com/photos/1441974231531-c6227db76b6e) (free license).
