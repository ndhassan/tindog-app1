{
  const { DOGS, SIZES, ENERGY, PLAY, draw } = TinDogData;
  const $ = s => document.querySelector(s);
  const by = id => DOGS.find(d => d.id === id);
  const art = id => draw(by(id).look);

  $('#pack').innerHTML = ['mabel', 'nova', 'biscuit', 'pancake', 'ziggy', 'waffles'].map(art).join('');
  $('#duo').innerHTML = art('coco') + art('tank');
  $('#peek').innerHTML = art('maple') + art('bruno');
  document.querySelectorAll('[data-dog]').forEach(el => { el.innerHTML = art(el.dataset.dog); });

  const options = (name, type, list, on) => list.map((label, i) =>
    `<label><input type="${type}" name="${name}" value="${type === 'radio' ? i : label}"${on.includes(i) ? ' checked' : ''}><span>${label}</span></label>`).join('');
  $('#try-size').innerHTML = options('size', 'radio', SIZES, [1]);
  $('#try-energy').innerHTML = options('energy', 'radio', ENERGY, [2]);
  $('#try-play').innerHTML = options('play', 'checkbox', PLAY, [0, 1]);

  const rank = () => {
    const f = new FormData($('#try'));
    const me = { size: +f.get('size'), energy: +f.get('energy'), play: f.getAll('play') };
    $('#ranks').innerHTML = DOGS.map(d => ({ d, fit: TinDogStore.compat(me, d) }))
      .sort((a, b) => b.fit.score - a.fit.score).slice(0, 4)
      .map(({ d, fit }) => {
        const why = [fit.parts[0], fit.parts[1], fit.parts[2]].sort((a, b) => b.got / b.of - a.got / a.of).slice(0, 2);
        return `<li><div class="face" style="background:${d.bg}">${draw(d.look)}</div>
          <div><h3>${d.name} <span>${d.breed}</span></h3><div class="bar"><i style="width:${fit.score}%"></i></div><p>${why.map(w => w.note).join('. ')}.</p></div>
          <strong>${fit.score}</strong></li>`;
      }).join('');
  };
  $('#try').addEventListener('change', rank);
  $('#try').addEventListener('submit', e => e.preventDefault());
  rank();

  /* The pack watches the pointer. */
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    const dogs = [...document.querySelectorAll('#pack .dog')].map(el => ({ el, eyes: el.querySelector('.eyes') }));
    let queued = false;
    $('.hero').addEventListener('pointermove', e => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const spots = dogs.map(d => d.el.getBoundingClientRect());
        dogs.forEach((d, i) => {
          const r = spots[i], x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .4, n = Math.hypot(x, y) || 1;
          const reach = Math.min(1, n / 120) * 4;
          d.eyes.setAttribute('transform', `translate(${(x / n * reach).toFixed(1)} ${(y / n * reach).toFixed(1)})`);
        });
      });
    });
  }
}
