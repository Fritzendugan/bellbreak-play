// Screen projection: one orthographic Godot scene, one transparent canvas for
// aiming and transient effects. No screen-space rounding in the simulation.
import {
  N,
  H,
  point,
  colors,
  canDrop,
  canMount,
  footprint,
  intact,
  nextGun,
  targetBase,
} from './tides.mjs';
const lean = 12 / 13,
  $ = (id) => document.getElementById(id);
const glass = $('spray'),
  frame = $('seaFrame'),
  stage = $('stage'),
  ctx = glass.getContext('2d');
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let view = null,
  pointer = null,
  drag = null,
  z = 1,
  dx = 0,
  dy = 0,
  w,
  h,
  s,
  x0,
  y0,
  offset,
  lastView,
  prevPointer,
  prevLayout = 0,
  layoutNo = 0,
  light = false;
export function locate(px, py) {
  const x = (px - x0) / s,
    y = (py - y0) / (s * lean);
  const { game: g } = view;
  for (const p of g.players) {
    const c = g.map.places[p.k],
      a = x - c.x + 9,
      b = y - c.y + 8;
    const col = Math.round(a),
      row = Math.round(b);
    if (col < 0 || row < 0 || col >= N || row >= H) continue;
    let i = row * N + col;
    if (g.phase === 'battle' && !p.wall[i] && !p.guns.some((g) => g.i === i && !g.dead)) {
      const bell = p.bases.find(
        (k) => Math.abs(a - k.x) < 0.93 && b - k.y > -1.19 && b - k.y < 0.6,
      );
      if (bell) i = bell.i;
    }
    return { k: p.k, i };
  }
  return null;
}
function position(k, i) {
  const [a, b] = point(view.game, k, i);
  return [x0 + s * a, y0 + s * b * lean];
}
function layout() {
  if (!view || !frame.offsetWidth) return;
  layoutNo++;
  const m = view.game.map;
  w = frame.clientWidth;
  h = frame.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.75);
  if (glass.width !== Math.round(w * dpr) || glass.height !== Math.round(h * dpr)) {
    glass.width = Math.round(w * dpr);
    glass.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // Leave a narrow sea lane for the zoom strip; the map never crops at fit.
  s = z * Math.min((w - 12) / m.w, (h - 38) / (m.h * lean));
  const width = m.w * s,
    height = m.h * s * lean;
  dx = clamp(dx, -Math.max(0, (width - w) / 2 + 8), Math.max(0, (width - w) / 2 + 8));
  dy = clamp(dy, -Math.max(0, (height - h) / 2 + 18), Math.max(0, (height - h) / 2 + 18));
  x0 = (w - width) / 2 + dx;
  y0 = (h - 26 - height) / 2 + dy;
  Object.assign(stage.style, {
    width: width + 'px',
    height: height + 'px',
    left: x0 + 'px',
    top: y0 + 'px',
  });
}
export function zoom(mode, x = w / 2, y = h / 2) {
  if (!view || !w) return;
  const map = view.game.map;
  if (mode === 'fit') {
    z = 1;
    dx = dy = 0;
  } else if (typeof mode === 'number') {
    const c = map.places[mode];
    if (!c) return;
    const old = s / z;
    z = Math.max(1, Math.min(4.5, Math.min(w / 21, (h - 34) / (20 * lean)) / old));
    dx = (map.w / 2 - c.x) * old * z;
    dy = (map.h / 2 - c.y + 0.5) * old * z * lean;
  } else {
    const factor = mode === 'plus' ? 1.23 : 1 / 1.23,
      old = z;
    z = clamp(z * factor, 1, 4.5);
    dx += (x - w / 2 - dx) * (1 - z / old);
    dy += (y - (h - 26) / 2 - dy) * (1 - z / old);
    if (z === 1) dx = dy = 0;
  }
  layout();
}
export function mount(inputs) {
  const pos = (e) => {
    const r = glass.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  glass.onwheel = (e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 'plus' : 'minus', ...pos(e));
  };
  glass.oncontextmenu = (e) => e.preventDefault();
  glass.onpointermove = (e) => {
    pointer = pos(e);
    if (drag) {
      dx = drag.dx + e.clientX - drag.x;
      dy = drag.dy + e.clientY - drag.y;
      layout();
    }
  };
  glass.onpointerleave = () => (pointer = null);
  glass.onlostpointercapture = glass.onpointercancel = glass.onpointerup = () => (drag = null);
  glass.onpointerdown = (e) => {
    if (!view) return;
    e.preventDefault();
    pointer = pos(e);
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      drag = { x: e.clientX, y: e.clientY, dx, dy };
      glass.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button === 2) {
      inputs.rotate();
      return;
    }
    if (e.button === 0) inputs.hit(locate(...pointer), e);
  };
  new ResizeObserver(layout).observe(frame);
}
export function surface(state, reset, flat) {
  view = state;
  light = flat;
  if (!view) {
    pointer = null;
    drag = null;
    return;
  }
  if (reset) {
    dx = dy = 0;
    z = 1;
    layout();
  }
}
export function paintFleet(g, lite) {
  if (lite) return;
  const fleet = g.players.map((p) => {
    const tiles = [[], [], [], p.guns.filter((u) => !u.dead).map((u) => u.i)];
    p.wall.forEach((level, i) => {
      if (level) tiles[p.stars.includes(i) ? 2 : level - 1].push(i);
    });
    return {
      ...g.map.places[p.k],
      cos: p.cos,
      color: colors[p.k],
      rocks: p.rocks,
      tiles,
      bases: p.bases.map(({ x, y, r, live, down }) => ({ x, y, r, live, down })),
    };
  });
  const d = JSON.stringify({ fleet, w: g.map.w, h: g.map.h, sea: g.sea, layout: g.map.region });
  if (d === offset) return;
  offset = d;
  window.bellInput('paint', d);
}
export function clearBay() {
  offset = null;
  surface(null);
}
function rect(x, y, w, h, r, fill, line, width = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.lineWidth = width;
    ctx.strokeStyle = line;
    ctx.stroke();
  }
}
function mark(x, y, r, fill, line, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.lineWidth = width;
    ctx.strokeStyle = line;
    ctx.stroke();
  }
}
function text(value, x, y, size = 13, color = '#ffffff', bg = '#10203ef2', bar) {
  ctx.font = `1000 ${size}px Nun, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const len = ctx.measureText(value).width + size * 1.35;
  if (bg) rect(x - len / 2, y - size * 0.84, len, size * 1.68, size * 0.65, bg, bar, bar ? 1.8 : 0);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y + 0.3);
}
function box(k, i, fill, border, scale = 1) {
  const [x, y] = position(k, i),
    d = s * scale;
  rect(
    x - d / 2,
    y - d * 0.5 * lean,
    d,
    d * lean,
    Math.min(4, d * 0.15),
    fill,
    border,
    Math.max(1, s * 0.058),
  );
}
function flatMap(p) {
  for (let i = 0; i < N * H; i++) {
    box(
      p.k,
      i,
      p.wall[i]
        ? p.wall[i] > 1
          ? '#ffbd45'
          : '#fff2cf'
        : p.rocks.includes(i)
          ? '#294559'
          : i % 2
            ? '#81bb59'
            : '#8dca63',
      null,
      0.975,
    );
    if (p.wall[i]) box(p.k, i, colors[p.k], null, 0.38);
  }
  for (const b of p.bases) {
    const [x, y] = position(p.k, b.i);
    mark(x, y, s * 0.6, b.down ? '#87553d' : '#ffbf20', '#fff5d1', 2);
  }
  for (const u of p.guns)
    if (!u.dead) mark(...position(p.k, u.i), s * 0.34, '#132341', colors[p.k], 2);
}
function island(g, p, own, fight, clock) {
  const mine = own?.k === p.k,
    mid = g.map.places[p.k];
  const tagX = x0 + s * mid.x,
    tagY = y0 + (mid.y - 9.64) * s * lean;
  if (light) flatMap(p);
  const guns = p.guns.filter((u) => !u.dead).length;
  const f = clamp(s * 0.59, 11, 16);
  if (mine)
    rect(
      tagX - 9.89 * s,
      y0 + (mid.y - 8.93) * s * lean,
      19.78 * s,
      18.16 * s * lean,
      Math.max(3, s * 0.43),
      null,
      '#ffefaa',
      2,
    );
  text(
    `${p.k + 1}   ${p.name}${mine ? ' · YOU' : ''}    /    ${p.score} pts    /    ${guns} guns`,
    tagX,
    tagY,
    f,
    mine ? '#fff2ae' : '#ffffff',
    '#0b2038ed',
    colors[p.k],
  );
  for (const b of p.bases) {
    const [x, y] = position(p.k, b.i);
    if (!fight && !b.live && mine) {
      ctx.setLineDash([Math.max(2, s * 0.16), Math.max(2, s * 0.1)]);
      for (const i of b.ring) if (!p.wall[i]) box(p.k, i, '#fff49b6b', '#714724', 0.91);
      ctx.setLineDash([]);
    }
    let label = b.live ? `${b.cap} guns` : `+${b.cap}`;
    let bg = b.live ? '#143f36ed' : '#25334fda',
      ink = b.live ? '#b4ffed' : '#fff9ce';
    if (fight) {
      if (!b.live) continue;
      if (b.down) {
        label = 'OUT';
        bg = '#623336e8';
        ink = '#ffd1c2';
      } else if (intact(b)) {
        label = `${b.lost}/${b.need}`;
        bg = mine ? '#143630ed' : '#782835f7';
        ink = '#fff';
        if (!mine) {
          for (const i of b.edge)
            if (p.wall[i]) {
              const [u, v] = position(p.k, i);
              const radius = clamp(s * 0.16, 2.2, 6);
              mark(u, v - 0.23 * s, radius + 1.65, '#4e1726');
              mark(u, v - 0.23 * s, radius, p.wall[i] === 2 ? '#fff337' : '#ff3d31', '#fff', 1);
            }
        }
      } else {
        label = mine ? 'OPEN' : 'HIT!';
        ink = '#fff';
        bg = '#d33945';
        mark(
          x,
          y - s * 0.23,
          s * (0.93 + (calm ? 0 : 0.1 * Math.sin(clock * 0.49))),
          '#ff3b421a',
          '#fffa9d',
          2.5,
        );
      }
    }
    const d = clamp(s * 0.43, 8.5, 13);
    text(label, x, y + s * 0.22, d, ink, bg);
    if (fight && b.live && !b.down && intact(b))
      rect(x - s * 0.72, y + s * 0.22 + d * 0.68, (1.44 * s * b.lost) / b.need, 3, 1, '#ffb135');
  }
  if (fight)
    for (const u of p.guns)
      if (u.ready > clock && !u.dead) {
        const [x, y] = position(p.k, u.i);
        ctx.beginPath();
        ctx.arc(
          x,
          y,
          s * 0.41,
          -Math.PI / 2,
          Math.PI * 1.5 - ((u.ready - clock) * Math.PI * 2) / 36,
        );
        ctx.strokeStyle = u.land > clock ? '#ffe491' : '#8bfff4';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
}
function ballistic(a, clock, me) {
  const [x0, y0] = position(a.from, a.source),
    [x1, y1] = position(a.to, a.i);
  const t = clamp((clock - a.t) / (a.end - a.t), 0, 1),
    height = Math.min(Math.hypot(y0 - y1, x0 - x1) * 0.22, h * 0.21, Math.min(y0, y1) * 0.75 + 10);
  const at = (v) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - s * 0.26 - height * 4 * v * (1 - v)];
  const [x, y] = at(t),
    r = clamp(s * 0.18, 3.8, 8);
  const hue = a.from === me ? '#fff4aa' : colors[a.from];
  mark(x, y0 + (y1 - y0) * t, r, '#06224159');
  if (!calm) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) ctx.lineTo(...at(Math.max(0, t - 0.17 * (1 - i / 6))));
    ctx.lineWidth = r * 0.82;
    ctx.strokeStyle = hue + 'b8';
    ctx.stroke();
  }
  mark(x, y, r, a.hot ? '#f65920' : '#152340', hue, 2);
  mark(x - r * 0.32, y - r * 0.32, r * 0.34, '#fff');
  mark(x1, y1, s * 0.34, null, hue, 1.4);
}
function burst(event, clock, me) {
  const age = clock - event.at;
  if (age < 0 || age > 15) return;
  const [x, y] = position(event.to, event.i),
    t = age / 15;
  const broke = event.kind === 'bell' || event.kind === 'breach';
  const hue = event.kind === 'miss' ? '#bdefff' : broke ? '#ff664b' : '#ffdc68';
  ctx.globalAlpha = 1 - t * t;
  if (!calm) {
    mark(x, y, s * (0.19 + t * (broke ? 1.65 : 0.76)), null, hue, Math.max(1, 3 - t * 3));
    for (let n = 0; n < 7; n++) {
      let angle = n * 2.4 + event.i,
        dist = s * t * (1 + (n % 3) * 0.42);
      mark(
        x + dist * Math.cos(angle),
        y + dist * Math.sin(angle) + s * t * (t - 0.7),
        Math.max(1, s * 0.105 * (1 - t)),
        n % 2 ? hue : '#fff5bd',
      );
    }
  }
  if (event.from === me || broke) {
    const label =
      {
        clang: 'CLANG',
        last: 'LAST GUN',
        breach: 'BREACH!',
        bell: event.from === me ? `BELL +${event.value}` : event.to === me ? 'BELL LOST' : 'BROKEN',
      }[event.kind] || (event.value ? '+' + event.value : '');
    if (label) text(label, x, y - 10 - t * 32, broke ? 17 : 12, hue, '#152033d9');
  }
  ctx.globalAlpha = 1;
}
function aim(g, p, rot, moving, t) {
  if (!pointer || !p || drag) return;
  const target = locate(...pointer);
  if (!target) return;
  const { k, i } = target;
  let label = '';
  if (g.phase === 'build' && k === p.k) {
    const gun = p.guns.find((a) => a.i === i);
    if (moving >= 0) {
      box(k, i, canMount(p, p.guns[moving], i) ? '#79ffc9a0' : '#ff3143a1', '#fff');
      box(k, p.guns[moving].i, null, '#97fff2');
      label = 'Move gun';
    } else if (gun) {
      box(k, i, '#70fcff4f', '#fff');
      label = 'Move gun';
    } else {
      const ok = canDrop(p, i, rot);
      for (const v of footprint(p.deck[0], i, rot))
        if (v >= 0) box(k, v, ok ? '#22cca9b8' : '#d63656a3', ok ? '#f2ffbf' : '#ffafaa');
    }
  } else if (g.phase === 'battle' && k !== p.k) {
    const q = g.players[k],
      b = targetBase(q, i),
      u = q.guns.find((v) => !v.dead && v.i === i),
      ready = nextGun(p, t);
    if (b?.down) return;
    const [x, y] = position(k, i);
    const color = ready ? '#fff6a9' : '#ff9980';
    mark(x, y, s * 0.48, '#bc343c59', color, 2);
    for (const [a, b] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x + a * s * 0.3, y + b * s * 0.3);
      ctx.lineTo(x + a * s * 0.72, y + b * s * 0.72);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (b && !b.down)
      label = intact(b) ? `Shield · ${b.need - b.lost} more` : `Bell +${12 + b.j * 4}`;
    else if (u) label = intact(q.bases[u.base]) ? 'Shielded gun' : 'Cannon';
    else if (q.wall[i]) {
      const guard = q.bases.find((b) => !b.down && intact(b) && b.edge.includes(i));
      label =
        q.wall[i] === 2
          ? 'Armored ×2'
          : guard
            ? `${guard.need - guard.lost} to breach`
            : 'Outer stone';
    }
    if (!ready) label = 'Reloading';
  }
  if (label)
    text(
      label,
      clamp(pointer[0], 72, w - 72),
      clamp(pointer[1] + Math.min(42, s + 20), 20, h - 18),
      12,
    );
}
export function draw(t) {
  if (!view || !w) return;
  const still = lastView === view && prevPointer === pointer && prevLayout === layoutNo;
  lastView = view;
  prevPointer = pointer;
  prevLayout = layoutNo;
  if (still && view.game.phase !== 'battle' && view.game.phase !== 'drain') return;
  const { game: g, p, rot, moving } = view,
    fight = ['battle', 'drain', 'report', 'over'].includes(g.phase);
  ctx.clearRect(0, 0, w, h);
  for (const player of g.players) island(g, player, p, fight, t);
  if (moving >= 0 && p?.guns[moving]) box(p.k, p.guns[moving].i, null, '#fff687');
  for (const a of g.air) ballistic(a, t, p?.k);
  for (const hit of g.events) burst(hit, t, p?.k);
  aim(g, p, rot, moving, g.at);
}
