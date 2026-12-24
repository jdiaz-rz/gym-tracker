// Convierte un dibujo de la pantalla en una imagen PNG (base64 sin prefijo), en la web.
// La de react-native-svg pierde la letra de la app: un dibujo suelto no ve las letras de la página, hay que meterla.
import type Svg from 'react-native-svg';

import { FONT_FAMILY } from '@/theme';

let font: Promise<string> | null = null;

function fontAddress(): string | null {
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSFontFaceRule && rule.cssText.includes(FONT_FAMILY))
          return /url\("?([^")]+)"?\)/.exec(rule.cssText)?.[1] ?? null;
      }
    } catch {
      // Una hoja de otra página no se puede leer.
    }
  }
  return null;
}

async function loadFont(): Promise<string> {
  const address = fontAddress();
  if (!address) return '';
  const blob = await (await fetch(address)).blob();
  const data = await new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  return `@font-face{font-family:${FONT_FAMILY};font-weight:100 900;font-stretch:62% 125%;src:url(${data})}`;
}

export async function svgToPng(svg: Svg, width: number, height: number): Promise<string> {
  const source = (svg as unknown as { elementRef: { current: SVGSVGElement | null } }).elementRef.current;
  if (!source) throw new Error('sin dibujo');
  const copy = source.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  copy.removeAttribute('style');
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = await (font ??= loadFont());
  copy.prepend(style);
  const image = new window.Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/png').split(',')[1];
}
