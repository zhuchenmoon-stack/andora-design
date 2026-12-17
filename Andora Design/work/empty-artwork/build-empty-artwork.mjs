// 空状态插画共用 96px 画板。两套主题使用相同的轮廓和图层顺序。
import { writeFile } from 'node:fs/promises';

const output = new URL('../../assets/empty-artwork/', import.meta.url);
const palettes = {
  light: {
    outline: '#C1C4C9', edge: '#D1D4D8', gleam: '#FFFFFF', motif: '#C5C9CF',
    face: ['#FFFFFF', '#FBFBFC', '#E9EBEE'], back: ['#F4F5F7', '#D8DCE1'],
    detail: ['#E0E3E7', '#CDD1D7'], metal: ['#C1C6CD', '#9299A3'],
    inside: ['#AEB4BD', '#D3D7DD'], ink: '#8E959F', shadow: '#7C8592'
  },
  dark: {
    outline: '#666A70', edge: '#565A60', gleam: '#91959B', motif: '#60646A',
    face: ['#414449', '#34373B', '#26292D'], back: ['#393C41', '#24262A'],
    detail: ['#696D74', '#52565D'], metal: ['#C6C9CD', '#8F969F'],
    inside: ['#15171A', '#36393E'], ink: '#BEC3CA', shadow: '#000000'
  }
};

function definitions(p) {
  const gradients = ['face', 'back', 'detail', 'metal', 'inside'].map(name => {
    const shades = p[name];
    const stops = shades.map((color, i) =>
      `<stop offset="${i / (shades.length - 1)}" stop-color="${color}"/>`).join('');
    return `<linearGradient id="${name}" x1="0.35" y1="0" x2="0.58" y2="1">${stops}</linearGradient>`;
  });
  gradients.push(`<radialGradient id="ground"><stop stop-color="${p.shadow}" stop-opacity=".21"/><stop offset="1" stop-color="${p.shadow}" stop-opacity="0"/></radialGradient>`);
  return `<defs>${gradients.join('')}</defs>`;
}

const path = (d, fill, stroke = 'none', weight = 1.15) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;
const line = (d, color, weight) => path(d, 'none', color, weight);
const rect = (x, y, w, h, r, fill, stroke = 'none', weight = 1.15) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;
const dot = (cx, cy, r, fill, stroke = 'none', weight = 1.15) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;
const group = (name, items) => `<g id="${name}">${items.join('')}</g>`;
const face = 'url(#face)';
const back = 'url(#back)';
const detail = 'url(#detail)';
const metal = 'url(#metal)';
const inside = 'url(#inside)';

function castShadow(cx, cy, rx) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="4" fill="url(#ground)"/>`;
}

function glint(x, y, size, color) {
  return `<g transform="translate(${x} ${y}) scale(${size / 8})">` +
    path('M0 -4C.65 -1.15 1.15 -.65 4 0C1.15 .65 .65 1.15 0 4C-.65 1.15 -1.15 .65 -4 0C-1.15 -.65 -.65 -1.15 0 -4Z', color) + '</g>';
}

const drawings = {
  search: p => [
    castShadow(49, 78, 32),
    glint(76, 22, 8, p.motif),
    group('纸张', [
      `<g transform="rotate(9 45 46)">${rect(27, 20, 41, 54, 6, back, p.edge)}</g>`,
      rect(21, 17, 42, 55, 6, face, p.outline),
      line('M23 64V23Q23 19 27 19H56', p.gleam, 1),
      rect(29, 26, 16, 3.5, 1.75, metal),
      rect(29, 36, 26, 3, 1.5, detail),
      rect(29, 43, 20, 3, 1.5, detail),
      rect(29, 50, 14, 3, 1.5, detail)
    ]),
    group('放大镜', [
      line('M68 67L77 76', p.ink, 5.5),
      line('M68 66L77 75', p.motif, 3),
      dot(59, 58, 15, face, p.outline),
      dot(59, 58, 12.5, 'none', p.edge, .8),
      line('M55 54L63 62M63 54L55 62', p.ink, 2.6)
    ])
  ],
  messages: p => [
    castShadow(47, 76, 30),
    glint(22, 21, 8, p.motif),
    path('M45 20H69C75 20 79 24 79 30V43C79 46 78 48 76 50L80 58L67 52H45C39 52 35 48 35 42V30C35 24 39 20 45 20Z', back, p.outline),
    group('消息', [
      path('M28 30H55C62 30 67 35 67 42V52C67 59 62 64 55 64H38L24 73L27 64C20 63 16 59 16 52V42C16 35 21 30 28 30Z', face, p.outline),
      line('M18 49V42C18 36.5 22.5 32 28 32H53', p.gleam, 1),
      ...[31, 41.5, 52].map(x => dot(x, 47, 3, metal))
    ])
  ],
  content: p => [
    castShadow(48, 77, 32),
    glint(48, 14, 8, p.motif),
    group('箱盖', [
      path('M29 33L32 21H64L67 33Z', face, p.outline),
      path('M29 33H67L72 46H24Z', inside, p.outline),
      path('M29 33L24 46L11 41L16 28Z', back, p.outline),
      path('M67 33L72 46L85 41L80 28Z', back, p.outline)
    ]),
    group('箱体', [
      path('M24 46H72V69Q72 74 67 74H29Q24 74 24 69Z', face, p.outline),
      rect(24.6, 50, 46.8, 6, 0, back),
      path('M24 46H72L77 54H19Z', face, p.outline),
      rect(40, 61, 16, 4, 2, inside, p.edge, .7),
      line('M27 68V58', p.gleam, 1)
    ])
  ],
  data: p => [
    castShadow(48, 76, 34),
    glint(75, 27, 8, p.motif),
    group('统计图', [
      rect(17, 20, 48, 53, 6, face, p.outline),
      line('M19 60V26Q19 22 23 22H56', p.gleam, 1),
      rect(24, 28, 20, 3.5, 1.75, detail),
      rect(24, 49, 6, 15, 1.8, detail),
      rect(33, 39, 6, 25, 1.8, metal),
      rect(42, 44, 6, 20, 1.8, detail)
    ]),
    group('环形图', [
      rect(50, 42, 30, 30, 6, face, p.outline),
      dot(65, 57, 8, 'none', p.edge, 4),
      line('M65 49A8 8 0 0 1 72.35 60.15', p.ink, 4)
    ])
  ],
  network: p => [
    castShadow(48, 76, 34),
    glint(20, 27, 7, p.motif),
    group('云端', [
      path('M29 63C19 63 13 56 13 48C13 39 20 32 29 32H31C34 25 40 21 48 21C58 21 66 28 67 37C76 37 82 43 82 50C82 57 76 63 68 63Z', face, p.outline),
      line('M32 35C35 27 41 23 48 23C55 23 61 27 64 34', p.gleam, 1.15),
      rect(27, 43, 23, 3.5, 1.75, detail),
      rect(27, 50, 14, 3.5, 1.75, detail)
    ]),
    group('异常', [
      dot(65, 61, 13, face, p.outline),
      line('M65 54.5V61.5', p.ink, 2.9),
      dot(65, 67, 1.7, p.ink)
    ])
  ],
  permission: p => [
    castShadow(48, 77, 30),
    glint(76, 27, 7, p.motif),
    group('锁梁', [
      path('M30 42V34A18 18 0 0 1 66 34V42H59V34A11 11 0 0 0 37 34V42Z', back, p.outline),
      line('M32 37V34A16 16 0 0 1 60 23.4', p.gleam, 1)
    ]),
    group('锁身', [
      rect(22, 38, 52, 36, 7, face, p.outline),
      line('M24 62V45Q24 40 29 40H65', p.gleam, 1),
      path('M45.8 56.6A5 5 0 1 1 50.2 56.6L51 62Q51.2 64 49.3 64H46.7Q44.8 64 45 62Z', metal, p.ink, .7)
    ])
  ]
};

for (const [name, draw] of Object.entries(drawings)) {
  for (const [theme, palette] of Object.entries(palettes)) {
    const suffix = theme === 'dark' ? '-dark' : name === 'search' ? '-light' : '';
    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke-linecap="round" stroke-linejoin="round">',
      definitions(palette), ...draw(palette), '</svg>', ''
    ].join('\n');
    await writeFile(new URL(name + suffix + '.svg', output), svg);
  }
}
