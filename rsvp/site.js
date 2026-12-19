(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxq17aoDWX-8Q_P5vSdJC7w_u4KucB4SOV6nvkR1ilF9n14vId_sJPozNpyU2JfZz6f/exec';
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => setTimeout(r, 1600))
  ]);

  /* ---------------- Toast ---------------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
  }

  /* ---------------- Wax seal beads ---------------- */
  const beads = $('#sealBeads');
  if (beads) {
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', (100 + 56.2 * Math.cos(a)).toFixed(2));
      c.setAttribute('cy', (100 + 56.2 * Math.sin(a)).toFixed(2));
      c.setAttribute('r', '1.35');
      beads.appendChild(c);
    }
  }

  /* ---------------- Envelope ---------------- */
  const env = $('#env');
  const archPaths = $$('.env-arch');

  // A cusped (Mughal) arch: scalloped lobes rising to a pointed crown.
  function archD(W, H, inset) {
    const aw = Math.min(W * (W < 600 ? 0.74 : 0.6), 560) - inset * 2;
    const cx = W / 2;
    const left = cx - aw / 2;
    const top = Math.max(H * 0.1, 58) + inset;
    const spring = top + aw * 0.5;
    const bottom = H - Math.max(H * 0.07, 40) - inset;
    // base curve of the left half, from springing point up to the crown
    const P = t => {
      const p0 = [left, spring], p1 = [left, spring - aw * 0.36], p2 = [cx - aw * 0.2, top + aw * 0.06], p3 = [cx, top];
      const u = 1 - t;
      return [
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
      ];
    };
    const lobes = 4;
    const pts = [];
    for (let i = 0; i <= lobes; i++) pts.push(P((i / lobes) * 0.78));
    const crown = P(1);
    let d = `M${left.toFixed(1)} ${bottom.toFixed(1)}L${left.toFixed(1)} ${spring.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const r = Math.hypot(x1 - x0, y1 - y0) * 0.56;
      d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += `Q${(last[0] + (crown[0] - last[0]) * 0.55).toFixed(1)} ${(last[1] - 4).toFixed(1)} ${crown[0].toFixed(1)} ${crown[1].toFixed(1)}`;
    // mirror to the right half
    const mx = x => (2 * cx - x).toFixed(1);
    const lastR = [mx(last[0]), last[1].toFixed(1)];
    d += `Q${mx(last[0] + (crown[0] - last[0]) * 0.55)} ${(last[1] - 4).toFixed(1)} ${lastR[0]} ${lastR[1]}`;
    for (let i = pts.length - 2; i >= 0; i--) {
      const [x0, y0] = pts[i + 1], [x1, y1] = pts[i];
      const r = Math.hypot(x1 - x0, y1 - y0) * 0.56;
      d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${mx(x1)} ${y1.toFixed(1)}`;
    }
    d += `L${mx(left)} ${bottom.toFixed(1)}`;
    return { d, top, spring, bottom };
  }

  function layoutEnvelope() {
    if (!env || env.hidden) return;
    const W = env.clientWidth, H = env.clientHeight;
    const outer = archD(W, H, 0), inner = archD(W, H, 7);
    const f1 = 14, f2 = 19;
    const frame = `M${f1} ${f1}H${W - f1}V${H - f1}H${f1}Z M${f2} ${f2}H${W - f2}V${H - f2}H${f2}Z`;
    // the lattice covers the doors but stops at the arch, so the arch reads as an opening
    const fill = `M0 0H${W}V${H}H0Z ${outer.d}Z`;
    archPaths.forEach(svg => {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.querySelector('.env-fill').setAttribute('d', fill);
      svg.querySelector('.env-line').setAttribute('d', `${frame} ${outer.d} ${inner.d}`);
    });
    const seal = Math.round(Math.min(Math.max(W * 0.38, 136), 196));
    const sealY = Math.round(Math.max(H * 0.535, outer.spring + seal));
    const namesY = Math.round(Math.max(outer.spring + 12, sealY - seal / 2 - (W < 600 ? 66 : 82)));
    env.style.setProperty('--seal', seal + 'px');
    env.style.setProperty('--seal-y', sealY + 'px');
    env.style.setProperty('--inv-y', Math.round(outer.top + (outer.spring - outer.top) * 0.46) + 'px');
    env.style.setProperty('--names-y', namesY + 'px');
    env.style.setProperty('--family-y', Math.round(outer.bottom - 46) + 'px');
  }

  let opening = false;
  function finishOpen() {
    env.hidden = true;
    env.className = 'env';
    html.classList.remove('env-on');
    try { sessionStorage.setItem('ka-opened', '1'); } catch (e) {}
    journey.refresh();
    if (location.hash && location.hash.length > 1) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }
  function openEnvelope() {
    if (opening) return;
    opening = true;
    if (reduceMotion) {
      env.classList.add('is-pressed', 'is-open');
      setTimeout(finishOpen, 420);
      return;
    }
    env.classList.add('is-pressed');
    if (document.activeElement && env.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => env.classList.add('is-cracked'), 150);
    setTimeout(() => {
      env.classList.add('is-open');
      html.classList.remove('env-on'); // lets the painting settle while the doors part
    }, 560);
    setTimeout(finishOpen, 560 + 1600);
  }
  function showEnvelope() {
    opening = false;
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
      fontsReady.then(() => requestAnimationFrame(() => env.classList.add('is-ready')));
    } else {
      env.hidden = true;
    }
    $('#envSeal').addEventListener('click', openEnvelope);
    $('#envSkip').addEventListener('click', openEnvelope);
    document.addEventListener('keydown', e => {
      if (!env.hidden && (e.key === 'Escape')) openEnvelope();
    });
    addEventListener('resize', layoutEnvelope);
    $('#replayEnv').addEventListener('click', showEnvelope);
  }

  /* ---------------- In-page links scroll smoothly (only when tapped) ---------------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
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
    else if (days <= 0) el.textContent = now >= start ? 'The celebrations have begun' : 'Today';
    else el.textContent = days === 1 ? 'Tomorrow' : `${days} days to go`;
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
      let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const k = (b.y - a.y) * 0.5;
        if (Math.abs(a.x - b.x) < 0.5) d += `L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        else d += `C${a.x.toFixed(1)} ${(a.y + k).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - k).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
      return d;
    }

    function layout() {
      const tr = track.getBoundingClientRect();
      if (!tr.width) return;
      trackTop = tr.top + scrollY;
      const W = tr.width, H = tr.height;
      road.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const P = pins.map(p => {
        const r = p.getBoundingClientRect();
        return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
      });
      const S = stops.map(s => {
        const r = s.getBoundingClientRect();
        return { top: r.top - tr.top, bottom: r.bottom - tr.top, side: s.dataset.side };
      });
      const wide = W >= 860;
      const wiggle = wide ? 54 : 8;
      const pts = [{ x: W / 2, y: 0 }];
      P.forEach((p, i) => {
        pts.push(p);
        if (i < P.length - 1) {
          const inward = S[i].side === 'l' ? 1 : -1;
          const mid = p.y + (S[i].bottom - p.y) * 0.55;
          pts.push({ x: p.x - inward * wiggle, y: mid });
          pts.push({ x: p.x, y: Math.max(S[i].bottom - 12, mid + 20) });
          pts.push({ x: P[i + 1].x, y: S[i + 1].top + 8 });
        } else {
          pts.push({ x: p.x, y: Math.min(H - 4, p.y + 90) });
        }
      });
      const d = curve(pts);
      paths.forEach(pth => pth.setAttribute('d', d));
      total = done.getTotalLength();
      const n = Math.max(200, Math.ceil(total / 3));
      samples = new Array(n + 1);
      for (let j = 0; j <= n; j++) {
        const l = (j / n) * total;
        const pt = done.getPointAtLength(l);
        samples[j] = { x: pt.x, y: pt.y, l };
      }
      pinLens = P.map(p => sampleAtY(p.y).l);
      endY = P[P.length - 1].y;
      done.style.strokeDasharray = `${total} ${total}`;
      carY = null;
      tick();
    }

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

    function target() {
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
      const t = target();
      if (carY === null || reduceMotion) carY = t;
      else carY += (t - carY) * 0.14;
      if (Math.abs(t - carY) < 0.25) carY = t;
      render(carY);
      if (carY !== t) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(tick); }

    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }, { rootMargin: '200px 0px' }).observe(track);
    addEventListener('scroll', kick, { passive: true });
    let ro = 0;
    new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(layout); }).observe(track);
    fontsReady.then(layout);
    addEventListener('load', layout);

    return { refresh: layout };
  })();

  /* ---------------- Calendar (.ics) ---------------- */
  const EVENTS = [
    { name: 'Haldi', start: '20270127T053000Z', end: '20270127T083000Z', where: 'Rowden Coast, Chandigarh' },
    { name: 'Ring Ceremony and cocktails', start: '20270127T133000Z', end: '20270127T183000Z', where: 'Roche Harbour, Ramgarh Road, Chandigarh' },
    { name: 'Ghori', start: '20270128T113000Z', end: '20270128T143000Z', where: 'From Roche Harbour to Arzoo Resorts, Ramgarh Road, Chandigarh' },
    { name: 'The Wedding', start: '20270128T143000Z', end: '20270128T193000Z', where: 'Arzoo Resorts, Ramgarh Road, Chandigarh' }
  ];
  function downloadIcs() {
    const esc = s => s.replace(/([,;\\])/g, '\\$1');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kishika and Anshul//Wedding//EN', 'CALSCALE:GREGORIAN'];
    EVENTS.forEach((e, i) => {
      lines.push('BEGIN:VEVENT', `UID:kishika-anshul-${i}@kishuandanshul.com`, `DTSTAMP:${stamp}`,
        `DTSTART:${e.start}`, `DTEND:${e.end}`, `SUMMARY:${esc(e.name + ' · Kishika & Anshul')}`,
        `LOCATION:${esc(e.where)}`, 'URL:https://kishuandanshul.com/rsvp/', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Kishika-and-Anshul-wedding.ics';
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
    const LABELS = { 'Haldi': 'Haldi', 'Engagement & Cocktail': 'Ring Ceremony', 'Wedding': 'Ghori and the Wedding' };
    const sent = $('#sent');
    const errEl = $('#formError');
    const btn = $('#sendBtn');
    const ifYes = $('#ifYes');
    const guests = $('#fGuests');

    const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
    const save = v => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {} };

    function syncAttending() {
      const yes = form.attending.value === 'yes';
      ifYes.hidden = !yes;
    }
    form.addEventListener('change', e => { if (e.target.name === 'attending') syncAttending(); });
    $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
      const v = Math.min(15, Math.max(1, (parseInt(guests.value, 10) || 1) + Number(b.dataset.step)));
      guests.value = v;
    }));

    function showError(msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
    }

    function showSent(rec, isNew) {
      const first = (rec.name || '').split(/\s+/)[0];
      $('#sentTitle').textContent = rec.attending === 'yes' ? `Thank you, ${first}!` : `Thank you, ${first}`;
      if (rec.attending === 'yes') {
        $('#sentText').textContent = rec.guests > 1
          ? `Your RSVP for ${rec.guests} is in. Kishika and Anshul can't wait to celebrate with you all.`
          : "Your RSVP is in. Kishika and Anshul can't wait to celebrate with you.";
      } else {
        $('#sentText').textContent = "We'll miss you, and we're grateful for your blessings.";
      }
      const list = $('#sentEvents');
      list.innerHTML = '';
      (rec.attending === 'yes' ? rec.events : []).forEach(v => {
        const li = document.createElement('li');
        li.textContent = LABELS[v] || v;
        list.appendChild(li);
      });
      $('#sentIcs').hidden = rec.attending !== 'yes';
      form.hidden = true;
      sent.hidden = false;
      sent.classList.toggle('is-new', !!isNew);
      if (isNew) sent.focus({ preventScroll: true });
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
      const events = $$('input[name="events"]:checked', form).map(c => c.value);
      if (!name) { showError('Please add your name.'); form.name.focus(); return; }
      if (!contact) { showError('Please add a phone number or email so we can reach you.'); form.contact.focus(); return; }
      if (attending === 'yes' && !events.length) { showError('Choose at least one celebration you can attend.'); return; }
      const rec = {
        name, contact, attending,
        guests: attending === 'yes' ? Math.min(15, Math.max(1, parseInt(guests.value, 10) || 1)) : 0,
        song: attending === 'yes' ? form.song.value.trim() : '',
        note: form.note.value.trim(),
        events: attending === 'yes' ? events : []
      };
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        const res = await fetch(SHEET_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(Object.assign({ type: 'rsvp' }, rec))
        });
        const out = await res.json();
        if (!out.ok) throw new Error(out.error || 'not accepted');
      } catch (err) {
        showError("Your RSVP didn't go through. Check your connection and try again.");
        return;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Send RSVP';
      }
      save(rec);
      showSent(rec, true);
    });

    syncAttending();
    const saved = read();
    if (saved && saved.name) showSent(saved, false);
  }
})();
