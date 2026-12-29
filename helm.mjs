import {
  HZ,
  LAST,
  seconds,
  OP,
  card,
  kit,
  crew,
  profiles,
  ranks,
  rank,
  steps,
  colors,
  seas,
  charts,
  names,
  shape,
  offers,
  goods,
  owned,
  canDrop,
  canMount,
  placeArg,
  empty,
  advance,
  consume,
  leaders,
  command,
  nextGun,
} from './tides.mjs';
import { mount, surface, paintFleet, draw, zoom, clearBay } from './sea.mjs';
import { settings, arrange, wake, fx } from './band.mjs';
const $ = (q) => document.querySelector(q),
  body = document.body,
  head = $('#headline'),
  panel = $('#controls'),
  modal = $('#modal');
const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const btn = (key, text, cls = '', disabled = false) =>
  `<button data-do="${key}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const dot = (k) => `<i class="dot" style="--tint:${colors[k]}"></i>`;
const num = (n, max) => (Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0);
const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nonce = (crypto.getRandomValues(new Uint32Array(1))[0] % 1000000000) + 1;
const validCode = (c) => /^[A-Z0-9]{4,12}$/.test(c);
const invite = (new URL(location.href).searchParams.get('invite') || '').trim().toUpperCase();
let pref = { face: nonce % 16, xp: 0, cos: 0, vol: 55, on: true };
try {
  let o = JSON.parse(localStorage.getItem('bellbreak:captain') || 'null');
  if (o)
    pref = {
      face: num(o.face, 15),
      xp: num(o.xp, 1e8),
      cos: num(o.cos, 4),
      vol: num(o.vol, 100),
      on: !!o.on,
    };
} catch {}
function store() {
  try {
    localStorage.setItem('bellbreak:captain', JSON.stringify(pref));
  } catch {}
}
function syncSound() {
  settings(pref.vol / 100, pref.on);
  $('#volume').value = pref.vol;
  $('#audio').innerHTML = icon(pref.on && pref.vol ? 'sound' : 'mute');
  $('#radio').innerHTML = $('#audio').innerHTML;
  $('#audio').setAttribute('aria-pressed', String(pref.on));
}
syncSound();
$('#volume').oninput = (e) => {
  pref.vol = +e.target.value;
  pref.on = !!pref.vol;
  syncSound();
  wake();
  store();
};
let toastId;
function tell(msg) {
  $('#notice').textContent = msg;
  clearTimeout(toastId);
  toastId = setTimeout(() => ($('#notice').textContent = ''), 2700);
}
function dialog(title, html) {
  modal.innerHTML = `<div class="stack"><div class="spread"><h3>${title}</h3><button class="round compact" aria-label="Close" data-do="close">×</button></div>${html}</div>`;
  if (!modal.open) modal.showModal();
}
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.close();
});
function profile() {
  const r = rank(pref.xp);
  dialog(
    'Captain’s locker',
    `<div class="row"><img width="58" src="bell.svg" alt=""><div><h3>${crew[pref.face]}</h3><p>${ranks[r]} · ${pref.xp} XP</p></div>${btn('name', 'New name', 'grow', !!intent)}</div><p>${r === 4 ? 'Your flag locker is full!' : `${steps[r + 1] - pref.xp} XP to ${ranks[r + 1]}.`} Finish a match for 20 XP, plus 10 for first place. Rank and flags live in this browser.</p>${profiles.map((s, i) => btn('wear:' + i, `${icon('flag')} ${s} <small>${i > r ? steps[i] + ' XP' : pref.cos === i ? 'Flying' : 'Equip'}</small>`, `pick ${pref.cos === i ? 'chosen' : ''}`, !!intent || i > r)).join('')}<small>${intent ? 'Change your name and flag before entering a room.' : 'Flags are just for show. No stats, no head start.'}</small>`,
  );
}

function guide() {
  dialog(
    'Under the guns',
    `<p><b>Shop.</b> Buy blocks for your rotating deck and rigging for this match. Pick Ready when you’re happy. Solo has no shop clock.</p>
<p><b>Build · ${seconds.build}s.</b> One click drops a piece. Fill the dashed gaps or draw your own closed loop around a castle. Water leaks through side gaps, never diagonals. Overlap stones for a gold second layer. No piece limit.</p>
<p>Watch / Harbor / Citadel grant <b>2 / 3 / 5 guns</b>. Crews place them when the wall closes. To move one, click its barrel then another empty square in its courtyard. The Watch is repaired free before every build.</p>
<p><b>Fire · ${seconds.battle}s.</b> Click enemy walls repeatedly. Each click launches one ready gun. It reloads only after its ball lands. Red dots mark the wall protecting a bell. Destroy 70% of that wall, then shoot the exposed bell. Last shots still land after time runs out.</p>
<p>+1 per stone layer, +3 per cannon, +12 / 16 / 20 per bell, +3 per surviving bell. The last gun stays. Five tides, highest score wins.</p>
<p><b>R / right click</b> turn · <b>Z</b> undo · <b>Q</b> pocket · <b>E</b> reroll · <b>Esc</b> cancel move · <b>1–8</b> focus · <b>Space</b> home · <b>F</b> fit · wheel zoom · middle drag to pan.</p>${btn('close', 'Got it', 'yellow')}`,
  );
}
function about() {
  dialog(
    'Bellbreak',
    `<p>Made in Star-projector Lab. A five-tide playtest with original art, rules and the Keelhaul Kettle Band.</p><p>Online rooms use PurrNet Cheetah’s shared test relay. Keep this tab open during a match. Anyone with the code can join. This is friendly play, not a secure ranked ladder.</p><p>Graphics: Godot • Audio: Web Audio • Type: Lilita One & Nunito</p><p><a href="godot-license.txt">Godot</a> · <a href="godot-copyright.txt">Notices</a> · <a href="purr-license.txt">Cheetah</a> · <a href="fonts/lilita.txt">Lilita</a> · <a href="fonts/nunito.txt">Nunito</a></p>`,
  );
}
let game = empty(),
  log = [],
  tick = 0,
  code = '',
  intent = '',
  active = false,
  started = false,
  lite = false,
  localStart = 0,
  sailing = false;

let truth = game,
  rot = 0,
  moving = -1,
  lastTurn = -1,
  lastArt = '',
  lastPhase = '',
  lastAward = '',
  waitId,
  helloAt = 0;
let pending = [],
  serial = 0,
  dirty = true,
  clockAt = 0,
  lastTools = '',
  lastBar = '',
  lastBlocked = 0,
  focus = false;
const seen = new Set(),
  helm = $('#helm'),
  scene = $('#stage'),
  match = $('#match');
const member = () => game.members.find((m) => m.nonce === nonce),
  mine = () => game.players.find((p) => p.nonce === nonce),
  host = () => game.members[0]?.nonce === nonce;
const shareURL = () => `${location.origin}${location.pathname}?invite=${encodeURIComponent(code)}`;
function identity() {
  const r = rank(pref.xp);
  $('#identity').innerHTML = btn(
    'profile',
    `<img src="bell.svg" alt=""><span>${crew[pref.face]} <span class="small">${ranks[r]} · ${pref.xp} XP</span></span>`,
    'left',
  );
  $('#leave').hidden = !intent;
}

function reset() {
  truth = game = empty();
  tick = 0;
  log = [];
  pending = [];
  seen.clear();
  lastTurn = -1;
  lastPhase = lastAward = lastBar = lastTools = lastArt = '';
  moving = -1;
  dirty = true;
}
function predict() {
  const m = truth.members.find((a) => a.nonce === nonce);
  pending = pending.filter((q) => q.turn === truth.turn && performance.now() - q.time < 1600);
  game = truth;
  if (m && pending.length) {
    game = structuredClone(truth);
    for (const q of pending) command(game, game.at, m.id, q.op, q.turn, q.val);
  }
  dirty = true;
}
function send(op, val = 0) {
  if (!member()) return;
  serial = (serial % 998) + 1;
  const v = serial * 100000 + val,
    turn = game.turn;
  if (lite) {
    receive(log.length, [tick, 1, turn, v * 16 + op]);
    return;
  }
  // Predict immediately, never wait for the previous click to make a round trip.
  if ([OP.DROP, OP.GUN, OP.AIM, OP.BACK, OP.SWAP, OP.DRAW, OP.BUY].includes(op)) {
    pending.push({ seq: serial, turn, op, val, time: performance.now() });
    predict();
  }
  window.bellInput('order', op, turn, v);
}
function receive(off, tail) {
  const old = log.length;
  log.length = off;
  for (const v of tail) log.push(v);
  // Cheetah may correct a predicted tick. Rewind only if a prefix changed or a
  // late order predates a projected clock. The ordinary path folds the delta.
  const restart = off !== old || off === 0 || tail[0] < truth.at;
  truth = restart ? consume(empty(), log) : consume(truth, tail);
  advance(truth, Math.max(tick, truth.at));
  const me = truth.members.find((p) => p.nonce === nonce);
  if (!me) return;
  if (pending.length)
    for (let i = 0; i < tail.length; i += 4)
      if (tail[i + 1] === me.id) {
        const seq = Math.floor(tail[i + 3] / 1600000);
        pending = pending.filter((a) => a.seq !== seq);
      }
  predict();
  if (game.phase === 'room' && intent === 'solo' && !sailing) {
    sailing = true;
    setTimeout(() => {
      if (intent === 'solo' && game.phase === 'room') send(OP.START);
    }, 110);
  }
}
function updateClock(t) {
  if (t === tick) return;
  tick = t;
  clockAt = performance.now();
  if (!truth.members.some((a) => a.nonce === nonce)) {
    if (active && !lite && performance.now() - helloAt > 950) hello();
    return;
  }
  if (t < truth.at) return;
  const activity =
    t >= truth.until ||
    truth.players.some((p) => p.botAt <= t) ||
    truth.air.some((a) => a.end <= t);
  advance(truth, t);
  if (activity || pending.length) predict();
}
function hello() {
  helloAt = performance.now();
  window.bellInput('order', OP.HELLO, nonce, pref.face + 16 * pref.cos + 80 * rank(pref.xp));
}
function enter(mode, arg = '') {
  if (intent || !started) return;
  if (mode === 'join' && !validCode(arg)) {
    tell('Check the room code');
    return;
  }
  reset();
  intent = mode;
  active = false;
  code = '';
  sailing = false;
  identity();
  panel.innerHTML = `<div class="stack"><h3>${mode === 'join' ? 'Joining the crew…' : mode === 'solo' ? 'Waking the admiral…' : 'Opening a room…'}</h3>${btn('leave', 'Cancel', 'subtle')}</div>`;
  if (lite) {
    localStart = performance.now();
    active = true;
    receive(0, [0, 1, nonce, 16 * (pref.face + 16 * pref.cos + 80 * rank(pref.xp)) + OP.HELLO]);
    return;
  }
  window.bellInput(mode, arg);
  waitId = setTimeout(() => {
    if (intent && (!member() || (!code && intent === 'open')))
      leave('Relay did not answer. Check your connection and retry.');
  }, 30000);
}
function leave(msg = '') {
  const old = intent;
  intent = '';
  clearTimeout(waitId);
  active = false;
  code = '';
  reset();
  if (old && !lite) window.bellInput('leave');
  if (modal.open) modal.close();
  if (location.search) history.replaceState(null, '', location.pathname);
  render();
  if (msg) tell(msg);
}
window.bellEvent = (event, data) => {
  if (event === 'boot') {
    if (lite) return;
    started = true;
    $('#splash').hidden = true;
    lastArt = '';
    render();
    return;
  }
  if (!intent || lite) return;
  if (event === 'online') {
    active = true;
    code = String(data || '');
    hello();
    return;
  }
  if (event === 'offline') {
    leave(String(data || 'The room closed.'));
    return;
  }
  if (event === 'room') {
    code = String(data || '');
    if (member() && game.phase === 'room') render();
    return;
  }

  if (event === 'orders') {
    receive(...JSON.parse(data));
    return;
  }
  if (event === 'tick') updateClock(Number(data));
};
function sample() {
  const wall = Array(81).fill(0);
  for (let y = 2; y <= 6; y++)
    for (let x = 2; x <= 6; x++) if ([2, 6].includes(x) || [2, 6].includes(y)) wall[y * 9 + x] = 1;
  for (const i of [20, 24, 56, 60]) wall[i] = 2;
  return {
    wall,
    map: { sea: game.sea, rocks: [10, 70], lamps: [30, 43] },
    guns: [55, 61, 34],
    broken: [],
    stars: [],
    k: 0,
    cos: pref.cos,
  };
}
function paint(p, home) {
  if (!started || !p) return;
  const d = {
    home,
    quiet,
    sea: p.map.sea,
    color: colors[p.k],
    cos: p.cos,
    rocks: p.map.rocks,
    lamps: p.map.lamps,
    wall: p.wall,
    guns: p.guns,
    broken: p.broken,
    stars: p.stars,
  };
  const text = JSON.stringify(d);
  if (lastArt === text) return;
  lastArt = text;
  if (lite) window.flatIsland(d);
  else window.bellInput('paint', text);
}
function menu() {
  body.dataset.scene = 'home';
  head.innerHTML = `<div class="eyebrow">Live batteries · five tides</div><h1>Bell<img src="bell.svg" alt=""><span>break</span></h1><p class="intro">Enclose the castles. Race the clock.<br>Fire until the bells come down.</p>`;
  const c = validCode(invite) && location.search ? invite : '';
  const join = `<form id="join" class="join"><input aria-label="Room code" id="pin" autocomplete="off" autocorrect="off" autocapitalize="characters" placeholder="Room code" maxlength="12" value="${c}"><button ${!started ? 'disabled' : ''} class="${c ? 'yellow' : ''}" type="submit">Join</button></form>`;
  panel.innerHTML = `<div class="launch">${lite ? '<p>Light mode · solo only. Online rooms need WebGL 2.</p>' : `${c ? join : ''}${btn('open', icon('crew') + ' Create room', c ? '' : 'yellow', !started)}${c ? '' : join}`}${btn('solo', '<b>Play solo</b> vs. Admiral Clack', lite ? 'yellow' : 'solo', !started)}</div>`;
  $('#cap').innerHTML = started ? '<span>⚓ &nbsp; Clementine Cay</span>' : '';
  paint(sample(), true);
}
function lobby() {
  body.dataset.scene = 'room';
  const n = game.members.length;
  head.innerHTML = `<p class="eyebrow">Crew lobby · ${n} / 8</p><h2>${host() ? 'Invite a friend' : 'All aboard'}</h2>`;
  const seaSelect = seas
    .map((v, i) => `<option value="${i}" ${i === game.sea ? 'selected' : ''}>${v}</option>`)
    .join('');
  panel.innerHTML = `<div class="stack"><div class="spread"><div class="code">${validCode(code) ? code : '…'}</div>${btn('share', icon('share') + ' Invite', '', !validCode(code))}${btn('copy', 'Copy link', '', !validCode(code))}</div><div class="crewlist">${game.members.map((m, i) => `<div class="slot">${dot(i)}${m.name}<small>${m.nonce === nonce ? 'You' : i === 0 ? 'Host' : ''}</small></div>`).join('')}</div><label class="small">Arena · ${charts[Math.ceil(n / 2) - 1]}<select id="sea" ${host() ? '' : 'disabled'}>${seaSelect}</select></label>${host() ? btn('start', n === 1 ? 'Waiting for a friend…' : `Set sail · ${n} captains`, 'yellow', n < 2) : '<p>Waiting for the captain to set sail…</p>'}<small>Keep the game open. Share the link before starting. These are temporary playtest rooms.</small></div>`;
  $('#cap').innerHTML = `<span>${seas[game.sea]} · ${charts[Math.ceil(n / 2) - 1]}</span>`;
  paint(sample(), true);
}
function block(id, r = 0, cls = '') {
  return `<span class="shape ${cls}" title="${card[id][0]}" aria-label="${card[id][0]}">${shape(
    id,
    r,
  )
    .map(([x, y]) => `<i style="grid-column:${x + 3};grid-row:${y + 3}"></i>`)
    .join('')}</span>`;
}
function deck(p) {
  dialog(
    'Your deck',
    `<p>Top to bottom, then around again. New cards come out first.</p>${p.deck.map((id, i) => `<div class="listcard">${block(id)}<div><b>${i === 0 ? 'Now · ' : ''}${card[id][0]}</b><p>${card[id][2]}</p></div></div>`).join('')}${p.stow !== null ? `<p>In pocket: ${card[p.stow][0]}</p>` : ''}<h3>Rigging</h3><p>${p.kit.map((i) => kit[i][0]).join(' · ') || 'None yet. Visit the shop after firing.'}</p>`,
  );
}
function tally() {
  return `<div class="tally">${leaders(game)
    .map(
      (m) =>
        `<div class="player">${dot(m.k)}<span class="grow">${m.name} ${m.nonce === nonce ? '· You' : m.bot ? '· CPU' : ''}</span><small>${game.phase === 'shop' && m.ready ? 'Ready' : ranks[m.rank]}</small><b>${m.score}</b></div>`,
    )
    .join('')}</div>`;
}

const title = {
  shop: 'Chandlery',
  build: 'Build',
  battle: 'Fire!',
  drain: 'Last shots',
  report: 'Tide report',
  over: 'Final scores',
};
const keyButton = (id, key, label, disabled = false) =>
  btn(id, `<kbd>${key}</kbd> ${label}`, 'tool', disabled);
function market(p) {
  const entry = (n) => {
    const item = goods(n),
      cost = item.at(-1),
      have = owned(p, n);
    return btn(
      'buy:' + n,
      `${n < 20 ? block(n, 0, 'mini') : `<span class="charm">${['▣', '↻', '✚', 'ϟ'][n - 30]}</span>`}<span class="desc"><b>${item[0]}</b><small>${item.at(-2)}</small></span><em>${have ? '✓' : cost + ' ◉'}</em>`,
      'offer',
      p.coins < cost || have || p.ready,
    );
  };
  const stock = offers(p, game.round);
  return `<div class="spread"><h3>The chandlery</h3><strong class="money">${p.coins} coins</strong></div>
 <div class="shelves"><div class="eyebrow">Click to buy · cards go first</div>${stock.slice(0, 3).map(entry).join('')}<div class="eyebrow">Rigging · all match</div>${stock.slice(3).map(entry).join('')}</div>
 <div class="spread small">${btn('deck', 'View deck · ' + p.deck.length, 'tag')} <span>${p.ready ? 'Waiting for the crew…' : game.solo ? 'Take your time' : 'Ready starts the clock early'}</span></div>
 ${btn('done', p.ready ? `Ready · ${game.players.filter((o) => o.ready).length}/${game.players.length}` : game.solo ? 'Start building' : 'Ready to build', 'full yellow', p.ready)}`;
}
function workbench(p) {
  const id = p.deck[0],
    u = p.guns[moving];
  const next = p.echo ? p.deck.slice(1, 4) : id === 6 ? p.deck.slice(0, 3) : p.deck.slice(1, 4);
  return `<div class="hand">${block(id, rot, 'now')}<div><span class="eyebrow">${p.placed} placed</span><h3>${card[id][0]}</h3><small>${card[id][2]}</small></div></div>
 <div class="queue"><span class="eyebrow">Next</span>${next.map((n) => block(n, 0, 'mini')).join('')}</div>
 <div class="toolbox">${keyButton('rotate', 'R', 'Turn', id === 5 || card[id][1].length === 1)}${keyButton('undo', 'Z', 'Undo', !p.undo.length)}${p.kit.includes(0) ? keyButton('hold', 'Q', p.stow === null ? 'Pocket' : card[p.stow][0], !p.swap || p.echo) : ''}${p.redraw ? keyButton('roll', 'E', `Reroll ×${p.redraw}`, p.echo) : ''}</div>
 <div class="instruction"><h3>${u ? 'Reposition gun' : p.guns.length + ' guns online'}</h3><p>${u ? `Click empty ${names[u.base]} courtyard grass. Esc cancels.` : p.guns.length < 5 ? 'Fill the dashed gaps. Close a loop to crew its castle.' : 'Stack for armor. Click a cannon to move it inside its court.'}</p></div>`;
}
function battery(p) {
  return `<div class="instruction"><span class="eyebrow">Your battery</span><h3 id="ammunition"></h3><div class="magazine">${p.guns.map(() => '<span><i></i></span>').join('')}</div></div>
 <div class="fireHelp"><h3>${game.phase === 'drain' ? 'Shells landing…' : 'Click to fire'}</h3><p>Hit red dots once, gold twice. Break 70% of a wall, then shoot its bell.</p></div>
 <div class="summary">${[
   ['Shots', p.shots],
   ['Hits', p.hits],
   ['Bells', p.bells],
   ['Points', '+' + (p.score - p.before)],
 ]
   .map(([s, n]) => `<div><b>${n}</b><small>${s}</small></div>`)
   .join('')}</div>`;
}
function results(p) {
  const best = leaders(game)[0].score,
    winners = game.players.filter((m) => m.score === best);
  const win = p.score === best,
    earned = win ? 30 : 20,
    key = `${nonce}:${game.match}`;
  if (lastAward !== key && mine()) {
    lastAward = key;
    pref.xp += earned;
    store();
    identity();
    fx(win ? 'win' : 'bell');
  }
  return `<div class="stack"><h3>${winners.length > 1 ? 'A dead heat!' : win ? 'You rule the bay!' : winners[0].name + ' wins!'}</h3>${tally()}<p>+${earned} XP · ${ranks[rank(pref.xp)]}</p>${host() ? btn('again', game.solo ? 'Play again' : 'Return to lobby', 'yellow') : '<p>Waiting for the host…</p>'}${btn('home', 'Back to menu', 'subtle')}</div>`;
}
function report(p) {
  return `<div class="instruction"><h3>+${p.gain} points</h3><p>${p.hits} hits from ${p.shots} shots · ${p.bells} bells broken</p></div><div class="instruction"><h3>+${p.income} coins</h3><p>${game.round === LAST ? 'Final scores ahead' : 'Next: the chandlery'}</p></div>`;
}
function animateHud(t) {
  const g = game,
    p = mine(),
    left = Math.max(0, (g.until - t) / HZ);
  const text = isFinite(left) ? Math.ceil(left) + 's' : g.phase === 'shop' ? '∞' : '✓';
  const el = $('#countdown');
  if (el.textContent !== text) {
    el.textContent = text;
    el.classList.toggle('urgent', left <= 5);
  }
  $('#timebar').style.transform =
    `scaleX(${isFinite(left) ? Math.min(1, left / seconds[g.phase]) : 0})`;
  const ready = $('#ammunition');
  if (!p || !ready) return;
  const list = helm.querySelectorAll('.magazine span');
  let n = 0;
  p.guns.forEach((gun, i) => {
    const e = list[i];
    if (!e) return;
    const state = gun.dead
      ? 'dead'
      : gun.ready <= g.at
        ? 'loaded'
        : gun.land > t
          ? 'air'
          : 'reloading';
    if (state === 'loaded') n++;
    if (e.className !== state) e.className = state;
    e.firstChild.style.transform = `scaleX(${state === 'loaded' ? 1 : state === 'reloading' ? Math.min(1, Math.max(0, (t - gun.land) / (gun.ready - gun.land))) : 0})`;
  });
  const a = `${n} / ${p.guns.filter((c) => !c.dead).length} ready`;
  if (ready.textContent !== a) ready.textContent = a;
}
function sounds(p) {
  if (!p) return;
  const g = game;
  for (const a of g.events) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    if (g.at - a.at > 6) continue;
    if (a.kind === 'breach' || a.kind === 'bell') {
      fx(a.kind);
      tell(
        a.kind === 'breach'
          ? `${g.players[a.to].name} · Bell exposed!`
          : `${g.players[a.from].name} broke ${g.players[a.to].name}’s bell!`,
      );
    } else if (a.from === p.k) fx(a.kind === 'clang' ? 'clang' : 'stone');
  }
}
function render() {
  dirty = false;
  const g = game,
    { phase, turn } = g,
    p = mine(),
    change = turn !== lastTurn || phase !== lastPhase;
  body.dataset.phase = phase;
  if (change) {
    rot = 0;
    moving = -1;
    focus = false;
    lastTurn = turn;
    lastPhase = phase;
    lastTools = '';
    if (modal.open && intent) modal.close();
    arrange(phase);
    if (phase === 'build' || phase === 'battle') fx('horn');
    if (phase === 'shop' || phase === 'report') fx('bell');
  }
  if (!intent || phase === 'room') {
    if (!match.hidden) {
      clearBay();
      panel.before(scene);
      match.hidden = true;
      scene.removeAttribute('style');
      lastArt = '';
    }
    identity();
    if (!intent) menu();
    else if (member()) lobby();
    return;
  }
  if (match.hidden) {
    match.hidden = false;
    $('#seaFrame').prepend(scene);
    body.dataset.scene = 'fleet';
    window.scrollTo(0, 0);
  }
  const side = ['shop', 'over'].includes(phase) || (g.map.rows === 2 && g.map.cols <= 3);
  $('#arena').classList.toggle('side', side);
  match.style.setProperty('--water', ['#036780', '#38537c', '#253967'][g.sea]);
  match.style.setProperty('--team', colors[p?.k || 0]);
  if (change) {
    $('#tide').innerHTML =
      `<strong>Tide ${g.round} / ${LAST}</strong><small>${seas[g.sea]}</small>`;
    $('#cycle').innerHTML = ['shop', 'build', 'battle']
      .map(
        (a, i) =>
          `<span class="${a === phase || (i === 2 && phase === 'drain') ? 'lit' : ''}">${['Shop', 'Build', 'Fire'][i]}</span>`,
      )
      .join(' <i>›</i> ');
    if (['report', 'over'].includes(phase)) $('#cycle').textContent = title[phase];
  }
  const bar = btn('scores', p ? `${dot(p.k)} ${p.name} · ${p.score} pts` : 'Spectating', 'score');
  if (bar !== lastBar) {
    $('#mine').innerHTML = bar;
    lastBar = bar;
  }
  if (moving >= 0 && !p?.guns[moving]) moving = -1;
  let tools = !p
    ? `<div class="stack"><h3>Watching this tide</h3>${tally()}${phase === 'over' && host() ? btn('again', 'Next game', 'yellow') : ''}</div>`
    : phase === 'shop'
      ? market(p)
      : phase === 'build'
        ? workbench(p)
        : phase === 'report'
          ? report(p)
          : phase === 'over'
            ? results(p)
            : battery(p);
  if (tools !== lastTools) {
    const at = change ? 0 : $('.shelves')?.scrollTop || 0;
    helm.innerHTML = tools;
    lastTools = tools;
    if ($('.shelves')) $('.shelves').scrollTop = at;
  }
  surface({ game: g, p, rot, moving }, change, lite);
  paintFleet(g, lite);
  sounds(p);
}
function frame() {
  requestAnimationFrame(frame);
  if (lite && intent) updateClock(Math.floor(((performance.now() - localStart) * HZ) / 1000));
  if (dirty) render();
  if (match.hidden || !intent || game.phase === 'room') return;
  const t = game.at + Math.min(1, ((performance.now() - clockAt) * HZ) / 1000);
  animateHud(t);
  draw(t);
}
function rotate() {
  const p = mine();
  if (!p || game.phase !== 'build') return;
  if (moving >= 0) moving = -1;
  else if (p.deck[0] !== 5) rot = (rot + 1) % 4;
  dirty = true;
  fx('tap');
}
function hit(cell) {
  if (!cell) return;
  const { k, i } = cell,
    p = mine();
  if (!p) return;
  wake();
  if (game.phase === 'build' && k === p.k) {
    const u = p.guns.findIndex((a) => a.i === i);
    if (u >= 0) {
      moving = moving === u ? -1 : u;
      dirty = true;
      fx('tap');
      return;
    }
    if (moving >= 0) {
      if (canMount(p, p.guns[moving], i)) {
        send(OP.GUN, moving * 1000 + i);
        moving = -1;
        dirty = true;
        fx('drop');
      } else tell('Pick clear grass in the same courtyard. Esc cancels.');
      return;
    }
    if (canDrop(p, i, rot)) {
      const n = p.guns.length;
      send(OP.DROP, placeArg(p, i, rot));
      rot = 0;
      fx('drop');
      if (mine().guns.length > n) {
        tell(`Castle sealed · +${mine().guns.length - n} guns`);
        fx('coin');
      }
    } else fx('tap');
  } else if (game.phase === 'battle' && k !== p.k) {
    if (nextGun(p, game.at)) {
      send(OP.AIM, k * 1000 + i);
      fx('fire');
    } else if (performance.now() - lastBlocked > 180) {
      fx('tap');
      lastBlocked = performance.now();
    }
  }
}
mount({ rotate, hit });
function action(key) {
  const p = mine();
  if (!p) return;
  if (['plus', 'minus', 'fit', 'zoom'].includes(key)) {
    focus = key === 'zoom';
    zoom(focus ? p.k : key);
    return;
  }
  if (game.phase !== 'build') return;
  if (key === 'rotate') return rotate();
  moving = -1;
  rot = 0;
  dirty = true;
  if (key === 'hold') send(OP.SWAP);
  if (key === 'roll') send(OP.DRAW);
  if (key === 'undo') send(OP.BACK);
}
window.onkeydown = (e) => {
  if (!mine() || modal.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const key = e.key.toLowerCase();
  if (/^[1-8]$/.test(key)) {
    zoom(Number(key) - 1);
    return;
  }
  const act = {
    r: 'rotate',
    q: 'hold',
    e: 'roll',
    z: 'undo',
    f: 'fit',
    ' ': focus ? 'fit' : 'zoom',
    escape: 'cancel',
  }[key];
  if (act) {
    e.preventDefault();
    action(act);
  }
};
async function copy(share) {
  if (!validCode(code)) return;
  const url = shareURL();
  try {
    if (share && navigator.share) {
      await navigator.share({ title: 'Bellbreak', url });
      return;
    }
    await navigator.clipboard.writeText(url);
    tell('Invite link copied!');
  } catch (e) {
    if (e.name !== 'AbortError')
      dialog(
        'Send this link',
        `<input onfocus="this.select()" readonly value="${url.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">`,
      );
  }
}
document.addEventListener('submit', (e) => {
  if (e.target.id === 'join') {
    e.preventDefault();
    wake();
    enter('join', $('#pin').value.toUpperCase().trim());
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'sea') send(OP.MAP, +e.target.value);
});
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el || el.disabled) return;

  if (!el.dataset.do) return;
  const [key, v] = el.dataset.do.split(':');
  const p = mine();
  if (key === 'audio') {
    pref.on = !pref.on;
    if (pref.on && !pref.vol) pref.vol = 45;
    syncSound();
    store();
    wake();
    fx('coin');
    return;
  }
  wake();
  if (key !== 'buy') fx('tap');
  switch (key) {
    case 'guide':
      guide();
      break;
    case 'profile':
      profile();
      break;
    case 'name':
      pref.face = (pref.face + 1) % 16;
      store();
      identity();
      profile();
      break;
    case 'wear':
      if (!intent && +v <= rank(pref.xp)) {
        pref.cos = +v;
        store();
        profile();
        paint(sample(), true);
      }
      break;
    case 'about':
      about();
      break;
    case 'close':
      modal.close();
      break;
    case 'open':
    case 'solo':
      enter(key);
      break;
    case 'leave':
      if (game.players.length && game.phase !== 'over')
        dialog(
          'Leave this match?',
          `<p>Your crew will turn the helm over to a bot. You can’t reclaim this seat.</p>${btn('close', 'Stay', 'yellow')}${btn('home', 'Leave match')}`,
        );
      else leave();
      break;
    case 'home':
      leave();
      break;
    case 'share':
    case 'copy':
      copy(key === 'share');
      break;
    case 'start':
      send(OP.START);
      break;
    case 'scores':
      dialog('Scoreboard', tally());
      break;
    case 'deck':
      deck(p);
      break;

    case 'rotate':
    case 'hold':
    case 'roll':
    case 'undo':
    case 'plus':
    case 'minus':
    case 'fit':
    case 'zoom':
      action(key);
      break;
    case 'done':
      send(OP.DONE);
      break;
    case 'buy':
      fx('coin');
      send(OP.BUY, +v);
      break;
    case 'again':
      sailing = false;
      send(OP.AGAIN);
      break;
  }
});
// Offline fallback uses the same board, AI, tick rate and reducer, no relay.
async function flat(reason) {
  if (started) return;
  console.warn('Light mode', reason);
  lite = true;
  body.classList.add('light');
  const fallback = await import('./flat.mjs');
  window.flatIsland = fallback.draw;
  started = true;
  $('#splash').hidden = true;
  render();
}
requestAnimationFrame(frame);
render();
function boot() {
  try {
    if (
      typeof Engine === 'undefined' ||
      typeof Purr === 'undefined' ||
      window.Engine.getMissingFeatures({ threads: false }).length
    ) {
      flat('WebGL 2 or runtime unavailable');
      return;
    }
    const engine = new window.Engine(window.bellConfig);
    engine
      .startGame({
        canvas: $('#canvas'),
        onProgress: (n, total) => {
          if (total > 0) $('progress').value = (100 * n) / total;
        },
      })
      .catch(flat);
  } catch (e) {
    flat(e);
  }
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
