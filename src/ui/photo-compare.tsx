// Comparar dos fotos del cuerpo en la misma posición: la división que se arrastra y, debajo, las fechas para escoger.
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { type BodyPhoto as Photo, shortDay } from '@/domain/body-log';
import { daysBetween } from '@/domain/records';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPhoto } from '@/ui/body-photo';
import { PhotoSlider } from '@/ui/photo-slider';
import { Card, CARD_BLEED, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';

export function PhotoCompare({
  photos,
}: {
  /** De la misma posición, de la más antigua a la más nueva; dos o más. */ photos: Photo[];
}) {
  const c = useTheme();
  const t = useT();
  const k = t.bodyLog;
  const today = useToday();
  const [ids, setIds] = useState<{ first?: string; second?: string }>({});
  /** Se está escogiendo la primera y no la segunda. */
  const [choosing, setChoosing] = useState(false);
  const first = photos.find((p) => p.id === ids.first) ?? photos[0];
  const others = photos.filter((p) => p.id !== first.id);
  const second = others.find((p) => p.id === ids.second) ?? others[others.length - 1];
  const day = (p: Photo) => shortDay(p.date, today, t);
  return (
    <>
      <Card style={{ padding: space.md }}>
        <PhotoSlider first={first} second={second} dates={[day(first), day(second)]} />
        <Txt variant="small" style={{ marginTop: space.md, marginHorizontal: space.xs, color: c.textSoft }}>
          {k.slide(k.apart(Math.abs(daysBetween(first.date, second.date))))}
        </Txt>
      </Card>
      {photos.length > 2 ? (
        <>
          <SectionLabel
            actions={
              choosing ? (
                <SmallButton title={t.common.cancel} onPress={() => setChoosing(false)} />
              ) : (
                <SmallButton title={k.changeFirst} onPress={() => setChoosing(true)} />
              )
            }>
            {choosing ? k.startFrom : k.compareWith(day(first))}
          </SectionLabel>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            // Cada foto se lee completa: solo las que se alcanzan a ver.
            initialNumToRender={4}
            windowSize={3}
            data={choosing ? photos : [...others].reverse()}
            keyExtractor={(p) => p.id}
            style={{ marginHorizontal: -CARD_BLEED }}
            contentContainerStyle={{ gap: space.sm }}
            renderItem={({ item: p }) => {
              const on = p.id === (choosing ? first : second).id;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={k.photoOf(k.poses[p.pose], day(p))}
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    setIds(choosing ? { first: p.id } : { ...ids, second: p.id });
                    setChoosing(false);
                  }}
                  style={({ pressed }) => ({ width: 114, gap: 7, opacity: pressed ? 0.7 : 1 })}>
                  <View
                    style={{
                      height: 134,
                      padding: 2,
                      borderRadius: 18,
                      borderWidth: 2,
                      borderColor: on ? c.text : 'transparent',
                    }}>
                    <View style={{ flex: 1, borderRadius: 14, overflow: 'hidden' }}>
                      <BodyPhoto photo={p} fill />
                    </View>
                  </View>
                  <Txt variant="small" muted={!on} style={{ textAlign: 'center', fontWeight: '600' }}>
                    {day(p)}
                  </Txt>
                </Pressable>
              );
            }}
          />
        </>
      ) : null}
    </>
  );
}
