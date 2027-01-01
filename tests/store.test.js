const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/store.js');
const { DOGS, draw, esc } = require('../js/dogs.js');

const now = new Date(2030, 0, 15, 12);
const me = { name: 'Rex', size: 2, energy: 2, play: ['Fetch', 'Swimming'] };
const state = () => Object.assign(S.fresh(), { me });
const by = id => DOGS.find(d => d.id === id);
const clone = (id, n) => ({ ...by(id), id: id + n });

test('compatibility stays within 0-100 and its parts add up', () => {
  for (const d of DOGS) {
    const c = S.compat(me, d);
    assert.equal(c.parts.reduce((n, p) => n + p.got, 0), c.score);
    assert.ok(c.score >= 0 && c.score <= 100);
  }
  assert.ok(S.compat(me, by('biscuit')).score > S.compat(me, by('pancake')).score);
});

test('queue ranks by fit, honours filters and skips seen dogs', () => {
  const s = state();
  const q = S.queue(s, DOGS);
  assert.ok(q.every((x, i) => !i || q[i - 1].fit.score >= x.fit.score));
  s.filters = { size: '0', energy: '', km: 1 };
  assert.deepEqual(S.queue(s, DOGS).map(x => x.dog.id).sort(), ['otto', 'pancake']);
  S.swipe(s, by('otto'), false, now);
  assert.deepEqual(S.queue(s, DOGS).map(x => x.dog.id), ['pancake']);
});

test('free plan stops at 5 matches a day, resets tomorrow, paid does not stop', () => {
  const s = state();
  for (let i = 0; i < 5; i++) assert.equal(S.swipe(s, clone('biscuit', i), true, now), 'matched');
  assert.equal(S.swipe(s, clone('biscuit', 5), true, now), 'limit');
  assert.equal(s.seen.biscuit5, undefined);
  assert.equal(S.swipe(s, clone('biscuit', 5), true, new Date(2030, 0, 16)), 'matched');
  s.plan = 'labrador';
  for (let i = 6; i < 20; i++) assert.equal(S.swipe(s, clone('biscuit', i), true, now), 'matched');
});

test('only a pass can be undone', () => {
  const s = state();
  S.swipe(s, by('tank'), false, now);
  S.swipe(s, by('biscuit'), true, now);
  assert.equal(S.undo(s, 'tank'), true);
  assert.equal(S.undo(s, 'biscuit'), false);
});

test('free plan stops at 10 messages a day; replies are not counted', () => {
  const s = state();
  S.swipe(s, by('biscuit'), true, now);
  assert.equal(S.send(s, 'biscuit', '   ', now), 'invalid');
  for (let i = 0; i < 10; i++) { assert.equal(S.send(s, 'biscuit', 'woof', now), 'sent'); S.receive(s, 'biscuit', 'arf', now); }
  assert.equal(S.send(s, 'biscuit', 'woof', now), 'limit');
});

test('unmatching removes the chat and playdates, and the dog stays hidden', () => {
  const s = state();
  S.swipe(s, by('biscuit'), true, now);
  assert.equal(S.plan(s, { dog: 'biscuit', when: '2030-01-20T10:00', place: 'Park' }, now), '');
  S.unmatch(s, 'biscuit');
  assert.deepEqual([s.matches, s.dates, s.chats], [[], [], {}]);
  assert.ok(!S.queue(s, DOGS).some(x => x.dog.id === 'biscuit'));
  assert.equal(S.receive(s, 'biscuit', 'late reply', now), false);
});

test('playdates are validated and export to a calendar file', () => {
  const s = state();
  S.swipe(s, by('biscuit'), true, now);
  assert.match(S.plan(s, { dog: 'biscuit', when: '2029-01-01T10:00', place: 'Park' }, now), /future/);
  assert.match(S.plan(s, { dog: 'biscuit', when: '', place: 'Park' }, now), /date/);
  assert.equal(S.plan(s, { dog: 'biscuit', when: '2030-01-20T23:30', place: 'Park; gate 2, north' }, now), '');
  const file = S.ics(s.dates[0], 'Playdate', now);
  assert.match(file, /DTSTART:20300120T233000\r\nDTEND:20300121T003000/);
  assert.match(file, /LOCATION:Park\\; gate 2\\, north/);
});

test('bad saved data falls back to a fresh state', () => {
  assert.deepEqual(S.load({ getItem: () => '{oops' }), S.fresh());
  assert.deepEqual(S.load({ getItem: () => null }), S.fresh());
});

test('user text is escaped in drawings', () => {
  assert.equal(esc('<b>"'), '&lt;b&gt;&quot;');
  assert.ok(!draw(by('otto').look, '"><script>').includes('<script>'));
});
