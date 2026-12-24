// Convierte un dibujo de la pantalla en una imagen PNG (base64 sin prefijo), en el celular.
import type Svg from 'react-native-svg';

export function svgToPng(svg: Svg, width: number, height: number): Promise<string> {
  return new Promise((done, fail) => {
    const timer = setTimeout(() => fail(new Error('sin respuesta')), 15_000);
    svg.toDataURL(
      (base64) => {
        clearTimeout(timer);
        // Android la parte en renglones si es larga.
        done(base64.replace(/\s/g, ''));
      },
      { width, height },
    );
  });
}
