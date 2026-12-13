// Combat maths and its preview. The player always sees the odds and the reasons
// before committing — and the log repeats the reason when a shot misses.
import { terrainAt } from './terrain.js';
import { dist, isFlanked, unitAt } from './pathfinding.js';
import { CLASSES } from './units.js';

export const isMagic = (unit) => unit.cls === 'mage' || unit.cls === 'hexer';

// Full forecast of attacker -> defender, from attacker's current tile.
export function forecast(map, units, attacker, defender) {
  const reasons = [];
  let hit = attacker.hit;
  const defTerrain = terrainAt(map, defender.x, defender.y);
  const atkTerrain = terrainAt(map, attacker.x, attacker.y);
  if (defTerrain.cover > 0) { hit -= defTerrain.cover; reasons.push({ label: `${defTerrain.name} cover`, value: -defTerrain.cover }); }
  if (atkTerrain.height > defTerrain.height) { hit += 10; reasons.push({ label: 'High ground', value: 10 }); }
  if (defTerrain.height > atkTerrain.height) { hit -= 10; reasons.push({ label: 'Shooting uphill', value: -10 }); }
  const flanked = isFlanked(units, attacker, defender);
  if (flanked) { hit += 15; reasons.push({ label: 'Flanked', value: 15 }); }
  if (defender.stance === 'smoke') { hit -= 35; reasons.push({ label: 'Smoke veil', value: -35 }); }
  hit = Math.max(5, Math.min(100, hit));

  let damage = attacker.atk;
  if (atkTerrain.height > defTerrain.height) damage += 1;
  if (!isMagic(attacker)) damage -= defender.def;
  if (defender.stance === 'shieldwall') damage -= 4;
  const guarded = units.some((u) => u.alive && u !== defender && u.side === defender.side
    && u.stance === 'shieldwall' && dist(u, defender) === 1);
  if (guarded) damage -= 3;
  damage = Math.max(1, damage);
  const critChance = attacker.cls === 'rogue' && flanked ? 100 : flanked ? 25 : 10;
  const counter = canCounter(map, units, defender, attacker)
    ? forecastBasic(map, units, defender, attacker) : null;
  return { hit, damage, damageMax: damage + 2, critChance, flanked, reasons, counter, guarded };
}

function forecastBasic(map, units, attacker, defender) {
  const f = { hit: attacker.hit, damage: Math.max(1, attacker.atk - (isMagic(attacker) ? 0 : defender.def)) };
  const t = terrainAt(map, defender.x, defender.y);
  if (t.cover > 0) f.hit -= t.cover;
  f.hit = Math.max(5, Math.min(100, f.hit));
  return f;
}

export function canCounter(map, units, defender, attacker) {
  const d = dist(defender, attacker);
  return defender.alive && d >= defender.minRange && d <= defender.maxRange;
}

export function inRangeBand(attacker, target) {
  const d = dist(attacker, target);
  return d >= attacker.minRange && d <= attacker.maxRange;
}

// Resolve one strike. Returns events for the log and the floating text.
export function strike(rng, map, units, attacker, defender, opts = {}) {
  const f = forecast(map, units, attacker, defender);
  const roll = rng.range(1, 100);
  const events = [];
  if (roll > f.hit) {
    const why = f.reasons.filter((r) => r.value < 0).sort((a, b) => a.value - b.value)[0];
    events.push({ type: 'miss', unit: defender, text: 'MISS', reason: why ? why.label.toLowerCase() : 'a clean dodge' });
    return { hit: false, killed: false, events, forecast: f };
  }
  const crit = rng.chance(f.critChance);
  let damage = f.damage + rng.range(0, 2);
  if (crit) damage *= 2;
  defender.hp -= damage;
  events.push({ type: crit ? 'crit' : 'hit', unit: defender, text: (crit ? 'CRIT ' : '') + '-' + damage, damage });
  if (opts.root) { defender.rooted = 1; events.push({ type: 'root', unit: defender, text: 'ROOTED' }); }
  let killed = false;
  if (defender.hp <= 0) {
    defender.hp = 0; defender.alive = false; killed = true;
    events.push({ type: 'death', unit: defender, text: 'FALLEN' });
  }
  return { hit: true, crit, damage, killed, events, forecast: f };
}

// Fireball: every unit in the 3x3 around the target tile, friend or foe.
export function fireball(rng, map, units, caster, tx, ty) {
  const events = [];
  for (const u of units.filter((u) => u.alive && Math.abs(u.x - tx) <= 1 && Math.abs(u.y - ty) <= 1)) {
    const cover = terrainAt(map, u.x, u.y).cover;
    const damage = Math.max(2, 8 - (cover > 0 ? 3 : 0) + rng.range(0, 2));
    u.hp -= damage;
    events.push({ type: 'hit', unit: u, text: '-' + damage, damage });
    if (u.hp <= 0) { u.hp = 0; u.alive = false; events.push({ type: 'death', unit: u, text: 'FALLEN' }); }
  }
  return events;
}

export function classOf(unit) { return CLASSES[unit.cls]; }
export { unitAt };
