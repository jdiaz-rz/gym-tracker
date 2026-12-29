// En Hoy cuando no toca entrenar: lo que sigue, con sus músculos, y cómo entrenar igual.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { RoutineDay } from '@/domain/routine';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { daySummary } from '@/ui/day-plan';
import { Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';

export function RestDay({
  when,
  next,
  place,
  train,
}: {
  /** «Mañana», «El viernes» o «Después». */
  when: string;
  /** El próximo entrenamiento; null si ya no queda ninguno esta semana. */
  next: RoutineDay | null;
  /** «Día 1 de 6», en una rutina que va en orden. */
  place?: string;
  /** Entrenar hoy de todos modos; no hay si ya se anotó algo. */
  train?: { title: string; icon?: 'play'; onPress: () => void };
}) {
  const t = useT();
  const s = t.today.screen;
  const muscleOf = useMuscleOf();
  return (
    <>
      <Card style={{ marginTop: space.md, paddingVertical: 18, paddingHorizontal: space.lg, gap: space.lg }}>
        {next ? (
          <View>
            <Txt variant="small" muted>
              {when}
            </Txt>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/dia/[id]', params: { id: next.id } })}
              style={({ pressed }) => ({
                marginTop: 2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                opacity: pressed ? 0.6 : 1,
              })}>
              <View style={{ flex: 1 }}>
                <Txt variant="heading" style={{ fontSize: 24, lineHeight: 29 }}>
                  {next.name}
                </Txt>
                <Txt variant="small" muted>
                  {place ? `${place}, ` : ''}
                  {daySummary(next, t)}
                </Txt>
              </View>
              <BodyPair lit={musclesOf(next, muscleOf)} width={30} />
            </Pressable>
          </View>
        ) : (
          <Txt muted>{s.noMoreDays}</Txt>
        )}
        <Button kind="secondary" icon="week" title={s.seeNext} onPress={() => router.navigate('/semana')} />
      </Card>
      {train ? (
        <Wide style={{ marginTop: space.sm }}>
          <Button
            kind="secondary"
            icon={train.icon ?? (place ? 'play' : 'savedDay')}
            title={train.title}
            onPress={train.onPress}
          />
        </Wide>
      ) : null}
    </>
  );
}
