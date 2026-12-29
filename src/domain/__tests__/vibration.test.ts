import { iphonePattern } from '@/domain/vibration';

describe('vibración en iPhone', () => {
  test('una corta es un solo golpe', () => {
    expect(iphonePattern([0, 200])).toEqual([0]);
  });

  test('una larga son varios golpes seguidos', () => {
    expect(iphonePattern([0, 1100])).toEqual([0, 500]);
  });

  test('los golpes rápidos se separan para que se distingan', () => {
    expect(iphonePattern([0, 160, 90, 160, 90, 160])).toEqual([0, 500, 500]);
  });

  test('respeta la espera del comienzo y las pausas largas', () => {
    expect(iphonePattern([300, 200, 800, 200])).toEqual([300, 1000]);
  });
});
