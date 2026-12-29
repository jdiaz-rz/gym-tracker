import { GYM_BACKS } from '../gym-image';
import { type SceneBack, sceneShapes } from '../image-scenes';

const scenes = GYM_BACKS.filter((b): b is SceneBack => b !== 'transparente');
const focus = { x: 180, y: 200, r: 150 };

it.each(scenes)('%s tiene su dibujo, suave y sin números rotos', (back) => {
  const shapes = sceneShapes(back, 360, 640, focus);
  expect(shapes.length).toBeGreaterThan(5);
  for (const s of shapes) {
    expect(s.d).toMatch(/^M[-\d. LAZ]+$/);
    expect(s.fill ?? s.stroke).toMatch(/^#/);
    // Lo que va en blanco o negro es apenas una sombra: encima van el cuerpo y las letras.
    if (/^#(FFFFFF|000000)$/.test(s.fill ?? s.stroke ?? '')) expect(s.opacity).toBeLessThanOrEqual(0.2);
  }
});

it('siempre sale igual: lo que se ve es lo que se guarda', () => {
  for (const back of scenes) expect(sceneShapes(back, 360, 360, focus)).toEqual(sceneShapes(back, 360, 360, focus));
});
