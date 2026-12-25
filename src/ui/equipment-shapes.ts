// Con qué se hace un ejercicio, en iconos del tablero: en la lista para elegir un dibujo en 3D.
import type { Equipment } from '@/domain/catalog';

const line = { strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const red = { ...line, stroke: '#b32424' } as const;

export const EQUIPMENT_SHAPES = {
  machineKind: [
    ['path', { ...line, d: 'M4 21V3.5h6V21M3 21h18' }],
    ['path', { ...line, d: 'M12 14h6M16.5 14l1.5-7.5M15 14v7' }],
    ['path', { ...red, strokeWidth: 2, d: 'M6.2 11h1.6M6.2 14h1.6M6.2 17h1.6' }],
  ],
  cableKind: [
    ['path', { ...line, d: 'M5 21V3.5h11M3 21h6' }],
    ['circle', { ...red, cx: 16.5, cy: 5.5, r: 2 }],
    ['path', { ...line, d: 'M18.5 6v7.5M15.5 18.5l3-5 3 5z' }],
  ],
  smithKind: [
    ['path', { ...line, d: 'M5.5 21V3M18.5 21V3M3 21h5M16 21h5M5.5 3h13' }],
    ['path', { ...red, strokeWidth: 2.2, d: 'M2 11h20' }],
  ],
  dumbbellKind: [
    ['path', { ...line, d: 'M9 12h6' }],
    ['path', { ...red, strokeWidth: 2.8, d: 'M7 7.5v9M17 7.5v9' }],
    ['path', { ...line, strokeWidth: 2, d: 'M4 9.5v5M20 9.5v5' }],
  ],
  barKind: [
    ['path', { ...line, d: 'M2 12h20' }],
    ['path', { ...red, strokeWidth: 2.8, d: 'M6.5 6v12M17.5 6v12' }],
  ],
  bodyKind: [
    ['circle', { cx: 12, cy: 5, r: 2.3, fill: '#b32424', stroke: 'none' }],
    ['path', { ...line, d: 'M12 9.5v5.5M6 11l6-1.5 6 1.5M8.5 21l3.5-6 3.5 6' }],
  ],
} as const;

export const equipmentIcon: Record<Equipment, keyof typeof EQUIPMENT_SHAPES> = {
  maquina: 'machineKind',
  polea: 'cableKind',
  smith: 'smithKind',
  mancuernas: 'dumbbellKind',
  barra: 'barKind',
  barra_ez: 'barKind',
  discos: 'barKind',
  peso_corporal: 'bodyKind',
};
