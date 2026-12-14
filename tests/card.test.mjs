import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCard, cardMessage } from '../assets/js/card.js';

const good = { acts: ['Zipline', 'Abseil'], riders: '4', day: 'Tue 15 Dec', start: 'Early start', name: 'Nimal', phone: '+94 77 123 4567', email: '', note: '' };

test('a full card passes', () => assert.deepEqual(validateCard(good), {}));

test('missing punches and contact are reported', () => {
  const e = validateCard({ ...good, acts: [], riders: '', day: '', name: '', phone: '12' });
  assert.ok(e.act && e.riders && e.day && e.contact);
  assert.match(e.contact, /name/);
  assert.match(e.contact, /WhatsApp/);
});

test('a bad email is caught, an empty one is fine', () => {
  assert.ok(validateCard({ ...good, email: 'nope' }).contact);
  assert.equal(validateCard({ ...good, email: '' }).contact, undefined);
});

test('message lists the card and says it is a request', () => {
  const m = cardMessage({ ...good, note: 'Birthday' }, 'HARDPOINT');
  assert.match(m, /HARDPOINT adventure day/);
  assert.match(m, /Activities: Zipline, Abseil/);
  assert.match(m, /Riders: 4/);
  assert.match(m, /Note: Birthday/);
  assert.match(m, /request only/);
});
