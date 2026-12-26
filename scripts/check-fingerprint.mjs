#!/usr/bin/env node
/**
 * Checks that this project's runtime version (the native fingerprint) matches an EAS build's, so an
 * `eas update` published from here reaches that build. Exits 1 if they differ.
 *
 *   node scripts/check-fingerprint.mjs                          # the latest finished production build
 *   node scripts/check-fingerprint.mjs --build-id <id>          # one build, such as the one on Play
 *   node scripts/check-fingerprint.mjs --environment preview    # the latest finished preview build
 *
 * It calculates the local fingerprint the way `eas build` and `eas update` do (`eas
 * fingerprint:compare`, with the EAS environment's variables). For production, run
 * scripts/pull-google-services.mjs first: the fingerprint includes google-services.json.
 */
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function flag(argv, name) {
  const index = argv.indexOf(name);
  if (index === -1) return undefined;
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${name} needs a value.`);
  return value;
}

/** Runs eas-cli and returns the JSON it prints; eas-cli may print a log line before it. */
function easJson(args) {
  const output = execFileSync('npx', ['-y', 'eas-cli@latest', ...args, '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const start = output.search(/^[[{]/m);
  if (start === -1) throw new Error(`eas ${args[0]} printed no JSON.`);
  return JSON.parse(output.slice(start));
}

/** The build to compare against: the given one, or the newest finished build of the profile. */
function findBuild(buildId, profile) {
  if (buildId) return easJson(['build:view', buildId]);
  const [latest] = easJson([
    'build:list',
    '--platform',
    'android',
    '--build-profile',
    profile,
    '--status',
    'finished',
    '--limit',
    '1',
    '--non-interactive',
  ]);
  if (!latest) throw new Error(`No finished Android "${profile}" build on EAS.`);
  return latest;
}

/** Names of the fingerprint sources whose hashes differ, are only in the build, or only here. */
function differences(buildSources, localSources) {
  const byName = (sources) =>
    new Map(sources.map((source) => [source.filePath ?? source.id ?? source.type, source.hash]));
  const build = byName(buildSources);
  const local = byName(localSources);
  const lines = [];
  for (const [name, hash] of build) {
    if (!local.has(name)) lines.push(`only in the build: ${name}`);
    else if (local.get(name) !== hash) lines.push(`different: ${name}`);
  }
  for (const name of local.keys()) if (!build.has(name)) lines.push(`only here: ${name}`);
  return lines;
}

try {
  const argv = process.argv.slice(2);
  const environment = flag(argv, '--environment') ?? 'production';
  const build = findBuild(flag(argv, '--build-id'), environment);
  const label = `build ${build.id} (version code ${build.appBuildVersion})`;
  const comparison = easJson([
    'fingerprint:compare',
    '--build-id',
    build.id,
    '--environment',
    environment,
  ]);
  const buildFingerprint = comparison.fingerprint1;
  const localFingerprint = comparison.fingerprint2;
  if (buildFingerprint.hash === localFingerprint.hash) {
    console.log(`Fingerprint matches ${label}: ${localFingerprint.hash}`);
  } else {
    console.error(`Fingerprint differs from ${label}.`);
    console.error(`  build: ${buildFingerprint.hash}`);
    console.error(`  here:  ${localFingerprint.hash}`);
    for (const line of differences(buildFingerprint.sources, localFingerprint.sources)) {
      console.error(`  ${line}`);
    }
    console.error(
      'An update published from here would not reach that build. If google-services.json is listed, ' +
        'run node scripts/pull-google-services.mjs (production) or remove the file (environments without it).',
    );
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
