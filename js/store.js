/* Product rules: compatibility, plan limits, matches, messages, playdates.
   No DOM in here, so it runs under `node --test` and can move to a server later. */
(function (root) {
  const PLANS = {
    chihuahua: { name: 'Chihuahua', price: 0, matches: 5, messages: 10 },
    labrador: { name: 'Labrador', price: 49, matches: Infinity, messages: Infinity },
    mastiff: { name: 'Mastiff', price: 99, matches: Infinity, messages: Infinity, priority: true }
  };
  const LIKES_BACK_AT = 50;

  const fresh = () => ({
    v: 1, me: null, plan: 'chihuahua', seen: {}, matches: [], chats: {}, dates: [],
    filters: { size: '', energy: '', km: 10 }, usage: { day: '', matches: 0, messages: 0 }
  });

  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /* Score out of 100: size 30, energy 30, shared play 25, distance 15. */
  function compat(me, dog) {
    const size = [30, 20, 8, 0][Math.abs(me.size - dog.size)];
    const energy = [30, 16, 4][Math.abs(me.energy - dog.energy)];
    const shared = dog.play.filter(p => me.play.includes(p));
    const play = [0, 15, 25][Math.min(shared.length, 2)];
    const near = Math.round(15 * Math.max(0, 1 - dog.km / 10));
    return {
      score: size + energy + play + near,
      shared,
      parts: [
        { label: 'Size', got: size, of: 30, note: size === 30 ? 'Same size' : size === 20 ? 'Close in size' : 'Big size gap, supervise play' },
        { label: 'Energy', got: energy, of: 30, note: energy === 30 ? 'Same pace' : energy === 16 ? 'Slightly different pace' : 'Very different pace' },
        { label: 'Play style', got: play, of: 25, note: shared.length ? 'Both like ' + shared.join(', ').toLowerCase() : 'No games in common yet' },
        { label: 'Distance', got: near, of: 15, note: dog.km + ' km away' }
      ]
    };
  }

  function usage(s, now) {
    const day = dayKey(now);
    if (s.usage.day !== day) s.usage = { day, matches: 0, messages: 0 };
    return s.usage;
  }
  function left(s, kind, now) { return PLANS[s.plan][kind] - usage(s, now)[kind]; }

  function queue(s, dogs) {
    const f = s.filters;
    return dogs.filter(d => !s.seen[d.id] && d.km <= f.km &&
      (f.size === '' || d.size === +f.size) && (f.energy === '' || d.energy === +f.energy))
      .map(d => ({ dog: d, fit: compat(s.me, d) }))
      .sort((a, b) => b.fit.score - a.fit.score);
  }

  /* Returns 'passed' | 'liked' | 'matched' | 'limit'. */
  function swipe(s, dog, like, now) {
    if (s.seen[dog.id]) return s.seen[dog.id];
    if (!like) return (s.seen[dog.id] = 'passed');
    if (left(s, 'matches', now) <= 0) return 'limit';
    if (compat(s.me, dog).score < LIKES_BACK_AT) return (s.seen[dog.id] = 'liked');
    s.seen[dog.id] = 'matched';
    s.matches.unshift(dog.id);
    s.chats[dog.id] = [];
    usage(s, now).matches++;
    return 'matched';
  }

  /* Only passes can be taken back: a match already involves the other dog. */
  function undo(s, id) {
    if (s.seen[id] !== 'passed') return false;
    delete s.seen[id];
    return true;
  }

  function send(s, id, text, now) {
    text = String(text).trim().slice(0, 500);
    if (!text || !s.matches.includes(id)) return 'invalid';
    if (left(s, 'messages', now) <= 0) return 'limit';
    s.chats[id].push({ me: true, text, at: now.getTime() });
    usage(s, now).messages++;
    return 'sent';
  }
  function receive(s, id, text, now) {
    if (!s.matches.includes(id)) return false;
    s.chats[id].push({ me: false, text, at: now.getTime() });
    return true;
  }
  function unmatch(s, id) {
    s.matches = s.matches.filter(m => m !== id);
    delete s.chats[id];
    s.dates = s.dates.filter(d => d.dog !== id);
    s.seen[id] = 'hidden';
  }

  function plan(s, { dog, when, place, note = '' }, now) {
    const at = new Date(when);
    if (!s.matches.includes(dog)) return 'Pick one of your matches.';
    if (isNaN(at)) return 'Choose a date and time.';
    if (at <= now) return 'Choose a time in the future.';
    if (!String(place).trim()) return 'Add a meeting place.';
    s.dates.push({ id: now.getTime().toString(36) + s.dates.length, dog, when, place: String(place).trim().slice(0, 80), note: String(note).trim().slice(0, 200) });
    s.dates.sort((a, b) => a.when.localeCompare(b.when));
    return '';
  }

  const icsText = t => String(t).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const icsTime = d => dayKey(d).replace(/-/g, '') + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  function ics(date, title, now) {
    const start = new Date(date.when), end = new Date(start.getTime() + 36e5);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TinDog//Playdates//EN', 'BEGIN:VEVENT',
      `UID:${date.id}@tindog`, 'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + icsTime(start), 'DTEND:' + icsTime(end),
      'SUMMARY:' + icsText(title), 'LOCATION:' + icsText(date.place), 'DESCRIPTION:' + icsText(date.note),
      'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  const KEY = 'tindog';
  function load(storage) {
    try {
      const s = JSON.parse(storage.getItem(KEY));
      return s && s.v === 1 ? Object.assign(fresh(), s) : fresh();
    } catch { return fresh(); }
  }
  function save(s, storage) {
    try { storage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
  }

  const api = { PLANS, fresh, dayKey, compat, usage, left, queue, swipe, undo, send, receive, unmatch, plan, ics, load, save };
  if (typeof module === 'object') module.exports = api; else root.TinDogStore = api;
})(typeof window === 'undefined' ? globalThis : window);
