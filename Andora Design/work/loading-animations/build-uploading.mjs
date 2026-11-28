// 生成「正在上传」加载动画（浅色 + 深色）。
// 底座、地面网格、铆钉、状态灯和 LED 直接取自 analyzing-light.svg，
// 保证与现有 6 个动画完全一致；这里只生成底座上方的内容。
//
// 用法：node build-uploading.mjs            生成正式文件
//      node build-uploading.mjs 400 1600   额外生成指定毫秒的静帧，用于检查
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '../../assets/loading-animations');
const frames = process.argv.slice(2).map(Number).filter(Number.isFinite);

const source = readFileSync(join(outDir, 'analyzing-light.svg'), 'utf8');
const baseStart = source.indexOf('<g class="ground"');
const baseEnd = source.indexOf('<g class="fine">');
if (baseStart < 0 || baseEnd < 0) throw new Error('analyzing-light.svg 结构已变化，无法复用底座');
const base = source.slice(baseStart, baseEnd).replaceAll('lan-', 'lup-');

// 等轴测投影：(u, v) 为底座顶面坐标，h 为离顶面的高度。
const f = n => (Math.round(n * 100) / 100).toFixed(2);
// 内容整体放大 S 倍：以 (OU, OV) 为中心，移到台面 (TU, TV)，让图形铺满顶面。
// 线宽不随 S 变化，保持与其他动画一致的 0.45px 细线。
const S = 1.5, OU = 8, OV = 7, TU = -3, TV = -2;
const map = (u, v) => [TU + S * (u - OU), TV + S * (v - OV)];
const R = (u, v, h = 0) => [100 + 0.866 * (u - v), 97.75 + 0.5 * (u + v) - h];
const P = (u, v, h = 0) => R(...map(u, v), S * h);
const px = n => `${f(n * S)}px`;
const pt = (u, v, h) => P(u, v, h).map(f).join(' ');
const poly = pts => 'M' + pts.map(p => pt(...p)).join('L') + 'Z';
const seg = (a, b) => `M${pt(...a)}L${pt(...b)}`;
const disc = (cu, cv, r, h) => { const [x, y] = P(cu, cv, h); return { x, y, rx: r * S * 1.2247, ry: r * S * 0.7071 }; };
const ell = (cls, d, extra = '') =>
  `<ellipse class="${cls}" cx="${f(d.x)}" cy="${f(d.y)}" rx="${f(d.rx)}" ry="${f(d.ry)}"${extra}/>`;
function cylSide(cu, cv, r, h0, h1) {
  const t = disc(cu, cv, r, h1), b = disc(cu, cv, r, h0);
  const l = f(t.x - t.rx), rr = f(t.x + t.rx), rx = f(t.rx), ry = f(t.ry);
  return `<path class="side" d="M${l} ${f(t.y)}L${l} ${f(b.y)}A${rx} ${ry} 0 0 0 ${rr} ${f(b.y)}L${rr} ${f(t.y)}A${rx} ${ry} 0 0 1 ${l} ${f(t.y)}Z"/>`;
}
function box(u0, u1, v0, v1, h0, h1) {
  return `<path class="side2" d="${poly([[u1, v0, h1], [u1, v1, h1], [u1, v1, h0], [u1, v0, h0]])}"/>` +
    `<path class="side" d="${poly([[u0, v1, h1], [u1, v1, h1], [u1, v1, h0], [u0, v1, h0]])}"/>` +
    `<path class="top" d="${poly([[u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1]])}"/>`;
}

// 进度条：右前方的细长槽，从左下往右上填充。
const barFrom = [20, 9, 1.2], barTo = [20, -9, 1.2];
const bar = `<g class="bar">${box(18.8, 21.2, -10, 10, 0, 1.2)}` +
  `<path class="track" d="${seg(barFrom, barTo)}"/>` +
  `<path class="fill" pathLength="100" d="${seg(barFrom, barTo)}"/></g>`;

// 上传台：圆柱底座 + 中心孔 + 旋转弧（与其他动画同款）。
const C = [5, 14], padTop = 3;
const pad = cylSide(...C, 10, 0, padTop) +
  ell('top', disc(...C, 10, padTop)) +
  ell('hole', disc(...C, 4.2, padTop)) +
  ell('ring-track', disc(...C, 7.2, padTop)) +
  ell('arc', disc(...C, 7.2, padTop), ' pathLength="100"');

const shadow = ell('fshadow', disc(...C, 5.4, padTop));

// 上升的数据块 + 孔口波纹。
const centre = disc(...C, 0, padTop);
const bit = (dx, d) => {
  const x = centre.x + dx * S, y = centre.y - 1.2 * S, w = 1.4 * S, t = 0.8 * S;
  return `<path class="bit" style="--d: ${d}s;" d="M${f(x)} ${f(y - t)}L${f(x + w)} ${f(y)}L${f(x)} ${f(y + t)}L${f(x - w)} ${f(y)}Z"/>`;
};
const stream = `<g class="stream">${ell('ripple', disc(...C, 4.2, padTop))}${bit(-3.6, -0.8)}${bit(0, 0)}${bit(3.6, -0.4)}</g>`;

// 文件：折角纸片，悬浮在上传台上方。
const [u0, u1, v0, v1, h0, h1, k] = [0.8, 9.2, 8.4, 19.6, 4, 4.7, 2.4];
const textLine = (cls, v, uEnd) => `<path class="${cls}" d="${seg([u0 + 1, v, h1], [uEnd, v, h1])}"/>`;
const file = `<g class="file">` +
  `<path class="side" d="${poly([[u0, v1, h1], [u1, v1, h1], [u1, v1, h0], [u0, v1, h0]])}"/>` +
  `<path class="side2" d="${poly([[u1, v0 + k, h1], [u1, v1, h1], [u1, v1, h0], [u1, v0 + k, h0]])}"/>` +
  `<path class="top" d="${poly([[u0, v0, h1], [u1 - k, v0, h1], [u1, v0 + k, h1], [u1, v1, h1], [u0, v1, h1]])}"/>` +
  `<path class="fold" d="${poly([[u1 - k, v0, h1], [u1 - k, v0 + k, h1], [u1, v0 + k, h1]])}"/>` +
  `<path class="chip" d="${poly([[u0 + 1, v0 + 1.1, h1], [u0 + 3.2, v0 + 1.1, h1], [u0 + 3.2, v0 + 2.9, h1], [u0 + 1, v0 + 2.9, h1]])}"/>` +
  textLine('ink', v0 + 4.4, u1 - 2.6) + textLine('txt', v0 + 6.2, u1 - 1) +
  textLine('txt', v0 + 8.0, u1 - 1) + textLine('txt', v0 + 9.8, u0 + 5) +
  `</g>`;

// 完成徽标：绿色小圆台 + 对勾（与「正在分析」的完成态同款）。
const bh0 = 5, bh1 = 5.9;
const badge = `<g class="badge">${cylSide(...C, 2.9, bh0, bh1)}${ell('ok-top', disc(...C, 2.9, bh1))}` +
  (([cu, cv]) => `<g transform="matrix(0.866 0.5 -0.866 0.5 100 ${f(97.75 - S * bh1)})"><path class="check" d="M${f(cu - 1.3 * S)} ${f(cv + 0.1 * S)}L${f(cu - 0.3 * S)} ${f(cv + 1.05 * S)}L${f(cu + 1.4 * S)} ${f(cv - 0.95 * S)}"/></g>`)(map(...C)) + `</g>`;

const content = bar + pad + shadow + stream + file + badge;

const style = `
  .lup {
    --top: #FFFFFF;
    --side: #F5F5F5;       /* #0B0B0B @ 4% over white */
    --side2: #EBEBEB;
    --hole: #EFEFEF;
    --stroke: #B2B2B2;
    --ground: rgba(11, 11, 11, 0.08);
    --hatch: rgba(11, 11, 11, 0.1);
    --rivet: #8A8A8A;
    --led-off: #E0E0E0;
    --accent: #EE994A;
    --ok: #5BB977;
    --ink: #8A8A8A;
    --line: #CFCFCF;
    --shadow: rgba(11, 11, 11, 0.06);
  }
  .lup[data-theme='dark'] {
    --top: #161616;
    --side: #1F1F1F;       /* #FFFFFF @ 4% over top */
    --side2: #1A1A1A;
    --hole: #121212;
    --stroke: #4D4D4D;
    --ground: rgba(255, 255, 255, 0.07);
    --hatch: rgba(255, 255, 255, 0.08);
    --rivet: #8A8A8A;
    --led-off: #2E2E2E;
    --ink: #8A8A8A;
    --line: #3A3A3A;
    --shadow: rgba(0, 0, 0, 0.35);
  }
  .lup .ground path { fill: none; stroke: var(--ground); stroke-width: .5; }
  .lup .obj > path, .lup .obj > ellipse { stroke: var(--stroke); stroke-width: .8; }
  /* content on the console top uses a finer hairline */
  .lup .obj .fine :where(path, ellipse) { stroke: var(--stroke); stroke-width: .45; }
  .lup .top { fill: var(--top); }
  .lup .side { fill: var(--side); }
  .lup .side2 { fill: var(--side2); }
  .lup .hole { fill: var(--hole); }
  .lup .obj .rivet { fill: var(--rivet); stroke: none; }
  .lup .obj .slat { fill: none; stroke: var(--stroke); stroke-width: .5; opacity: .7; }
  .lup .obj .status { fill: var(--ok); stroke: none; animation: lup-blink 2s ease-in-out infinite; }
  @keyframes lup-blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
  .lup .led { fill: var(--led-off); animation: lup-led 2s ease-in-out infinite; animation-delay: var(--l); }
  @keyframes lup-led { 0%, 100% { fill: var(--led-off); } 20%, 45% { fill: var(--accent); } 65% { fill: var(--led-off); } }

  /* upload pad */
  .lup .obj .fine .ring-track { fill: none; opacity: .4; stroke-dasharray: 1.4 2.6; }
  .lup .obj .fine .arc { fill: none; stroke: var(--accent); stroke-width: .8; stroke-dasharray: 24 76;
    animation: lup-spin 2s linear infinite; }
  @keyframes lup-spin { to { stroke-dashoffset: -100; } }
  .lup .obj .fine .fshadow { fill: var(--shadow); stroke: none; transform-box: fill-box; transform-origin: center;
    animation: lup-shadow 4s cubic-bezier(0.45, 0, 0.55, 1) infinite both; }
  @keyframes lup-shadow {
    0% { opacity: 0; transform: scale(1); }
    7%, 14% { opacity: 1; transform: scale(1); }
    56% { opacity: .35; transform: scale(.5); }
    64%, 100% { opacity: 0; transform: scale(.5); }
  }

  /* data stream */
  .lup .stream { animation: lup-stream 4s cubic-bezier(0.45, 0, 0.55, 1) infinite both; }
  @keyframes lup-stream { 0%, 14% { opacity: 0; } 20%, 52% { opacity: 1; } 60%, 100% { opacity: 0; } }
  .lup .obj .fine .bit { fill: var(--accent); stroke: none; opacity: 0;
    animation: lup-bit 1.2s cubic-bezier(0.45, 0, 0.55, 1) infinite; animation-delay: var(--d); }
  @keyframes lup-bit { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 75% { opacity: .8; } 100% { transform: translateY(-${px(12)}); opacity: 0; } }
  .lup .obj .fine .ripple { fill: none; stroke: var(--accent); stroke-width: .6; opacity: 0;
    transform-box: fill-box; transform-origin: center; animation: lup-ripple 1.2s ease-out infinite; }
  @keyframes lup-ripple { 0% { opacity: .8; transform: scale(.6); } 100% { opacity: 0; transform: scale(2.1); } }

  /* paper */
  .lup .fold { fill: var(--side); }
  .lup .obj .fine .chip { fill: var(--accent); stroke: none; opacity: .85; }
  .lup .obj .fine .ink, .lup .obj .fine .txt { fill: none; stroke-width: .6; }
  .lup .obj .fine .ink { stroke: var(--ink); }
  .lup .obj .fine .txt { stroke: var(--line); }
  .lup .file { animation: lup-file 4s cubic-bezier(0.45, 0, 0.55, 1) infinite both; }
  @keyframes lup-file {
    0% { opacity: 0; transform: translateY(-${px(6)}); }
    7%, 14% { opacity: 1; transform: translateY(0); }
    56% { opacity: 1; transform: translateY(-${px(16)}); }
    64%, 100% { opacity: 0; transform: translateY(-${px(21)}); }
  }

  /* progress bar */
  .lup .obj .fine .bar .track { fill: none; stroke: var(--line); stroke-width: .9; }
  .lup .obj .fine .bar .fill { fill: none; stroke: var(--accent); stroke-width: .9; stroke-dasharray: 100;
    animation: lup-progress 4s cubic-bezier(0.45, 0, 0.55, 1) infinite both; }
  @keyframes lup-progress {
    0%, 14% { stroke-dashoffset: 100; stroke: var(--accent); opacity: 1; }
    58% { stroke-dashoffset: 0; stroke: var(--accent); opacity: 1; }
    64%, 88% { stroke-dashoffset: 0; stroke: var(--ok); opacity: 1; }
    95%, 100% { stroke-dashoffset: 0; stroke: var(--ok); opacity: 0; }
  }

  /* done badge */
  .lup .ok-top { fill: var(--ok); }
  .lup .badge .side { fill: var(--ok); filter: brightness(.88); }
  .lup .obj .fine .badge :where(path, ellipse) { stroke: var(--ok); }
  .lup .obj .fine .check { fill: none; stroke: #FFFFFF; stroke-width: .7; }
  .lup .badge { animation: lup-badge 4s cubic-bezier(0.45, 0, 0.55, 1) infinite both; }
  @keyframes lup-badge {
    0%, 62% { opacity: 0; transform: translateY(-${px(4)}); }
    69%, 88% { opacity: 1; transform: translateY(0); }
    95%, 100% { opacity: 0; transform: translateY(-${px(3)}); }
  }

  .lup * { transition: fill .3s ease, stroke .3s ease; }
  @media (prefers-reduced-motion: reduce) {
    .lup * { animation: none !important; }
    .lup .stream, .lup .badge { opacity: 0; }
    .lup .obj .fine .bar .fill { stroke-dashoffset: 40; }
  }
`;

function build(theme, extraStyle = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="lup" data-theme="${theme}" width="500" height="500" viewBox="0 0 200 200" role="img" aria-label="正在上传文件" stroke-linejoin="round" stroke-linecap="round">` +
    `<defs><pattern id="lup-hatch" width="1.6" height="4" patternUnits="userSpaceOnUse"><path d="M0.4 0V4" stroke-width="0.5" style="stroke: var(--hatch);"/></pattern>` +
    `<radialGradient id="lup-fadeGrad" cx="50%" cy="56%" r="50%"><stop offset="0.5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="lup-fade"><rect width="200" height="200" fill="url(#lup-fadeGrad)"/></mask></defs>` +
    `<style>${style}${extraStyle}</style>${base}<g class="fine">${content}</g></g></svg>\n`;
}

for (const theme of ['light', 'dark']) {
  writeFileSync(join(outDir, `uploading-${theme}.svg`), build(theme));
}
if (frames.length) {
  const previewDir = join(here, 'preview');
  mkdirSync(previewDir, { recursive: true });
  for (const ms of frames) for (const theme of ['light', 'dark']) {
    const pause = `.lup, .lup * { animation-play-state: paused !important; animation-delay: -${ms}ms !important; }`;
    writeFileSync(join(previewDir, `uploading-${theme}-${ms}.svg`), build(theme, pause));
  }
}
console.log('uploading-light.svg / uploading-dark.svg 已生成' + (frames.length ? `，静帧 ${frames.join(', ')} ms` : ''));
