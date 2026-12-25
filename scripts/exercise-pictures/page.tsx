// Pantalla de paso para `make.mjs`: dibuja un ejercicio en 3D, lo recorta y lo entrega como imagen. No va en la app.
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { workedBy } from '@/db/catalog-seed';
import { MODELED_VARIANTS, machine3D } from '@/domain/machine-3d';
import type { Sex } from '@/domain/profile';
import { setFigure } from '@/ui/current-figure';
import MachineScene from '@/ui/machine-scene';
import type { Look } from '@/ui/scene-parts';

/** Píxeles de la imagen: 60 en la pantalla, para un celular que muestra tres por cada uno. */
const SIZE = 180;
const EDGE = 7;
const DRAWN = 460;

/** Los que empiezan de pie o quietos se parecen entre sí: se muestran en este punto del movimiento, de 0 a 1. */
const MIDWAY: [start: string, point: number][] = [
  ['curl-barra', 0.75],
  ['curl-mancuernas', 0.75],
  ['curl-martillo', 0.75],
  ['curl-polea', 0.75],
  ['curl-abdomen', 1],
  ['elevacion-piernas', 1],
  ['elevaciones-', 1],
  ['pajaros', 1],
  ['aperturas.', 0.85],
  ['patada-', 1],
  ['peso-muerto-rumano', 1],
  ['peso-muerto-piernas-rigidas', 1],
  ['press-militar', 0.9],
  ['pull-over.mancuerna', 1],
  ['hip-thrust', 1],
  ['sentadilla.', 1],
  ['sentadilla-bulgara', 1],
  ['zancadas', 1],
];

type Job = { id: string; sex: Sex; done: (image: string) => void };

/** Deja solo el dibujo, tan grande como quepa. */
function crop(canvas: HTMLCanvasElement): string {
  const { width, height } = canvas;
  const make = (w: number, h: number) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const pen = c.getContext('2d', { willReadFrequently: true })!;
    pen.imageSmoothingQuality = 'high';
    return { c, pen };
  };
  const full = make(width, height);
  full.pen.drawImage(canvas, 0, 0);
  const { data } = full.pen.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 20) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  const [w, h] = [right - left + 1, bottom - top + 1];
  if (w <= 0) throw new Error('salió vacío');
  const scale = (SIZE - 2 * EDGE) / Math.max(w, h);
  const small = make(SIZE, SIZE);
  small.pen.drawImage(full.c, left, top, w, h, (SIZE - w * scale) / 2, (SIZE - h * scale) / 2, w * scale, h * scale);
  return small.c.toDataURL('image/webp', 0.8);
}

function Shot({ job }: { job: Job }) {
  const machine = machine3D(job.id)!;
  const look = useRef<Look>({ yaw: machine.yaw ?? -0.65, pitch: 0.28, zoom: 1 });
  const redraw = useRef(() => {});
  const box = useRef<ComponentRef<typeof View>>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (!drawn) return;
    let frames = 0;
    const next = () => {
      redraw.current();
      // El de aquí corre justo después de que el 3D dibuja, cuando todavía se puede copiar.
      requestAnimationFrame(() => {
        if (++frames < 4) next();
        else job.done(crop((box.current as unknown as HTMLElement).querySelector('canvas')!));
      });
    };
    next();
  }, [drawn, job]);
  return (
    <View ref={box} style={{ width: DRAWN, height: DRAWN }}>
      <MachineScene
        machine={machine}
        worked={workedBy(job.id)}
        lookRef={look}
        redrawRef={redraw}
        playing={false}
        start={MIDWAY.find(([from]) => job.id.startsWith(from))?.[1]}
        selected={null}
        background={null}
        onDone={() => {}}
        onDrawn={() => setDrawn(true)}
        onFail={(e) => console.error(job.id, e)}
      />
    </View>
  );
}

export default function PicturesPage() {
  const [job, setJob] = useState<Job | null>(null);
  useEffect(() => {
    Object.assign(window, {
      pictureIds: MODELED_VARIANTS,
      takePicture: (id: string, sex: Sex) =>
        new Promise<string>((done) => {
          setFigure(sex);
          setJob({ id, sex, done });
        }),
    });
  }, []);
  return (
    <View style={{ position: 'absolute', zIndex: 9 }}>{job ? <Shot key={job.id + job.sex} job={job} /> : null}</View>
  );
}
