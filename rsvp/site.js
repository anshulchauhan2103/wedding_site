(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxq17aoDWX-8Q_P5vSdJC7w_u4KucB4SOV6nvkR1ilF9n14vId_sJPozNpyU2JfZz6f/exec';
  // /a/rsvp is the copy Anshul's family sends (his name first), /k/rsvp is Kishika's
  const SIDE = html.dataset.side || '';
  // /a-h/... are Anshul's pages in Hindi (<html lang="hi">); t('English', 'हिन्दी') picks the page's language
  const HI = html.lang === 'hi';
  const t = (en, hi) => (HI ? hi : en);
  const COUPLE_EN = SIDE === 'a' ? 'Anshul and Kishika' : 'Kishika and Anshul';
  const COUPLE = t(COUPLE_EN, SIDE === 'a' ? 'अंशुल और किशिका' : 'किशिका और अंशुल');
  // the wedding-day-only pages carry data-day="20270128" on <html>
  const INVITED_BY = html.dataset.invitedBy || ({ a: "Anshul's family", k: "Kishika's family" }[SIDE] || 'Main link') +
    (html.dataset.day ? ' (wedding day)' : '') + (HI ? ' (Hindi)' : '');
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => setTimeout(r, 1600))
  ]);
  // an "x y" pair for SVG path data, to one decimal place
  const xy = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  // the element an in-page link such as "#rsvp" points to, if there is one
  const hashTarget = hash => (hash.length > 1 ? document.getElementById(hash.slice(1)) : null);

  /* ---------------- Envelope ---------------- */
  const env = $('#env');
  const archSvgs = $$('.env-arch');

  // A cusped (Mughal) arch: scalloped lobes rising to a pointed crown.
  function archD(W, H, inset) {
    const aw = Math.min(W * (W < 600 ? 0.74 : 0.6), 560) - inset * 2;
    const cx = W / 2;
    const left = cx - aw / 2;
    const top = Math.max(H * 0.1, 58) + inset;
    const spring = top + aw * 0.5;
    const bottom = H - Math.max(H * 0.07, 40) - inset;
    // base curve of the left half: a cubic Bézier from the springing point up to the crown
    const c0 = [left, spring], c1 = [left, spring - aw * 0.36], c2 = [cx - aw * 0.2, top + aw * 0.06], c3 = [cx, top];
    const baseAt = t => {
      const u = 1 - t;
      const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;
      return [
        w0 * c0[0] + w1 * c1[0] + w2 * c2[0] + w3 * c3[0],
        w0 * c0[1] + w1 * c1[1] + w2 * c2[1] + w3 * c3[1]
      ];
    };
    const lobes = 4;
    const pts = [];
    for (let i = 0; i <= lobes; i++) pts.push(baseAt((i / lobes) * 0.78));
    const crown = baseAt(1);
    const last = pts[pts.length - 1];
    const qx = last[0] + (crown[0] - last[0]) * 0.55, qy = last[1] - 4; // control point into the crown
    // each lobe is a circular arc with a radius just over half its chord, a little flatter than a semicircle
    const lobeRadius = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.56;
    const arcTo = (r, x, y) => `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${xy(x, y)}`;

    let d = `M${xy(left, bottom)}L${xy(left, spring)}`;
    for (let i = 1; i < pts.length; i++) {
      d += arcTo(lobeRadius(pts[i - 1], pts[i]), pts[i][0], pts[i][1]);
    }
    d += `Q${xy(qx, qy)} ${xy(crown[0], crown[1])}`;
    // mirror to the right half
    const mirror = x => 2 * cx - x;
    d += `Q${xy(mirror(qx), qy)} ${xy(mirror(last[0]), last[1])}`;
    for (let i = pts.length - 2; i >= 0; i--) {
      d += arcTo(lobeRadius(pts[i + 1], pts[i]), mirror(pts[i][0]), pts[i][1]);
    }
    d += `L${xy(mirror(left), bottom)}`;
    return { d, top, spring, bottom };
  }

  function layoutEnvelope() {
    if (!env || env.hidden) return;
    const W = env.clientWidth, H = env.clientHeight;
    const outer = archD(W, H, 0), inner = archD(W, H, 7);
    const rect = inset => `M${inset} ${inset}H${W - inset}V${H - inset}H${inset}Z`;
    // a slightly darker panel inside the arch keeps the words calm on the embossed paper
    const fill = `${outer.d}Z`;
    // gold linework: a double frame around the doors, and the arch drawn twice
    const lines = `${rect(14)} ${rect(19)} ${outer.d} ${inner.d}`;
    archSvgs.forEach(svg => {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.querySelector('.env-fill').setAttribute('d', fill);
      svg.querySelector('.env-line').setAttribute('d', lines);
    });
    const crownY = Math.round(outer.top + (outer.spring - outer.top) * 0.5);
    env.style.setProperty('--crown-y', crownY + 'px');
    let seal = Math.round(Math.min(Math.max(W * 0.36, 132), 190));
    // the seal sits below the Ganesha, शुभ विवाह and the shloka, and it and "Tap the seal to open"
    // stay on screen even when the phone is turned sideways: on a short screen the seal shrinks
    // (never below a comfortable 84px) and, if it must, the words move up
    const vivah = $('.env-vivah', env);
    const room = H - 14 - 46; // the seal's lowest edge, leaving space for the hint below it
    let textEnd = 0;
    if (vivah) {
      const th = vivah.offsetHeight;
      let top = crownY - 80;
      if (top + th + 6 + seal > room) {
        seal = Math.max(84, Math.min(seal, room - (top + th + 6)));
        if (top + th + 6 + seal > room) top = Math.max(10, room - seal - 6 - th);
        env.style.setProperty('--vivah-top', Math.round(top) + 'px');
      } else {
        env.style.removeProperty('--vivah-top');
      }
      textEnd = top + th;
    }
    const sealY = Math.round(Math.min(Math.max(H * 0.545, outer.spring + seal, textEnd + seal / 2 + 6), room - seal / 2));
    env.style.setProperty('--seal', seal + 'px');
    env.style.setProperty('--seal-y', sealY + 'px');
  }

  /* ---------------- Background music: starts with the tap that opens the envelope ---------------- */
  const music = (() => {
    const audio = $('#bgm'), btn = $('#music');
    if (!audio || !btn) return { start() {} };
    const KEY = 'ka-music';
    let on = false, fade = 0;
    const pref = () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } };
    const keep = v => { try { sessionStorage.setItem(KEY, v); } catch (e) {} };
    function show() {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on);
      btn.setAttribute('aria-label', on ? t('Pause music', 'संगीत रोकें') : t('Play music', 'संगीत चलाएँ'));
    }
    function ramp(to, done) { // a soft fade in and out (phones that fix the volume simply start and stop)
      clearInterval(fade);
      fade = setInterval(() => {
        const v = audio.volume + (to > audio.volume ? 0.05 : -0.05);
        if ((to > audio.volume && v >= to) || (to <= audio.volume && v <= to)) {
          audio.volume = Math.max(0, Math.min(1, to)); clearInterval(fade); if (done) done();
        } else audio.volume = Math.max(0, Math.min(1, v));
      }, 70);
    }
    function play() {
      audio.volume = 0;
      const p = audio.play();
      on = true; show();
      if (p) p.then(() => ramp(0.5)).catch(() => { on = false; show(); });
    }
    function stop() { on = false; show(); ramp(0, () => audio.pause()); }
    // the button appears only once the song file is there
    fetch(audio.src, { method: 'HEAD' }).then(r => { if (r.ok) btn.hidden = false; }).catch(() => {});
    btn.addEventListener('click', () => { if (on) { stop(); keep('off'); } else { play(); keep('on'); } });
    document.addEventListener('visibilitychange', () => {
      if (!on) return;
      if (document.hidden) audio.pause(); else audio.play().catch(() => {});
    });
    show();
    return { start() { if (pref() !== 'off') play(); } };
  })();

  let opening = false;
  function finishOpen() {
    env.hidden = true;
    env.className = 'env';
    html.classList.remove('env-on');
    try { sessionStorage.setItem('ka-opened', '1'); } catch (e) {}
    journey.refresh();
    const target = hashTarget(location.hash);
    if (target) target.scrollIntoView();
  }
  function openEnvelope() {
    if (opening) return;
    opening = true;
    music.start(); // inside the guest's tap, so the phone allows the sound
    if (reduceMotion) {
      env.classList.add('is-pressed', 'is-open');
      setTimeout(finishOpen, 420);
      return;
    }
    env.classList.add('is-pressed');
    if (document.activeElement && env.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => env.classList.add('is-lifted'), 160);
    setTimeout(() => {
      // the seal leaves whole and glides to the monogram in the header as the doors part
      const seal = $('.env-seal-art', env);
      const mark = $('.bar-mark svg').getBoundingClientRect();
      env.style.setProperty('--fly-x', (mark.left + mark.width / 2 - (seal.offsetLeft + seal.offsetWidth / 2)) + 'px');
      env.style.setProperty('--fly-y', (mark.top + mark.height / 2 - (seal.offsetTop + seal.offsetHeight / 2)) + 'px');
      env.style.setProperty('--fly-s', (mark.width * 1.25 / seal.offsetWidth).toFixed(3));
      env.classList.add('is-flying', 'is-open');
      html.classList.remove('env-on'); // lets the painting settle while the doors part
    }, 620);
    setTimeout(finishOpen, 620 + 1650);
  }
  // Skip (and Esc) close the envelope at once: no doors, no seal flight, no music
  function skipEnvelope() {
    if (opening) return;
    opening = true;
    html.classList.add('env-skipped'); // the painting doesn't settle either
    finishOpen();
    const mark = $('.bar-mark');
    if (mark) mark.focus({ preventScroll: true });
  }
  function showEnvelope() {
    opening = false;
    html.classList.remove('env-skipped');
    window.scrollTo({ top: 0, behavior: 'instant' });
    html.classList.remove('env-seen');
    env.hidden = false;
    env.className = 'env';
    html.classList.add('env-on');
    layoutEnvelope();
    requestAnimationFrame(() => requestAnimationFrame(() => env.classList.add('is-ready')));
    $('#envSeal').focus({ preventScroll: true });
  }

  if (env) {
    if (html.classList.contains('env-on')) {
      layoutEnvelope();
      fontsReady.then(() => { layoutEnvelope(); requestAnimationFrame(() => env.classList.add('is-ready')); });
      const g = $('.env-ganesh', env);
      if (g && !g.complete) g.addEventListener('load', layoutEnvelope);
    } else {
      env.hidden = true;
    }
    $('#envSeal').addEventListener('click', openEnvelope);
    $('#envSkip').addEventListener('click', skipEnvelope);
    document.addEventListener('keydown', e => {
      if (!env.hidden && e.key === 'Escape') skipEnvelope();
    });
    addEventListener('resize', layoutEnvelope);
    $('#replayEnv').addEventListener('click', showEnvelope);
  }

  /* ---------------- In-page links scroll smoothly (only when tapped) ---------------- */
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    const target = hashTarget(hash);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', hash);
  });

  /* ---------------- Countdown ---------------- */
  (function countdown() {
    const el = $('#countdown');
    if (!el) return;
    const start = new Date('2027-01-27T11:00:00+05:30').getTime();
    const end = new Date('2027-01-29T03:00:00+05:30').getTime();
    const now = Date.now();
    // count calendar days in India, so the number changes at midnight IST
    const istDay = t => Math.floor((t + 5.5 * 3600000) / 86400000);
    const days = istDay(start) - istDay(now);
    if (now >= end) el.textContent = 'Thank you for celebrating with us';
    else if (now >= start) el.textContent = 'The celebrations have begun';
    else if (days <= 0) el.textContent = 'Today';
    else if (days === 1) el.textContent = 'Tomorrow';
    else el.textContent = `${days} days to go`;
  })();

  /* ---------------- The journey: a car drives the road between events ---------------- */
  const journey = (() => {
    const track = $('#track');
    if (!track) return { refresh() {} };
    const road = $('#road');
    const paths = $$('path', road);
    const done = $('.road-done', road);
    const car = $('#car');
    const stops = $$('.stop', track);
    const pins = stops.map(s => $('.stop-pin', s));

    let samples = [], total = 0, pinLens = [], trackTop = 0, endY = 0;
    let carY = null, raf = 0, visible = false;

    function curve(points) {
      let d = `M${xy(points[0].x, points[0].y)}`;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        // control points straight below a and above b: the road leaves and arrives heading down the page
        const k = (b.y - a.y) * 0.5;
        if (Math.abs(a.x - b.x) < 0.5) d += `L${xy(b.x, b.y)}`;
        else d += `C${xy(a.x, a.y + k)} ${xy(b.x, b.y - k)} ${xy(b.x, b.y)}`;
      }
      return d;
    }

    function layout() {
      const tr = track.getBoundingClientRect();
      if (!tr.width) return;
      trackTop = tr.top + scrollY;
      const W = tr.width, H = tr.height;
      road.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // pin centres and stop extents, relative to the track
      const pinPoints = pins.map(p => {
        const r = p.getBoundingClientRect();
        return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
      });
      const stopBoxes = stops.map(s => {
        const r = s.getBoundingClientRect();
        return { top: r.top - tr.top, bottom: r.bottom - tr.top, side: s.dataset.side };
      });
      const wiggle = W >= 860 ? 54 : 8;
      const waypoints = [{ x: W / 2, y: 0 }];
      pinPoints.forEach((p, i) => {
        waypoints.push(p);
        if (i < pinPoints.length - 1) {
          const box = stopBoxes[i];
          const inward = box.side === 'l' ? 1 : -1;
          const mid = p.y + (box.bottom - p.y) * 0.55;
          waypoints.push({ x: p.x - inward * wiggle, y: mid });
          waypoints.push({ x: p.x, y: Math.max(box.bottom - 12, mid + 20) });
          waypoints.push({ x: pinPoints[i + 1].x, y: stopBoxes[i + 1].top + 8 });
        } else {
          waypoints.push({ x: p.x, y: Math.min(H - 4, p.y + 90) });
        }
      });
      const d = curve(waypoints);
      paths.forEach(pth => pth.setAttribute('d', d));
      total = done.getTotalLength();
      const n = Math.max(200, Math.ceil(total / 3));
      samples = new Array(n + 1);
      for (let j = 0; j <= n; j++) {
        const l = (j / n) * total;
        const pt = done.getPointAtLength(l);
        samples[j] = { x: pt.x, y: pt.y, l };
      }
      pinLens = pinPoints.map(p => sampleAtY(p.y).l);
      endY = pinPoints[pinPoints.length - 1].y;
      done.style.strokeDasharray = `${total} ${total}`;
      carY = null;
      tick();
    }

    // The road only ever runs down the page, so the samples are sorted by y: binary search them.
    function sampleAtY(y) {
      let lo = 0, hi = samples.length - 1;
      if (y <= samples[0].y) return withAngle(0, 0);
      if (y >= samples[hi].y) return withAngle(hi, 0);
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].y < y) lo = mid; else hi = mid;
      }
      const a = samples[lo], b = samples[hi];
      const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
      return withAngle(lo, t);
    }
    function withAngle(j, t) {
      const a = samples[j], b = samples[Math.min(j + 1, samples.length - 1)];
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, l = a.l + (b.l - a.l) * t;
      const p = samples[Math.max(0, j - 3)], q = samples[Math.min(samples.length - 1, j + 4)];
      const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      return { x, y, l, ang };
    }

    function targetY() {
      const y = scrollY + innerHeight * 0.56 - trackTop;
      return Math.min(Math.max(y, 0), endY);
    }

    function render(y) {
      const s = sampleAtY(y);
      const w = car.offsetWidth, h = car.offsetHeight;
      car.style.transform = `translate3d(${(s.x - w / 2).toFixed(2)}px, ${(s.y - h / 2).toFixed(2)}px, 0) rotate(${(s.ang + 90).toFixed(2)}deg)`;
      done.style.strokeDashoffset = (total - s.l).toFixed(1);
      pins.forEach((p, i) => p.classList.toggle('is-reached', s.l >= pinLens[i] - 1));
    }

    function tick() {
      raf = 0;
      if (!samples.length) return;
      const goal = targetY();
      if (carY === null || reduceMotion) carY = goal;
      else carY += (goal - carY) * 0.14;
      if (Math.abs(goal - carY) < 0.25) carY = goal;
      render(carY);
      if (carY !== goal) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(tick); }

    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }, { rootMargin: '200px 0px' }).observe(track);
    addEventListener('scroll', kick, { passive: true });
    let layoutFrame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(layout);
    }).observe(track);
    fontsReady.then(layout);
    addEventListener('load', layout);

    return { refresh: layout };
  })();

  /* ---------------- Calendar (.ics) ---------------- */
  const EVENTS = [
    { name: 'Haldi', hi: 'हल्दी', start: '20270127T053000Z', end: '20270127T083000Z', where: 'Rowden Coast, Roche Harbour, Ramgarh Road, Chandigarh' },
    { name: 'Ring Ceremony and cocktails', hi: 'रिंग सेरेमनी और कॉकटेल', start: '20270127T133000Z', end: '20270127T183000Z', where: 'Roche Harbour, Ramgarh Road, Chandigarh' },
    { name: 'Bhaat', hi: 'भात', start: '20270128T053000Z', end: '20270128T083000Z', where: 'Roche Harbour, Ramgarh Road, Chandigarh' },
    { name: 'Baraat', hi: 'बारात', start: '20270128T113000Z', end: '20270128T143000Z', where: 'From Roche Harbour to Arzoo Resorts, Ramgarh Road, Chandigarh' },
    { name: 'The Wedding', hi: 'विवाह', start: '20270128T143000Z', end: '20270128T193000Z', where: 'Arzoo Resorts, Ramgarh Road, Chandigarh' }
  ];
  // only the events this page shows, matched on their start time ("2027-01-27T11:00+05:30" -> "20270127T053000Z")
  const shownStarts = $$('.stop time').map(el => new Date(el.dateTime).toISOString().replace(/[-:]|\.\d+/g, ''));
  const PAGE_EVENTS = EVENTS.filter(e => shownStarts.includes(e.start));
  function downloadIcs() {
    const esc = s => s.replace(/([,;\\])/g, '\\$1');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${COUPLE_EN}//Wedding//EN`, 'CALSCALE:GREGORIAN'];
    PAGE_EVENTS.forEach((e, i) => {
      lines.push('BEGIN:VEVENT', `UID:kishika-anshul-${i}@kishuandanshul.com`, `DTSTAMP:${stamp}`,
        `DTSTART:${e.start}`, `DTEND:${e.end}`, `SUMMARY:${esc(`${t(e.name, e.hi)} · ${COUPLE.replace(' and ', ' & ')}`)}`,
        `LOCATION:${esc(e.where)}`, `URL:https://kishuandanshul.com${location.pathname}`, 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${COUPLE_EN.replace(/ /g, '-')}-wedding.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $$('[data-ics]').forEach(b => b.addEventListener('click', downloadIcs));

  /* ---------------- RSVP ---------------- */
  const form = $('#rsvpForm');
  if (form) {
    const STORE = 'ka_wedding_rsvp_v2';
    const LABELS = {
      'Haldi': t('Haldi', 'हल्दी'),
      'Engagement & Cocktail': t('Ring Ceremony', 'रिंग सेरेमनी'),
      'Wedding': SIDE === 'k' ? 'The Wedding' : t('Baraat and the Wedding', 'बारात और विवाह')
    };
    const sent = $('#sent');
    const errEl = $('#formError');
    const btn = $('#sendBtn');
    const ifYes = $('#ifYes');
    const guests = $('#fGuests');

    const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
    const save = v => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {} };
    // the number in the guests box, moved by `step` and kept between 1 and 15
    const guestCount = (step = 0) => Math.min(15, Math.max(1, (parseInt(guests.value, 10) || 1) + step));

    function syncAttending() {
      ifYes.hidden = form.attending.value !== 'yes';
    }
    form.addEventListener('change', e => { if (e.target.name === 'attending') syncAttending(); });
    $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
      guests.value = guestCount(Number(b.dataset.step));
    }));

    function showError(msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
    }

    function showSent(rec, isNew) {
      const yes = rec.attending === 'yes';
      const first = (rec.name || '').split(/\s+/)[0];
      $('#sentTitle').textContent = `${t('Thank you', 'धन्यवाद')}, ${first}${yes ? '!' : ''}`;
      if (yes) {
        $('#sentText').textContent = rec.guests > 1
          ? t(`Your RSVP for ${rec.guests} is in. ${COUPLE} can't wait to celebrate with you all.`,
              `${rec.guests} लोगों का आपका RSVP मिल गया। ${COUPLE} आप सबके साथ जश्न मनाने के लिए उत्सुक हैं।`)
          : t(`Your RSVP is in. ${COUPLE} can't wait to celebrate with you.`,
              `आपका RSVP मिल गया। ${COUPLE} आपके साथ जश्न मनाने के लिए उत्सुक हैं।`);
      } else {
        $('#sentText').textContent = t("We'll miss you, and we're grateful for your blessings.",
          'हमें आपकी कमी खलेगी। आपके आशीर्वाद के लिए आभार।');
      }
      const list = $('#sentEvents');
      list.innerHTML = '';
      if (yes) {
        rec.events.forEach(v => {
          const li = document.createElement('li');
          li.textContent = LABELS[v] || v;
          list.appendChild(li);
        });
      }
      $('#sentIcs').hidden = !yes;
      form.hidden = true;
      sent.hidden = false;
      sent.classList.remove('is-new');
      if (isNew) {
        sent.focus({ preventScroll: true });
        revealSent();
      }
    }

    // After a send the form folds away and the thank-you can end up above the screen. Scroll it to
    // just under the sticky header, then play the wax-seal stamp so the guest sees it land.
    // (A reply restored from an earlier visit is shown where it is, without scrolling.)
    function revealSent() {
      const stamp = () => {
        sent.classList.remove('is-waiting');
        void sent.offsetWidth; // restart the animation
        sent.classList.add('is-new');
      };
      const bar = $('#bar');
      const barH = bar ? bar.getBoundingClientRect().bottom : 0;
      const r = sent.getBoundingClientRect();
      const inView = r.top >= barH + 4 && r.top + Math.min(r.height, 240) <= innerHeight;
      if (inView) { stamp(); return; }
      sent.classList.add('is-waiting');
      const top = Math.max(0, scrollY + r.top - barH - 18);
      if (reduceMotion) { scrollTo(0, top); stamp(); return; }
      // stamp once the page has arrived (folding the form can fire an early scrollend, so check where we are)
      const goal = Math.min(top, document.documentElement.scrollHeight - innerHeight);
      let done = false;
      const finish = force => {
        if (done || (force !== true && Math.abs(scrollY - goal) > 3)) return;
        done = true;
        removeEventListener('scroll', finish);
        removeEventListener('scrollend', finish);
        stamp();
      };
      addEventListener('scroll', finish, { passive: true });
      addEventListener('scrollend', finish);
      setTimeout(() => finish(true), 1600); // in case the page can't get all the way there
      scrollTo({ top, behavior: 'smooth' });
    }

    $('#editRsvp').addEventListener('click', () => {
      const rec = read();
      if (rec) {
        form.name.value = rec.name || '';
        form.contact.value = rec.contact || '';
        $$('input[name="attending"]', form).forEach(r => { r.checked = r.value === (rec.attending || 'yes'); });
        $$('input[name="events"]', form).forEach(c => { c.checked = (rec.events || []).includes(c.value); });
        guests.value = rec.guests || 1;
        form.song.value = rec.song || '';
        form.note.value = rec.note || '';
      }
      syncAttending();
      sent.hidden = true;
      form.hidden = false;
      form.name.focus();
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      errEl.hidden = true;
      const name = form.name.value.trim();
      const contact = form.contact.value.trim();
      const attending = form.attending.value;
      const yes = attending === 'yes';
      const events = $$('input[name="events"]:checked', form).map(c => c.value);
      if (!name) { showError(t('Please add your name.', 'कृपया अपना नाम लिखें।')); form.name.focus(); return; }
      if (!contact) { showError(t('Please add a phone number or email so we can reach you.', 'कृपया फ़ोन नंबर या ईमेल लिखें, ताकि हम आपसे संपर्क कर सकें।')); form.contact.focus(); return; }
      if (yes && !events.length) { showError(t('Choose at least one celebration you can attend.', 'कम से कम एक समारोह चुनें जिसमें आप आ सकें।')); return; }
      const rec = {
        name, contact, attending,
        guests: yes ? guestCount() : 0,
        song: yes ? form.song.value.trim() : '',
        note: form.note.value.trim(),
        events: yes ? events : [],
        invitedBy: INVITED_BY,
        side: SIDE || 'a' // which family's tab in the sheet
      };
      btn.disabled = true;
      btn.textContent = t('Sending…', 'भेजा जा रहा है…');
      try {
        const res = await fetch(SHEET_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ type: 'rsvp', ...rec })
        });
        const out = await res.json();
        if (!out.ok) throw new Error(out.error || 'not accepted');
      } catch (err) {
        showError(t("Your RSVP didn't go through. Check your connection and try again.", 'आपका RSVP नहीं जा सका। अपना इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।'));
        return;
      } finally {
        btn.disabled = false;
        btn.textContent = t('Send RSVP', 'RSVP भेजें');
      }
      save(rec);
      showSent(rec, true);
    });

    syncAttending();
    const saved = read();
    if (saved && saved.name) showSent(saved, false);
  }

  /* ---------------- Photos: each 2x2 block of the checkerboard opens along its diagonals ---------------- */
  const photos = $('.photos');
  if (photos && !reduceMotion && 'IntersectionObserver' in window) {
    photos.classList.add('ph-js');
    // a 2x2 block uses display: contents, so watch its first square and mark the block
    const units = $$('.ph-block, .ph-big, .ph-window', photos);
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.phUnit.classList.add('is-in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -18% 0px', threshold: 0.2 });
    units.forEach(u => {
      const t = u.classList.contains('ph-block') ? u.firstElementChild : u;
      t.phUnit = u;
      io.observe(t);
    });
  }
})();
