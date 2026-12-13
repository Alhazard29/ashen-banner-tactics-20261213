// Ashen Banner — hand-in program (Node 22, standard library only).
// The game is the static site under game/ (index.html plus ES modules, no
// network, no library). This program copies game/ and screenshots/ beside
// itself into /output and writes /output/dossier.json with the vendored
// make.fun library, exactly the layout the kit starter shows. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Game manifest (what the dossier outline should let a reader verify):
// - game/src/terrain.js    four campaign maps; forest cover, hills, walls, rivers, shrines
// - game/src/units.js      five hero classes with abilities, five enemy classes, the Warden
// - game/src/pathfinding.js Dijkstra movement ranges, line of sight, flanking
// - game/src/combat.js     hit/damage forecast with reasons, counters, fireball
// - game/src/ai.js         enemy planner: expected damage, cover, exposure, focus fire
// - game/src/render.js     canvas terrain and per-class unit silhouettes, overlays
// - game/src/audio.js      WebAudio synth, no audio files
// - game/src/main.js       campaign flow, input (mouse/touch/keyboard), ?seed= ?demo=1 ?shot=

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

process.umask(0o022); // outputs stay world-readable for the grader's reader
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
const shotCount = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).length
  : 0;
console.log(
  'Ashen Banner: game, ' + shotCount + ' screenshots and dossier.json ('
  + Buffer.byteLength(dossier) + ' bytes) written to ' + out,
);
