// Dos fotos del cuerpo en la misma posición, lado a lado; cada una se cambia con sus flechas.
import { useState } from 'react';
import { View } from 'react-native';

import { type BodyPhoto as Photo, POSES, type Pose } from '@/domain/body-log';
import { shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { BodyPhoto } from '@/ui/body-photo';
import { Card, IconButton, Segments, Txt } from '@/ui/primitives';

export function PhotoCompare({ photos }: { /** De la más antigua a la más nueva. */ photos: Photo[] }) {
  const t = useT();
  const k = t.bodyLog;
  const [pose, setPose] = useState<Pose>(POSES.find((p) => photos.filter((x) => x.pose === p).length > 1) ?? 'frente');
  /** Null: la primera y la última. */
  const [picked, setPicked] = useState<[number, number] | null>(null);
  const list = photos.filter((p) => p.pose === pose);
  const last = list.length - 1;
  const [a, b] = picked && picked[1] <= last ? picked : [0, last];
  const side = (title: string, at: number, min: number, max: number, go: (i: number) => void) => (
    <View style={{ flex: 1, gap: space.xs }}>
      <BodyPhoto photo={list[at]} />
      <Txt variant="small" muted style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt variant="small" style={{ textAlign: 'center', fontWeight: '600' }}>
        {shortDate(list[at].date, t)} {list[at].date.slice(0, 4)}
      </Txt>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm }}>
        <IconButton icon="back" label={`${title}: ${k.earlier}`} disabled={at <= min} onPress={() => go(at - 1)} />
        <IconButton icon="forward" label={`${title}: ${k.later}`} disabled={at >= max} onPress={() => go(at + 1)} />
      </View>
    </View>
  );
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Segments<Pose>
        options={POSES.map((value) => ({ value, label: k.poses[value] }))}
        value={pose}
        onChange={(p) => {
          setPose(p);
          setPicked(null);
        }}
      />
      {list.length < 2 ? (
        <Txt muted>{k.needTwo}</Txt>
      ) : (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {side(k.before, a, 0, b - 1, (i) => setPicked([i, b]))}
          {side(k.after, b, a + 1, last, (i) => setPicked([a, i]))}
        </View>
      )}
    </Card>
  );
}
