// 生成新增空状态插画的浅色 / 深色 SVG。
// 沿用现有三张空状态的设计语言：1.5px 圆角描边主体、品牌蓝 64% / 32% 点缀、
// 8% 叠加色占位条，以及 0.9px 虚线三角、圆和短线装饰。
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../../assets/empty-artwork/', import.meta.url));
const palettes = {
  light: { surface: 'white', stroke: '#D6D7D8', ink: '#0B0B0B' },
  dark: { surface: '#17181A', stroke: '#404143', ink: 'white' }
};
const brand = '#389FFA';

const shape = (p, d) => `<path d="${d}" fill="${p.surface}" stroke="${p.stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const placeholder = (p, d) => `<path d="${d}" fill="${p.ink}" fill-opacity="0.08"/>`;
const accent = (d, opacity = 0.64) => `<path d="${d}" fill="${brand}" fill-opacity="${opacity}"/>`;
const deco = (p, d) => `<path d="${d}" stroke="${p.ink}" stroke-opacity="0.12" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 2.4"/>`;
const rect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const pill = (x, y, w, h = 5.2) => rect(x, y, w, h, h / 2);
const circle = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;

const artworks = {
  // 暂无数据：看板卡片 + 叠放的环形图卡片。
  data: p => [
    shape(p, rect(12.75, 14.45, 68, 74, 8)),
    placeholder(p, pill(22.75, 24.45, 30)),
    accent(circle(60.75, 27.05, 2.8), 0.32),
    `<path d="M20.75 80.45H60.75" stroke="${p.ink}" stroke-opacity="0.12" stroke-width="1.2" stroke-linecap="round"/>`,
    placeholder(p, rect(22.75, 56.45, 8, 22, 2)),
    accent(rect(34.75, 44.45, 8, 34, 2), 0.32),
    placeholder(p, rect(46.75, 64.45, 8, 14, 2)),
    shape(p, rect(62.75, 46.45, 40, 40, 6)),
    `<path d="${circle(82.75, 66.45, 10)}" stroke="${p.ink}" stroke-opacity="0.08" stroke-width="5"/>`,
    `<path d="M82.75 56.45A10 10 0 0 1 91.41 71.45" stroke="${brand}" stroke-opacity="0.64" stroke-width="5"/>`,
    deco(p, 'M2.45 4.45L11.71 6.49L5.38 13.19L2.45 4.45Z'),
    deco(p, circle(105.75, 9.45, 5.5)),
    deco(p, 'M4.75 50.45V70.45M110.75 24.45V40.45'),
    deco(p, 'M6.75 99.45L10.75 96.45M10.75 103.45L13.75 99.45')
  ],
  // 网络异常：云朵 + 感叹号徽标。
  network: p => [
    shape(p, 'M30.75 76.45H86.75C95.59 76.45 102.75 69.29 102.75 60.45C102.75 52.05 96.28 45.16 88.05 44.5C85.66 32.55 75.11 23.45 62.35 23.45C52.18 23.45 43.36 29.23 39.05 37.7C37.86 37.54 36.64 37.45 35.39 37.45C23.97 37.45 14.75 46.67 14.75 58.09C14.75 68.24 21.96 76.45 30.75 76.45Z'),
    placeholder(p, pill(34.75, 50.45, 30)),
    placeholder(p, pill(34.75, 60.45, 20)),
    shape(p, circle(82.75, 76.45, 16)),
    `<path d="M82.75 67.45V77.45" stroke="${brand}" stroke-opacity="0.64" stroke-width="4.6" stroke-linecap="round"/>`,
    accent(circle(82.75, 84.45, 2.6)),
    deco(p, circle(9.75, 9.45, 5.5)),
    deco(p, 'M100.45 4.45L109.71 6.49L103.38 13.19L100.45 4.45Z'),
    deco(p, 'M58.75 2.45V10.45M4.75 66.45V86.45M110.75 40.45V56.45'),
    deco(p, 'M98.75 101.45L102.75 98.45M102.75 105.45L105.75 101.45')
  ],
  // 暂无权限：挂锁 + 品牌色锁孔。
  permission: p => [
    shape(p, 'M34.75 46.45V36.45A25 25 0 0 1 84.75 36.45V46.45H76.75V36.45A17 17 0 0 0 42.75 36.45V46.45Z'),
    shape(p, rect(21.75, 44.45, 76, 50, 8)),
    accent(`${circle(59.75, 63.45, 6.6)}M57.25 66.45H62.25V77.95A2.5 2.5 0 0 1 59.75 80.45A2.5 2.5 0 0 1 57.25 77.95Z`),
    placeholder(p, pill(31.75, 84.45, 16)),
    placeholder(p, pill(71.75, 84.45, 16)),
    deco(p, 'M4.45 4.45L13.71 6.49L7.38 13.19L4.45 4.45Z'),
    deco(p, circle(106.75, 64.45, 5.5)),
    deco(p, 'M8.75 56.45V80.45M104.75 14.45V36.45M59.75 0.45V6.45'),
    deco(p, 'M96.75 100.45L100.75 97.45M100.75 104.45L103.75 100.45')
  ]
};

for (const [name, build] of Object.entries(artworks)) {
  for (const [theme, palette] of Object.entries(palettes)) {
    const svg = `<svg width="114" height="106" viewBox="0 0 114 106" fill="none" xmlns="http://www.w3.org/2000/svg">\n${build(palette).join('\n')}\n</svg>\n`;
    await writeFile(`${out}${name}${theme === 'dark' ? '-dark' : ''}.svg`, svg);
  }
}
console.log('empty artwork written:', Object.keys(artworks).join(', '));
