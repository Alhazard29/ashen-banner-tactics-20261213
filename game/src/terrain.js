// Terrain and the four campaign maps. Terrain is the plan: forest hides, hills aim,
// walls block sight, water slows, and a shrine mends whoever holds it.
export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  '.': { name: 'Plain', move: 1, cover: 0, height: 0, blocksSight: false, blurb: 'Open ground.' },
  'F': { name: 'Forest', move: 2, cover: 25, height: 0, blocksSight: false, blurb: 'Cover: attackers suffer -25 hit. Costs 2 to enter.' },
  'H': { name: 'Hill', move: 2, cover: 0, height: 1, blocksSight: false, blurb: 'High ground: +10 hit and +1 damage shooting down. Costs 2 to enter.' },
  'W': { name: 'Ruined wall', move: 99, cover: 0, height: 0, blocksSight: true, blurb: 'Impassable. Blocks line of sight.' },
  '~': { name: 'River', move: 3, cover: 0, height: 0, blocksSight: false, blurb: 'Wading costs 3 movement. No cover in the open water.' },
  'S': { name: 'Shrine', move: 1, cover: 10, height: 0, blocksSight: false, blurb: 'Heals 4 HP at the start of the holder\u2019s turn. Light cover.' },
  'B': { name: 'Bridge', move: 1, cover: 0, height: 0, blocksSight: false, blurb: 'A narrow crossing. Whoever holds it holds the river.' },
};

export const MAPS = [
  {
    name: 'Battle 1 — The Ford',
    objective: 'Rout the raiders',
    intro: 'Raiders hold the far bank. Cross the ford, use the trees, and break them.',
    grid: [
      '....~~......',
      '.FF.~~..FF..',
      '.FF.BB...H..',
      '....~~..HH..',
      '..F.~~......',
      '..F.BB..FF..',
      '....~~..FF..',
      '.HH.~~......',
      '....~~...S..',
    ],
    playerSpawns: [[1, 1], [1, 4], [0, 3], [0, 6], [2, 7]],
    enemies: [
      { cls: 'brute', x: 8, y: 3 }, { cls: 'skirmisher', x: 9, y: 5 },
      { cls: 'raiderArcher', x: 10, y: 2 }, { cls: 'brute', x: 9, y: 7 },
      { cls: 'skirmisher', x: 7, y: 1 },
    ],
    goal: 'rout',
  },
  {
    name: 'Battle 2 — Ruins of Vess',
    objective: 'Rout the hexers\u2019 guard',
    intro: 'Broken walls and two hexers. Walls stop arrows and spells alike — flank through the gaps.',
    grid: [
      '..F..WW..F..',
      '.....WW.....',
      '.HH......HH.',
      '.HH..FF..HH.',
      '.....FF.....',
      '..WW....WW..',
      '..WW..S.WW..',
      '.F........F.',
      '....F..F....',
    ],
    playerSpawns: [[1, 7], [2, 8], [0, 6], [1, 8], [3, 7]],
    enemies: [
      { cls: 'hexer', x: 5, y: 1 }, { cls: 'hexer', x: 7, y: 2 },
      { cls: 'brute', x: 6, y: 4 }, { cls: 'skirmisher', x: 3, y: 3 },
      { cls: 'skirmisher', x: 9, y: 4 }, { cls: 'raiderArcher', x: 10, y: 1 },
    ],
    goal: 'rout',
  },
  {
    name: 'Battle 3 — The Shrine Road',
    objective: 'Seize the shrine and hold it',
    intro: 'Reach the shrine and end a turn standing on it. The road is watched from both hills.',
    grid: [
      '.HH......HH.',
      '.HH..FF..HH.',
      '.....FF.....',
      '..F.......F.',
      '....WWSWW...',
      '..F..WW...F.',
      '.....FF.....',
      '.F...FF...F.',
      '............',
    ],
    playerSpawns: [[5, 8], [4, 8], [6, 8], [3, 7], [8, 7]],
    enemies: [
      { cls: 'brute', x: 5, y: 3 }, { cls: 'brute', x: 7, y: 3 },
      { cls: 'raiderArcher', x: 2, y: 1 }, { cls: 'raiderArcher', x: 10, y: 1 },
      { cls: 'hexer', x: 6, y: 2 }, { cls: 'skirmisher', x: 9, y: 5 },
      { cls: 'skirmisher', x: 2, y: 5 },
    ],
    goal: 'seize',
    seizeTile: [6, 4],
  },
  {
    name: 'Battle 4 — The Ashen Warden',
    objective: 'Defeat the Ashen Warden',
    intro: 'The Warden burned the banner once. It will not burn twice. Bring every trick you have learned.',
    grid: [
      'F...WWWW...F',
      '....W..W....',
      '.HH.WSSW.HH.',
      '.HH..FF..HH.',
      '.....FF.....',
      '..F......F..',
      '....WWWW....',
      '.F..W..W..F.',
      '............',
    ],
    playerSpawns: [[5, 8], [4, 8], [7, 8], [2, 7], [9, 7]],
    enemies: [
      { cls: 'warden', x: 6, y: 2 }, { cls: 'hexer', x: 4, y: 2 },
      { cls: 'hexer', x: 8, y: 2 }, { cls: 'brute', x: 5, y: 5 },
      { cls: 'brute', x: 7, y: 5 }, { cls: 'skirmisher', x: 2, y: 4 },
      { cls: 'skirmisher', x: 10, y: 4 }, { cls: 'raiderArcher', x: 6, y: 1 },
    ],
    goal: 'boss',
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[map.grid[y][x]];
}
