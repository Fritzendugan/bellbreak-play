// Fleet combat. Only the Cheetah tick & authenticated journal change the match.
// Rendering, audio, pointer prediction and wall-clock time never decide damage.
export const N = 19,
  H = 17,
  SIZE = N * H,
  HZ = 20,
  LAST = 5;
export const seconds = { shop: 35, build: 30, battle: 22, drain: 1.45, report: 4 };
export const OP = {
  IN: 0,
  HELLO: 1,
  START: 2,
  DROP: 3,
  SWAP: 4,
  DRAW: 5,
  GUN: 6,
  AIM: 7,
  BACK: 8,
  BUY: 9,
  DONE: 10,
  AGAIN: 11,
  MAP: 12,
  OUT: 15,
};
export const colors = [
  '#f75449',
  '#267cea',
  '#f3a326',
  '#9459de',
  '#20af84',
  '#ed5899',
  '#7a9f28',
  '#3ca5c9',
];
export const flags = [
  'Tangerine',
  'Blueberry',
  'Honey',
  'Plum',
  'Peppermint',
  'Dragonfruit',
  'Pear',
  'Ice pop',
];
export const crew = [
  'Puffin',
  'Otter',
  'Gannet',
  'Shrimp',
  'Walrus',
  'Petrel',
  'Seal',
  'Prawn',
  'Badger',
  'Marlin',
  'Gecko',
  'Minnow',
  'Capybara',
  'Heron',
  'Ferret',
  'Frog',
];
export const ranks = ['Deckhand', 'Bosun', 'Skipper', 'Commodore', 'Bell keeper'];
export const steps = [0, 20, 55, 105, 175];
export function rank(x) {
  return steps.reduce((r, t, i) => (x >= t ? i : r), 0);
}
export const seas = ['Clementine Cay', 'Petal Shoals', 'Moonmilk Bay'];
export const charts = ['Twin Inlets', 'Crosswind', 'Needle Strait', 'Crown Reef'];
export const profiles = ['Pennant', 'Twin tails', 'Star flag', 'Sea ears', 'Sun crown'];
export const card = [
  [
    'Brick',
    [
      [0, 0],
      [1, 0],
    ],
    'Two snug stones. Overlap walls to reinforce them.',
  ],
  [
    'Elbow',
    [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
    'An inside corner. Turn it to fit.',
  ],
  ['Pin', [[0, 0]], 'One tiny stone. Fits even the meanest hole.'],
  [
    'Span',
    [
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
    'Three in a row. Stack on a wall for armor.',
  ],
  ['Rivet', [[0, 0]], 'Strengthen up to two adjacent walls.', 2],
  [
    'Stubborn',
    [
      [0, -1],
      [0, 0],
      [0, 1],
    ],
    'Three armored stones. Always vertical.',
    2,
  ],
  [
    'Echo',
    [
      [0, 0],
      [1, 0],
    ],
    'Play a second copy immediately.',
    3,
  ],
  ['Starfish', [[0, 0]], 'Regrows here after each volley, even if smashed.', 3],
  ['Powder keg', [[0, 0]], 'One extra shell pierces double armor.', 2],
  [
    'Cobble',
    [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    'Place three stones at double strength.',
    3,
  ],
  ['Pearl', [[0, 0]], 'Earn 2 coins. First 25 plays only.', 3],
  [
    'Crab claw',
    [
      [-1, 0],
      [0, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ],
    'Raise a whole little bay at once.',
    2,
  ],
];
export const kit = [
  ['Pocket', 'Hold or swap a card once per build.', 3],
  ['Wind vane', 'Three redraws each build.', 3],
  ['Shipwright', 'Restore five fallen stones per tide.', 4],
  ['Hot fuse', 'Shorten reloads by a third.', 5],
];
export const names = ['Watch', 'Harbor', 'Citadel'];
export const mounts = [2, 3, 5];
export const X = (i) => i % N,
  Y = (i) => Math.floor(i / N),
  tile = (x, y) => y * N + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < H;
const all = Array.from({ length: SIZE }, (_, i) => i);
const dirs = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const adjacent = all.map((i) =>
  dirs
    .map(([a, b]) => [X(i) + a, Y(i) + b])
    .filter(([x, y]) => inside(x, y))
    .map(([x, y]) => tile(x, y)),
);
const near = adjacent.map((cells, i) => cells.filter((j) => X(i) === X(j) || Y(i) === Y(j)));
export const distance = (i, b) => Math.max(Math.abs(X(i) - b.x), Math.abs(Y(i) - b.y));
export function shape(id, r = 0) {
  return card[id][1].map(([x, y]) => {
    for (let n = 0; id !== 5 && n < (r & 3); n++) [x, y] = [-y, x];
    return [x, y];
  });
}
export function footprint(id, at, r) {
  return shape(id, r).map(([x, y]) => {
    const a = X(at) + x,
      b = Y(at) + y;
    return inside(a, b) ? tile(a, b) : -1;
  });
}
export function chart(size) {
  const cols = size <= 4 ? 2 : Math.ceil(size / 2),
    rows = Math.ceil(size / cols);
  const w = cols * 22,
    h = rows * 21;
  const places = Array.from({ length: size }, (_, k) => ({
    x: 11 + 22 * (k % cols) + (k >= cols && size % 2 ? 11 : 0),
    y: 11 + 21 * Math.floor(k / cols),
  }));
  return { cols, rows, w, h, places, region: Math.ceil(size / 2) - 1 };
}
function castle(x, y, j) {
  const r = j + 2,
    b = {
      x,
      y,
      r,
      j,
      i: tile(x, y),
      cap: mounts[j],
      live: false,
      down: false,
      ring: [],
      lost: 0,
      need: 0,
      edge: [],
      slots: [],
    };
  b.ring = all.filter((i) => distance(i, b) === r);
  // Free crewed mounts inside each court. Moving a gun doesn't create a new one.
  b.slots = [
    [-1, 1],
    [1, 1],
    [0, -2],
    [-3, 0],
    [3, 0],
  ]
    .slice(0, b.cap)
    .map(([dx, dy]) => tile(x + dx, y + dy));
  return b;
}
export function fort(seat, k, sea = 0) {
  const cx = (x) => (sea === 1 ? N - 1 - x : x),
    cy = (y) => (sea === 2 ? H - 1 - y : y);
  const bases = [
    [3, 4],
    [4, 12],
    [13, 7],
  ].map(([x, y], j) => castle(cx(x), cy(y), j));
  const wall = Array(SIZE).fill(0),
    rocks = [
      [0, 0],
      [1, 0],
      [18, 16],
      [17, 16],
      [18, 15],
      [0, 16],
      [10, 15],
      [11, 15],
      [7, 1],
      [18, 0],
      [17, 1],
    ]
      .slice(0, 7 + sea * 2)
      .map(([x, y]) => tile(cx(x), cy(y)));
  const p = {
    ...seat,
    k,
    bases,
    wall,
    rocks,
    sea,
    coins: 6,
    score: 0,
    deck: [0, 1, 3, 2, 0, 3, 1, 2],
    kit: [],
    stow: null,
    stars: [],
    broken: [],
    ready: false,
    undo: [],
    bought: [],
    guns: [],
    placed: 0,
    flow: 0,
    hits: 0,
    shots: 0,
    bells: 0,
    bonus: 0,
  };
  for (const b of bases)
    for (const i of b.ring) {
      if (
        !b.j ||
        (b.j === 1 && !(Y(i) === b.y + b.r && [b.x, b.x + 1].includes(X(i)))) ||
        (b.j === 2 && Math.abs(X(i) - b.x) + Math.abs(Y(i) - b.y) >= 7)
      )
        wall[i] = 1;
    }
  refresh(p);
  return p;
}
// Flood the actual court, not the dashed suggestion. Orthogonal leaks matter.
// Count diagonal stone corners too, once. Offshore scraps don't add protection.
export function enclosure(p, b) {
  const seen = new Uint8Array(SIZE),
    queue = [b.i],
    edge = new Set();
  seen[b.i] = 1;
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n];
    if (!X(i) || !Y(i) || X(i) === N - 1 || Y(i) === H - 1) return [];
    for (const j of adjacent[i]) if (p.wall[j]) edge.add(j);
    for (const j of near[i])
      if (!seen[j] && !p.wall[j]) {
        seen[j] = 1;
        queue.push(j);
      }
  }
  return [...edge];
}
function refresh(p) {
  p.guns = [];
  for (const b of p.bases) {
    b.edge = enclosure(p, b);
    b.live = b.edge.length > 0;
    b.down = false;
    b.lost = 0;
    b.need = Math.ceil((b.edge.length * 7) / 10);
    if (b.live)
      b.slots.forEach((i, slot) =>
        p.guns.push({ i, base: b.j, slot, land: 0, ready: 0, dead: false }),
      );
  }
}
export function offers(p, round) {
  return [...[0, 1, 2].map((i) => 4 + ((i + 3 * (round - 1) + p.sea) % 8)), 30, 31, 32, 33];
}
export const goods = (n) => (n >= 30 ? kit[n - 30] : card[n]);
export const owned = (p, n) => (n >= 30 ? p.kit.includes(n - 30) : p.bought.includes(n));
function buy(p, n, round) {
  if (!offers(p, round).includes(n) || owned(p, n)) return;
  const cost = goods(n).at(-1);
  if (p.coins < cost) return;
  p.coins -= cost;
  p.bought.push(n);
  if (n >= 30) p.kit.push(n - 30);
  else p.deck.unshift(n);
}
export function canDrop(p, i, r = 0) {
  if (i < 0 || i >= SIZE) return false;
  const cells = footprint(p.deck[0], i, r);
  return (
    cells.every(
      (c) => c >= 0 && !p.rocks.includes(c) && !p.bases.some((b) => distance(c, b) < b.r),
    ) && cells.some((c) => p.wall[c] < 2)
  );
}
function save(p) {
  // Bounded action history, no snapshots of other players or incoming rounds.
  const { wall, deck, stow, swap, redraw, stars, echo, coins, placed, bonus } = p;
  p.undo.push({
    wall: wall.slice(),
    deck: deck.slice(),
    stow,
    swap,
    redraw,
    stars: stars.slice(),
    echo,
    coins,
    placed,
    bonus,
    slots: p.bases.map((b) => b.slots.slice()),
  });
  if (p.undo.length > 12) p.undo.shift();
}
function drop(p, i, r) {
  if (!canDrop(p, i, r)) return;
  save(p);
  const id = p.deck[0];
  p.placed++;
  for (const c of footprint(id, i, r))
    p.wall[c] = [5, 9].includes(id) ? 2 : Math.min(2, p.wall[c] + 1);
  if (id === 4)
    for (const j of adjacent[i].filter((j) => p.wall[j] === 1).slice(0, 2)) p.wall[j] = 2;
  if (id === 7 && !p.stars.includes(i)) p.stars.push(i);
  if (id === 8) p.bonus++;
  if (id === 10 && p.placed <= 25) p.coins += 2;
  refresh(p);
  if (id === 6 && !p.echo) {
    p.echo = true;
    return;
  }
  p.echo = false;
  p.deck.push(p.deck.shift());
}
export function canMount(p, g, i) {
  if (!g || i < 0 || i >= SIZE || p.guns.some((a) => a.i === i)) return false;
  const b = p.bases[g.base];
  return b.live && distance(i, b) > 0 && distance(i, b) < b.r;
}
export function intact(b) {
  return b.live && b.lost < b.need;
}
export function targetBase(p, i) {
  return p.bases.find((b) => b.live && b.i === i);
}
export function nextGun(p, t) {
  return p.guns.find((g) => !g.dead && g.ready <= t);
}
export const point = (s, k, i) => [s.map.places[k].x + X(i) - 9, s.map.places[k].y + Y(i) - 8];
export function fire(s, p, to, i, t) {
  const rival = s.players[to],
    gun = nextGun(p, t);
  if (!gun || !rival || p.k === to || i < 0 || i >= SIZE) return;
  const [x, y] = point(s, p.k, gun.i),
    [a, b] = point(s, to, i);
  const flight = Math.min(27, 10 + Math.floor(Math.sqrt((x - a) ** 2 + (y - b) ** 2) / 3));
  gun.land = t + flight;
  gun.ready = gun.land + (p.kit.includes(3) ? 6 : 9);
  p.shots++;
  const hot = p.bonus > 0;
  if (hot) p.bonus--;
  s.air.push({
    from: p.k,
    to,
    i,
    source: gun.i,
    t,
    end: gun.land,
    hot,
    id: `${s.turn}:${p.k}:${p.shots}`,
  });
}
function impact(s, shot, t) {
  const { from, to, i } = shot,
    p = s.players[from],
    q = s.players[to],
    b = targetBase(q, i),
    g = q.guns.find((c) => !c.dead && c.i === i);
  let value = 0,
    kind = 'miss';
  if (q.wall[i]) {
    const amount = Math.min(q.wall[i], shot.hot ? 2 : 1);
    q.wall[i] -= amount;
    value = amount;
    kind = q.wall[i] ? 'chip' : 'stone';
    if (!q.wall[i]) {
      q.broken.push(i);
      for (const a of q.bases)
        if (a.edge.includes(i)) {
          a.lost++;
          if (a.lost === a.need) kind = 'breach';
        }
    }
  } else if (b && !b.down) {
    if (intact(b)) kind = 'clang';
    else {
      b.down = true;
      value = 12 + b.j * 4;
      kind = 'bell';
      p.bells++;
    }
  } else if (g) {
    if (intact(q.bases[g.base])) kind = 'clang';
    else if (q.guns.filter((c) => !c.dead).length > 1) {
      g.dead = true;
      value = 3;
      kind = 'gun';
    } else kind = 'last';
  }
  p.score += value;
  if (value) p.hits++;
  s.events.push({ ...shot, kind, value, at: t });
  if (s.events.length > 80) s.events.shift();
}
function shop(s, p) {
  p.bought = [];
  p.ready = false;
  p.undo = [];
  p.placed = 0;
  p.echo = false;
  p.bonus = 0;
  for (const i of p.bases[0].ring) p.wall[i] = Math.max(1, p.wall[i]);
  for (const i of p.stars) p.wall[i] = Math.max(1, p.wall[i]);
  if (p.kit.includes(2))
    for (const i of p.broken.filter((i) => !p.wall[i]).slice(0, 5)) p.wall[i] = 1;
  p.broken = [];
  refresh(p);
  if (p.bot) {
    buy(p, s.round === 1 ? 4 : 33, s.round);
    p.ready = true;
  }
}
function phase(s, name, t) {
  s.phase = name;
  s.turn++;
  s.since = t;
  s.until =
    seconds[name] && !(s.solo && name === 'shop') ? t + Math.round(seconds[name] * HZ) : Infinity;
  if (name === 'shop') {
    s.round++;
    s.events = [];
    s.air = [];
  }
  for (const p of s.players) {
    p.botAt = Infinity;
    if (name === 'shop') shop(s, p);
    if (name === 'build') {
      p.ready = false;
      p.swap = p.kit.includes(0);
      p.redraw = p.kit.includes(1) ? 3 : 0;
      if (p.bot) p.botAt = t + 22;
    }
    if (name === 'battle') {
      p.undo = [];
      p.hits = p.shots = p.bells = 0;
      p.before = p.score;
      if (p.echo) {
        p.deck.push(p.deck.shift());
        p.echo = false;
      }
      refresh(p);
      if (p.bot) p.botAt = t + 16;
    }
    if (name === 'report') {
      const saved = p.bases.filter((b) => b.live && !b.down).length;
      p.income = 5 + saved + Math.min(3, p.bells);
      p.coins += p.income;
      p.score += saved * 3;
      p.gain = p.score - p.before;
    }
  }
}
// Admiral builds on a visible clock and uses the same launch, flight and reload rules.
function robot(s, p, t) {
  p.botAt = Infinity;
  if (s.phase === 'build') {
    const missing = p.bases.flatMap((b) => b.ring).filter((i) => !p.wall[i]);
    const cells = missing.length
      ? missing
      : p.bases.flatMap((b) => b.ring).filter((i) => p.wall[i] === 1);
    const c = cells[0];
    if (c !== undefined) {
      let choice = null,
        best = 0;
      for (let r = 0; r < 4; r++)
        for (const [dx, dy] of shape(p.deck[0], r)) {
          const i = c - dx - N * dy;
          if (!canDrop(p, i, r)) continue;
          const score = footprint(p.deck[0], i, r).filter((v) => cells.includes(v)).length;
          if (score > best) {
            best = score;
            choice = [i, r];
          }
        }
      if (choice) drop(p, ...choice);
      else p.deck.push(p.deck.shift());
    }
    p.botAt = t + Math.max(18, 36 - s.round * 3);
  } else if (s.phase === 'battle') {
    const q = s.players[(p.k + 1) % s.players.length];
    const taken = new Set(s.air.filter((f) => f.from === p.k).map((f) => f.i));
    const live = q.bases.filter((a) => a.live && !a.down);
    const bell = live.find((b) => !intact(b) && !taken.has(b.i));
    const walls = live.flatMap((a) => a.edge).filter((v) => q.wall[v] && !taken.has(v));
    let i =
      bell?.i ??
      walls[(s.round * 5 + p.shots * 13) % walls.length] ??
      all.find((j) => q.wall[j]) ??
      0;
    if ((p.shots + s.round) % 6 === 0 && !bell) i = 0;
    fire(s, p, q.k, i, t);
    p.botAt = t + Math.max(5, 11 - s.round);
  }
}
function transition(s, t) {
  switch (s.phase) {
    case 'shop':
      phase(s, 'build', t);
      break;
    case 'build':
      phase(s, 'battle', t);
      break;
    case 'battle':
      phase(s, 'drain', t);
      break;
    case 'drain':
      phase(s, 'report', t);
      break;
    case 'report':
      phase(s, s.round >= LAST ? 'over' : 'shop', t);
      break;
  }
}
// Event skipping is exact: never run every empty tick after a backgrounded tab.
export function advance(s, t) {
  while (true) {
    let next = s.until;
    if (s.phase === 'shop' && s.players.every((p) => p.ready)) next = s.at;
    for (const p of s.players) if (p.botAt < next) next = p.botAt;
    for (const a of s.air) next = Math.min(next, a.end);
    if (next > t || !isFinite(next)) break;
    s.at = next;
    if (s.air.length) {
      const landed = s.air.filter((a) => a.end <= next);
      if (landed.length) {
        s.air = s.air.filter((a) => a.end > next);
        for (const a of landed) impact(s, a, next);
      }
    }
    if (next >= s.until || (s.phase === 'shop' && s.players.every((p) => p.ready)))
      transition(s, next);
    for (const p of s.players) if (p.botAt === next) robot(s, p, next);
  }
  s.at = t;
  return s;
}
export function empty() {
  return {
    members: [],
    players: [],
    phase: 'room',
    round: 0,
    turn: 0,
    sea: 0,
    until: Infinity,
    at: 0,
    air: [],
    events: [],
    solo: false,
  };
}
export function apply(s, t, id, op, arg, v) {
  if (op === OP.OUT) {
    s.members = s.members.filter((m) => m.id !== id);
    const p = s.players.find((m) => m.id === id);
    if (p) {
      p.id = -100 - p.k;
      p.bot = true;
      p.ready = true;
      if (['battle', 'build'].includes(s.phase)) p.botAt = t + 10;
    }
    return;
  }
  if (op === OP.HELLO) {
    if (!s.members.some((m) => m.id === id || m.nonce === arg) && s.members.length < 8 && arg > 0) {
      let name = crew[v % crew.length];
      if (s.members.some((m) => m.name === name)) name += ' ' + (s.members.length + 1);
      s.members.push({
        id,
        nonce: arg,
        name,
        cos: Math.floor(v / 16) % profiles.length,
        rank: Math.floor(v / 80) % 5,
      });
    }
    return;
  }
  if (arg !== s.turn || !s.members.some((m) => m.id === id)) return;
  const host = s.members[0]?.id === id;
  if (s.phase === 'over' && op === OP.AGAIN && host) {
    s.players = [];
    s.air = [];
    s.events = [];
    s.round = 0;
    phase(s, 'room', t);
    return;
  }
  if (s.phase === 'room' && host) {
    if (op === OP.MAP) {
      s.sea = v % seas.length;
      return;
    }
    if (op !== OP.START || s.members.length > 8) return;
    s.solo = s.members.length === 1;
    const seats = s.members.slice();
    if (s.solo) seats.push({ bot: true, id: -1, name: 'Admiral Clack', cos: 2, rank: 2 });
    s.map = chart(seats.length);
    s.players = seats.map((m, k) => fort(m, k, s.sea));
    s.match = t;
    phase(s, 'shop', t);
    return;
  }
  const p = s.players.find((m) => m.id === id);
  if (!p) return;
  if (s.phase === 'shop' && !p.ready) {
    if (op === OP.DONE) p.ready = true;
    else if (op === OP.BUY) buy(p, v, s.round);
    return;
  }
  if (s.phase === 'battle' && op === OP.AIM) {
    fire(s, p, Math.floor(v / 1000), v % 1000, t);
    return;
  }
  if (s.phase !== 'build') return;
  if (op === OP.DROP && Math.floor(v / 4000) === p.deck[0])
    drop(p, v % 1000, Math.floor(v / 1000) % 4);
  if (op === OP.GUN) {
    const g = p.guns[Math.floor(v / 1000)],
      i = v % 1000;
    if (canMount(p, g, i)) {
      save(p);
      p.bases[g.base].slots[g.slot] = i;
      refresh(p);
    }
  }
  if (op === OP.BACK && p.undo.length) {
    const { slots, ...prev } = p.undo.pop();
    Object.assign(p, prev);
    p.bases.forEach((b, j) => (b.slots = slots[j]));
    refresh(p);
  }
  if (op === OP.SWAP && p.swap && !p.echo) {
    save(p);
    p.swap = false;
    const cur = p.deck.shift();
    if (p.stow !== null) p.deck.unshift(p.stow);
    p.stow = cur;
  }
  if (op === OP.DRAW && !p.echo) {
    const stuck = !p.redraw && !all.some((i) => [0, 1, 2, 3].some((r) => canDrop(p, i, r)));
    if (p.redraw || stuck) {
      save(p);
      if (p.redraw) p.redraw--;
      p.deck.push(p.deck.shift());
    }
  }
}
export const placeArg = (p, i, r) => p.deck[0] * 4000 + r * 1000 + i;
export function command(s, t, id, op, turn, v) {
  advance(s, t);
  apply(s, t, id, op, turn, v);
  advance(s, t);
  return s;
}
// On the wire: four integers, with a short sequence in the high argument bits.
export function consume(s, log, offset = 0) {
  for (let i = offset; i + 3 < log.length; i += 4) {
    const packed = log[i + 3];
    command(s, log[i], log[i + 1], packed % 16, log[i + 2], Math.floor(packed / 16) % 100000);
  }
  return s;
}
export function replay(log, t) {
  const s = consume(empty(), log);
  return advance(s, Math.max(t, s.at));
}
export function leaders(s) {
  return [...s.players].sort((a, b) => b.score - a.score || a.k - b.k);
}
