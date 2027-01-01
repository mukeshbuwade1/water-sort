#!/usr/bin/env node
/**
 * Renders the logo (assets/brand/logo.mjs), the Home title art (assets/brand/home-logo.mjs) and
 * the Play Store feature graphic (assets/brand/feature-graphic.mjs) to PNG with headless Google
 * Chrome, which must be installed. The phone screenshots have their own script,
 * scripts/render-store-screenshots.mjs.
 *
 *   node scripts/render-brand.mjs              # every app, website and store image
 *   node scripts/render-brand.mjs --home-logo  # only assets/images/home-logo.png
 *   node scripts/render-brand.mjs --notification-icon  # only assets/images/notification-icon.png
 *   node scripts/render-brand.mjs --preview    # previews only, into the folder given by --out
 *
 * App images go to assets/images, website icons to web/assets/img, and the Play Store graphics to
 * store/play. Run it again after changing the logo, then rebuild the app (the launcher icon and
 * splash screen are native resources).
 */
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

import { featureGraphicHtml } from '../assets/brand/feature-graphic.mjs';
import { HOME_LOGO, homeLogoSvg } from '../assets/brand/home-logo.mjs';
import { iconSvg } from '../assets/brand/logo.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/**
 * Share of the canvas the mark fills (adaptive layers fit the safe zone instead). The notification
 * icon keeps Android's 2 dp margin around its 20 dp live area.
 */
const FILL = { icon: 0.8, splash: 0.92, notification: 20 / 24 };

const work = mkdtempSync(join(tmpdir(), 'water-sort-brand-'));

/** Screenshots `html` at `width` x `height` pixels into `out`, keeping transparency. */
function render(html, width, height, out) {
  const page = join(work, 'page.html');
  writeFileSync(page, html);
  mkdirSync(dirname(out), { recursive: true });
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      `--user-data-dir=${join(work, 'profile')}`,
      `--window-size=${width},${height}`,
      `--screenshot=${out}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore' },
  );
  console.log(`${out.replace(`${ROOT}/`, '')}  ${width}x${height}`);
}

/** A page that shows one SVG at `size` pixels with a transparent background. */
function svgPage(svg) {
  return `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`;
}

/** One PNG chunk: length, type, data and CRC. */
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
}

/** The PNG filter predictor (filter type 4). */
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) {
    return a;
  }
  return pb <= pc ? b : c;
}

/** The size, colour type and joined image data of an 8-bit, non-interlaced PNG. */
function readPng(file) {
  const png = readFileSync(file);
  const image = { width: 0, height: 0, colorType: 0, data: [] };
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const body = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      if (body[8] !== 8 || body[12] !== 0) {
        throw new Error(`${file}: only 8-bit, non-interlaced PNGs are supported`);
      }
      Object.assign(image, {
        width: body.readUInt32BE(0),
        height: body.readUInt32BE(4),
        colorType: body[9],
      });
    } else if (type === 'IDAT') {
      image.data.push(body);
    }
    offset += length + 12;
  }
  return { ...image, data: Buffer.concat(image.data) };
}

/** Undoes the per-row PNG filters of 3-byte RGB pixels. */
function unfilterRgb(raw, width, height) {
  const stride = width * 3;
  const rgb = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 3 ? rgb[y * stride + x - 3] : 0;
      const up = y > 0 ? rgb[(y - 1) * stride + x] : 0;
      const upLeft = x >= 3 && y > 0 ? rgb[(y - 1) * stride + x - 3] : 0;
      const predictor = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter];
      rgb[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + predictor) & 0xff;
    }
  }
  return rgb;
}

/** Unfiltered RGBA rows (filter byte 0) with every pixel opaque. */
function opaqueRgbaRows(rgb, width, height) {
  const rgba = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const to = y * (width * 4 + 1) + 1 + x * 4;
      const from = (y * width + x) * 3;
      rgb.copy(rgba, to, from, from + 3);
      rgba[to + 3] = 255;
    }
  }
  return rgba;
}

/**
 * Rewrites an 8-bit RGB PNG as RGBA with every pixel opaque. Google Play asks for a 32-bit PNG app
 * icon, while Chrome saves an opaque screenshot as 24-bit RGB.
 */
function toRgba(file) {
  const { width, height, colorType, data } = readPng(file);
  if (colorType === 6) {
    return;
  }
  if (colorType !== 2) {
    throw new Error(`${file}: expected an RGB PNG, found colour type ${colorType}`);
  }
  const rows = opaqueRgbaRows(unfilterRgb(inflateSync(data), width, height), width, height);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

/** The Rubik weights the feature graphic uses, as base64 TTFs (the font the app's kit uses). */
function rubikFonts() {
  const weight = (name) =>
    readFileSync(
      join(ROOT, `node_modules/@expo-google-fonts/rubik/${name}/Rubik_${name}.ttf`),
    ).toString('base64');
  return { black: weight('900Black'), semiBold: weight('600SemiBold') };
}

/** The Home title art, with Lilita One embedded so headless Chrome draws the game's font. */
function homeLogo(out) {
  const font = readFileSync(join(ROOT, 'web/assets/fonts/lilita-one.ttf')).toString('base64');
  const width = HOME_LOGO.width * HOME_LOGO.scale;
  const height = HOME_LOGO.height * HOME_LOGO.scale;
  const page = `<!doctype html><html><head><style>@font-face{font-family:'Lilita One';src:url(data:font/ttf;base64,${font}) format('truetype')}html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${homeLogoSvg({ fontFamily: 'Lilita One', pixelWidth: width })}</body></html>`;
  render(page, width, height, out);
}

function icon(options, size, out) {
  render(svgPage(iconSvg({ ...options, size })), size, size, out);
}

/** The reminder's status bar icon: the mark in white on transparent, 96 px (24 dp at xxxhdpi). */
function notificationIcon(out) {
  icon({ fill: FILL.notification, transparent: true, monochrome: true }, 96, out);
}

function renderAll() {
  const images = join(ROOT, 'assets/images');
  icon({ fill: FILL.icon }, 1024, join(images, 'icon.png'));
  icon({ fitSafeZone: true, transparent: true }, 1024, join(images, 'android-icon-foreground.png'));
  icon({ fill: 0, backgroundOnly: true }, 1024, join(images, 'android-icon-background.png'));
  icon(
    { fitSafeZone: true, transparent: true, monochrome: true },
    1024,
    join(images, 'android-icon-monochrome.png'),
  );
  icon({ fill: FILL.splash, transparent: true }, 1024, join(images, 'splash-icon.png'));
  icon({ fill: FILL.icon }, 48, join(images, 'favicon.png'));
  notificationIcon(join(images, 'notification-icon.png'));

  const web = join(ROOT, 'web/assets/img');
  icon({ fill: FILL.icon }, 48, join(web, 'favicon.png'));
  icon({ fill: FILL.icon }, 96, join(web, 'icon-96.png'));
  icon({ fill: FILL.icon }, 192, join(web, 'icon-192.png'));

  const store = join(ROOT, 'store/play');
  icon({ fill: FILL.icon }, 512, join(store, 'app-icon-512.png'));
  toRgba(join(store, 'app-icon-512.png'));
  render(
    featureGraphicHtml({ fonts: rubikFonts() }),
    1024,
    500,
    join(store, 'feature-graphic-1024x500.png'),
  );
  homeLogo(join(images, 'home-logo.png'));
}

function renderPreviews(outDir) {
  icon({ fill: FILL.icon }, 1024, join(outDir, 'icon.png'));
  icon({ fill: FILL.icon }, 96, join(outDir, 'icon-96.png'));
  icon(
    { fitSafeZone: true, transparent: true, safeZone: true },
    1024,
    join(outDir, 'adaptive.png'),
  );
  icon({ fitSafeZone: true, transparent: true, monochrome: true }, 1024, join(outDir, 'mono.png'));
  render(featureGraphicHtml({ fonts: rubikFonts() }), 1024, 500, join(outDir, 'feature.png'));
  homeLogo(join(outDir, 'home-logo.png'));
}

try {
  const outIndex = process.argv.indexOf('--out');
  if (process.argv.includes('--home-logo')) {
    homeLogo(join(ROOT, 'assets/images/home-logo.png'));
  } else if (process.argv.includes('--notification-icon')) {
    notificationIcon(join(ROOT, 'assets/images/notification-icon.png'));
  } else if (process.argv.includes('--preview')) {
    renderPreviews(resolve(process.argv[outIndex + 1] ?? join(work, 'preview')));
  } else {
    renderAll();
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
