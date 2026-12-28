import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Keep root .env.local reserved for server-side tools such as the Sarvam spike.
export default defineConfig({
  envDir: fileURLToPath(new URL('./frontend-env/', import.meta.url)),
});
