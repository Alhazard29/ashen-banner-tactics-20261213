// Enemy AI: every foe scores every tile it can reach by the shot it would get,
// the cover it would stand in, and how exposed it would be — then takes the best.
// It focuses wounded targets, hunts healers, and backs off when nearly dead.
import { terrainAt } from './terrain.js';
import { movementRange, dist, hasSight } from './pathfinding.js';
import { forecast } from './combat.js';

export function planEnemyTurn(map, units, unit, rng) {
  const foes = units.filter((u) => u.alive && u.side !== unit.side);
  if (!foes.length) return { path: [], action: null };
  const range = movementRange(map, units, unit);
  let best = null;
  for (const node of range.values()) {
    const ghost = { ...unit, x: node.x, y: node.y };
    const tile = terrainAt(map, node.x, node.y);
    let score = tile.cover * 0.35 + tile.height * 6 - node.cost * 0.4;
    // Exposure: how many foes could hit this tile next turn.
    for (const foe of foes) {
      const d = dist(ghost, foe);
      if (d <= foe.move + foe.maxRange) score -= foe.atk * 0.55;
    }
    // Best shot from here.
    let shot = null;
    for (const foe of foes) {
      const d = dist(ghost, foe);
      if (d < unit.minRange || d > unit.maxRange) continue;
      if (!hasSight(map, ghost, foe)) continue;
      const f = forecast(map, units, ghost, foe);
      const expected = (f.hit / 100) * Math.min(f.damage + 1, foe.hp);
      let value = expected * 3;
      if (f.damage >= foe.hp) value += 26;                 // finish them
      if (foe.cls === 'cleric' || foe.cls === 'mage') value += 7; // hunt the soft heart
      if (foe.hp <= foe.maxHp * 0.4) value += 6;           // focus the wounded
      if (f.counter) value -= (f.counter.hit / 100) * f.counter.damage * 1.1;
      if (!shot || value > shot.value) shot = { target: foe, value };
    }
    if (shot) score += shot.value;
    else {
      // No shot: close the distance, preferring the nearest soft target.
      const nearest = Math.min(...foes.map((f) => dist(ghost, f) + (f.cls === 'cleric' ? -1 : 0)));
      score -= nearest * 2.2;
      if (unit.hp <= unit.maxHp * 0.3) score += nearest * 3.4; // nearly dead: fall back
    }
    score += rng.next() * 1.5;
    if (!best || score > best.score) best = { score, node, shot };
  }
  return {
    path: best.node.path,
    action: best.shot ? { kind: 'attack', target: best.shot.target } : null,
  };
}

// The same planner drives your squad in ?demo=1, so the demo is a real battle.
export function planDemoTurn(map, units, unit, rng) {
  if (unit.cls === 'cleric') {
    const hurt = units.filter((u) => u.alive && u.side === unit.side && u.hp < u.maxHp - 3)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt && dist(unit, hurt) <= 2) return { path: [], action: { kind: 'mend', target: hurt } };
  }
  return planEnemyTurn(map, units, unit, rng);
}
