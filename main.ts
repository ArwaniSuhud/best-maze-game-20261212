// main.ts — hands Lantern Maze in: copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json there with
// buildDossier from vendor/makefun-game.ts. Outside the grader the output
// directory comes from MAKEFUN_OUTPUT_DIR; inside it, /output.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const FILE_MODE = 0o644;
const DIR_MODE = 0o755;

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return fromEnv;
  return '/output';
}

function copyTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  chmodSync(dstDir, DIR_MODE);
  const entries = readdirSync(srcDir).sort();
  for (const name of entries) {
    const src = join(srcDir, name);
    const dst = join(dstDir, name);
    const st = statSync(src);
    if (st.isDirectory()) {
      copyTree(src, dst);
    } else if (st.isFile()) {
      copyFileSync(src, dst);
      chmodSync(dst, FILE_MODE);
    }
    // Anything else (symlinks and the like) is skipped on purpose.
  }
}

function main(): void {
  const repoRoot = process.cwd();
  const out = outputDir();
  mkdirSync(out, { recursive: true });
  chmodSync(out, DIR_MODE);

  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing from the repository');

  copyTree(gameSrc, join(out, 'game'));
  copyTree(shotsSrc, join(out, 'screenshots'));

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, FILE_MODE);
}

main();
