// Gobble Past Moonrise — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file to the output directory
// and writes /output/dossier.json with the vendored make.fun library.
//
//   node main.ts [--output <dir>]
//   MAKEFUN_OUTPUT_DIR=<dir> node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output; --output
// wins over the environment variable. Both runs must write identical bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

function parseOutputDir(argv) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--output' && argv[i + 1]) return argv[i + 1];
    if (argv[i].startsWith('--output=')) return argv[i].slice('--output='.length);
  }
  return null;
}

const out = parseOutputDir(process.argv.slice(2)) ?? process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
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
