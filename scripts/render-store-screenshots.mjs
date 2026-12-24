#!/usr/bin/env node
/**
 * Frames the raw phone captures in store/play/raw into the Google Play phone screenshots
 * (assets/brand/store-screenshots.mjs), with headless Google Chrome, which must be installed.
 *
 *   node scripts/render-store-screenshots.mjs             # into store/play/screenshots
 *   node scripts/render-store-screenshots.mjs --out <dir> # previews elsewhere
 *
 * Each output is 1080 x 1920 (9:16, as Play asks), opaque, and checked for size before it is kept.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  SCREENSHOT_SIZE,
  STORE_SCREENSHOTS,
  storeScreenshotHtml,
} from '../assets/brand/store-screenshots.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const RAW = join(ROOT, 'store/play/raw');

const work = mkdtempSync(join(tmpdir(), 'water-sort-shots-'));

function rubik(name) {
  return readFileSync(
    join(ROOT, `node_modules/@expo-google-fonts/rubik/${name}/Rubik_${name}.ttf`),
  ).toString('base64');
}

/** The width, height and colour type from a PNG's IHDR chunk. */
function pngHeader(file) {
  const png = readFileSync(file);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), colorType: png[25] };
}

function render(html, out) {
  const page = join(work, 'page.html');
  writeFileSync(page, html);
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${join(work, 'profile')}`,
      `--window-size=${SCREENSHOT_SIZE.width},${SCREENSHOT_SIZE.height}`,
      `--screenshot=${out}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore' },
  );
  const { width, height, colorType } = pngHeader(out);
  if (width !== SCREENSHOT_SIZE.width || height !== SCREENSHOT_SIZE.height || colorType !== 2) {
    throw new Error(
      `${out}: expected an opaque ${SCREENSHOT_SIZE.width}x${SCREENSHOT_SIZE.height} PNG`,
    );
  }
  console.log(`${out.replace(`${ROOT}/`, '')}  ${width}x${height}`);
}

try {
  const outIndex = process.argv.indexOf('--out');
  const outDir =
    outIndex === -1 ? join(ROOT, 'store/play/screenshots') : resolve(process.argv[outIndex + 1]);
  mkdirSync(outDir, { recursive: true });
  const fonts = { black: rubik('900Black'), semiBold: rubik('600SemiBold') };
  for (const shot of STORE_SCREENSHOTS) {
    const raw = join(RAW, shot.raw);
    const { width, height } = pngHeader(raw);
    if (width * 16 !== height * 9) {
      throw new Error(`${raw}: expected a 9:16 capture, found ${width}x${height}`);
    }
    const screenBase64 = readFileSync(raw).toString('base64');
    render(storeScreenshotHtml({ ...shot, screenBase64, fonts }), join(outDir, shot.raw));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
