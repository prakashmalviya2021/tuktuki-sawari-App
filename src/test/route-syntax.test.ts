import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from '@tanstack/router-utils';
import { describe, expect, it } from 'vitest';

function routeFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? routeFiles(path) : path.endsWith('.tsx') ? [path] : [];
  });
}

describe('Route syntax accepted by the deployment route parser', () => {
  for (const filename of routeFiles('src/routes')) {
    it(`parses ${filename}`, () => {
      expect(() => parseAst({ code: readFileSync(filename, 'utf8'), filename })).not.toThrow();
    });
  }
});