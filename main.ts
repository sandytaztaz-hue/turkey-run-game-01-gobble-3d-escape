// Gobble's Autumn Morning — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output (or MAKEFUN_OUTPUT_DIR
// / --output), writes /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// exits 0, and writes byte-identical output on every run. It never deletes the output
// directory itself — only its children — because the grader mounts /output.
// Deterministic: no timestamps, no random file order; the dossier is built from the files.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const argv = process.argv.slice(2);
let out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--output' && argv[i + 1]) out = argv[i + 1];
}

mkdirSync(out, { recursive: true });
// Clear only the children of the output directory, never the directory itself.
for (const child of readdirSync(out)) rmSync(join(out, child), { recursive: true, force: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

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
