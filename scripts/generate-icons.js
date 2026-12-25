// Genera los íconos de la app desde el mismo dibujo que usa la app (`src/ui/logo-shapes.ts`).
// Uso: npm run icons
// Salida: assets/images/*.png (ícono, Android adaptable, avisos, splash, favicon) y assets/brand/icon.svg.
const fs = require('fs');
const path = require('path');
const { Resvg, initWasm } = require('@resvg/resvg-wasm');

const { LOGO, LOGO_SMALL, LOGO_MONO } = require('../src/ui/logo-shapes.ts');

const ROOT = path.join(__dirname, '..');
const IMAGES = path.join(ROOT, 'assets/images');
const BRAND = path.join(ROOT, 'assets/brand');
const BACKGROUND = '#0A0A0A';

const faces = (logo) =>
  logo
    .flat()
    .map(
      (f, i) =>
        `<linearGradient id="f${i}" x1="0" y1="${f.from}" x2="0" y2="${f.to}" gradientUnits="userSpaceOnUse">` +
        `<stop offset="0" stop-color="${f.colors[0]}"/><stop offset="1" stop-color="${f.colors[1]}"/></linearGradient>` +
        `<path d="${f.d}" fill="url(#f${i})"/>`,
    )
    .join('');
const mono = `<path d="${LOGO_MONO}" fill="#FFFFFF"/>`;

/** `scale` es el tamaño del logo respecto al lienzo; sin `logo` queda solo el fondo (o nada). */
function svg({ size, background = null, rounded = false, scale = 1, logo = '' }) {
  const bg = background ? `<rect width="100" height="100"${rounded ? ' rx="19"' : ''} fill="${background}"/>` : '';
  const body = logo && `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${logo}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${bg}${body}</svg>`;
}

const OUTPUTS = [
  // iOS y Android sin íconos adaptables: cuadrado lleno; el sistema recorta las esquinas.
  ['icon.png', { size: 1024, background: BACKGROUND, scale: 0.75, logo: faces(LOGO) }],
  // Android adaptable: el logo va dentro del círculo seguro (61 % central) y con aire alrededor.
  ['android-icon-foreground.png', { size: 512, scale: 0.51, logo: faces(LOGO) }],
  ['android-icon-background.png', { size: 512, background: BACKGROUND }],
  ['android-icon-monochrome.png', { size: 432, scale: 0.51, logo: mono }],
  // El aviso fijo de una salida con GPS. El del descanso va dibujado en modules/rest-alarm.
  ['notification-icon.png', { size: 192, scale: 0.94, logo: mono }],
  // Android siempre pone algo al abrir: va vacío, para que la animación empiece en negro (`src/ui/opening.tsx`).
  ['splash-icon.png', { size: 288 }],
  ['favicon.png', { size: 48, background: BACKGROUND, rounded: true, scale: 0.86, logo: faces(LOGO_SMALL) }],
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
    svg({ size: 1024, background: BACKGROUND, rounded: true, scale: 0.75, logo: faces(LOGO) }) + '\n',
  );
  console.log('brand/icon.svg');
})();
