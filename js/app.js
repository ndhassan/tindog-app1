{
  const { DOGS, SIZES, ENERGY, PLAY, GOALS, COATS, EARS, draw, esc } = TinDogData;
  const S = TinDogStore;
  const $ = (s, el = document) => el.querySelector(s);
  const view = $('#view'), dialog = $('#dialog');
  const storage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw 0; }, removeItem() {} }; } })();
  const by = id => DOGS.find(d => d.id === id);
  let state = S.load(storage);
  let lastPass = null, photo = null, wantPlan = new URLSearchParams(location.search).get('plan');
  if (!Object.hasOwn(S.PLANS, wantPlan)) wantPlan = null;
  const typing = new Set();

  const icon = {
    discover: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 3h9a2 2 0 0 1 2 2v12"/>',
    matches: '<path d="M21 11.5a8 8 0 0 1-8.5 8 9 9 0 0 1-3.6-.8L4 20l1.300-4.200A8 8 0 1 1 21 11.500z"/>',
    dates: '<path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    pass: '<path d="M6 6l12 12M18 6L6 18"/>', undo: '<path d="M4 9h10a5 5 0 0 1 0 10H8M8 5L4 9l4 4"/>',
    like: '<path fill="currentColor" d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20z"/>'
  };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[n]}</svg>`;
  const face = (d, cls = '') => `<div class="face ${cls}" style="background:${d.bg}">${draw(d.look)}</div>`;
  const myFace = m => m.photo ? `<div class="face"><img src="${esc(m.photo)}" alt=""></div>` : `<div class="face" style="background:#ffd25e">${draw(m.look)}</div>`;
  const when = v => new Date(v).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  let toastTimer;
  const toast = t => { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').className = ''; }, 3200); };
  const save = () => {
    const ok = S.save(state, storage);
    if (!ok) toast('This browser could not save your changes.');
    return ok;
  };
  const open = html => { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); };

  /* Views */
  const TABS = { discover: 'Discover', matches: 'Matches', dates: 'Playdates', me: 'Profile' };
  function rail(tab) {
    const upcoming = state.dates.filter(d => new Date(d.when) > new Date()).length;
    const count = { matches: state.matches.length, dates: upcoming };
    $('#rail').innerHTML = '<a class="brand" href="index.html">TinDog</a>' + (state.me ? Object.entries(TABS).map(([k, t]) =>
      `<a class="tab" href="#${k}"${k === tab ? ' aria-current="page"' : ''}>${ico(k)}<span>${t}</span>${count[k] ? `<b>${count[k]}</b>` : ''}</a>`).join('') : '');
  }

  const quota = kind => {
    const n = S.left(state, kind, new Date());
    return n === Infinity ? `Unlimited ${kind}` : `${n} ${n === 1 ? kind.replace(/e?s$/, '') : kind} left today`;
  };
  const filtersOn = () => state.filters.size !== '' || state.filters.energy !== '' || +state.filters.km < 10;

  function discover() {
    const q = S.queue(state, DOGS), top = q[0], f = state.filters;
    const opts = (list, v, any) => `<option value="">${any}</option>` + list.map((t, i) => `<option value="${i}"${v !== '' && +v === i ? ' selected' : ''}>${t}</option>`).join('');
    return `<header class="top"><h1>Dogs near ${esc(state.me.name)}</h1><p class="small">${quota('matches')}</p></header>
      <form class="filters" id="filters">
        <label for="f-size">Size<select id="f-size" name="size">${opts(SIZES, f.size, 'Any size')}</select></label>
        <label for="f-energy">Energy<select id="f-energy" name="energy">${opts(ENERGY, f.energy, 'Any energy')}</select></label>
        <label for="f-km">Within<select id="f-km" name="km">${[1, 2, 3, 5, 10].map(k => `<option value="${k}"${+f.km === k ? ' selected' : ''}>${k} km</option>`).join('')}</select></label>
      </form>` + (top ? `<div class="deck">
        <div class="stack">${q[1] ? `<article class="card under" aria-hidden="true">${face(q[1].dog)}</article>` : ''}
          <article class="card" id="card" data-id="${top.dog.id}">${face(top.dog)}<i class="stamp yes">Like</i><i class="stamp no">Pass</i>
            <div class="who"><h2>${top.dog.name}, ${top.dog.age}</h2><p>${top.dog.breed}, ${top.dog.km} km away</p></div></article>
          <div class="acts">
            <button class="round" data-act="pass" aria-label="Pass on ${top.dog.name}">${ico('pass')}</button>
            <button class="round sm" data-act="undo" aria-label="Undo last pass"${lastPass ? '' : ' disabled'}>${ico('undo')}</button>
            <button class="round yes" data-act="like" aria-label="Like ${top.dog.name}">${ico('like')}</button></div>
        </div>
        <div class="about"><p class="score"><strong>${top.fit.score}</strong> out of 100 with ${esc(state.me.name)}</p>
          <p class="bio">${esc(top.dog.bio)}</p>
          ${top.fit.parts.map(p => `<div class="part"><span>${p.label}</span><div class="bar"><i style="width:${p.got / p.of * 100}%"></i></div><p>${p.note}</p></div>`).join('')}
          <p class="tags"><span>${SIZES[top.dog.size]}</span><span>${ENERGY[top.dog.energy]}</span><span>${top.dog.goal}</span></p>
          <p class="small keys">Drag the card, or use the left and right arrow keys.</p></div>
      </div>` : `<div class="empty">${draw(by('pancake').look)}<h2>${filtersOn() ? 'No dogs fit these filters' : 'You have met everyone'}</h2>
        <p>${filtersOn() ? 'Widen the search to see more dogs.' : 'Bring back the dogs you passed on, or go and talk to your matches.'}</p>
        <div class="row">${filtersOn() ? '<button class="btn btn-ink" data-act="clear-filters">Clear filters</button>' : ''}<button class="btn btn-line" data-act="recycle">Show passed dogs again</button>${lastPass ? '<button class="btn btn-line" data-act="undo">Undo last pass</button>' : ''}</div></div>`);
  }

  function matches() {
    return `<header class="top"><h1>Matches</h1><p class="small">${quota('messages')}</p></header>` + (state.matches.length ?
      `<ul class="list">${state.matches.map(id => {
        const d = by(id), last = state.chats[id].at(-1);
        return `<li><a href="#chat/${id}">${face(d)}<div><h2>${d.name}</h2><p>${last ? (last.me ? 'You: ' : '') + esc(last.text) : 'New match. Say hello.'}</p></div></a></li>`;
      }).join('')}</ul>` :
      `<div class="empty">${draw(by('mabel').look)}<h2>No matches yet</h2><p>Like a dog with a good score and it will usually like you back.</p><a class="btn btn-ink" href="#discover">Find dogs</a></div>`);
  }

  const OPENERS = { Fetch: 'Ball or stick?', Chase: 'Chaser or chasee?', Tug: 'Rope toy on Saturday?', Wrestling: 'Gentle wrestler or full contact?', Swimming: 'Know a good swimming spot?', 'Sniff walks': 'Want to share a slow sniff walk?', Sunbathing: 'Where is the best sunny patch?' };
  function chat(id) {
    const d = by(id), log = state.chats[id], fit = S.compat(state.me, d);
    const ideas = [...fit.shared, ...d.play].filter((p, i, a) => a.indexOf(p) === i).slice(0, 2).map(p => OPENERS[p]);
    return `<section class="chat"><header><a class="back" href="#matches" aria-label="Back to matches">${ico('back')}</a>${face(d)}<div><h1>${d.name}</h1><p class="small">${d.breed}, ${fit.score} out of 100</p></div>
      <button class="btn btn-ink" data-act="plan" data-id="${id}">Plan a playdate</button></header>
      <div class="log" id="log" role="log">${log.map(m => `<p class="${m.me ? 'mine' : ''}">${esc(m.text)}</p>`).join('') || `<p class="note">You and ${d.name} matched. Say hello.</p>`}${typing.has(id) ? `<p class="dots" aria-label="${d.name} is typing"><i></i><i></i><i></i></p>` : ''}</div>
      ${log.length ? '' : `<div class="ideas">${ideas.map(t => `<button class="btn btn-line" data-act="idea">${t}</button>`).join('')}</div>`}
      <form id="say"><label class="sr" for="say-text">Message to ${d.name}</label><input id="say-text" name="text" maxlength="500" autocomplete="off" placeholder="Message ${d.name}"><button class="btn btn-ink">Send</button></form>
      <p class="small under-chat"><span>${quota('messages')}. ${d.name} is a sample dog and replies automatically.</span> <button class="link" data-act="ask-unmatch" data-id="${id}">Unmatch and hide</button></p></section>`;
  }

  function dates() {
    const now = new Date(), next = state.dates.filter(d => new Date(d.when) > now), past = state.dates.filter(d => new Date(d.when) <= now);
    const row = (x, up) => { const d = by(x.dog); return `<li class="${up ? '' : 'past'}">${face(d)}<div><h2>${d.name}</h2><p><b>${when(x.when)}</b>, ${esc(x.place)}</p>${x.note ? `<p class="small">${esc(x.note)}</p>` : ''}</div>
      <div class="row">${up ? `<button class="btn btn-ink" data-act="ics" data-id="${x.id}">Add to calendar</button>` : ''}<button class="btn btn-line" data-act="cancel-date" data-id="${x.id}">${up ? 'Cancel' : 'Remove'}</button></div></li>`; };
    return `<header class="top"><h1>Playdates</h1>${state.matches.length ? '<button class="btn btn-ink" data-act="plan">Plan a playdate</button>' : ''}</header>` +
      (next.length ? `<ul class="list dates">${next.map(x => row(x, 1)).join('')}</ul>` : `<div class="empty">${draw(by('biscuit').look)}<h2>Nothing planned</h2><p>${state.matches.length ? 'Pick a match, a time and a place.' : 'Match with a dog first, then plan a meeting here.'}</p>${state.matches.length ? '' : '<a class="btn btn-ink" href="#discover">Find dogs</a>'}</div>`) +
      (past.length ? `<h2 class="sub">Past</h2><ul class="list dates">${past.map(x => row(x, 0)).join('')}</ul>` : '');
  }

  const radios = (name, list, on, vals) => `<div class="seg">${list.map((t, i) => { const v = vals ? vals[i] : i; return `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(on) ? ' checked' : ''}><span>${t}</span></label>`; }).join('')}</div>`;
  function form(m) {
    const first = !m;
    m = m || { name: '', breed: '', age: 2, size: 1, energy: 1, play: ['Fetch', 'Sniff walks'], goal: GOALS[0], bio: '', look: { coat: 'Golden', ear: 'flop' } };
    return `<form class="profile" id="profile"><div class="preview"><div id="portrait">${myFace(m)}</div>
        <label class="btn btn-line file" for="p-photo">Use a photo<input type="file" id="p-photo" accept="image/*"></label>
        <button type="button" class="btn btn-line" data-act="drop-photo" id="drop-photo"${m.photo ? '' : ' hidden'}>Use the drawing</button></div>
      <div class="fields">
        <h1>${first ? 'Tell us about your dog' : 'Profile'}</h1>
        ${first ? '<p>This takes about a minute. It stays in this browser.</p>' : ''}
        <div class="two"><label for="p-name">Name<input id="p-name" name="name" required maxlength="24" value="${esc(m.name)}" autocomplete="off"></label>
        <label for="p-breed">Breed<input id="p-breed" name="breed" maxlength="40" value="${esc(m.breed)}" placeholder="Or proudly mixed"></label></div>
        <label for="p-age" class="narrow">Age in years<input id="p-age" name="age" type="number" min="0" max="25" step="1" required value="${m.age}"></label>
        <fieldset><legend>Size</legend>${radios('size', SIZES, m.size)}</fieldset>
        <fieldset><legend>Energy</legend>${radios('energy', ENERGY, m.energy)}</fieldset>
        <fieldset><legend>Loves</legend><div class="seg">${PLAY.map(p => `<label><input type="checkbox" name="play" value="${p}"${m.play.includes(p) ? ' checked' : ''}><span>${p}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Looking for</legend>${radios('goal', GOALS, m.goal, GOALS)}</fieldset>
        <fieldset><legend>Coat</legend>${radios('coat', Object.entries(COATS).map(([k, c]) => `<i class="dot" style="background:${c[0]}"></i>${k}`), m.look.coat, Object.keys(COATS))}</fieldset>
        <fieldset><legend>Ears</legend>${radios('ear', Object.keys(EARS), m.look.ear, Object.values(EARS))}</fieldset>
        <label for="p-bio">A line about your dog<textarea id="p-bio" name="bio" rows="2" maxlength="160">${esc(m.bio)}</textarea></label>
        <button class="btn btn-ink btn-big">${first ? 'Meet the dogs' : 'Save profile'}</button></div></form>`;
  }
  const planList = () => `<div class="plan-list">${Object.entries(S.PLANS).map(([k, p]) => `<button class="plan" data-act="set-plan" data-id="${k}" aria-pressed="${k === state.plan}"><b>${p.name}</b><span>${p.price ? '$' + p.price + ' per month' : 'Free'}</span><span>${p.matches === Infinity ? 'Unlimited matches and messages' : `${p.matches} matches and ${p.messages} messages per day`}${p.priority ? ', plus priority listing' : ''}</span></button>`).join('')}</div><p class="small">Billing is not connected in this preview. Switching plans is free and takes no card details.</p>`;
  const me = () => form(state.me) + `<section class="more"><h2 class="sub">Plan</h2>${planList()}<h2 class="sub">Your data</h2><p>Everything lives in this browser. Erasing it cannot be undone.</p><button class="btn btn-line" data-act="ask-reset">Erase everything</button></section>`;

  const VIEWS = { discover, matches, dates, me };
  let shown = '';
  function render() {
    const [tab, id] = location.hash.slice(1).split('/');
    photo = state.me && state.me.photo || null;
    let html, name = tab;
    if (!state.me) { html = form(); name = ''; }
    else if (tab === 'chat' && state.matches.includes(id)) { html = chat(id); name = 'matches'; }
    else { name = VIEWS[tab] ? tab : tab === 'chat' ? 'matches' : 'discover'; html = VIEWS[name](); }
    rail(name);
    view.innerHTML = html;
    view.className = tab === 'chat' ? 'is-chat' : '';
    document.title = (TABS[name] || 'Create a profile') + ' | TinDog';
    const log = $('#log'); if (log) log.scrollTop = log.scrollHeight;
    const key = state.me ? location.hash : 'new';
    if (shown && shown !== key) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
    shown = key;
    const card = $('#card'); if (card) drag(card);
  }

  /* Dialogs */
  const limit = kind => open(`<h2 id="dialog-title">That is all your ${kind} for today</h2><p>The Chihuahua plan resets at midnight. Pick a bigger dog to keep going.</p>${planList()}<button class="btn btn-line" data-act="close">Wait until tomorrow</button>`);
  const matched = d => open(`<div class="pair">${myFace(state.me)}${face(d)}</div><h2 id="dialog-title">${esc(state.me.name)} and ${d.name} like each other</h2><p>Say hello while the tails are still wagging.</p><div class="row"><a class="btn btn-ink" href="#chat/${d.id}" data-act="close">Message ${d.name}</a><button class="btn btn-line" data-act="close">Keep looking</button></div>`);
  function planner(id) {
    const t = new Date(); t.setDate(t.getDate() + ((6 - t.getDay() + 7) % 7 || 7));
    open(`<form id="planner"><h2 id="dialog-title">Plan a playdate</h2>
      <label for="d-dog">With<select id="d-dog" name="dog">${state.matches.map(m => `<option value="${m}"${m === id ? ' selected' : ''}>${by(m).name}</option>`).join('')}</select></label>
      <label for="d-when">Date and time<input id="d-when" name="when" type="datetime-local" required value="${S.dayKey(t)}T10:00"></label>
      <label for="d-place">Meeting place<input id="d-place" name="place" required maxlength="80" placeholder="Park name and which gate"></label>
      <label for="d-note">Note (optional)<input id="d-note" name="note" maxlength="200" placeholder="Bring water and a ball"></label>
      <p class="small">First meeting? Choose neutral ground and start with a loose-leash walk side by side.</p>
      <p class="error" id="d-error" role="alert"></p>
      <div class="row"><button class="btn btn-ink">Save playdate</button><button type="button" class="btn btn-line" data-act="close">Cancel</button></div></form>`);
  }
  const confirmBox = (title, text, act, label, id = '') => open(`<h2 id="dialog-title">${title}</h2><p>${text}</p><div class="row"><button class="btn btn-ink" data-act="${act}" data-id="${id}">${label}</button><button class="btn btn-line" data-act="close">Keep</button></div>`);

  /* Swiping */
  let busy = false;
  function choose(like) {
    const card = $('#card');
    if (!card || busy || dialog.open) return;
    const d = by(card.dataset.id), result = S.swipe(state, d, like, new Date());
    if (result === 'limit') { card.style.transform = ''; card.dataset.lean = ''; return limit('matches'); }
    lastPass = result === 'passed' ? d.id : null;
    save();
    busy = true;
    card.classList.add('fly');
    card.style.transform = `translateX(${like ? 130 : -130}%) rotate(${like ? 18 : -18}deg)`;
    setTimeout(() => {
      busy = false;
      if (!/^#(chat|matches|dates|me)/.test(location.hash)) {
        render();
        ($(`[data-act=${like ? 'like' : 'pass'}]`) || view).focus({ preventScroll: true });
      }
      if (result === 'matched') matched(d);
      if (result === 'liked') toast(`You liked ${d.name}. They have not liked you back yet.`);
    }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 220);
  }
  function drag(card) {
    let x0 = null, dx = 0;
    card.addEventListener('pointerdown', e => { if (busy || e.button) return; x0 = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
    card.addEventListener('pointermove', e => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      card.dataset.lean = dx > 40 ? 'yes' : dx < -40 ? 'no' : '';
    });
    const end = ok => () => {
      if (x0 === null) return;
      x0 = null; card.classList.remove('held');
      if (ok && Math.abs(dx) > 90) choose(dx > 0); else { card.style.transform = ''; card.dataset.lean = ''; }
    };
    card.addEventListener('pointerup', end(true));
    card.addEventListener('pointercancel', end(false));
  }

  /* Automatic replies from sample dogs */
  function reply(d, text) {
    const t = text.toLowerCase();
    if (/park|meet|walk|when|where|saturday|sunday|weekend|tomorrow|playdate/.test(t)) return `Yes! ${d.name} is free this weekend. Use "Plan a playdate" and pick a spot.`;
    if (/ball|stick|fetch|toy|rope|tug/.test(t)) return d.play.includes('Fetch') || d.play.includes('Tug') ? 'Did someone say toy? Ears are up. Bring two, just in case.' : `${d.name} respects toys from a distance, mostly lying down.`;
    if (/swim|water|lake/.test(t)) return d.play.includes('Swimming') ? 'Already wet. Somehow.' : `${d.name} treats puddles as lava, but will cheer from the shore.`;
    if (/hi|hello|hey|woof/.test(t)) return `Woof! ${d.name} says hello and is wagging at the screen.`;
    const pool = ['Tail wag confirmed.', `${d.name} tilted their head at that. Good sign.`, 'We are in. Treats are negotiable.'];
    return pool[text.length % pool.length];
  }
  function say(id, text) {
    const r = S.send(state, id, text, new Date());
    if (r === 'limit') return limit('messages');
    if (r !== 'sent') return;
    save();
    typing.add(id);
    render();
    $('#say-text').focus();
    setTimeout(() => {
      typing.delete(id);
      if (!S.receive(state, id, reply(by(id), text), new Date())) return;
      save();
      if (location.hash !== '#chat/' + id) { if (location.hash === '#matches') render(); return; }
      const draft = $('#say-text').value, had = document.activeElement === $('#say-text');
      render();
      $('#say-text').value = draft;
      if (had) $('#say-text').focus();
    }, 1100);
  }

  const readProfile = () => {
    const f = new FormData($('#profile'));
    const m = { name: f.get('name').trim(), breed: f.get('breed').trim(), age: +f.get('age'), size: +f.get('size'), energy: +f.get('energy'), play: f.getAll('play'), goal: f.get('goal'), bio: f.get('bio').trim(), look: { coat: f.get('coat'), ear: f.get('ear') } };
    if (photo) m.photo = photo;
    return m;
  };
  const portrait = () => { $('#portrait').innerHTML = myFace(readProfile()); $('#drop-photo').hidden = !photo; };
  async function usePhoto(file) {
    try {
      const img = await createImageBitmap(file), side = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 480;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 480, 480);
      photo = c.toDataURL('image/jpeg', .82);
      if ($('#profile')) portrait();
    } catch { toast('That file could not be read as an image.'); }
  }

  const ACTS = {
    pass: () => choose(false), like: () => choose(true), close: () => dialog.close(),
    undo() { if (lastPass && S.undo(state, lastPass)) { toast(`${by(lastPass).name} is back.`); lastPass = null; save(); render(); } },
    'clear-filters'() { state.filters = S.fresh().filters; save(); render(); },
    recycle() {
      const ids = Object.keys(state.seen).filter(id => S.undo(state, id));
      lastPass = null; save(); render();
      toast(ids.length ? `${ids.length} ${ids.length === 1 ? 'dog is' : 'dogs are'} back.` : 'You have not passed on any dogs.');
    },
    idea: el => say(location.hash.split('/')[1], el.textContent),
    plan: el => planner(el.dataset.id),
    'ask-unmatch': el => confirmBox(`Unmatch ${by(el.dataset.id).name}?`, 'The chat and any playdates with this dog are removed, and the dog will not be shown again.', 'unmatch', 'Unmatch', el.dataset.id),
    unmatch(el) { S.unmatch(state, el.dataset.id); save(); dialog.close(); location.hash = 'matches'; },
    'cancel-date'(el) { state.dates = state.dates.filter(d => d.id !== el.dataset.id); save(); render(); toast('Playdate removed.'); },
    ics(el) {
      const d = state.dates.find(x => x.id === el.dataset.id), a = document.createElement('a');
      const url = URL.createObjectURL(new Blob([S.ics(d, `Playdate: ${state.me.name} and ${by(d.dog).name}`, new Date())], { type: 'text/calendar' }));
      a.href = url; a.download = 'playdate.ics'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    'set-plan'(el) {
      state.plan = el.dataset.id; save();
      const inDialog = dialog.open; if (inDialog) dialog.close();
      // On the profile page, keep unsaved form edits: update the buttons only.
      if (inDialog) render(); else document.querySelectorAll('.more .plan').forEach(b => b.setAttribute('aria-pressed', b === el));
      toast(`You are on the ${S.PLANS[state.plan].name} plan.`);
    },
    'drop-photo'() { photo = null; portrait(); },
    'ask-reset': () => confirmBox('Erase everything?', 'Your profile, matches, chats and playdates will be deleted from this browser.', 'reset', 'Erase'),
    reset() {
      try { storage.removeItem('tindog'); } catch { /* nothing stored */ }
      state = S.fresh(); lastPass = null; dialog.close(); history.replaceState(null, '', 'app.html'); render(); scrollTo(0, 0);
    }
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) ACTS[el.dataset.act](el); });
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowLeft') choose(false);
    if (e.key === 'ArrowRight') choose(true);
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'p-photo') { if (e.target.files[0]) usePhoto(e.target.files[0]); }
    else if (e.target.closest('#filters')) {
      const id = e.target.id;
      state.filters = Object.fromEntries(new FormData($('#filters'))); state.filters.km = +state.filters.km;
      save(); render(); $('#' + id).focus();
    } else if (e.target.name === 'coat' || e.target.name === 'ear') { photo = null; portrait(); }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'say') say(location.hash.split('/')[1], $('#say-text').value);
    if (e.target.id === 'planner') {
      const error = S.plan(state, Object.fromEntries(new FormData(e.target)), new Date());
      if (error) { $('#d-error').textContent = error; return; }
      save(); dialog.close(); toast('Playdate saved.');
      if (location.hash === '#dates') render(); else location.hash = 'dates';
    }
    if (e.target.id === 'profile') {
      const m = readProfile(), first = !state.me;
      if (!m.name) { $('#p-name').value = ''; $('#p-name').reportValidity(); return; }
      state.me = m;
      if (first && wantPlan) state.plan = wantPlan;
      const ok = save();
      if (first) { if (location.hash === '#discover') render(); else location.hash = 'discover'; }
      else { render(); if (ok) toast('Profile saved.'); }
    }
  });
  addEventListener('hashchange', () => { if (dialog.open) dialog.close(); render(); });
  addEventListener('storage', e => { if (e.key === 'tindog') { state = S.load(storage); render(); } });

  if (state.me && wantPlan && wantPlan !== state.plan) {
    state.plan = wantPlan; save(); toast(`You are on the ${S.PLANS[wantPlan].name} plan.`);
  }
  render();
}
