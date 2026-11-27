// Gobble Into the Golden Hour — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output directory
// and writes dossier.json with the vendored make.fun library. Accepts
// --output <dir> and the MAKEFUN_OUTPUT_DIR environment variable (which stands
// in for /output outside the grader's container). Runs twice byte-identical.
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const argv = process.argv.slice(2);
let out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--output' && argv[i + 1]) out = argv[i + 1];
  else if (argv[i].startsWith('--output=')) out = argv[i].slice('--output='.length);
}
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Deterministic manifest line so a human can verify the hand-in at a glance.
const listing = [];
function walk(dir, rel) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const r = rel ? rel + '/' + name : name;
    const st = statSync(p);
    if (st.isDirectory()) walk(p, r);
    else listing.push(r + ' ' + st.size);
  }
}
walk(join(out, 'game'), 'game');
walk(join(out, 'screenshots'), 'screenshots');
listing.sort();
writeFileSync(join(out, 'manifest.txt'), listing.join('\n') + '\n');
// Game files: game/index.html + game/game.js (static, no network at runtime).
// Screenshots: screenshots/1-play.jpg .. 4-shop.jpg (1280x720 JPEG, real renders).
