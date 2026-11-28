// 生成「正在生成工具」加载动画（浅色 + 深色）。
// 底座、地面网格、铆钉、状态灯和 LED 直接取自 analyzing-light.svg，
// 保证与现有动画完全一致；这里只生成底座上方的内容。
//
// 画面：左后方一张「工具说明」卡片逐行写出 → 中间的成型台上三层模块依次落下拼装 →
//       顶层画出扳手图标 → 右前方弹出绿色完成对勾 → 循环。
//
// 用法：node build-generating-tool.mjs            生成正式文件
//      node build-generating-tool.mjs 800 2400   额外生成指定毫秒的静帧，用于检查
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '../../assets/loading-animations');
const frames = process.argv.slice(2).map(Number).filter(Number.isFinite);
const NAME = 'generating-tool';

const source = readFileSync(join(outDir, 'analyzing-light.svg'), 'utf8');
const baseStart = source.indexOf('<g class="ground"');
const baseEnd = source.indexOf('<g class="fine">');
if (baseStart < 0 || baseEnd < 0) throw new Error('analyzing-light.svg 结构已变化，无法复用底座');
const base = source.slice(baseStart, baseEnd).replaceAll('lan-', 'lgt-');

// 等轴测投影：(u, v) 为底座顶面坐标（顶面范围约 ±30），h 为离顶面的高度。
const f = n => (Math.round(n * 100) / 100).toFixed(2);
const R = (u, v, h = 0) => [100 + 0.866 * (u - v), 97.75 + 0.5 * (u + v) - h];
const pt = (u, v, h) => R(u, v, h).map(f).join(' ');
const poly = pts => 'M' + pts.map(p => pt(...p)).join('L') + 'Z';
const seg = (a, b) => `M${pt(...a)}L${pt(...b)}`;
const disc = (cu, cv, r, h) => { const [x, y] = R(cu, cv, h); return { x, y, rx: r * 1.2247, ry: r * 0.7071 }; };
const ell = (cls, d, extra = '') =>
  `<ellipse class="${cls}" cx="${f(d.x)}" cy="${f(d.y)}" rx="${f(d.rx)}" ry="${f(d.ry)}"${extra}/>`;
function cylSide(cu, cv, r, h0, h1, cls = 'side') {
  const t = disc(cu, cv, r, h1), b = disc(cu, cv, r, h0);
  const l = f(t.x - t.rx), rr = f(t.x + t.rx), rx = f(t.rx), ry = f(t.ry);
  return `<path class="${cls}" d="M${l} ${f(t.y)}L${l} ${f(b.y)}A${rx} ${ry} 0 0 0 ${rr} ${f(b.y)}L${rr} ${f(t.y)}A${rx} ${ry} 0 0 1 ${l} ${f(t.y)}Z"/>`;
}
function box(u0, u1, v0, v1, h0, h1) {
  return `<path class="side2" d="${poly([[u1, v0, h1], [u1, v1, h1], [u1, v1, h0], [u1, v0, h0]])}"/>` +
    `<path class="side" d="${poly([[u0, v1, h1], [u1, v1, h1], [u1, v1, h0], [u0, v1, h0]])}"/>` +
    `<path class="top" d="${poly([[u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1]])}"/>`;
}
// 在 (u, v, h) 所在的水平面上用本地坐标绘制（与「正在分析」的对勾同一写法）。
const onPlane = (u, v, h, inner) => { const [x, y] = R(u, v, h); return `<g transform="matrix(0.866 0.5 -0.866 0.5 ${f(x)} ${f(y)})">${inner}</g>`; };

// ── 时间轴（一轮 4 秒，单位 %）────────────────────────────
const T = {
  cardIn: [0, 6], lines: [[6, 14], [10, 18], [14, 22], [18, 26]],
  layers: [[20, 28], [32, 40], [44, 52]],
  glyph: [54, 66], badge: [68, 74], out: [90, 96],
};

// ── 工具说明卡片（左后方）──────────────────────────────
const [cu0, cu1, cv0, cv1, ch] = [-28, -14, -14, 6, 1.2];
const cardLines = [
  ['ink', -25.2, -8.6, 0],
  ['txt', -21.6, -12.4, 4],
  ['txt', -18.6, -12.4, 1.5],
  ['txt', -15.9, -12.4, -3.5],
];
const card = `<g class="card">${box(cu0, cu1, cv0, cv1, 0, ch)}` +
  `<path class="chip" d="${poly([[-26.4, -12.4, ch], [-24, -12.4, ch], [-24, -10, ch], [-26.4, -10, ch]])}"/>` +
  cardLines.map(([cls, u, a, b], i) => `<path class="${cls} draw l${i}" pathLength="100" d="${seg([u, a, ch], [u, b, ch])}"/>`).join('') +
  `</g>`;

// ── 成型台 + 三层模块（中间）────────────────────────────
const C = [8, 3];
const plateH = 3, plateR = 15;
const plate = cylSide(...C, plateR, 0, plateH) +
  ell('top', disc(...C, plateR, plateH)) +
  ell('ring-track', disc(...C, plateR - 2.2, plateH)) +
  ell('arc', disc(...C, plateR - 2.2, plateH), ' pathLength="100"');

const layerSpec = [[9.5, plateH, 7.5], [8, 7.5, 11.5], [6.6, 11.5, 15]]; // [半边长, 底, 顶]
const layers = layerSpec.map(([s, h0, h1], i) => {
  const [u0, u1, v0, v1] = [C[0] - s, C[0] + s, C[1] - s, C[1] + s];
  const hm = (h0 + h1) / 2;
  return `<g class="layer y${i}">${box(u0, u1, v0, v1, h0, h1)}` +
    `<path class="seam" d="${seg([u0 + 1.4, v1, hm], [u1 - 1.4, v1, hm])}"/>` +
    `<path class="snap s${i}" d="${seg([u0 + 1.4, v1, hm], [u1 - 1.4, v1, hm])}"/></g>`;
}).join('');

// 顶层上的扳手图标：圆形扳手头（右上开口）+ 手柄。
const topH = layerSpec[2][2];
const glyph = `<g class="glyph-wrap">` + onPlane(...C, topH,
  `<path class="glyph draw" pathLength="100" d="M4.96 -2.85A2.6 2.6 0 1 1 2.85 -4.96L3.25 -3.25Z"/>` +
  `<path class="glyph-handle draw" pathLength="100" d="M0.55 -0.55L-4.2 4.2"/>`) + `</g>`;

// 漂浮的星光（与「正在分析」同款）。
const [sx, sy] = R(20, -8, 21);
const star = (x, y, r, cls) => `<path class="${cls}" d="M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z"/>`;
const spark = `<g class="spark">${star(sx, sy, 3, 'star')}${star(sx + 4.6, sy - 3, 1.3, 'star-sm')}</g>`;

// ── 完成徽标（右前方，绿色小圆台 + 对勾）────────────────────
const B = [25, 9], bh = 0.9, br = 3.2;
const badge = `<g class="badge">${cylSide(...B, br, 0, bh)}${ell('ok-top', disc(...B, br, bh))}` +
  onPlane(...B, bh, `<path class="check" d="M-1.4 0.1L-0.35 1.1L1.5 -1.05"/>`) + `</g>`;

const content = card + plate + layers + glyph + badge + spark;

// ── 样式 ─────────────────────────────────────────────
const ease = 'cubic-bezier(0.45, 0, 0.55, 1)';
const [o0, o1] = T.out;
const kf = [];
kf.push(`.lgt .card { animation: lgt-card 4s ${ease} infinite both; }
  @keyframes lgt-card { 0% { opacity: 0; transform: translateY(-6px); } ${T.cardIn[1]}%, ${o0}% { opacity: 1; transform: translateY(0); } ${o1}%, 100% { opacity: 0; transform: translateY(-3px); } }`);
T.lines.forEach(([a, b], i) => kf.push(`.lgt .l${i} { animation: lgt-l${i} 4s ${ease} infinite both; }
  @keyframes lgt-l${i} { 0%, ${a}% { stroke-dashoffset: 100; } ${b}%, 100% { stroke-dashoffset: 0; } }`));
T.layers.forEach(([a, b], i) => {
  kf.push(`.lgt .y${i} { animation: lgt-y${i} 4s ${ease} infinite both; }
  @keyframes lgt-y${i} { 0%, ${a}% { opacity: 0; transform: translateY(-12px); } ${b}%, ${o0}% { opacity: 1; transform: translateY(0); } ${o1}%, 100% { opacity: 0; transform: translateY(0); } }`);
  kf.push(`.lgt .obj .fine .s${i} { animation: lgt-s${i} 4s ease-out infinite both; }
  @keyframes lgt-s${i} { 0%, ${b - 1}% { opacity: 0; } ${b + 1}% { opacity: 1; } ${b + 10}%, 100% { opacity: 0; } }`);
});
kf.push(`.lgt .glyph-wrap .draw { animation: lgt-glyph 4s ${ease} infinite both; }
  @keyframes lgt-glyph { 0%, ${T.glyph[0]}% { stroke-dashoffset: 100; } ${T.glyph[1]}%, 100% { stroke-dashoffset: 0; } }`);
kf.push(`.lgt .badge { animation: lgt-badge 4s ${ease} infinite both; }
  @keyframes lgt-badge { 0%, ${T.badge[0]}% { opacity: 0; transform: translateY(-4px); } ${T.badge[1]}%, ${o0}% { opacity: 1; transform: translateY(0); } ${o1}%, 100% { opacity: 0; transform: translateY(-3px); } }`);
kf.push(`.lgt .glyph-wrap { animation: lgt-fade 4s ${ease} infinite both; }
  @keyframes lgt-fade { 0%, ${o0}% { opacity: 1; } ${o1}%, 100% { opacity: 0; } }`);

const style = `
  .lgt {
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
  }
  .lgt[data-theme='dark'] {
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
  }
  .lgt .ground path { fill: none; stroke: var(--ground); stroke-width: .5; }
  .lgt .obj > path, .lgt .obj > ellipse { stroke: var(--stroke); stroke-width: .8; }
  /* content on the console top uses a finer hairline */
  .lgt .obj .fine :where(path, ellipse) { stroke: var(--stroke); stroke-width: .45; }
  .lgt .top { fill: var(--top); }
  .lgt .side { fill: var(--side); }
  .lgt .side2 { fill: var(--side2); }
  .lgt .hole { fill: var(--hole); }
  .lgt .obj .rivet { fill: var(--rivet); stroke: none; }
  .lgt .obj .slat { fill: none; stroke: var(--stroke); stroke-width: .5; opacity: .7; }
  .lgt .obj .status { fill: var(--ok); stroke: none; animation: lgt-blink 2s ease-in-out infinite; }
  @keyframes lgt-blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
  .lgt .led { fill: var(--led-off); animation: lgt-led 2s ease-in-out infinite; animation-delay: var(--l); }
  @keyframes lgt-led { 0%, 100% { fill: var(--led-off); } 20%, 45% { fill: var(--accent); } 65% { fill: var(--led-off); } }

  /* build plate */
  .lgt .obj .fine .ring-track { fill: none; opacity: .4; stroke-dasharray: 1.4 2.6; }
  .lgt .obj .fine .arc { fill: none; stroke: var(--accent); stroke-width: .8; stroke-dasharray: 24 76;
    animation: lgt-spin 2s linear infinite; }
  @keyframes lgt-spin { to { stroke-dashoffset: -100; } }

  /* spec card */
  .lgt .obj .fine .chip { fill: var(--accent); stroke: none; opacity: .85; }
  .lgt .obj .fine .ink, .lgt .obj .fine .txt { fill: none; stroke-width: .6; }
  .lgt .obj .fine .ink { stroke: var(--ink); }
  .lgt .obj .fine .txt { stroke: var(--line); }
  .lgt .obj .fine .draw { stroke-dasharray: 100; }

  /* layers */
  .lgt .obj .fine .seam { fill: none; opacity: .5; }
  .lgt .obj .fine .snap { fill: none; stroke: var(--accent); stroke-width: .7; }

  /* wrench glyph */
  .lgt .obj .fine .glyph { fill: none; stroke: var(--accent); stroke-width: .75; }
  .lgt .obj .fine .glyph-handle { fill: none; stroke: var(--accent); stroke-width: 1.3; }

  /* sparkle */
  .lgt .spark { animation: lgt-float 2s ease-in-out infinite; }
  @keyframes lgt-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.2px); } }
  .lgt .obj .fine .star { fill: var(--top); transform-box: fill-box; transform-origin: center;
    animation: lgt-pulse 2s ${ease} infinite; }
  @keyframes lgt-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(.82); } }
  .lgt .obj .fine .star-sm { fill: var(--accent); stroke: none; animation: lgt-blink 2s ease-in-out infinite; animation-delay: -1s; }

  /* done badge */
  .lgt .ok-top { fill: var(--ok); }
  .lgt .badge .side { fill: var(--ok); filter: brightness(.88); }
  .lgt .obj .fine .badge :where(path, ellipse) { stroke: var(--ok); }
  .lgt .obj .fine .check { fill: none; stroke: #FFFFFF; stroke-width: .7; }

  ${kf.join('\n  ')}

  .lgt * { transition: fill .3s ease, stroke .3s ease; }
  @media (prefers-reduced-motion: reduce) {
    .lgt * { animation: none !important; }
  }
`;

function build(theme, extraStyle = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="lgt" data-theme="${theme}" width="500" height="500" viewBox="0 0 200 200" role="img" aria-label="正在生成工具" stroke-linejoin="round" stroke-linecap="round">` +
    `<defs><pattern id="lgt-hatch" width="1.6" height="4" patternUnits="userSpaceOnUse"><path d="M0.4 0V4" stroke-width="0.5" style="stroke: var(--hatch);"/></pattern>` +
    `<radialGradient id="lgt-fadeGrad" cx="50%" cy="56%" r="50%"><stop offset="0.5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="lgt-fade"><rect width="200" height="200" fill="url(#lgt-fadeGrad)"/></mask></defs>` +
    `<style>${style}${extraStyle}</style>${base}<g class="fine">${content}</g></g></svg>\n`;
}

for (const theme of ['light', 'dark']) {
  writeFileSync(join(outDir, `${NAME}-${theme}.svg`), build(theme));
}
if (frames.length) {
  const previewDir = join(here, 'preview');
  mkdirSync(previewDir, { recursive: true });
  for (const ms of frames) for (const theme of ['light', 'dark']) {
    const pause = `.lgt, .lgt * { animation-play-state: paused !important; animation-delay: -${ms}ms !important; }`;
    writeFileSync(join(previewDir, `${NAME}-${theme}-${ms}.svg`), build(theme, pause));
  }
}
console.log(`${NAME}-light.svg / ${NAME}-dark.svg 已生成` + (frames.length ? `，静帧 ${frames.join(', ')} ms` : ''));
