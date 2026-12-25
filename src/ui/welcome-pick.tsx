// La rutina que se va eligiendo en la bienvenida. Se guarda solo al terminar.
import { type ReactNode, createContext, use, useState } from 'react';

import { BY_DAYS, type RoutinePick } from '@/db/welcome';

const PickContext = createContext<{ pick: RoutinePick; setPick: (pick: RoutinePick) => void } | null>(null);

export function WelcomePick({ children }: { children: ReactNode }) {
  const [pick, setPick] = useState<RoutinePick>({ example: BY_DAYS[4] });
  return <PickContext value={{ pick, setPick }}>{children}</PickContext>;
}

export const useWelcomePick = () => use(PickContext)!;
