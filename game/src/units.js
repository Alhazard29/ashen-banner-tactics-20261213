// The two rosters. Every class has a silhouette, a range band and one trick that
// only works because another class sets it up.
export const CLASSES = {
  knight: {
    name: 'Knight', glyph: '\u265E', hp: 26, move: 4, atk: 8, def: 3, hit: 85, minRange: 1, maxRange: 1, speed: 5,
    weapon: 'Ashen blade', blurb: 'Armoured wall. Shield Wall: adjacent allies take -3 damage.',
    ability: { id: 'shieldwall', name: 'Shield Wall', kind: 'stance', blurb: 'Until next turn: -4 damage taken, adjacent allies -3.' },
  },
  archer: {
    name: 'Archer', glyph: '\u27B9', hp: 17, move: 5, atk: 7, def: 1, hit: 82, minRange: 2, maxRange: 4, speed: 7,
    weapon: 'Yew longbow', blurb: 'Shoots 2–4 tiles; cannot fire point-blank. Deadly from hills.',
    ability: { id: 'volley', name: 'Pinning Volley', kind: 'attack', cooldown: 3, blurb: 'A shot that also roots the target: -3 move next turn.' },
  },
  mage: {
    name: 'Mage', glyph: '\u2726', hp: 15, move: 4, atk: 9, def: 0, hit: 80, minRange: 1, maxRange: 3, speed: 6,
    weapon: 'Ember staff', magic: true, blurb: 'Ignores armour (defence). Fragile — keep her behind the knight.',
    ability: { id: 'fireball', name: 'Fireball', kind: 'aoe', cooldown: 3, blurb: 'Blast a 3×3 area at range 3. Hits friend and foe.' },
  },
  cleric: {
    name: 'Cleric', glyph: '\u271A', hp: 18, move: 5, atk: 5, def: 1, hit: 85, minRange: 1, maxRange: 2, speed: 6,
    weapon: 'Dawn mace', blurb: 'Mends allies at range 2. A healed knight holds a bridge forever.',
    ability: { id: 'mend', name: 'Mend', kind: 'heal', blurb: 'Restore 9 HP to an ally within 2 tiles.' },
  },
  rogue: {
    name: 'Rogue', glyph: '\u2694', hp: 19, move: 6, atk: 7, def: 1, hit: 90, minRange: 1, maxRange: 1, speed: 9,
    weapon: 'Twin knives', blurb: 'Fastest feet on the field. Flanking hits crit for double.',
    ability: { id: 'smoke', name: 'Smoke Veil', kind: 'stance', blurb: 'Until next turn: +35 evasion. Slip away untouched.' },
  },
  brute: {
    name: 'Brute', glyph: '\u265C', hp: 24, move: 4, atk: 8, def: 2, hit: 78, minRange: 1, maxRange: 1, speed: 4,
    weapon: 'Maul', blurb: 'Slow, thick, hits like a falling door.',
  },
  skirmisher: {
    name: 'Skirmisher', glyph: '\u265F', hp: 17, move: 6, atk: 6, def: 1, hit: 84, minRange: 1, maxRange: 1, speed: 8,
    weapon: 'Short spear', blurb: 'Runs around your line to stab the soft targets.',
  },
  raiderArcher: {
    name: 'Raider Archer', glyph: '\u27B9', hp: 15, move: 5, atk: 6, def: 0, hit: 80, minRange: 2, maxRange: 4, speed: 7,
    weapon: 'Raider bow', blurb: 'Picks at whoever stands in the open.',
  },
  hexer: {
    name: 'Hexer', glyph: '\u2620', hp: 15, move: 4, atk: 8, def: 0, hit: 80, minRange: 1, maxRange: 3, speed: 6,
    weapon: 'Hex bolts', blurb: 'Ignores armour. Kill hexers first, always.',
    magic: true,
  },
  warden: {
    name: 'Ashen Warden', glyph: '\u265A', hp: 34, move: 4, atk: 10, def: 3, hit: 84, minRange: 1, maxRange: 2, speed: 6,
    weapon: 'Banner-burner', blurb: 'Armoured, far-reaching, and it remembers your names.',
  },
};

export const SQUAD = [
  { cls: 'knight', name: 'Ser Brann' },
  { cls: 'archer', name: 'Wren' },
  { cls: 'mage', name: 'Isolde' },
  { cls: 'cleric', name: 'Brother Anselm' },
  { cls: 'rogue', name: 'Pell' },
];

const ENEMY_NAMES = ['Ghor', 'Mav', 'Skit', 'Ulda', 'Rusk', 'Vex', 'Tor', 'Hessa', 'Karg', 'Nyx'];

let nextId = 1;
export function makeUnit(cls, name, side, x, y, carry) {
  const c = CLASSES[cls];
  const level = carry?.level ?? 1;
  const maxHp = c.hp + (level - 1) * 3;
  return {
    id: nextId++, cls, name, side, x, y, level,
    maxHp, hp: carry?.wounded ? Math.ceil(maxHp * 0.65) : maxHp,
    move: c.move, atk: c.atk + (level - 1), def: c.def, hit: c.hit,
    minRange: c.minRange, maxRange: c.maxRange, speed: c.speed,
    ap: 2, moved: false, acted: false, alive: true,
    cooldown: 0, stance: null, rooted: 0, xp: carry?.xp ?? 0, wounded: !!carry?.wounded,
  };
}

export function enemyName(i) { return ENEMY_NAMES[i % ENEMY_NAMES.length]; }
export function resetIds() { nextId = 1; }
