// Gobble Into the Golden Hour — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory and
// writes dossier.json with the vendored make.fun library, so the judge can read
// the entry. Usage: node main.ts --output out  (or MAKEFUN_OUTPUT_DIR=out).
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
let out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--output' && args[i + 1]) out = args[i + 1];
}

mkdirSync(out, { recursive: true });
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing: the game cannot be handed in without its page');
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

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
