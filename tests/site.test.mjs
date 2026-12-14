import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const credits = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8');

test('Compass Digital contacts live in CONFIG', () => {
  assert.match(js, /whatsapp: '94763651998'/);
  assert.match(js, /email: 'info@compassdigital\.space'/);
  assert.match(js, /phone: '\+94 76 365 1998'/);
  assert.match(js, /address: 'Colombo, Sri Lanka'/);
});

test('every image has alt text and a size', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\balt="/, tag);
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
});

test('every Unsplash photo id on the page is credited', () => {
  const ids = new Set([...html.matchAll(/images\.unsplash\.com\/(photo-[\w-]+)/g)].map((m) => m[1]));
  assert.ok(ids.size >= 13, `expected 13 photos, got ${ids.size}`);
  for (const id of ids) assert.ok(credits.includes(id), `${id} missing from CREDITS.md`);
});

test('page says the brand is a concept and the form is a request only', () => {
  assert.match(html, /fictional brand, built by Compass Digital/);
  assert.match(html, /Nothing is booked, held or paid here/);
  assert.match(html, /Sample readouts, not measurements/);
  assert.doesNotMatch(html, /(card number|cvv|pay now|checkout)/i);
});

test('nav links point at sections that exist', () => {
  for (const [, id] of html.matchAll(/data-tape="\d+"[^>]*>|href="#([\w-]+)" data-tape/g)) {
    if (id) assert.match(html, new RegExp(`id="${id}"`), id);
  }
  for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) {
    assert.match(html, new RegExp(`id="${id}"`), `#${id}`);
  }
});

test('3D starts at the very end of script.js, after every const', () => {
  const lines = js.trim().split('\n');
  assert.equal(lines.at(-1).trim(), 'startWorld();');
  const lastConst = js.lastIndexOf('\nconst ');
  assert.ok(lastConst < js.lastIndexOf('startWorld();'));
});

test('local assets exist', () => {
  for (const [, src] of [...html.matchAll(/(?:src|href)="((?:assets\/|style|script)[^"?#]+)/g)]) {
    assert.ok(existsSync(new URL(`../${src}`, import.meta.url)), src);
  }
  assert.ok(existsSync(new URL('../assets/js/scene.bundle.js', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/js/card.js', import.meta.url)));
});

test('fonts are Bungee and Hind, colours slate and rescue red', () => {
  assert.match(css, /font-family: "Bungee"/);
  assert.match(css, /font-family: "Hind"/);
  assert.match(css, /--slate: #1C2326/);
  assert.match(css, /--red: #E10600/);
});
