// Movement ranges (Dijkstra over terrain costs) and line of sight (Bresenham).
import { COLS, ROWS, terrainAt } from './terrain.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Every tile `unit` can end its move on, with the cheapest path to each.
// Allies may be passed through, enemies block, nobody ends on an occupied tile.
export function movementRange(map, units, unit) {
  const budget = Math.max(0, unit.move - (unit.rooted > 0 ? 3 : 0));
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = terrainAt(map, x, y);
      if (!t || t.move > 90) continue;
      const occupant = unitAt(units, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + t.move;
      if (cost > budget) continue;
      const prev = best.get(key(x, y));
      if (prev && prev.cost <= cost) continue;
      const node = { x, y, cost, path: [...cur.path, { x, y }] };
      best.set(key(x, y), node);
      frontier.push(node);
    }
  }
  for (const [k, node] of best) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

// Tiles a unit could attack from where it stands (range band + sight).
export function attackTiles(map, unit, from = unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= unit.minRange && d <= unit.maxRange && hasSight(map, from, { x, y })) tiles.push({ x, y });
  }
  return tiles;
}

export function hasSight(map, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === b.x && y === b.y) && guard++ < 64) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === b.x && y === b.y) break;
    const t = terrainAt(map, x, y);
    if (t && t.blocksSight) return false;
  }
  return true;
}

// Is `defender` flanked by `attacker` — an ally of the attacker on the opposite side?
export function isFlanked(units, attacker, defender) {
  // An ally of the attacker stands adjacent to the defender on the opposite
  // half from the attacker (dot product of the two offsets is negative).
  const ax = attacker.x - defender.x, ay = attacker.y - defender.y;
  return units.some((u) => u.alive && u !== attacker && u.side === attacker.side
    && Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1
    && (u.x - defender.x) * ax + (u.y - defender.y) * ay < 0);
}
