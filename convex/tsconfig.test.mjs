import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import ts from 'typescript';

test('backend config includes future TypeScript sources but excludes generated files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'unread-convex-config-'));
  try {
    writeFileSync(join(dir, 'tsconfig.json'), readFileSync(new URL('./tsconfig.json', import.meta.url)));
    mkdirSync(join(dir, 'nested'));
    mkdirSync(join(dir, '_generated'));
    for (const name of ['schema.ts', 'future.ts', 'nested/function.ts', '_generated/api.ts']) {
      writeFileSync(join(dir, name), 'export {};\n');
    }
    const result = ts.getParsedCommandLineOfConfigFile(join(dir, 'tsconfig.json'), {}, {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: diagnostic => { throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')); },
    });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.fileNames.map(file => relative(dir, file).replaceAll('\\', '/')).sort(),
      ['future.ts', 'nested/function.ts', 'schema.ts']);
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    assert.match(pkg.scripts.build, /tsc\s+-p\s+convex\/tsconfig\.json/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
