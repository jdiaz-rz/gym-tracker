// Lo que se puede cambiar de la imagen de un entreno o de un mes, en cuatro partes: fondo, cuerpo, datos y letra.
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { type GymLook, type GymStat, bodyColorOn, withBack } from '@/domain/gym-image';
import type { GymImageData } from '@/domain/gym-image-pick';
import { TEXTURES, TONES } from '@/domain/image-scenes';
import { openTone, sceneLevel } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import type { IconName } from '@/ui/icon';
import { PANEL, PanelTitle } from '@/ui/image-look';
import { SceneSample } from '@/ui/image-scene';
import { FigureTiles, Tile, Tiles, TintTiles } from '@/ui/image-tiles';
import { Card, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { Squares } from '@/ui/squares';

const PARTS = ['fondo', 'cuerpo', 'datos', 'letra'] as const;
type Part = (typeof PARTS)[number];
/** Van juntos, en su propia tarjeta. */
const TOTALS: GymStat[] = ['sets', 'time', 'kg'];
const ICONS: Partial<Record<GymStat, IconName>> = {
  records: 'climb',
  list: 'exercises',
  tops: 'climb',
  sum: 'plates',
  total: 'bodyWeight',
  rank: 'star',
  sets: 'ordered',
  time: 'rest',
  kg: 'plates',
};
type Edit = { look: GymLook; level: number; onChange: (look: GymLook) => void };

/** La textura del fondo, su tono y el tamaño de la imagen. */
function BackPart({ look, level, onChange }: Edit) {
  const { gymImage, image } = useT();
  const { backs, tones, toneTitle, drawing } = gymImage;
  const { back: texture } = look;
  return (
    <>
      <Card style={PANEL}>
        <PanelTitle title={drawing} />
        <Tiles>
          {TEXTURES.map((x) => {
            const tone = openTone(x, look.tone, level);
            return (
              <Tile
                key={x}
                name={backs[x]}
                from={tone ? 0 : sceneLevel(x, 'negro')}
                level={level}
                on={x === texture}
                onPress={() => onChange(withBack(look, { back: x, tone: tone ?? look.tone }))}>
                <SceneSample texture={x} tone={tone ?? 'negro'} />
              </Tile>
            );
          })}
          <Tile
            name={backs.transparente}
            from={0}
            level={level}
            on={texture === 'transparente'}
            onPress={() => onChange(withBack(look, { back: 'transparente' }))}>
            <Squares width={130} height={68} />
          </Tile>
        </Tiles>
      </Card>
      {texture === 'transparente' ? null : (
        <Card style={PANEL}>
          <PanelTitle title={toneTitle} />
          <Tiles>
            {TONES.map((tone) => (
              <Tile
                key={tone}
                name={tones[tone]}
                from={sceneLevel(texture, tone)}
                level={level}
                on={tone === look.tone}
                onPress={() => onChange(withBack(look, { tone }))}>
                <SceneSample texture={texture} tone={tone} />
              </Tile>
            ))}
          </Tiles>
        </Card>
      )}
      <Card style={PANEL}>
        <PanelTitle title={image.shape.title} />
        <Segments
          options={(['historia', 'cuadrada'] as const).map((value) => ({ value, label: image.shape[value] }))}
          value={look.shape}
          onChange={(shape) => onChange({ ...look, shape })}
        />
      </Card>
    </>
  );
}

/** Los colores del cuerpo; si no sale en la imagen, solo el renglón para ponerlo. */
function BodyPart({ look, level, onChange }: Edit) {
  const k = useT().gymImage;
  if (!look.body)
    return (
      <RowsCard>
        <SettingRow
          icon="muscle"
          title={k.chips.body}
          detail={k.bodyHint}
          on={false}
          onPress={() => onChange({ ...look, body: true })}
        />
      </RowsCard>
    );
  return (
    <>
      <Card style={PANEL}>
        <PanelTitle title={k.body} />
        <TintTiles
          level={level}
          base={bodyColorOn(look)}
          value={look.tint}
          onChange={(tint) => onChange({ ...look, tint })}
        />
      </Card>
      <Card style={PANEL}>
        <PanelTitle title={k.figure} />
        <FigureTiles
          level={level}
          auto={look.back === 'transparente' || look.tone === 'blanco' ? 'blanco' : null}
          value={look.figure}
          onChange={(figure) => onChange({ ...look, figure })}
        />
      </Card>
    </>
  );
}

/** Lo que dice la imagen, renglón por renglón, y de qué ejercicios. */
function DataPart({
  look,
  onChange,
  stats,
  kind,
  exercises,
}: Edit & { stats: GymStat[]; kind: GymImageData['kind']; exercises: ReactNode }) {
  const t = useT();
  const k = t.gymImage;
  // Con la lista completa ya salen los de los récords: ese renglón no cambiaría nada.
  const all = look.weight === 'movidos' && stats.includes('list') && look.stats.list;
  const totals = stats.filter((id) => TOTALS.includes(id));
  const others = stats.filter((id) => !TOTALS.includes(id) && (id !== 'records' || !all));
  // Con «Peso máximo» los pesos son la imagen: ahí no se quitan.
  const moved = look.weight === 'movidos';
  const named = moved && (['list', 'records'] as const).some((id) => stats.includes(id) && look.stats[id]);
  const titleOf = (id: GymStat) => {
    if (kind !== 'dia' && id === 'records') return t.month.risen;
    return id === 'list' && !look.loads ? k.chips.names : k.chips[id];
  };
  const turn = (id: GymStat) => onChange({ ...look, stats: { ...look.stats, [id]: !look.stats[id] } });
  return (
    <>
      <RowsCard>
        <SettingRow
          icon="muscle"
          title={k.chips.body}
          detail={k.bodyHint}
          on={look.body}
          onPress={() => onChange({ ...look, body: !look.body })}
        />
        {kind === 'dia' ? (
          <SettingRow
            icon="week"
            title={k.chips.date}
            on={look.date}
            onPress={() => onChange({ ...look, date: !look.date })}
          />
        ) : null}
        {kind === 'dia' ? (
          <SettingRow
            icon="note"
            title={k.chips.name}
            on={look.name}
            onPress={() => onChange({ ...look, name: !look.name })}
          />
        ) : null}
        {others.map((id) => (
          <SettingRow
            key={id}
            icon={ICONS[id]}
            title={titleOf(id)}
            detail={id === 'rank' ? undefined : moved && !look.loads ? k.withoutWeights : k.withWeights}
            on={look.stats[id]}
            onPress={() => turn(id)}
          />
        ))}
        {named ? (
          <SettingRow
            icon="bodyWeight"
            title={k.chips.loads}
            on={look.loads}
            onPress={() => onChange({ ...look, loads: !look.loads })}
          />
        ) : null}
        <SettingRow
          icon="level"
          title={t.level.onImage}
          detail={t.level.onImageHint}
          on={look.level}
          onPress={() => onChange({ ...look, level: !look.level })}
        />
      </RowsCard>
      {totals.length ? (
        <Card style={PANEL}>
          <PanelTitle title={k.totals[kind]} />
          <View style={{ marginBottom: -space.sm }}>
            {totals.map((id) => (
              <SettingRow key={id} icon={ICONS[id]} title={k.chips[id]} on={look.stats[id]} onPress={() => turn(id)} />
            ))}
          </View>
        </Card>
      ) : null}
      {exercises}
      <Card style={PANEL}>
        <PanelTitle title={k.weight.title} />
        <Segments
          options={(['movidos', 'maximo'] as const).map((value) => ({ value, label: k.weight[value] }))}
          value={look.weight}
          onChange={(weight) => onChange({ ...look, weight })}
        />
        <Txt variant="small" muted>
          {k.weightHint[look.weight]}
        </Txt>
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.sm }}>
        {k.note}
      </Txt>
    </>
  );
}

export function GymLookEditor({
  stats,
  kind,
  exercises,
  ...edit
}: Edit & {
  /** Los datos que hay para mostrar. */
  stats: GymStat[];
  kind: GymImageData['kind'];
  /** Para elegir qué ejercicios cuentan. */
  exercises: ReactNode;
}) {
  const k = useT().gymImage;
  const [part, setPart] = useState<Part>('fondo');
  const { look, onChange } = edit;
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ marginHorizontal: -space.md }}>
        <Segments<Part>
          options={PARTS.map((value) => ({ value, label: k.parts[value] }))}
          value={part}
          onChange={setPart}
        />
      </View>
      {part === 'fondo' ? <BackPart {...edit} /> : null}
      {part === 'cuerpo' ? <BodyPart {...edit} /> : null}
      {part === 'datos' ? <DataPart {...edit} stats={stats} kind={kind} exercises={exercises} /> : null}
      {part === 'letra' ? (
        <Card style={PANEL}>
          <PanelTitle title={k.textColor} />
          <ColorChoice value={look.textColor} onChange={(textColor) => onChange({ ...look, textColor })} />
          <Txt variant="small" muted>
            {k.textHint}
          </Txt>
        </Card>
      ) : null}
    </View>
  );
}
