// La salida que se graba, en la pantalla bloqueada y en la isla del iPhone.
import { type LiveActivity } from 'expo-widgets';

import { legAmount } from '@/domain/intervals';
import { capitalize } from '@/domain/logging';
import { type Going, outingNotice } from '@/domain/outing-notices';
import { type OutingSport, type OutingSportId } from '@/domain/sports';
import { texts } from '@/i18n';
import type { Dict } from '@/i18n/es';

import { type Art, WidgetArt } from '../../../modules/widget-art';
import { iconArt, markArt } from './art';
import { CARDS } from './cards';
import type { OutingProps } from './outing-layout';

/** Con un cambio más seguido no se ve mejor, y el celular gasta más. */
const EVERY_MS = 5000;

type Pictures = Pick<OutingProps, 'icon' | 'mark'>;

export function outingArts(sport: OutingSportId): { arts: Art[]; names: Pictures } {
  const [dark, light, red, island] = (['dark', 'light', 'red', 'island'] as const).map((g) => iconArt(sport, 42, g));
  const mark = { dark: markArt(14, '#a3a3a3'), light: markArt(14, '#585858') };
  return {
    arts: [dark, light, red, island, mark.dark, mark.light],
    names: {
      icon: { dark: dark.name, light: light.name, red: red.name, island: island.name },
      mark: { dark: mark.dark.name, light: mark.light.name },
    },
  };
}

export function outingProps(
  sport: OutingSport,
  going: Going,
  { at, pausedAt, folder }: { at: number; pausedAt: number | null; folder: string },
  pictures: Pictures,
  t: Dict,
): OutingProps {
  const k = t.widget.outing.live;
  const { label, movingMs, part, widget: w } = outingNotice(sport, going, t);
  const { leg } = going;
  const left = leg ? { n: legAmount(leg.left, t), unit: leg.name } : { n: w.left[0], unit: capitalize(w.left[1]) };
  return {
    label,
    pausedFor: t.record.going.pausedFor,
    pausedAt,
    km: w.amount,
    unit: w.unit,
    start: at - movingMs,
    clock: w.clock,
    time: capitalize(k.time),
    figures: [{ n: w.pace || '--', unit: sport.speed === 'velocidad' ? 'km/h' : k.pace }, ...(left.n ? [left] : [])],
    part: part ?? null,
    app: 'Fortka',
    folder,
    ...pictures,
  };
}

const painted = new Map<OutingSportId, Pictures>();
let queue: Promise<unknown> = Promise.resolve();
let last = { at: 0, key: '' };

/** Pone los números de ahora. La tarjeta solo puede empezar con la app abierta; después se cambia también por fuera. */
export function showOutingCard(
  sport: OutingSport & { id: OutingSportId },
  going: Going,
  pausedAt: number | null,
): void {
  const cards = CARDS;
  if (!cards || !WidgetArt) return;
  const at = Date.now();
  // Pausar, seguir o cambiar de tramo se ve de una vez.
  const key = `${pausedAt} ${going.leg?.name}`;
  if (key === last.key && at - last.at < EVERY_MS) return;
  last = { at, key };
  queue = queue
    .then(async () => {
      let pictures = painted.get(sport.id);
      if (!pictures) {
        const { arts, names } = outingArts(sport.id);
        await WidgetArt!.paint(cards.folder, JSON.stringify(arts));
        painted.set(sport.id, (pictures = names));
      }
      const props = outingProps(sport, going, { at, pausedAt, folder: cards.folder }, pictures, texts());
      const [shown]: LiveActivity<OutingProps>[] = cards.outing.getInstances();
      if (shown) await shown.update(props);
      else cards.outing.start(props, 'gym://grabar');
    })
    .catch(() => undefined);
}

export function hideOutingCard(): void {
  const cards = CARDS;
  if (!cards) return;
  last = { at: 0, key: '' };
  queue = queue
    .then(() => Promise.all(cards.outing.getInstances().map((card) => card.end('immediate'))))
    .catch(() => undefined);
}
