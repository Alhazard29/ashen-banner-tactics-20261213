// Ashen Banner — campaign flow, input, turn phases and animation.
// Four battles, five heroes, terrain that changes the plan, and an enemy that
// reads the same forecast panel you do.
import { makeRng, seedFromUrl } from './rng.js';
import { MAPS, COLS, ROWS, terrainAt } from './terrain.js';
import { CLASSES, SQUAD, makeUnit, enemyName, resetIds } from './units.js';
import { movementRange, attackTiles, dist, unitAt, key, hasSight } from './pathfinding.js';
import { forecast, strike, fireball, inRangeBand } from './combat.js';
import { planEnemyTurn, planDemoTurn } from './ai.js';
import { drawBoard, TILE } from './render.js';
import { sfx, setSound, soundOn } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1';
const SHOT = params.get('shot');
const rng = makeRng(seedFromUrl());

const game = {
  battleIndex: 0, map: null, units: [], round: 1, phase: 'title',
  selected: null, hover: null, cursor: { x: 1, y: 1 },
  armedAbility: null, previewTarget: null, busy: false,
  floaters: [], projectiles: [], carry: {}, battleStartCarry: null,
  kills: 0, losses: 0, startedAt: Date.now(),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, DEMO || SHOT ? Math.min(ms, 60) : ms));
const players = () => game.units.filter((u) => u.alive && u.side === 'player');
const enemies = () => game.units.filter((u) => u.alive && u.side === 'enemy');
const apOf = (u) => (u.moved ? 0 : 1) + (u.acted ? 0 : 1);

function log(html, cls = '') {
  const el = document.createElement('div');
  if (cls) el.className = cls;
  el.innerHTML = html;
  $('log').appendChild(el);
  $('log').scrollTop = $('log').scrollHeight;
}

function floater(unit, text, color = '#fff2cf', big = false) {
  game.floaters.push({ x: unit.x * TILE + 36, y: unit.y * TILE + 8, text, color, big, life: 1.6 });
}

function startCampaign() {
  game.carry = {};
  for (const s of SQUAD) game.carry[s.cls] = { level: 1, xp: 0, wounded: false };
  game.kills = 0; game.losses = 0;
  startBattle(0);
}

function ensureCarry() {
  for (const s of SQUAD) game.carry[s.cls] ??= { level: 1, xp: 0, wounded: false };
}

function startBattle(index) {
  ensureCarry();
  game.battleIndex = index;
  game.map = MAPS[index];
  game.round = 1;
  game.selected = null; game.armedAbility = null; game.previewTarget = null;
  game.battleStartCarry = JSON.parse(JSON.stringify(game.carry));
  resetIds();
  game.units = [];
  SQUAD.forEach((s, i) => {
    const [x, y] = game.map.playerSpawns[i];
    game.units.push(makeUnit(s.cls, s.name, 'player', x, y, game.carry[s.cls]));
  });
  game.map.enemies.forEach((e, i) => {
    game.units.push(makeUnit(e.cls, enemyName(i + index * 3), 'enemy', e.x, e.y));
  });
  for (const u of game.units) { u.drawX = u.x * TILE + 36; u.drawY = u.y * TILE + 40; }
  $('battle-name').textContent = game.map.name;
  $('objective').textContent = 'Objective: ' + game.map.objective;
  $('log').innerHTML = '';
  log(`<b>${game.map.name}</b> — ${game.map.intro}`, 'gold');
  game.phase = 'player';
  refreshPanels();
  if (DEMO) setTimeout(demoPhase, 500);
}

function refreshPanels() {
  for (const u of game.units) u.ap = apOf(u);
  $('round-label').textContent = 'Round ' + game.round;
  const order = [...game.units].sort((a, b) => b.speed - a.speed || a.id - b.id);
  $('turn-order').innerHTML = order.map((u) => {
    const state = !u.alive ? 'dead' : (u === game.selected ? 'active' : (u.side === 'player' && u.moved && u.acted ? 'done' : ''));
    return `<div class="turn-chip ${u.side} ${state}" title="${u.name} — ${CLASSES[u.cls].name}, speed ${u.speed}">
      <span class="glyph">${CLASSES[u.cls].glyph}</span>${u.name.split(' ').pop()}<br>${u.alive ? u.hp + ' HP' : 'fallen'}</div>`;
  }).join('');
  renderUnitCard(game.selected || hoverUnit());
  renderActions();
  $('btn-end-turn').disabled = game.phase !== 'player' || game.busy || DEMO;
  $('btn-end-turn').firstChild.textContent = game.phase === 'enemy' ? 'Enemy turn… ' : 'End turn ';
}

function hoverUnit() {
  return game.hover ? unitAt(game.units, game.hover.x, game.hover.y) : null;
}

function renderUnitCard(u) {
  const card = $('unit-card');
  if (!u) {
    card.innerHTML = `<div class="u-name">Your move, commander</div>
      <div class="u-class">Select a blue unit. Forest gives cover, hills give aim, walls stop shots.</div>
      <div class="stat-row"><span>Enemies left <b>${enemies().length}</b></span><span>Heroes standing <b>${players().length}</b></span></div>`;
    return;
  }
  const c = CLASSES[u.cls], t = terrainAt(game.map, u.x, u.y);
  const pips = [0, 1].map((i) => `<span class="${i < apOf(u) ? '' : 'spent'}">●</span>`).join('');
  card.innerHTML = `
    <div class="u-name">${c.glyph} ${u.name} <span style="font-size:12px;color:var(--dim)">Lv ${u.level}</span></div>
    <div class="u-class">${c.name} · ${c.weapon} · standing in ${t.name.toLowerCase()}</div>
    <div class="hpbar ${u.hp <= u.maxHp * 0.35 ? 'low' : ''}"><div style="width:${(u.hp / u.maxHp) * 100}%"></div></div>
    <div class="stat-row">
      <span>HP <b>${u.hp}/${u.maxHp}</b></span><span>Move <b>${u.move}</b></span>
      <span>Range <b>${u.minRange}–${u.maxRange}</b></span><span>Atk <b>${u.atk}</b></span><span>Def <b>${u.def}</b></span>
      ${u.side === 'player' ? `<span class="pips" title="Actions left">${pips}</span>` : ''}
    </div>
    <div style="font-size:12.5px;color:var(--dim);margin-top:4px">${c.blurb}${c.ability ? `<br><b style="color:var(--gold)">${c.ability.name}:</b> ${c.ability.blurb}` : ''}</div>`;
}

function renderActions() {
  const box = $('actions');
  const u = game.selected;
  if (!u || game.phase !== 'player' || game.busy || u.side !== 'player') { box.innerHTML = ''; return; }
  const c = CLASSES[u.cls];
  const targets = enemies().filter((e) => inRangeBand(u, e) && hasSight(game.map, u, e));
  let html = '';
  if (!u.acted && targets.length) {
    html += `<button class="act-btn" data-act="attack"><span>⚔ Attack</span><small>${targets.length} in range — hover to preview</small></button>`;
  }
  if (!u.acted && c.ability) {
    const cd = u.cooldown > 0;
    html += `<button class="act-btn ${game.armedAbility ? 'armed' : ''}" data-act="ability" ${cd ? 'disabled' : ''}>
      <span>✦ ${c.ability.name}</span><small>${cd ? 'ready in ' + u.cooldown + ' turns' : c.ability.blurb}</small></button>`;
  }
  html += `<button class="act-btn" data-act="wait"><span>⛨ Wait</span><small>end ${u.name.split(' ').pop()}’s turn</small></button>`;
  box.innerHTML = html;
  box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => onActionButton(b.dataset.act)));
}

function onActionButton(act) {
  const u = game.selected;
  if (!u) return;
  if (act === 'wait') { u.moved = true; u.acted = true; game.selected = null; sfx.select(); afterPlayerAction(); }
  if (act === 'ability') useAbility(u);
  if (act === 'attack') { game.armedAbility = null; log('Hover an enemy in the red tiles to preview, then click to strike.'); refreshPanels(); }
  if (act === 'move-hint') { game.armedAbility = null; log('Click a blue tile to move. Forest and hills cost 2, rivers 3.'); refreshPanels(); }
}

function useAbility(u) {
  const ability = CLASSES[u.cls].ability;
  if (ability.kind === 'stance') {
    u.stance = ability.id; u.acted = true;
    floater(u, ability.name.toUpperCase(), '#e8b64c');
    log(`${u.name} takes <b>${ability.name}</b>.`, 'good');
    sfx.select(); afterPlayerAction();
  } else {
    game.armedAbility = game.armedAbility === ability.id ? null : ability.id;
    log(game.armedAbility ? `${ability.name}: choose a target.` : 'Ability cancelled.');
    refreshPanels();
  }
}

function showPreview(attacker, defender) {
  const f = forecast(game.map, game.units, attacker, defender);
  const card = $('preview-card');
  const reasons = f.reasons.map((r) =>
    `<li>${r.label} <b>${r.value > 0 ? '+' : ''}${r.value} hit</b></li>`).join('');
  card.innerHTML = `
    <div class="pv-title">${attacker.name} → ${defender.name} (${CLASSES[defender.cls].name})</div>
    <div class="pv-big"><b>${f.hit}%</b> to hit · <b>${f.damage}–${f.damageMax}</b> damage</div>
    <ul><li>Critical chance <b>${f.critChance}%</b>${f.flanked ? ' — flanked!' : ''}</li>${reasons}
    ${f.damage >= defender.hp ? '<li><b style="color:var(--green)">A hit fells them.</b></li>' : ''}</ul>
    ${f.counter ? `<div class="counter">⚠ Counterattack: ${f.counter.hit}% for ${f.counter.damage} damage.</div>` : '<div style="font-size:12.5px;color:var(--green);margin-top:4px">No counterattack — out of their reach.</div>'}
    <button id="pv-strike" class="act-btn" style="margin-top:7px;width:100%"><span>⚔ Strike!</span><small>or click the enemy</small></button>`;
  card.classList.remove('hidden');
  $('pv-strike').addEventListener('click', () => playerAttack(attacker, defender));
}

function hidePreview() { $('preview-card').classList.add('hidden'); game.previewTarget = null; }

async function animateMove(unit, path) {
  for (const step of path) {
    const fromX = unit.drawX, fromY = unit.drawY;
    const toX = step.x * TILE + 36, toY = step.y * TILE + 40;
    const t0 = performance.now(), dur = DEMO || SHOT ? 30 : 150;
    await new Promise((resolve) => {
      const guard = setTimeout(resolve, dur + 250);
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        unit.drawX = fromX + (toX - fromX) * k;
        unit.drawY = fromY + (toY - fromY) * k - Math.sin(k * Math.PI) * 7;
        if (k < 1) requestAnimationFrame(tick); else { clearTimeout(guard); resolve(); }
      };
      requestAnimationFrame(tick);
    });
    unit.x = step.x; unit.y = step.y;
    sfx.step();
  }
  unit.drawX = unit.x * TILE + 36; unit.drawY = unit.y * TILE + 40;
}

async function animateShot(attacker, defender, color) {
  const p = {
    x: attacker.x * TILE + 36, y: attacker.y * TILE + 26,
    tx: defender.x * TILE + 36, ty: defender.y * TILE + 26, color, vx: 0, vy: 0,
  };
  const dx = p.tx - p.x, dy = p.ty - p.y, len = Math.hypot(dx, dy) || 1;
  p.vx = dx / len; p.vy = dy / len;
  game.projectiles.push(p);
  const t0 = performance.now(), dur = DEMO || SHOT ? 60 : 260;
  await new Promise((resolve) => {
    const guard = setTimeout(resolve, dur + 250);
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      p.x = attacker.x * TILE + 36 + dx * k;
      p.y = attacker.y * TILE + 26 + dy * k - Math.sin(k * Math.PI) * 26;
      if (k < 1) requestAnimationFrame(tick); else { clearTimeout(guard); resolve(); }
    };
    requestAnimationFrame(tick);
  });
  game.projectiles = game.projectiles.filter((q) => q !== p);
}

function applyEvents(events, attacker) {
  for (const e of events) {
    if (e.type === 'miss') { floater(e.unit, 'MISS', '#cfd8e3'); sfx.miss(); }
    if (e.type === 'hit') { floater(e.unit, e.text, '#ffb27a'); sfx.hit(); }
    if (e.type === 'crit') { floater(e.unit, e.text, '#ffd24c', true); sfx.crit(); }
    if (e.type === 'root') floater(e.unit, e.text, '#b8ab90');
    if (e.type === 'death') {
      floater(e.unit, 'FALLEN', '#e86a57', true); sfx.death();
      if (e.unit.side === 'enemy') game.kills++; else game.losses++;
      if (attacker && attacker.side === 'player') gainXp(attacker, 40);
    }
  }
}

function gainXp(unit, amount) {
  if (unit.side !== 'player') return;
  const carry = game.carry[unit.cls];
  carry.xp += amount;
  if (carry.xp >= 100) {
    carry.xp -= 100; carry.level++;
    unit.level = carry.level; unit.atk += 1; unit.maxHp += 3; unit.hp += 3;
    floater(unit, 'LEVEL ' + carry.level + '!', '#ffd24c', true);
    log(`<b>${unit.name}</b> reaches level ${carry.level}: +1 attack, +3 HP.`, 'gold');
  }
}

async function resolveAttack(attacker, defender, opts = {}) {
  const ranged = dist(attacker, defender) > 1;
  if (ranged) { sfx.bow(); await animateShot(attacker, defender, attacker.side === 'player' ? '#a8d8ff' : '#ffb27a'); }
  else sfx.swing();
  const result = strike(rng, game.map, game.units, attacker, defender, opts);
  applyEvents(result.events, attacker);
  if (result.hit) {
    gainXp(attacker, 10);
    log(`${attacker.name} ${result.crit ? '<b>crits</b> ' : 'hits '}${defender.name} for <b>${result.damage}</b>${result.killed ? ' — fallen!' : ` (${defender.hp} HP left)`}.`,
      attacker.side === 'player' ? 'good' : 'bad');
  } else {
    log(`${attacker.name} misses ${defender.name} — ${result.events[0].reason} (${result.forecast.hit}% shot).`,
      attacker.side === 'player' ? 'bad' : 'good');
  }
  await sleep(420);
  // Counterattack if the defender still stands and can reach back.
  if (defender.alive && result.forecast.counter && !opts.noCounter) {
    log(`${defender.name} counterattacks!`, defender.side === 'player' ? 'good' : 'bad');
    if (dist(defender, attacker) > 1) await animateShot(defender, attacker, '#ffd24c');
    else sfx.swing();
    const counter = strike(rng, game.map, game.units, defender, attacker);
    applyEvents(counter.events, defender);
    log(counter.hit
      ? `${defender.name} counters ${attacker.name} for <b>${counter.damage}</b>${counter.killed ? ' — fallen!' : ''}.`
      : `${defender.name}’s counter misses — ${counter.events[0].reason}.`,
      defender.side === 'player' ? 'good' : 'bad');
    await sleep(420);
  }
  refreshPanels();
}

async function playerAttack(attacker, defender) {
  if (game.busy || attacker.acted) return;
  game.busy = true; hidePreview();
  const root = game.armedAbility === 'volley';
  attacker.acted = true;
  if (root) attacker.cooldown = CLASSES[attacker.cls].ability.cooldown;
  game.armedAbility = null;
  await resolveAttack(attacker, defender, { root });
  game.busy = false;
  afterPlayerAction();
}

async function playerMove(unit, node) {
  game.busy = true; hidePreview();
  unit.moved = true;
  await animateMove(unit, node.path);
  const t = terrainAt(game.map, unit.x, unit.y);
  log(`${unit.name} moves to ${t.name.toLowerCase()}${t.cover ? ` (cover -${t.cover} hit)` : ''}${t.height ? ' (high ground +10 hit)' : ''}.`);
  game.busy = false;
  afterPlayerAction();
}

async function castFireball(caster, tx, ty) {
  game.busy = true; hidePreview();
  caster.acted = true; caster.cooldown = CLASSES[caster.cls].ability.cooldown;
  game.armedAbility = null;
  sfx.fire();
  await animateShot(caster, { x: tx, y: ty }, '#ff9a3c');
  const events = fireball(rng, game.map, game.units, caster, tx, ty);
  applyEvents(events, caster);
  log(`${caster.name}’s <b>Fireball</b> bursts over ${events.filter((e) => e.type === 'hit').length} unit(s).`, 'gold');
  await sleep(450);
  game.busy = false;
  afterPlayerAction();
}

async function castMend(cleric, ally) {
  game.busy = true; hidePreview();
  cleric.acted = true; game.armedAbility = null;
  const healed = Math.min(9, ally.maxHp - ally.hp);
  ally.hp += healed;
  floater(ally, '+' + healed + ' HP', '#7fc96b', true);
  sfx.heal();
  log(`${cleric.name} mends ${ally.name} for <b>${healed}</b> HP.`, 'good');
  await sleep(420);
  game.busy = false;
  afterPlayerAction();
}

function checkBattleEnd() {
  const goal = game.map.goal;
  let won = false;
  if (goal === 'rout' && enemies().length === 0) won = true;
  if (goal === 'boss' && !game.units.some((u) => u.cls === 'warden' && u.alive)) won = true;
  if (goal === 'seize' && players().some((u) => u.x === game.map.seizeTile[0] && u.y === game.map.seizeTile[1])) won = true;
  if (won) { battleWon(); return true; }
  if (players().length === 0) { battleLost(); return true; }
  return false;
}

function afterPlayerAction() {
  if (checkBattleEnd()) return;
  if (game.selected && game.selected.moved && game.selected.acted) game.selected = null;
  const next = players().find((u) => !u.moved || !u.acted);
  if (!next && game.phase === 'player' && !DEMO) { endPlayerPhase(); return; }
  if (!game.selected && next && !DEMO) game.selected = next;
  refreshPanels();
}

async function endPlayerPhase() {
  if (game.phase !== 'player' || game.busy) return;
  if (checkBattleEnd()) return;
  game.phase = 'enemy'; game.selected = null; hidePreview();
  flashBanner('ENEMY TURN');
  sfx.turn(); refreshPanels();
  await sleep(650);
  await runAiPhase('enemy');
  if (checkBattleEnd()) return;
  // New round: stances and roots expire, cooldowns tick, shrines mend.
  game.round++;
  for (const u of game.units) {
    if (u.side === 'player') u.stance = null;
    u.moved = false; u.acted = false;
    if (u.cooldown > 0) u.cooldown--;
    if (u.alive && game.map.grid[u.y][u.x] === 'S' && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 4);
      floater(u, '+4 shrine', '#7fc96b');
    }
  }
  game.phase = 'player';
  flashBanner('ROUND ' + game.round);
  log(`— Round ${game.round}. Your move. —`, 'gold');
  game.selected = players()[0] || null;
  refreshPanels();
  if (DEMO) setTimeout(demoPhase, 400);
}

async function runAiPhase(side) {
  for (const u of game.units.filter((x) => x.side === side)) u.stance = null;
  const actors = game.units.filter((u) => u.side === side && u.alive)
    .sort((a, b) => b.speed - a.speed);
  for (const unit of actors) {
    if (!unit.alive || players().length === 0 || enemies().length === 0) break;
    game.selected = unit;
    refreshPanels();
    await sleep(340);
    const plan = side === 'enemy'
      ? planEnemyTurn(game.map, game.units, unit, rng)
      : planDemoTurn(game.map, game.units, unit, rng);
    if (plan.path.length) await animateMove(unit, plan.path);
    unit.moved = true;
    if (plan.action?.kind === 'attack' && plan.action.target.alive
        && inRangeBand(unit, plan.action.target) && hasSight(game.map, unit, plan.action.target)) {
      unit.acted = true;
      await resolveAttack(unit, plan.action.target);
    } else if (plan.action?.kind === 'mend') {
      unit.acted = true;
      const ally = plan.action.target;
      ally.hp = Math.min(ally.maxHp, ally.hp + 9);
      floater(ally, '+9 HP', '#7fc96b'); sfx.heal();
      log(`${unit.name} mends ${ally.name}.`, 'good');
      await sleep(380);
    } else {
      unit.acted = true;
      const t = terrainAt(game.map, unit.x, unit.y);
      if (t.cover > 0 || t.height > 0) log(`${unit.name} takes position in ${t.name.toLowerCase()}.`);
    }
    unit.rooted = 0;
    refreshPanels();
    if (checkBattleEnd()) return;
  }
  game.selected = null;
}

async function demoPhase() {
  if (game.phase !== 'player' || game.busy) return;
  game.busy = true; refreshPanels();
  await runAiPhase('player');
  game.busy = false;
  if (!checkBattleEnd()) endPlayerPhase();
}

function flashBanner(text) {
  const el = $('banner-flash');
  el.textContent = text;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), DEMO || SHOT ? 200 : 950);
}

function rosterTable() {
  return '<table><tr><th>Hero</th><th>Class</th><th>Level</th><th>State</th></tr>' + SQUAD.map((s) => {
    const u = game.units.find((x) => x.cls === s.cls);
    const carry = game.carry[s.cls];
    return `<tr><td>${s.name}</td><td>${CLASSES[s.cls].name}</td><td>${carry.level}</td>
      <td>${u && u.alive ? u.hp + '/' + u.maxHp + ' HP' : 'wounded — starts next battle at 65% HP'}</td></tr>`;
  }).join('') + '</table>';
}

function battleWon() {
  game.phase = 'over'; game.selected = null; hidePreview();
  for (const u of players()) gainXp(u, 30);
  for (const s of SQUAD) {
    const u = game.units.find((x) => x.cls === s.cls);
    game.carry[s.cls].wounded = !(u && u.alive);
  }
  sfx.win(); refreshPanels();
  const last = game.battleIndex >= MAPS.length - 1;
  showOverlay(last ? `
    <h2>THE BANNER FLIES AGAIN</h2>
    <p>The Ashen Warden is ash. Four battles, ${game.kills} foes felled, ${game.losses} times a hero fell and rose wounded.
    The road home is quiet, and every village on it will hear how the ford was crossed.</p>
    ${rosterTable()}
    <button class="big-btn" id="ov-again">Play the campaign again</button>`
  : `
    <h2>VICTORY</h2>
    <p>${game.map.name} is yours. The squad catches its breath, binds its wounds, and marches on.
    Fallen heroes return wounded; everyone gains experience.</p>
    ${rosterTable()}
    <button class="big-btn" id="ov-next">Next: ${MAPS[game.battleIndex + 1].name}</button>`);
  const next = $('ov-next'), again = $('ov-again');
  if (next) next.addEventListener('click', () => { hideOverlay(); startBattle(game.battleIndex + 1); });
  if (again) again.addEventListener('click', () => { hideOverlay(); startCampaign(); });
}

function battleLost() {
  game.phase = 'over'; hidePreview();
  sfx.lose(); refreshPanels();
  showOverlay(`
    <h2>THE BANNER FALLS</h2>
    <p>Every hero is down in ${game.map.name}. But banners are raised again:
    retry the battle with the squad as it marched in. Use the trees. Mind the hills. Kill hexers first.</p>
    <button class="big-btn" id="ov-retry">Retry ${game.map.name}</button>`);
  $('ov-retry').addEventListener('click', () => {
    game.carry = JSON.parse(JSON.stringify(game.battleStartCarry));
    hideOverlay(); startBattle(game.battleIndex);
  });
}

function showOverlay(html) {
  $('overlay').innerHTML = `<div class="card">${html}</div>`;
  $('overlay').classList.remove('hidden');
}
function hideOverlay() { $('overlay').classList.add('hidden'); }

function showTitle() {
  game.phase = 'title';
  showOverlay(`
    <h2>ASHEN BANNER</h2>
    <p>Five heroes. Four battles. One burned banner to raise again.<br>
    A turn-based tactics campaign of cover, high ground and flanked hexers.</p>
    <div class="cols">
      <div><h3>Each turn</h3>
        Every hero gets <b>move + act</b>, in any order. Blue tiles are movement
        (forest &amp; hills cost 2, rivers 3), red tiles are attack range.
        <b>Hover an enemy</b> to see hit %, damage, crit and the counterattack
        before you commit — and the reason when a shot misses.</div>
      <div><h3>Win with terrain</h3>
        <b>Forest</b> −25 hit against you. <b>Hills</b> +10 hit, +1 damage.
        <b>Walls</b> block sight. <b>Flanking</b> +15 hit and crits.
        Knight guards, archer pins, mage burns 3×3, cleric mends, rogue vanishes.</div>
    </div>
    <p style="margin-top:10px;font-size:13px;color:var(--dim)">Mouse, touch, or arrows + Enter · Tab next hero · Space end turn · H help<br>
    Fallen heroes return wounded. Levels and wounds carry through the campaign.</p>
    <button class="big-btn" id="ov-begin">Raise the banner — Battle 1</button>`);
  $('ov-begin').addEventListener('click', () => { hideOverlay(); startCampaign(); });
}

// ---------- input ----------
function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - rect.left) / rect.width * COLS);
  const y = Math.floor((ev.clientY - rect.top) / rect.height * ROWS);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

function currentMoveRange() {
  const u = game.selected;
  if (!u || u.side !== 'player' || u.moved || game.phase !== 'player') return new Map();
  return movementRange(game.map, game.units, u);
}

function onTileClick(tile) {
  if (game.phase !== 'player' || game.busy || DEMO || !tile) return;
  const clicked = unitAt(game.units, tile.x, tile.y);
  const u = game.selected;
  // Ability targeting first.
  if (u && game.armedAbility === 'fireball' && dist(u, tile) <= 3 && hasSight(game.map, u, tile)) {
    castFireball(u, tile.x, tile.y); return;
  }
  if (u && game.armedAbility === 'mend' && clicked?.side === 'player' && dist(u, clicked) <= 2) {
    castMend(u, clicked); return;
  }
  if (u && clicked?.side === 'enemy' && !u.acted && inRangeBand(u, clicked) && hasSight(game.map, u, clicked)) {
    if (game.previewTarget === clicked) { playerAttack(u, clicked); }
    else { game.previewTarget = clicked; showPreview(u, clicked); sfx.select(); }
    return;
  }
  if (clicked?.side === 'player') {
    game.selected = clicked; game.armedAbility = null; hidePreview(); sfx.select(); refreshPanels(); return;
  }
  if (u && !u.moved) {
    const node = currentMoveRange().get(key(tile.x, tile.y));
    if (node && node.path.length) { playerMove(u, node); return; }
  }
  if (clicked) { renderUnitCard(clicked); return; }
  const t = terrainAt(game.map, tile.x, tile.y);
  log(`${t.name}: ${t.blurb}`);
}

canvas.addEventListener('click', (ev) => { const t = tileFromEvent(ev); game.cursor = t || game.cursor; onTileClick(t); });
canvas.addEventListener('mousemove', (ev) => {
  const t = tileFromEvent(ev);
  game.hover = t;
  if (t) game.cursor = t;
  const u = game.selected;
  const hovered = t ? unitAt(game.units, t.x, t.y) : null;
  if (u && u.side === 'player' && !u.acted && game.phase === 'player' && !game.busy
      && hovered?.side === 'enemy' && inRangeBand(u, hovered) && hasSight(game.map, u, hovered)
      && game.armedAbility !== 'fireball' && game.armedAbility !== 'mend') {
    if (game.previewTarget !== hovered) { game.previewTarget = hovered; showPreview(u, hovered); }
  } else if (game.previewTarget && hovered !== game.previewTarget) {
    hidePreview();
  }
  if (!u) renderUnitCard(hovered);
});

document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') { showTitle(); return; }
  if (game.phase !== 'player' || game.busy || DEMO) return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    ev.preventDefault();
    game.cursor = {
      x: Math.max(0, Math.min(COLS - 1, game.cursor.x + moves[k][0])),
      y: Math.max(0, Math.min(ROWS - 1, game.cursor.y + moves[k][1])),
    };
    game.hover = game.cursor;
    const hovered = unitAt(game.units, game.cursor.x, game.cursor.y);
    const u = game.selected;
    if (u && !u.acted && hovered?.side === 'enemy' && inRangeBand(u, hovered) && hasSight(game.map, u, hovered)) {
      game.previewTarget = hovered; showPreview(u, hovered);
    }
  } else if (k === 'enter') { onTileClick(game.cursor); }
  else if (k === ' ') { ev.preventDefault(); endPlayerPhase(); }
  else if (k === 'tab') {
    ev.preventDefault();
    const ready = players().filter((u) => !u.moved || !u.acted);
    if (ready.length) {
      const i = ready.indexOf(game.selected);
      game.selected = ready[(i + 1) % ready.length];
      game.cursor = { x: game.selected.x, y: game.selected.y };
      hidePreview(); sfx.select(); refreshPanels();
    }
  } else if (k === 'escape') { game.armedAbility = null; hidePreview(); refreshPanels(); }
});

$('btn-end-turn').addEventListener('click', endPlayerPhase);
$('btn-help').addEventListener('click', showTitle);
$('btn-restart').addEventListener('click', () => { hideOverlay(); startCampaign(); });
$('btn-sound').addEventListener('click', () => {
  setSound(!soundOn());
  $('btn-sound').textContent = 'Sound: ' + (soundOn() ? 'on' : 'off');
});

// ---------- staged screenshots (?shot=) and demo ----------
function stageShot(name) {
  hideOverlay();
  if (name === 'cover') {
    startBattle(0);
    const place = (cls, x, y, hp) => { const u = game.units.find((v) => v.cls === cls && v.side === 'player'); u.x = x; u.y = y; if (hp) u.hp = hp; u.drawX = x * TILE + 36; u.drawY = y * TILE + 40; return u; };
    const knight = place('knight', 5, 2); place('rogue', 8, 3); place('cleric', 3, 4);
    const archer = place('archer', 4, 2); place('mage', 2, 6);
    knight.stance = 'shieldwall';
    const brute = game.units.find((u) => u.cls === 'brute');
    brute.x = 7; brute.y = 3; brute.hp = 15; brute.drawX = 7 * TILE + 36; brute.drawY = 3 * TILE + 40;
    game.selected = archer;
    game.hover = { x: 7, y: 3 }; game.cursor = { x: 7, y: 3 };
    game.previewTarget = brute; showPreview(archer, brute);
    log('Pell flanks the brute, Wren lines up the shot — <b>preview before you commit</b>.', 'gold');
    log('Ser Brann holds the bridge under Shield Wall.', 'good');
    refreshPanels();
  } else if (name === 'fireball') {
    startBattle(1);
    const mage = game.units.find((u) => u.cls === 'mage');
    mage.x = 6; mage.y = 5; mage.drawX = 6 * TILE + 36; mage.drawY = 5 * TILE + 40;
    const knight = game.units.find((u) => u.cls === 'knight');
    knight.x = 5; knight.y = 4; knight.drawX = 5 * TILE + 36; knight.drawY = 4 * TILE + 40;
    game.selected = mage; game.armedAbility = 'fireball';
    game.hover = { x: 6, y: 3 }; game.cursor = { x: 6, y: 3 };
    log('Isolde sights a <b>Fireball</b> — the orange 3×3 burns friend and foe alike.', 'gold');
    refreshPanels();
  } else if (name === 'boss') {
    ensureCarry();
    game.carry.knight.level = 3; game.carry.mage.level = 2; game.carry.archer.level = 2;
    startBattle(3);
    const place = (cls, x, y) => { const u = game.units.find((v) => v.cls === cls && v.side === 'player'); u.x = x; u.y = y; u.drawX = x * TILE + 36; u.drawY = y * TILE + 40; return u; };
    place('knight', 5, 4); place('rogue', 7, 4); place('archer', 3, 3); place('cleric', 6, 6);
    const mage = place('mage', 8, 3);
    game.selected = mage;
    const warden = game.units.find((u) => u.cls === 'warden');
    warden.hp = 31;
    game.hover = { x: warden.x, y: warden.y }; game.cursor = { x: warden.x, y: warden.y };
    if (inRangeBand(mage, warden)) { game.previewTarget = warden; showPreview(mage, warden); }
    log('The <b>Ashen Warden</b> at 31 HP — flank it, pin it, burn it.', 'gold');
    refreshPanels();
  } else if (name === 'victory') {
    startBattle(1);
    for (const u of enemies()) { u.alive = false; u.hp = 0; }
    const rogue = game.units.find((u) => u.cls === 'rogue');
    rogue.alive = false; rogue.hp = 0;
    game.kills = 11;
    battleWon();
  }
}

// ---------- render loop ----------
function frame(now) {
  const u = game.selected;
  const moveTiles = u && u.side === 'player' && !u.moved && game.phase === 'player' && !game.armedAbility
    ? [...currentMoveRange().values()].filter((n) => n.path.length) : [];
  let atkTiles = [], healTiles = [], aoeTiles = [], pathTiles = [];
  if (u && u.side === 'player' && game.phase === 'player') {
    if (game.armedAbility === 'fireball' && game.hover && dist(u, game.hover) <= 3) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = game.hover.x + dx, y = game.hover.y + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) aoeTiles.push({ x, y });
      }
    } else if (game.armedAbility === 'mend') {
      healTiles = players().filter((a) => dist(u, a) <= 2).map((a) => ({ x: a.x, y: a.y }));
    } else if (!u.acted) {
      atkTiles = attackTiles(game.map, u).filter((t) => {
        const occ = unitAt(game.units, t.x, t.y);
        return !occ || occ.side === 'enemy';
      });
    }
    if (game.hover && !u.moved && !game.armedAbility) {
      const node = currentMoveRange().get(key(game.hover.x, game.hover.y));
      if (node) pathTiles = node.path;
    }
  }
  for (const f of game.floaters) { f.y -= 0.55; f.life -= 0.012; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  drawBoard(ctx, {
    map: game.map, units: game.units, moveTiles, attackTiles: atkTiles, healTiles,
    aoeTiles, pathTiles, cursor: game.cursor, selected: u,
    activeUnit: game.phase === 'enemy' ? u : null,
    floaters: game.floaters, projectiles: game.projectiles, time: now,
  });
  requestAnimationFrame(frame);
}

// Boot: title over a live board, or straight into a staged shot / demo.
startBattle(0);
if (SHOT) stageShot(SHOT);
else if (DEMO) { hideOverlay(); log('Demo: the AI commands both sides.', 'gold'); }
else showTitle();
requestAnimationFrame(frame);
