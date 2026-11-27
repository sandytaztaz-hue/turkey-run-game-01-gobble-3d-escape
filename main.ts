// Gobble Into the Golden Hour — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output directory
// and writes dossier.json there with the vendored make.fun library.
// Run it with either form:
//   node main.ts --output out
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// The --output flag wins when both are given; without either, /output is used.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

function pickOutput(argv: string[]): string {
  const flag = argv.indexOf('--output');
  if (flag !== -1 && argv[flag + 1]) return argv[flag + 1];
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  if (env) return env;
  return '/output';
}

const out = pickOutput(process.argv.slice(2));
mkdirSync(out, { recursive: true });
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
