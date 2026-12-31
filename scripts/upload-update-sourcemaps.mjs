#!/usr/bin/env node
/**
 * Uploads the source maps of the last EAS Update to Sentry, so an error in that update shows the
 * original code. A release build uploads its own source maps; an update does not.
 *
 *   pnpm sentry:upload-update-maps preview
 *   pnpm sentry:upload-update-maps production
 *
 * Run it right after publishing, with the same environment the update was published with:
 *
 *   npx eas-cli@latest update --channel production --environment production --input-dir dist-update --message "What changed"
 *
 * It reads the update from dist-update/, not the default dist/: `eas update` empties the folder it
 * bundles into, and dist/ holds the downloaded Play builds. The Sentry account (SENTRY_ORG,
 * SENTRY_PROJECT, SENTRY_AUTH_TOKEN) comes from that EAS environment through `eas env:exec`, so the
 * token never sits in a local file.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UPDATE_DIR = 'dist-update';
const ENVIRONMENTS = ['preview', 'production'];

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const hasSourceMaps = (directory) =>
  existsSync(directory) &&
  readdirSync(directory, { recursive: true }).some((file) => String(file).endsWith('.map'));

const environment = process.argv[2];
if (!ENVIRONMENTS.includes(environment)) {
  fail(
    `Name the EAS environment the update was published with: ${ENVIRONMENTS.join(' or ')}.\n` +
      '  pnpm sentry:upload-update-maps production',
  );
}

if (!hasSourceMaps(join(ROOT, UPDATE_DIR))) {
  fail(
    `No source maps in ${UPDATE_DIR}/. Publish the update into it first:\n` +
      `  npx eas-cli@latest update --channel ${environment} --environment ${environment} --input-dir ${UPDATE_DIR} --message "What changed"`,
  );
}

// Sentry's uploader, run by path so it works without node_modules/.bin on PATH. It reads the
// account from the environment and uploads each bundle with its map, matched by Debug ID.
const uploader = createRequire(import.meta.url).resolve(
  '@sentry/react-native/scripts/expo-upload-sourcemaps.js',
);
// The folder name stays unquoted: `eas env:exec` strips a pair of quotes around the whole command.
const command = `${JSON.stringify(process.execPath)} ${JSON.stringify(uploader)} ${UPDATE_DIR}`;

const result = spawnSync('npx', ['-y', 'eas-cli@latest', 'env:exec', environment, command], {
  cwd: ROOT,
  stdio: 'inherit',
});
if (result.error) {
  fail(`Could not run eas-cli: ${result.error.message}`);
}
process.exit(result.status ?? 1);
