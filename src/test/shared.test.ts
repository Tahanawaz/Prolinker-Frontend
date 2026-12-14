import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { expectedFiles, TARGET } from '../../scripts/sync-shared.mjs';

const files = expectedFiles();

// Skipped when the frontend repository is checked out on its own (e.g. on Vercel).
describe.skipIf(!files)('shared validation rules', () => {
  it('match the backend (run `npm run sync:shared` if this fails)', () => {
    for (const [name, content] of files ?? []) {
      expect(readFileSync(join(TARGET, name), 'utf8').replace(/\r\n/g, '\n'), name).toBe(content);
    }
  });
});
