// HARDPOINT, a Compass Digital concept page.
// Contact details live here only. Swap them for a real business.
const CONFIG = {
  brand: 'HARDPOINT',
  whatsapp: '94763651998',
  whatsappDisplay: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  phone: '+94 76 365 1998',
  address: 'Colombo, Sri Lanka'
};

import { validateCard, cardMessage } from './assets/js/card.js';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

/* ---------- contacts from CONFIG ---------- */
function fillContacts() {
  const wa = $('[data-config="whatsapp"]');
  if (wa) { wa.textContent = CONFIG.whatsappDisplay; wa.href = `https://wa.me/${CONFIG.whatsapp}`; wa.rel = 'noopener'; wa.target = '_blank'; }
  const mail = $('[data-config="email"]');
  if (mail) { mail.textContent = CONFIG.email; mail.href = `mailto:${CONFIG.email}`; }
  const phone = $('[data-config="phone"]');
  if (phone) { phone.textContent = CONFIG.phone; phone.href = `tel:${CONFIG.phone.replace(/\s+/g, '')}`; }
  const addr = $('[data-config="address"]');
  if (addr) addr.textContent = CONFIG.address;
}

/* ---------- telemetry, tape nav and timecode follow the scroll ---------- */
const readSections = $$('[data-read-spd]');
const tapeLinks = $$('[data-tape]');
const tapeTargets = tapeLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
const readOut = { spd: $('[data-read="spd"]'), alt: $('[data-read="alt"]'), hr: $('[data-read="hr"]') };
const tapeAlt = $('[data-tape-alt]');
const timecode = $('[data-timecode]');
const clipNo = $('[data-clipno]');
let anchors = [];

function docTop(el) { return el.getBoundingClientRect().top + scrollY; }

function measureAnchors() {
  anchors = readSections.map((el) => ({
    y: docTop(el) + Math.min(el.offsetHeight, innerHeight) * 0.5,
    spd: +el.dataset.readSpd, alt: +el.dataset.readAlt, hr: +el.dataset.readHr
  }));
}

function readingAt(y) {
  if (!anchors.length) return null;
  if (y <= anchors[0].y) return anchors[0];
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (y <= b.y) {
      const t = (y - a.y) / Math.max(1, b.y - a.y);
      return { spd: lerp(a.spd, b.spd, t), alt: lerp(a.alt, b.alt, t), hr: lerp(a.hr, b.hr, t) };
    }
  }
  return anchors[anchors.length - 1];
}

function pad(n) { return String(n).padStart(2, '0'); }

function updateHud() {
  const mid = scrollY + innerHeight * 0.5;
  const r = readingAt(mid);
  if (r) {
    readOut.spd.textContent = Math.round(r.spd);
    readOut.alt.textContent = Math.round(r.alt);
    readOut.hr.textContent = Math.round(r.hr);
    if (tapeAlt) tapeAlt.textContent = Math.round(r.alt);
  }
  const reader = document.getElementById('card-reader');
  if (reader) root.classList.toggle('past-story', scrollY > docTop(reader) - innerHeight * 0.75);
  // sample timecode: the page is a 42-minute day of footage
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const secs = Math.round((scrollY / max) * 42 * 60);
  if (timecode) timecode.textContent = `00:${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;

  // active tape entry
  let active = 0;
  tapeTargets.forEach((el, i) => { if (el && docTop(el) <= mid) active = i; });
  tapeLinks.forEach((a, i) => { if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const li = tapeLinks[active]?.parentElement;
  if (li) $('.tape__strip').style.setProperty('--tape-y', `${-(li.offsetTop + li.offsetHeight / 2)}px`);
  if (clipNo) clipNo.textContent = `Clip ${pad(Math.min(active, 5))}`;
}

/* ---------- clips come alive as they reach the middle ---------- */
function watchClips() {
  const clips = $$('.clip');
  if (!('IntersectionObserver' in window)) { clips.forEach((c) => c.classList.add('is-live')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('is-live', e.isIntersecting);
  }, { rootMargin: '-35% 0px -35% 0px' });
  clips.forEach((c) => io.observe(c));
}

/* ---------- memory card viewer ---------- */
function setupViewer() {
  const dlg = $('#viewer');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const img = $('img', dlg), name = $('.viewer__name', dlg);
  $$('.file').forEach((btn) => {
    btn.addEventListener('click', () => {
      img.src = btn.dataset.full;
      img.alt = $('img', btn).alt;
      name.textContent = btn.dataset.name;
      dlg.showModal();
    });
    if (!reduceMotion && matchMedia('(pointer: fine)').matches) {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
        btn.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 14}deg`);
      });
      btn.addEventListener('pointerleave', () => { btn.style.removeProperty('--rx'); btn.style.removeProperty('--ry'); });
    }
  });
  $('.viewer__close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

/* ---------- punch card form ---------- */
function hole(type, name, value, label, sub) {
  const l = document.createElement('label');
  l.className = 'hole';
  const i = document.createElement('input');
  i.type = type; i.name = name; i.value = value;
  const p = document.createElement('span'); p.className = 'hole__punch'; p.setAttribute('aria-hidden', 'true');
  const t = document.createElement('span'); t.className = 'hole__label'; t.textContent = label;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; t.append(s); }
  l.append(i, p, t);
  return l;
}

function buildCard() {
  const riders = $('[data-riders]');
  for (let n = 1; n <= 12; n++) riders.append(hole('radio', 'riders', String(n), String(n)));

  const days = $('[data-days]');
  days.textContent = '';
  const wd = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
  const dm = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  const today = new Date();
  for (let k = 1; k <= 14; k++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + k);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = hole('radio', 'day', iso, wd.format(d), dm.format(d));
    $('input', h).dataset.label = `${wd.format(d)} ${dm.format(d)}`;
    days.append(h);
  }
  const no = $('[data-cardno]');
  if (no) no.textContent = String(1000 + Math.floor(Math.random() * 9000));
}

function readCard(form) {
  const fd = new FormData(form);
  const dayInput = form.querySelector('input[name="day"]:checked');
  return {
    acts: fd.getAll('act'),
    riders: fd.get('riders') || '',
    day: dayInput ? (dayInput.dataset.label || dayInput.value) : (fd.get('day') || ''),
    start: fd.get('start') || 'Any time',
    name: String(fd.get('name') || '').trim(),
    phone: String(fd.get('phone') || '').trim(),
    email: String(fd.get('email') || '').trim(),
    note: String(fd.get('note') || '').trim()
  };
}

function setupForm() {
  const form = $('#punch'), ticket = $('#ticket');
  if (!form) return;
  buildCard();
  const errEls = { act: $('#err-act'), riders: $('#err-riders'), day: $('#err-day'), contact: $('#err-contact') };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = readCard(form);
    const errs = validateCard(c);
    for (const k of Object.keys(errEls)) errEls[k].textContent = errs[k] || '';
    form.elements.name.setAttribute('aria-invalid', c.name ? 'false' : 'true');
    form.elements.phone.setAttribute('aria-invalid', errs.contact && /WhatsApp/.test(errs.contact) ? 'true' : 'false');
    const first = Object.keys(errEls).find((k) => errs[k]);
    if (first) { errEls[first].closest('fieldset, .punch')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); return; }

    const dl = $('[data-ticket]', ticket);
    dl.textContent = '';
    const rows = [['Activities', c.acts.join(', ')], ['Riders', c.riders], ['Day', c.day], ['Start', c.start], ['Name', c.name], ['WhatsApp', c.phone]];
    if (c.email) rows.push(['Email', c.email]);
    if (c.note) rows.push(['Note', c.note]);
    for (const [k, v] of rows) {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      dl.append(dt, dd);
    }
    const msg = cardMessage(c, CONFIG.brand);
    const wa = $('[data-send-wa]', ticket);
    wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
    wa.target = '_blank'; wa.rel = 'noopener';
    $('[data-send-mail]', ticket).href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`${CONFIG.brand} day card request`)}&body=${encodeURIComponent(msg)}`;
    form.hidden = true; ticket.hidden = false; ticket.focus();
  });

  $('[data-edit]', ticket).addEventListener('click', () => {
    ticket.hidden = true; form.hidden = false;
    form.querySelector('input').focus();
  });
}

/* ---------- light entrance motion ---------- */
function intro() {
  const g = window.gsap;
  if (!g || reduceMotion) return;
  g.from('.hero__copy > *', { y: 28, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', delay: 0.15 });
  if (window.ScrollTrigger) {
    g.registerPlugin(window.ScrollTrigger);
    g.from('.file', { y: 30, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: '.files', start: 'top 85%' } });
  }
}

/* ---------- scroll position drives the ride ---------- */
function makeRideMap(frameU) {
  let knots = [[0, 0]];
  function measure() {
    const clips = $$('.clip');
    const k = [[0, 0]];
    clips.forEach((c, i) => {
      const y = docTop(c) + c.offsetHeight * 0.6 - innerHeight * 0.5;
      if (frameU[i] != null) k.push([y, Math.max(0, frameU[i] - 0.012)]);
    });
    const last = clips[clips.length - 1];
    if (last) k.push([docTop(last) + last.offsetHeight - innerHeight * 0.55, 1]);
    for (let i = 1; i < k.length; i++) { k[i][0] = Math.max(k[i][0], k[i - 1][0] + 1); k[i][1] = Math.max(k[i][1], k[i - 1][1]); }
    knots = k;
  }
  function at(y) {
    if (y <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      if (y <= knots[i][0]) {
        const [y0, u0] = knots[i - 1], [y1, u1] = knots[i];
        return lerp(u0, u1, (y - y0) / (y1 - y0));
      }
    }
    return 1;
  }
  return { measure, at, endY: () => knots[knots.length - 1][0] };
}

function canWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

async function startWorld() {
  const lowPower = navigator.connection?.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (reduceMotion || lowPower || !canWebGL()) return;
  const canvas = $('#scene');
  root.classList.add('is-3d');
  let scene;
  try {
    const mod = await import('./assets/js/scene.bundle.js');
    const photos = $$('.clip__photo').map((img) => img.currentSrc || img.src).map((s) => s.replace(/w=\d+&h=\d+/, 'w=1024&h=683'));
    const horizon = $('.visor__horizon');
    scene = mod.createScene(canvas, {
      photos,
      onFrame: ({ roll }) => { horizon.style.setProperty('--roll', `${(-roll * 57.3).toFixed(2)}deg`); }
    });
  } catch (err) {
    root.classList.remove('is-3d');
    console.warn('3D view unavailable, showing photos instead.', err);
    return;
  }
  const ride = makeRideMap(scene.frameU);
  let on = true;
  const sync = () => {
    const y = scrollY;
    scene.setU(clamp01(ride.at(y)));
    const pastStory = y > ride.endY() + innerHeight * 0.35;
    root.classList.toggle('world-off', pastStory);
    if (pastStory && on) { scene.stop(); on = false; }
    if (!pastStory && !on) { scene.start(); on = true; }
  };
  ride.measure();
  scene.jumpU(clamp01(ride.at(scrollY)));
  scene.start();
  sync();
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', () => { scene.resize(); ride.measure(); sync(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { scene.stop(); on = false; } else sync();
  });
  // hold the ride on the last clip while the tab is in the background on mobile
  addEventListener('pagehide', () => scene.stop());
}

/* ---------- boot ---------- */
fillContacts();
watchClips();
setupViewer();
setupForm();
measureAnchors();
updateHud();
addEventListener('scroll', updateHud, { passive: true });
addEventListener('resize', () => { measureAnchors(); updateHud(); });
addEventListener('load', () => { measureAnchors(); updateHud(); intro(); });

// 3D last, once every const above exists.
startWorld();
