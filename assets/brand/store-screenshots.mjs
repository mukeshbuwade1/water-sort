import { COLORS } from './logo.mjs';
import { sparkle } from './test-tube.mjs';

/**
 * The Google Play phone screenshots: each raw capture in store/play/raw (1080 x 1920, taken from a
 * dev build with ads off, on an emulator set to `wm size 1080x1920` and `wm density 480`, with the
 * status bar in demo mode) framed in a phone under a caption, on the game's violet background.
 * Play wants 9:16 here, so the output is 1080 x 1920 too, filled edge to edge.
 *
 * Captions must stay true to the game (Play's metadata policy): no rankings, prices or calls to
 * action. `accent` is the part of the title drawn in gold.
 */
export const STORE_SCREENSHOTS = [
  {
    raw: '01-board.png',
    title: 'Sort every',
    accent: 'color',
    subtitle: 'Pour until each tube holds one color',
  },
  {
    raw: '02-pour.png',
    title: 'Tap, pour,',
    accent: 'match',
    subtitle: 'Pour only onto the same color',
  },
  {
    raw: '03-level-complete.png',
    title: 'Earn',
    accent: 'stars',
    subtitle: 'Collect coins with every level you clear',
  },
  {
    raw: '04-timed-level.png',
    title: 'Race the',
    accent: 'clock',
    subtitle: 'Hard and Pro levels are timed',
  },
  {
    raw: '05-home.png',
    title: 'Keep your',
    accent: 'streak',
    subtitle: 'Win streaks and level chests to open',
  },
  {
    raw: '06-daily-reward.png',
    title: 'Daily',
    accent: 'rewards',
    subtitle: 'Come back every day for more coins',
  },
  {
    raw: '07-me.png',
    title: 'Track your',
    accent: 'progress',
    subtitle: 'Levels, stars and 3-star wins',
  },
];

export const SCREENSHOT_SIZE = { width: 1080, height: 1920 };

/** The phone's screen and bezel, in output pixels. */
const SCREEN = { width: 840, height: 1493, radius: 54 };
const BEZEL = 14;

/**
 * One framed screenshot as an HTML page. `screenBase64` is the raw PNG; `fonts` holds base64 TTFs:
 * `black` (900) and `semiBold` (600).
 */
export function storeScreenshotHtml({ title, accent, subtitle, screenBase64, fonts }) {
  const phoneWidth = SCREEN.width + BEZEL * 2;
  const phoneHeight = SCREEN.height + BEZEL * 2;
  const phoneTop = SCREENSHOT_SIZE.height - phoneHeight - 52;
  return `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: 'Rubik'; font-weight: 900; src: url(data:font/ttf;base64,${fonts.black}) format('truetype'); }
  @font-face { font-family: 'Rubik'; font-weight: 600; src: url(data:font/ttf;base64,${fonts.semiBold}) format('truetype'); }
  html, body { margin: 0; width: ${SCREENSHOT_SIZE.width}px; height: ${SCREENSHOT_SIZE.height}px; overflow: hidden; }
  body {
    position: relative;
    font-family: 'Rubik', sans-serif;
    background:
      radial-gradient(circle at 50% 62%, ${COLORS.glow}b0 0, ${COLORS.glow}00 620px),
      linear-gradient(180deg, ${COLORS.backgroundTop}, ${COLORS.backgroundBottom});
  }
  .caption { position: absolute; left: 60px; right: 60px; top: 92px; text-align: center; }
  .title { font-weight: 900; font-size: 86px; line-height: 1.02; color: ${COLORS.white}; letter-spacing: -1px;
    text-shadow: 0 7px 0 rgba(20, 6, 60, 0.5); }
  .title span { color: ${COLORS.gold}; }
  .subtitle { margin-top: 22px; font-weight: 600; font-size: 40px; color: #D4C6FA; }
  .phone { position: absolute; left: ${(SCREENSHOT_SIZE.width - phoneWidth) / 2}px; top: ${phoneTop}px;
    width: ${SCREEN.width}px; height: ${SCREEN.height}px; padding: ${BEZEL}px; border-radius: ${SCREEN.radius + BEZEL}px;
    background: #0E0F16; box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.16), 0 36px 80px rgba(16, 4, 48, 0.6); }
  .phone img { display: block; width: ${SCREEN.width}px; height: ${SCREEN.height}px; border-radius: ${SCREEN.radius}px; }
  .art { position: absolute; left: 0; top: 0; }
</style>
</head>
<body>
  <svg class="art" width="${SCREENSHOT_SIZE.width}" height="${SCREENSHOT_SIZE.height}" xmlns="http://www.w3.org/2000/svg">
    ${sparkle(70, 470, 26, 0.85)}
    ${sparkle(1012, 560, 20, 0.75)}
    ${sparkle(46, 1500, 16, 0.6)}
  </svg>
  <div class="caption">
    <div class="title">${title} <span>${accent}</span></div>
    <div class="subtitle">${subtitle}</div>
  </div>
  <div class="phone"><img src="data:image/png;base64,${screenBase64}"/></div>
</body>
</html>`;
}
