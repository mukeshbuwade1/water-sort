import { COLORS, iconSvg } from './logo.mjs';
import { sparkle, testTube, TUBE_COLORS as C } from './test-tube.mjs';

/**
 * The Google Play feature graphic (1024 x 500, no transparency), in the game's current look: the
 * app icon, the title in Rubik as Home sets it, a dark pill like Home's streak pill, and four test
 * tubes drawn like the board's (one lifted, as a picked-up tube is, and three sorted with gold
 * caps) on the violet background. Google may crop the edges or lay text over the bottom, so
 * everything sits well inside the frame. `fonts` holds base64 TTFs: `black` (900) and `semiBold`
 * (600).
 */
export function featureGraphicHtml({ fonts }) {
  const tubes = [
    testTube({
      id: 't1',
      x: 606,
      y: 112,
      width: 70,
      height: 290,
      layers: [C.blue, C.orange, C.teal, C.red],
    }),
    testTube({
      id: 't2',
      x: 710,
      y: 144,
      width: 70,
      height: 290,
      layers: [C.red, C.red, C.red, C.red],
      complete: true,
    }),
    testTube({
      id: 't3',
      x: 814,
      y: 144,
      width: 70,
      height: 290,
      layers: [C.yellow, C.yellow, C.yellow, C.yellow],
      complete: true,
    }),
    testTube({
      id: 't4',
      x: 918,
      y: 144,
      width: 70,
      height: 290,
      layers: [C.teal, C.teal, C.teal, C.teal],
      complete: true,
    }),
  ].join('');
  return `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: 'Rubik'; font-weight: 900; src: url(data:font/ttf;base64,${fonts.black}) format('truetype'); }
  @font-face { font-family: 'Rubik'; font-weight: 600; src: url(data:font/ttf;base64,${fonts.semiBold}) format('truetype'); }
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body {
    background:
      radial-gradient(circle at 78% 52%, ${COLORS.glow}d0 0, ${COLORS.glow}00 330px),
      linear-gradient(180deg, ${COLORS.backgroundTop}, ${COLORS.backgroundBottom});
    font-family: 'Rubik', sans-serif;
    position: relative;
  }
  .icon { position: absolute; left: 76px; top: 70px; width: 116px; height: 116px; border-radius: 30px; overflow: hidden;
    box-shadow: 0 10px 0 rgba(20, 6, 60, 0.45); }
  .icon svg { display: block; width: 116px; height: 116px; }
  .title { position: absolute; left: 72px; top: 204px; }
  .water { font-weight: 900; font-size: 84px; line-height: 1; color: ${COLORS.white}; letter-spacing: -1px;
    text-shadow: 0 6px 0 rgba(20, 6, 60, 0.5); }
  .liquid { margin-top: 6px; font-weight: 600; font-size: 42px; color: #B79CF2; }
  .pill { position: absolute; left: 72px; top: 372px; display: flex; align-items: center; gap: 12px;
    padding: 14px 26px 14px 20px; border-radius: 999px; background: #1B1E2B;
    font-weight: 600; font-size: 26px; color: ${COLORS.white}; }
  .dot { width: 18px; height: 18px; border-radius: 50%; }
  .art { position: absolute; left: 0; top: 0; }
</style>
</head>
<body>
  <div class="icon">${iconSvg({ size: 116, fill: 0.8 })}</div>
  <div class="title">
    <div class="water">Water Sort</div>
    <div class="liquid">Liquid Color</div>
  </div>
  <div class="pill">
    <span class="dot" style="background:${C.red}"></span>
    <span class="dot" style="background:${C.yellow}"></span>
    <span class="dot" style="background:${C.blue}"></span>
    <span class="dot" style="background:${C.teal}"></span>
    <span style="margin-left:6px">Pour, sort and relax</span>
  </div>
  <svg class="art" width="1024" height="500" viewBox="0 0 1024 500" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="764" cy="452" rx="240" ry="16" fill="#140637" fill-opacity="0.35"/>
    ${tubes}
    ${sparkle(548, 92, 18, 0.9)}
    ${sparkle(978, 108, 15, 0.85)}
    ${sparkle(866, 92, 11, 0.8)}
  </svg>
</body>
</html>`;
}
