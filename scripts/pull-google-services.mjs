#!/usr/bin/env node
/**
 * Copies the Firebase Android config from EAS into ./google-services.json (gitignored), where
 * app.config.ts finds it.
 *
 *   node scripts/pull-google-services.mjs                       # from the production environment
 *   node scripts/pull-google-services.mjs --environment preview # from another one
 *
 * Run it before `eas build` or `eas update`. EAS builds get the file from the GOOGLE_SERVICES_JSON
 * file variable, but eas-cli never hands file variables to this machine during those commands. The
 * runtime version is a fingerprint that includes the file, so without this copy the machine
 * calculates a different runtime version than EAS: EAS stops the build ("Runtime version
 * mismatch"), and an update goes to a runtime that no build has.
 *
 * The variable must have Plain text or Sensitive visibility: EAS never hands out a Secret one.
 * `eas env:pull` also writes every variable it pulls to an env file; that goes to a temporary
 * folder that is deleted afterwards, so .env.local is never touched. It writes file variables to
 * .eas/.env, overwriting what is there; the script puts that folder back as it found it.
 */
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VARIABLE = 'GOOGLE_SERVICES_JSON';
/** The Android package in app.config.ts. */
const ANDROID_PACKAGE = 'com.water.sort.game.puzzle';
const TARGET = join(ROOT, 'google-services.json');
/** Where `eas env:pull` writes file variables. */
const PULLED_DIR = join(ROOT, '.eas', '.env');
const PULLED = join(PULLED_DIR, VARIABLE);

function environmentArg(argv) {
  const index = argv.indexOf('--environment');
  if (index === -1) return 'production';
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error('--environment needs a name.');
  return value;
}

/** Throws unless `contents` is a google-services.json for this app; returns its Firebase project. */
function checkGoogleServices(contents) {
  let config;
  try {
    config = JSON.parse(contents);
  } catch {
    throw new Error(`${VARIABLE} from EAS is not valid JSON.`);
  }
  const packages = (config.client ?? []).map(
    (client) => client.client_info?.android_client_info?.package_name,
  );
  if (!packages.includes(ANDROID_PACKAGE)) {
    throw new Error(`${VARIABLE} from EAS has no Android client for ${ANDROID_PACKAGE}.`);
  }
  return config.project_info?.project_id ?? 'unknown project';
}

/**
 * The files in `dir` with their contents and permissions, or null if there is no such folder. A
 * plain `eas env:pull` leaves files there that its .env.local points at, so they must survive.
 */
function saveFolder(dir) {
  if (!existsSync(dir)) return null;
  const files = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(dir, entry.name);
    files.set(entry.name, { contents: readFileSync(path), mode: statSync(path).mode & 0o777 });
  }
  return files;
}

/** Puts `dir` back as `saveFolder` found it: removes the files added since, restores the rest. */
function restoreFolder(dir, saved) {
  if (existsSync(dir)) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && !saved?.has(entry.name)) rmSync(join(dir, entry.name));
    }
  }
  if (saved === null) {
    if (existsSync(dir) && readdirSync(dir).length === 0) rmdirSync(dir);
    return;
  }
  mkdirSync(dir, { recursive: true });
  for (const [name, { contents, mode }] of saved) {
    const path = join(dir, name);
    writeFileSync(path, contents);
    chmodSync(path, mode);
  }
}

function pull(environment) {
  const saved = saveFolder(PULLED_DIR);
  const work = mkdtempSync(join(tmpdir(), 'water-sort-env-'));
  try {
    // eas-cli writes the file only for a Plain text or Sensitive variable and never deletes an
    // old one, so a file left from another environment or an earlier pull would pass for this one.
    rmSync(PULLED, { force: true });
    execFileSync(
      'npx',
      [
        '-y',
        'eas-cli@latest',
        'env:pull',
        environment,
        '--path',
        join(work, 'pulled.env'),
        '--non-interactive',
      ],
      { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
    );
    if (!existsSync(PULLED)) {
      throw new Error(
        `EAS ${environment} has no ${VARIABLE} file variable with Plain text or Sensitive visibility.`,
      );
    }
    return readFileSync(PULLED);
  } finally {
    rmSync(work, { recursive: true, force: true });
    restoreFolder(PULLED_DIR, saved);
  }
}

try {
  const environment = environmentArg(process.argv.slice(2));
  const contents = pull(environment);
  const project = checkGoogleServices(contents.toString('utf8'));
  const previous = existsSync(TARGET) ? readFileSync(TARGET) : null;
  writeFileSync(TARGET, contents, { mode: 0o600 });
  let state = 'updated';
  if (!previous) state = 'created';
  else if (previous.equals(contents)) state = 'already up to date';
  console.log(`google-services.json ${state} from EAS ${environment} (Firebase ${project}).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
