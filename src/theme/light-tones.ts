// La pareja en el tema claro de cada color suelto del oscuro, como en los tableros claros del diseño de Julián.
// Los que tienen nombre (fondo, texto…) están en `index.ts`.
export const LIGHT_TONES = {
  // Letras y líneas grises.
  '#F2F2F2': '#0F0F0F',
  '#D8D8D8': '#333333',
  '#A3A3A3': '#585858',
  '#8F8F8F': '#686868',
  '#8A8A8A': '#6B6B6B',
  '#7D7D7D': '#747474',
  '#7A7A7A': '#767676',
  '#6B6B6B': '#828282',
  '#5C5C5C': '#8B8B8B',
  '#5A5A5A': '#8C8C8C',
  '#4A4A4A': '#969696',
  '#3D3D3D': '#C6C6C6',
  '#3A3A3A': '#B8B8B8',
  '#333333': '#C8C8C8',
  // Fondos.
  '#2C2C2C': '#D0D0D0',
  '#2A2A2A': '#D6D6D6',
  '#262626': '#E4E4E4',
  '#242424': '#E4E4E4',
  '#1F1F1F': '#E2E2E2',
  '#1C1C1C': '#E9E9E9',
  '#1A1A1A': '#EFEFEF',
  '#161616': '#FAFAFA',
  '#101010': '#FAFAFA',
  '#0F0F0F': '#F9F9F9',
  // Rojos y ámbar.
  '#E03131': '#C62828',
  '#B59A9A': '#8C5C5C',
  '#5A1A1A': '#DC9A9A',
  '#4A2424': '#DC9A9A',
  '#4A1212': '#DC9A9A',
  '#2B0D0D': '#E6CFCF',
  '#260A0A': '#E6CFCF',
  '#4A3A1A': '#E8CF9C',
  // Las caras del logo.
  '#FFFFFF': '#0F0F0F',
  '#DDDDDD': '#212121',
  '#BDBDBD': '#404040',
  '#A5A5A5': '#565656',
  '#A2A2A2': '#595959',
  '#8C8C8C': '#6A6A6A',
  '#7C7C7C': '#757575',
  '#6F6F6F': '#7F7F7F',
  '#565656': '#8E8E8E',
  '#474747': '#9C9C9C',
  '#3F3F3F': '#ADADAD',
} as const;

export type Tone = keyof typeof LIGHT_TONES;
