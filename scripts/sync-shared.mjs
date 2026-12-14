/**
 * The website is deployed from its own repository, so it keeps a copy of the
 * backend's validation rules. The backend is the source of truth.
 *
 *   npm run sync:shared    copy the latest rules into src/shared
 *
 * src/test/shared.test.ts fails when the copy is out of date.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE = join(root, '../backend/shared/src');
export const TARGET = join(root, 'src/shared');

const HEADER = '// COPIED from backend/shared by scripts/sync-shared.mjs. Do not edit here.\n';

/** Relative path → expected file content, or null when the backend is not checked out. */
export function expectedFiles() {
  if (!existsSync(SOURCE)) return null;
  const names = [
    'enums.ts',
    ...readdirSync(join(SOURCE, 'schemas')).map((file) => `schemas/${file}`),
  ];
  return new Map(
    names.map((name) => [
      name,
      HEADER + readFileSync(join(SOURCE, name), 'utf8').replace(/\r\n/g, '\n'),
    ]),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = expectedFiles();
  if (!files) throw new Error(`Backend sources not found at ${SOURCE}`);
  for (const [name, content] of files) {
    mkdirSync(dirname(join(TARGET, name)), { recursive: true });
    writeFileSync(join(TARGET, name), content);
  }
  process.stdout.write(`Copied ${files.size} files to src/shared\n`);
}
