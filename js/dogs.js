/* Sample dogs and the illustrator that draws them (and the user's own dog). */
(function (root) {
  const SIZES = ['Small', 'Medium', 'Large', 'Giant'];
  const ENERGY = ['Couch potato', 'Steady walker', 'Zoomies'];
  const PLAY = ['Fetch', 'Chase', 'Tug', 'Wrestling', 'Swimming', 'Sniff walks', 'Sunbathing'];
  const GOALS = ['Playdates', 'Walking buddy', 'True love'];

  const COATS = {
    Golden: ['#e9a94f', '#c67f2c', '#f8dca6'],
    Chocolate: ['#8a5436', '#653822', '#c08a63'],
    Black: ['#3d3a44', '#26242c', '#77707f'],
    Cream: ['#f3dfbe', '#d9b98a', '#fff6e6'],
    Grey: ['#9aa0ab', '#6d7481', '#e9ebef'],
    Fawn: ['#d9ab78', '#4a3530', '#5a423b'],
    Red: ['#d9783a', '#b2561f', '#fff1de'],
    Tricolour: ['#c9803f', '#3b3034', '#fff4e6']
  };
  const EARS = { Floppy: 'flop', Pointy: 'prick', Long: 'long', Folded: 'fold', Bat: 'bat', Fluffy: 'fluffy' };

  const dog = (id, name, breed, age, sex, size, energy, play, km, goal, bio, bg, look) =>
    ({ id, name, breed, age, sex, size, energy, play, km, goal, bio, bg, look });

  const DOGS = [
    dog('biscuit', 'Biscuit', 'Golden Retriever', 3, 'F', 2, 2, ['Fetch', 'Swimming', 'Chase'], 1.2, 'Playdates', 'Will return your ball. Will not give it back. These are different things.', '#9ed8f0', { coat: 'Golden', ear: 'flop', tongue: 1 }),
    dog('otto', 'Otto', 'Dachshund', 5, 'M', 0, 1, ['Sniff walks', 'Tug', 'Sunbathing'], 0.8, 'Walking buddy', 'Long dog, short walks. I investigate every hedge personally.', '#ffd25e', { coat: 'Chocolate', ear: 'long', head: 'long', muzzle: 'long', brow: 1 }),
    dog('nova', 'Nova', 'Siberian Husky', 2, 'F', 2, 2, ['Chase', 'Wrestling', 'Tug'], 3.4, 'Playdates', 'I have opinions and I sing them. Looking for someone who can keep up.', '#b9c8ff', { coat: 'Grey', ear: 'prick', mask: 1, eye: '#4aa5de' }),
    dog('pancake', 'Pancake', 'French Bulldog', 4, 'M', 0, 0, ['Sunbathing', 'Tug'], 0.5, 'True love', 'Snores in surround sound. Seeking a warm spot and someone to share it.', '#ffb9a3', { coat: 'Cream', ear: 'bat', head: 'wide', patch: 1 }),
    dog('ziggy', 'Ziggy', 'Border Collie', 2, 'M', 1, 2, ['Fetch', 'Chase'], 2.1, 'Playdates', 'Already herded the children. Now accepting other projects.', '#bfe3a1', { coat: 'Black', light: '#fffaf2', ear: 'fold', blaze: 1, tongue: 1 }),
    dog('mabel', 'Mabel', 'Beagle', 6, 'F', 1, 1, ['Sniff walks', 'Chase'], 1.7, 'Walking buddy', 'My nose makes the plans. I just attend.', '#ffe39a', { coat: 'Tricolour', ear: 'long', blaze: 1 }),
    dog('coco', 'Coco', 'Toy Poodle', 7, 'F', 0, 1, ['Fetch', 'Sunbathing'], 2.6, 'True love', 'Freshly groomed, emotionally available, slightly judgemental.', '#f7b6d2', { coat: 'Red', light: '#eda26b', ear: 'fluffy', muzzle: 'long' }),
    dog('tank', 'Tank', 'English Mastiff', 5, 'M', 3, 0, ['Sunbathing', 'Sniff walks'], 4.3, 'True love', 'Ninety kilos of lap dog. Gentle with everyone, including the cat.', '#c9b8ef', { coat: 'Fawn', ear: 'flop', head: 'wide' }),
    dog('maple', 'Maple', 'Shiba Inu', 3, 'F', 1, 1, ['Chase', 'Sniff walks'], 3.0, 'Walking buddy', 'I come when called, provided I was already coming.', '#a9e0d2', { coat: 'Red', ear: 'prick', cheeks: 1 }),
    dog('waffles', 'Waffles', 'Pomeranian', 4, 'M', 0, 2, ['Chase', 'Tug'], 1.1, 'Playdates', 'Two kilos of dog in eight kilos of fluff. Believes he is a wolf.', '#ffcf9e', { coat: 'Golden', ear: 'prick', ruff: 1, tongue: 1 }),
    dog('bruno', 'Bruno', 'Labrador', 1, 'M', 2, 2, ['Swimming', 'Fetch', 'Wrestling'], 2.9, 'Playdates', 'Has never met a puddle, a stranger or a sandwich he did not love.', '#9fd3ff', { coat: 'Chocolate', ear: 'flop', tongue: 1 }),
    dog('duchess', 'Duchess', 'Great Dane', 4, 'F', 3, 1, ['Chase', 'Sniff walks', 'Wrestling'], 5.2, 'Walking buddy', 'Can see into your garden. Liked what she saw.', '#e6c8b4', { coat: 'Grey', light: '#b9bec7', ear: 'flop', head: 'long', muzzle: 'long' })
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const INK = '#2a0d18';
  let uid = 0;
  const mirror = p => p + `<g transform="translate(200) scale(-1 1)">${p}</g>`;
  const puff = (pts, fill) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  const ring = (n, cx, cy, R, r, fill) => puff(Array.from({ length: n }, (_, i) =>
    [(cx + R * Math.cos(i * 6.2832 / n)).toFixed(1), (cy + R * Math.sin(i * 6.2832 / n)).toFixed(1), r]), fill);

  const HEADS = {
    round: 'M100 32C146 32 160 62 158 96C156 136 132 158 100 158C68 158 44 136 42 96C40 62 54 32 100 32Z',
    long: 'M100 30C140 30 152 58 148 90C144 130 128 160 100 160C72 160 56 130 52 90C48 58 60 30 100 30Z',
    wide: 'M100 38C148 38 164 64 164 98C166 140 138 158 100 158C62 158 34 140 36 98C36 64 52 38 100 38Z'
  };

  function draw(look, label) {
    const id = 'dog' + (++uid);
    const [coat, shade, lightBase] = COATS[look.coat] || COATS.Golden;
    const light = look.light || lightBase;
    const head = HEADS[look.head] || HEADS.round;
    const inner = '#f2a6a0';
    const back = {
      prick: mirror(`<path d="M46 84C38 48 40 20 50 8C70 16 88 32 94 48Z" fill="${shade}"/><path d="M54 66C49 46 50 32 54 24C66 30 76 40 80 50Z" fill="${inner}"/>`),
      bat: mirror(`<path d="M44 84C26 50 26 16 44 10C64 6 84 34 88 52Z" fill="${shade}"/><path d="M50 68C38 46 38 26 47 22C59 20 70 40 74 52Z" fill="${inner}"/>`),
      fluffy: mirror(puff([[38, 74, 21], [30, 96, 22], [33, 120, 20], [42, 138, 14]], shade))
    }[look.ear] || '';
    const front = {
      flop: mirror(`<path d="M70 38C38 30 18 58 20 98C21 124 44 124 51 102C56 82 60 62 74 46Z" fill="${shade}"/>`),
      long: mirror(`<path d="M66 42C34 38 20 74 18 116C17 156 46 160 53 126C57 98 56 70 72 50Z" fill="${shade}"/>`),
      fold: mirror(`<path d="M50 66C34 40 50 18 86 36C76 46 68 62 44 82C40 78 44 72 50 66Z" fill="${shade}"/>`),
      fluffy: puff([[74, 38, 20], [100, 28, 24], [126, 38, 20], [100, 46, 20]], coat)
    }[look.ear] || '';
    const lng = look.muzzle === 'long';
    const eyes = look.eye || INK;
    const eye = x => `<circle cx="${x}" cy="87" r="9" fill="${eyes}"/>` +
      (look.eye ? `<circle cx="${x}" cy="87" r="4.6" fill="${INK}"/>` : '') +
      `<circle cx="${x + 3}" cy="83.5" r="2.8" fill="#fff"/>`;
    const dark = look.coat === 'Black' || look.coat === 'Chocolate';
    return `<svg class="dog" viewBox="0 0 200 220" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>
<defs><clipPath id="${id}"><path d="${head}"/></clipPath><clipPath id="${id}b"><path d="M22 224C22 178 58 148 100 148S178 178 178 224Z"/></clipPath></defs>
${look.ruff ? ring(13, 100, 112, 66, 24, shade) + ring(12, 100, 114, 56, 24, light) : ''}${back}
<g clip-path="url(#${id}b)"><rect width="200" height="224" fill="${coat}"/><ellipse cx="100" cy="226" rx="38" ry="52" fill="${light}"/><path d="M128 140C142 170 144 200 138 230H200V140Z" fill="${INK}" opacity=".13"/></g>
<path d="M54 160Q100 192 146 160" fill="none" stroke="${look.collar || '#2456c9'}" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="186" r="9" fill="#ffd23f"/><circle cx="100" cy="186" r="3" fill="${INK}" opacity=".35"/>
<path d="${head}" fill="${coat}"/>
<g clip-path="url(#${id})">${look.mask ? `<path d="M100 74C84 50 48 62 42 96C40 140 66 164 100 164S160 140 158 96C152 62 116 50 100 74Z" fill="${light}"/>` : ''}${look.blaze ? `<path d="M90 20H110C108 60 112 86 132 112V164H68V112C88 86 92 60 90 20Z" fill="${light}"/>` : ''}${look.cheeks ? `<ellipse cx="58" cy="124" rx="28" ry="24" fill="${light}"/><ellipse cx="142" cy="124" rx="28" ry="24" fill="${light}"/>` : ''}${look.patch ? `<ellipse cx="130" cy="82" rx="28" ry="32" fill="${shade}"/>` : ''}<path d="M132 20C152 70 148 126 112 164H190V20Z" fill="${INK}" opacity=".09"/></g>
${front}
${look.brow || look.cheeks ? `<ellipse cx="75" cy="70" rx="7" ry="4.5" fill="${light}"/><ellipse cx="125" cy="70" rx="7" ry="4.5" fill="${light}"/>` : ''}
${look.tongue ? '<path d="M88 134H112V150C112 168 88 168 88 150Z" fill="#f0647e"/><path d="M100 138V154" stroke="#c93f5c" stroke-width="2.5" stroke-linecap="round"/>' : ''}
<path d="${lng ? 'M100 92C120 92 126 112 124 126C122 144 112 148 100 142C88 148 78 144 76 126C74 112 80 92 100 92Z' : 'M100 98C124 98 136 112 134 126C132 144 114 148 100 139C86 148 68 144 66 126C64 112 76 98 100 98Z'}" fill="${light}"/>
<path d="M100 120V132M84 131Q92 141 100 132Q108 141 116 131" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M84 107C84 99 116 99 116 107C116 116 106 122 100 122S84 116 84 107Z" fill="${INK}"/><ellipse cx="94" cy="106" rx="5" ry="2.4" fill="#fff" opacity=".45"/>
${dark ? '<circle cx="75" cy="87" r="11.5" fill="#fff" opacity=".28"/><circle cx="125" cy="87" r="11.5" fill="#fff" opacity=".28"/>' : ''}<g class="eyes">${eye(75)}${eye(125)}</g></svg>`;
  }

  const api = { SIZES, ENERGY, PLAY, GOALS, COATS, EARS, DOGS, draw, esc };
  if (typeof module === 'object') module.exports = api; else root.TinDogData = api;
})(typeof window === 'undefined' ? globalThis : window);
