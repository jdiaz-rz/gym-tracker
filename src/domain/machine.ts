// Ajustes de la máquina: niveles con número (asiento, respaldo…) que se suben y bajan con flechas.
// Los de fábrica siempre se muestran y pueden quedar vacíos; la persona puede agregar los suyos.

import type { Dict } from '@/i18n/es';

/** Se guardan con estos nombres; al mostrarlos se traducen (settingLabel). */
export const PRESET_SETTINGS = ['Asiento', 'Respaldo', 'Rodillo / almohadilla', 'Altura de polea o soporte'] as const;
export type PresetSetting = (typeof PRESET_SETTINGS)[number];

export const MAX_LEVEL = 99;

export type MachineSetting = { name: string; level: number | null; custom: boolean };

const isPreset = (name: string) => (PRESET_SETTINGS as readonly string[]).includes(name);

/** Lista para mostrar: primero los de fábrica (con su nivel, si hay) y después los propios. */
export function parseSettings(json: string | null): MachineSetting[] {
  let saved: { name: string; level: number | null }[] = [];
  try {
    const raw: unknown = json ? JSON.parse(json) : [];
    if (Array.isArray(raw)) {
      saved = raw
        .filter((s): s is { name: string; level: unknown } => typeof s?.name === 'string' && s.name.trim() !== '')
        .map((s) => ({ name: s.name.trim(), level: validLevel(s.level) }));
    }
  } catch {
    saved = [];
  }
  const presets = PRESET_SETTINGS.map((name) => ({
    name,
    level: saved.find((s) => s.name === name)?.level ?? null,
    custom: false,
  }));
  const customs = saved.filter((s) => !isPreset(s.name)).map((s) => ({ ...s, custom: true }));
  return [...presets, ...customs];
}

/** Lo que se guarda: los de fábrica solo si tienen nivel; los propios siempre (aunque estén vacíos). */
export function serializeSettings(list: MachineSetting[]): string | null {
  const keep = list.filter((s) => s.custom || s.level !== null).map(({ name, level }) => ({ name, level }));
  return keep.length ? JSON.stringify(keep) : null;
}

/** Subir o bajar un nivel. Vacío + ▲ = 1; 1 + ▼ = vacío. */
export function stepLevel(level: number | null, delta: 1 | -1): number | null {
  if (level === null) return delta === 1 ? 1 : null;
  const next = level + delta;
  if (next < 1) return null;
  return Math.min(MAX_LEVEL, next);
}

/** Nombre para mostrar: los de fábrica en el idioma de la app; los propios tal cual. */
export function settingLabel(s: MachineSetting, t: Dict): string {
  return s.custom ? s.name : (t.labels.machinePresets[s.name as PresetSetting] ?? s.name);
}

/** "Asiento 4 · Respaldo 2" con los que tienen nivel. */
export function settingsSummary(list: MachineSetting[], t: Dict): string {
  return list
    .filter((s) => s.level !== null)
    .map((s) => `${settingLabel(s, t)} ${s.level}`)
    .join(' · ');
}

/** Nombre válido para un ajuste propio, o null si está vacío o ya existe. */
export function newSettingName(name: string, list: MachineSetting[]): string | null {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 30);
  if (!clean) return null;
  return list.some((s) => s.name.toLowerCase() === clean.toLowerCase()) ? null : clean;
}

function validLevel(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= MAX_LEVEL ? v : null;
}
