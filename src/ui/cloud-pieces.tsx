// Las piezas de la cuenta y de las copias: cómo va todo, con su escudo; qué se sube, en fichas; y cuánto trae una copia.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';

/** El escudo con su dibujo: gris si falta algo o algo falló. */
export function IconShield({ icon, gray, height }: { icon: IconName; gray?: boolean; height: number }) {
  return (
    <Shield height={height} gray={gray}>
      <Icon name={icon} size={height * 0.5} color={gray ? '#9A9DA2' : '#FFFFFF'} mono />
    </Shield>
  );
}

/** Cómo va la copia, arriba de su pantalla. */
export function StatusCard({
  icon,
  gray,
  title,
  warn,
  text,
  children,
}: {
  icon: IconName;
  gray?: boolean;
  title: string;
  /** El título, en amarillo. */
  warn?: boolean;
  text?: string;
  children?: ReactNode;
}) {
  const c = useTheme();
  return (
    <Card style={{ marginTop: 18, paddingTop: 20, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <IconShield icon={icon} gray={gray} height={68} />
        <View accessible accessibilityLiveRegion="polite" style={{ flex: 1, gap: 4 }}>
          <Txt accessibilityRole="header" variant="heading" style={{ color: warn ? c.warning : c.text }}>
            {title}
          </Txt>
          {text ? (
            <Txt variant="small" muted>
              {text}
            </Txt>
          ) : null}
        </View>
      </View>
      {children}
    </Card>
  );
}

type Part = keyof Dict['account']['parts'];
const ICONS: Record<Part, IconName> = {
  workouts: 'gym',
  routines: 'week',
  goals: 'goal',
  outings: 'running',
  body: 'bodyWeight',
  discomfort: 'discomfort',
  notes: 'note',
  routes: 'map',
  watch: 'watch',
  machines: 'cube',
  photos: 'photo',
};
export const OPEN_PARTS: Part[] = ['workouts', 'routines', 'goals', 'outings'];
export const CLOSED_PARTS: Part[] = ['body', 'discomfort', 'notes', 'routes', 'watch', 'machines'];

/** Un grupo de lo que se guarda, en fichas. */
export function Parts({ title, text, parts, first }: { title: string; text?: string; parts: Part[]; first?: boolean }) {
  const c = useTheme();
  const k = useT().account.parts;
  return (
    <View style={{ paddingVertical: space.lg, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}>
      <Txt accessibilityRole="header" variant="subheading">
        {title}
      </Txt>
      {text ? (
        <Txt variant="small" muted style={{ marginTop: 2 }}>
          {text}
        </Txt>
      ) : null}
      <View style={{ marginTop: 11, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {parts.map((part) => (
          <View
            key={part}
            style={{
              minHeight: 32,
              paddingLeft: space.sm,
              paddingRight: space.md,
              borderRadius: 10,
              backgroundColor: c.panel,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7,
            }}>
            <Icon name={ICONS[part]} size={20} />
            <Txt variant="small">{k[part]}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Lo que trae una copia: los entrenos y, si hay, las salidas. */
export const countsOf = (copy: { sessions: number; outings: number }, t: Dict): [number, string][] => {
  const k = t.account.found;
  const workouts: [number, string] = [copy.sessions, k.workouts(copy.sessions)];
  return copy.outings ? [workouts, [copy.outings, k.outings(copy.outings)]] : [workouts];
};

export function Counts({ of, size }: { of: [number, string][]; size: number }) {
  const c = useTheme();
  const { locale } = useT().common;
  return of.map(([n, name]) => (
    <Txt key={name} style={{ color: c.textSoft }}>
      <Txt variant="number" style={{ fontSize: size, lineHeight: Math.round(size * 1.2) }}>
        {n.toLocaleString(locale)}
      </Txt>{' '}
      {name}
    </Txt>
  ));
}

/** Un aviso suelto en la pantalla, con lo importante en negrilla. */
export function Alert({ icon = 'urgent', lead, children }: { icon?: IconName; lead?: string; children: string }) {
  const c = useTheme();
  const warn = icon === 'urgent';
  const ink = warn ? c.warning : c.text;
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Icon name={icon} size={22} color={warn ? ink : undefined} mono={warn} />
      <Txt accessibilityLiveRegion={warn ? 'polite' : 'none'} style={{ flex: 1, color: ink }}>
        {lead ? <Txt style={{ fontWeight: '600', color: ink }}>{lead} </Txt> : null}
        {children}
      </Txt>
    </View>
  );
}
