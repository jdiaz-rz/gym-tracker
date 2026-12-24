// De dónde sale el fondo de mapa. Todo lo que depende del proveedor está aquí:
// - para cambiarlo, se reemplaza `MAP` (sirve cualquiera con estilos de MapLibre: MapTiler, Stadia, un servidor propio);
// - para quitar el mapa de toda la app, se deja en `null`: desaparecen el botón y el fondo, y queda el dibujo.
export type MapProvider = {
  name: string;
  /** Dónde están sus servidores, como lo lee la persona. */
  where: { es: string; en: string };
  styleUrl: string;
  /** El crédito que piden los datos: va escrito en la app y en la imagen. */
  credit: string;
  creditUrl: string;
};

export const MAP: MapProvider | null = {
  name: 'OpenFreeMap',
  where: { es: 'Alemania y Finlandia', en: 'Germany and Finland' },
  styleUrl: 'https://tiles.openfreemap.org/styles/dark',
  credit: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap',
  creditUrl: 'https://www.openstreetmap.org/copyright',
};
