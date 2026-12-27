import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import { spokenTime, splitSpeech, targetSpeech } from '../spoken';
import { outingSport } from '../sports';

const min = (m: number, s = 0) => (m * 60 + s) * 1000;

describe('lo que se dice en voz alta', () => {
  it('el tiempo con sus unidades, sin decir los ceros', () => {
    expect(spokenTime(3725, es)).toBe('1 hora, 2 minutos y 5 segundos');
    expect(spokenTime(61, es)).toBe('1 minuto y 1 segundo');
    expect(spokenTime(7200, es)).toBe('2 horas');
    expect(spokenTime(0, es)).toBe('0 segundos');
    expect(spokenTime(3725, en)).toBe('1 hour, 2 minutes and 5 seconds');
  });
  it('en cada kilómetro, el ritmo de ese kilómetro', () => {
    const running = outingSport('running')!;
    expect(splitSpeech(running, [min(5, 30)], es)).toBe('1 kilómetro. Tiempo: 5 minutos y 30 segundos.');
    expect(splitSpeech(running, [min(5, 30), min(10, 42)], es)).toBe(
      '2 kilómetros. Tiempo: 10 minutos y 42 segundos. Este kilómetro: 5 minutos y 12 segundos.',
    );
  });
  it('en bici, cada 5 km y con la velocidad', () => {
    expect(splitSpeech(outingSport('ciclismo')!, [min(12), min(24, 15)], es)).toBe(
      '10 kilómetros. Tiempo: 24 minutos y 15 segundos. Velocidad: 24,5 kilómetros por hora.',
    );
  });
  it('al llegar a lo de hoy', () => {
    expect(targetSpeech({ distanceM: 5500, durationSec: null }, es)).toBe('Completaste lo de hoy: 5,5 kilómetros.');
    expect(targetSpeech({ distanceM: null, durationSec: 2400 }, es)).toBe('Completaste lo de hoy: 40 minutos.');
  });
});
