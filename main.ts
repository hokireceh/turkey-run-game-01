// Gobble Dash — hand-in program (Node 22, standard library only).
//
// What it does: takes the finished game (the static files under game/)
// and the screenshots/ pictures beside this file, copies both into the
// output directory, and writes dossier.json there with the vendored
// make.fun helper. The grader runs this program twice and expects the
// same bytes both times; copying files and hashing them is deterministic,
// so the two runs agree. It never starts a server and exits right away.
//
// Play the game first with `node serve.ts` (http://localhost:8080).
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(sourceName) {
  const source = join(repoRoot, sourceName);
  if (!existsSync(source)) return;
  cpSync(source, join(outputDir, sourceName), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
copyTree('screenshots');

// Caps the sealed scorer enforces: at most 4 screenshots of 256 KiB, at
// most 993 files / 48 MiB under game/, paths under 1000 bytes, and the
// judge's text view of the sources capped at 160 KiB. The dossier the
// helper writes must match what the gate rebuilds byte for byte.
const dossierText = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossierText);
