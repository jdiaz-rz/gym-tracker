// Genera los íconos de la app desde una única definición vectorial.
// Uso: npm run icons
// Salida: assets/images/*.png (ícono, Android adaptable, splash, favicon) y assets/brand/icon.svg.
const fs = require('fs');
const path = require('path');
const { Resvg, initWasm } = require('@resvg/resvg-wasm');

const ROOT = path.join(__dirname, '..');
const IMAGES = path.join(ROOT, 'assets/images');
const BRAND = path.join(ROOT, 'assets/brand');

const COLOR = { background: '#0A0A0A', accent: '#761414', front: '#F2F2F2', back: '#5E5E5E' };

/** Glifo "Ascenso" sobre un lienzo de 120×120, centrado (ocupa y 23–97). */
function glyph({ mono }) {
  const back = mono ? '#FFFFFF' : COLOR.back;
  const front = mono ? '#FFFFFF' : COLOR.front;
  const tip = mono ? '#FFFFFF' : COLOR.accent;
  return [
    `<polyline points="28,97 60,69 92,97" fill="none" stroke="${back}" stroke-width="10" stroke-linejoin="miter"/>`,
    `<polyline points="28,75 60,47 92,75" fill="none" stroke="${front}" stroke-width="10" stroke-linejoin="miter"/>`,
    `<polygon points="60,23 80,41 60,35 40,41" fill="${tip}"/>`,
  ].join('');
}

/** `scale` es el tamaño del glifo respecto al lienzo; `null` deja solo el fondo. */
function svg({ size, background = null, rounded = false, scale = 1, mono = false }) {
  const bg = background ? `<rect width="120" height="120"${rounded ? ' rx="26"' : ''} fill="${background}"/>` : '';
  const body = scale === null ? '' : `<g transform="translate(60 60) scale(${scale}) translate(-60 -60)">${glyph({ mono })}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">${bg}${body}</svg>`;
}

const OUTPUTS = [
  // iOS y Android sin íconos adaptables: cuadrado lleno; el sistema recorta las esquinas.
  ['icon.png', { size: 1024, background: COLOR.background, scale: 0.9 }],
  // Android adaptable: el glifo debe quedar dentro del círculo seguro (66 % central).
  ['android-icon-foreground.png', { size: 512, scale: 0.72 }],
  ['android-icon-background.png', { size: 512, background: COLOR.background, scale: null }],
  ['android-icon-monochrome.png', { size: 432, scale: 0.72, mono: true }],
  // Splash: solo el glifo; el color de fondo lo define app.json.
  ['splash-icon.png', { size: 512, scale: 1 }],
  ['favicon.png', { size: 48, background: COLOR.background, rounded: true, scale: 0.95 }],
];

(async () => {
  await initWasm(fs.readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
  fs.mkdirSync(BRAND, { recursive: true });
  for (const [name, opts] of OUTPUTS) {
    const png = new Resvg(svg(opts), { fitTo: { mode: 'width', value: opts.size } }).render().asPng();
    fs.writeFileSync(path.join(IMAGES, name), png);
    console.log(`${name} (${opts.size}px)`);
  }
  fs.writeFileSync(
    path.join(BRAND, 'icon.svg'),
    svg({ size: 1024, background: COLOR.background, rounded: true, scale: 0.9 }) + '\n',
  );
  console.log('brand/icon.svg');
})();
