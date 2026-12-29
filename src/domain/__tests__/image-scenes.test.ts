import { TEXTURES, TONES, sceneShapes } from '../image-scenes';

const scenes = TEXTURES.flatMap((texture) => TONES.map((tone) => ({ texture, tone })));
const focus = { x: 180, y: 200, r: 150 };

it.each(scenes)('$texture en $tone: suave, solo grises y sin números rotos', (scene) => {
  const shapes = sceneShapes(scene, 360, 640, focus);
  expect(shapes.length).toBeGreaterThan(5);
  for (const s of shapes) {
    expect(s.d).toMatch(/^M[-\d. LAZ]+$/);
    const color = s.fill ?? s.stroke ?? '';
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(8);
  }
});

it('siempre sale igual: lo que se ve es lo que se guarda', () => {
  for (const scene of scenes) expect(sceneShapes(scene, 360, 360, focus)).toEqual(sceneShapes(scene, 360, 360, focus));
});
