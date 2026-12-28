import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';

// Run the configuration with small stand-ins: Convex normally supplies component paths.
test('registers core and Google with named credential bindings and callback prefix', () => {
  const registrations = [];
  const core = { name: 'core' };
  const google = { name: 'google' };
  const envRefs = { AUTH_GOOGLE_CLIENT_ID: Symbol('id'), AUTH_GOOGLE_CLIENT_SECRET: Symbol('secret') };
  let declaredEnv;
  const modules = {
    'convex/server': { defineApp: ({ env }) => {
      declaredEnv = env;
      return { env: envRefs, use: (...args) => registrations.push(args) };
    } },
    'convex/values': { v: { string: () => 'string validator' } },
    '@convex-dev/auth/convex.config.js': { default: core },
    '@convex-dev/auth/components/google/convex.config.js': { default: google },
  };
  const source = readFileSync(new URL('./convex.config.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInNewContext(compiled, { exports: {}, require: (name) => {
    assert.ok(Object.hasOwn(modules, name), `unexpected dependency: ${name}`);
    return modules[name];
  } });
  assert.deepEqual(Object.keys(declaredEnv).sort(), ['AUTH_GOOGLE_CLIENT_ID', 'AUTH_GOOGLE_CLIENT_SECRET']);
  assert.equal(declaredEnv.AUTH_GOOGLE_CLIENT_ID, 'string validator');
  assert.equal(declaredEnv.AUTH_GOOGLE_CLIENT_SECRET, 'string validator');
  assert.equal(registrations.length, 2);
  assert.equal(registrations[0][0], core);
  assert.equal(registrations[1][0], google);
  assert.equal(registrations[1][1].httpPrefix, '/oauth/google');
  assert.equal(registrations[1][1].env.CLIENT_ID, envRefs.AUTH_GOOGLE_CLIENT_ID);
  assert.equal(registrations[1][1].env.CLIENT_SECRET, envRefs.AUTH_GOOGLE_CLIENT_SECRET);
});

test('auth provider uses the deployment URL for issuer and public keys', () => {
  const script = `import config from './convex/auth.config.ts'; console.log(JSON.stringify(config));`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: new URL('..', import.meta.url),
    env: { CONVEX_CLOUD_URL: 'https://example.invalid' },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).providers, [{
    type: 'customJwt', applicationID: 'convex-auth',
    issuer: 'https://example.invalid/components/auth',
    jwks: 'https://example.invalid/.well-known/jwks.json', algorithm: 'ES256',
  }]);
});
