import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
test('guest build does not require Google credentials or OAuth provider',()=>{
  const source=readFileSync(new URL('./convex.config.ts',import.meta.url),'utf8');
  assert.match(source,/export default defineApp\(\)/);
  assert.doesNotMatch(source,/AUTH_GOOGLE_|authGoogle|httpPrefix|@convex-dev\/auth/);
  assert.equal(existsSync(new URL('./auth.config.ts',import.meta.url)),false);
});
