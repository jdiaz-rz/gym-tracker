import { en } from '../en';
import { es } from '../es';
import { currentLang, deviceLang, parseLangChoice, resolveLang, setLang, texts } from '../index';

/** Las claves de un diccionario, con su ruta (las funciones cuentan como hojas). */
function keys(o: object, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('idiomas', () => {
  it('inglés tiene exactamente las mismas claves que español', () => {
    expect(keys(en).sort()).toEqual(keys(es).sort());
  });

  it('lo guardado elige el idioma; lo demás sigue al celular', () => {
    expect(parseLangChoice('en')).toBe('en');
    expect(parseLangChoice(null)).toBe('auto');
    expect(parseLangChoice('fr')).toBe('auto');
    expect(resolveLang('es')).toBe('es');
    expect(['es', 'en']).toContain(resolveLang('auto'));
    expect(['es', 'en']).toContain(deviceLang());
  });

  it('cambiar el idioma cambia los textos', () => {
    setLang('en');
    expect(currentLang()).toBe('en');
    expect(texts().tabs.today).toBe('Today');
    setLang('es');
    expect(texts().tabs.today).toBe('Hoy');
    expect(texts().common.ago(1)).toBe('ayer');
  });
});
