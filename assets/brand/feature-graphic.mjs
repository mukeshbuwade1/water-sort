import { COLORS, logoMark, MARK_BOX } from './logo.mjs';

/**
 * The Google Play feature graphic (1024 x 500, no transparency): the logo mark on the left and the
 * game's title in Lilita One on the right, on the game's violet background. Google may crop the
 * edges or lay text over the bottom, so everything sits well inside the frame.
 */
export function featureGraphicHtml({ fontBase64 }) {
  const markSize = 420;
  const scale = markSize / Math.max(MARK_BOX.width, MARK_BOX.height);
  return `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: 'Lilita One'; src: url(data:font/ttf;base64,${fontBase64}) format('truetype'); }
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body {
    background:
      radial-gradient(circle at 30% 50%, ${COLORS.glow}cc 0, ${COLORS.glow}00 340px),
      linear-gradient(180deg, ${COLORS.backgroundTop}, ${COLORS.backgroundBottom});
    font-family: 'Lilita One', sans-serif;
    position: relative;
  }
  .mark { position: absolute; left: 70px; top: 40px; width: ${markSize}px; height: ${markSize}px; }
  .title {
    position: absolute; left: 500px; top: 120px; width: 470px; text-align: center;
  }
  .water {
    font-size: 104px; line-height: 0.95; color: ${COLORS.gold};
    -webkit-text-stroke: 10px #2A0E5E; paint-order: stroke fill;
    text-shadow: 0 8px 0 #2A0E5E;
    letter-spacing: 2px;
  }
  .liquid {
    margin-top: 14px; font-size: 52px; color: ${COLORS.white};
    -webkit-text-stroke: 7px #2A0E5E; paint-order: stroke fill;
    text-shadow: 0 5px 0 #2A0E5E; letter-spacing: 3px;
  }
  .dots { margin-top: 26px; display: flex; gap: 14px; justify-content: center; }
  .dots span { width: 26px; height: 26px; border-radius: 50%; border: 4px solid #2A0E5E; }
</style>
</head>
<body>
  <svg class="mark" viewBox="0 0 ${markSize} ${markSize}" xmlns="http://www.w3.org/2000/svg">
    <g transform="scale(${scale}) translate(${-MARK_BOX.x} ${-MARK_BOX.y})">${logoMark()}</g>
  </svg>
  <div class="title">
    <div class="water">WATER<br/>SORT</div>
    <div class="liquid">LIQUID COLOR</div>
    <div class="dots">
      <span style="background:${COLORS.red}"></span>
      <span style="background:${COLORS.yellow}"></span>
      <span style="background:${COLORS.blue}"></span>
      <span style="background:${COLORS.teal}"></span>
      <span style="background:${COLORS.lightBlue}"></span>
    </div>
  </div>
</body>
</html>`;
}
