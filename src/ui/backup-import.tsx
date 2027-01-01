// Antes de importar: lo que hay ahora y lo que trae la copia, lado a lado.
import { Platform, View } from 'react-native';

import type { BackupSummary } from '@/domain/backup';
import { shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { Warning } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';

export function ImportPreview({
  date,
  now,
  copy,
  bodyPhotos,
  busy,
  loose,
  onReplace,
  onCancel,
}: {
  /** Cuándo se hizo la copia. */
  date: string;
  now: BackupSummary;
  copy: BackupSummary;
  /** Fotos del cuerpo que trae la copia. */
  bodyPhotos: number;
  busy: boolean;
  /** Suelta en la pantalla y no dentro de un panel. */
  loose?: boolean;
  onReplace: () => void;
  onCancel: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const b = t.backup;
  const kinds = (['sets', 'sessions', 'goals', 'photos', 'outings', 'measures'] as const).filter(
    // Las salidas y las medidas solo importan a quien las anota.
    (k) => (k !== 'outings' && k !== 'measures') || now[k] > 0 || copy[k] > 0,
  );
  const column = (title: string, s: BackupSummary, isCopy: boolean) => (
    <View
      style={{
        flex: 1,
        padding: space.md,
        gap: 6,
        borderRadius: radius.md,
        backgroundColor: isCopy ? c.border : loose ? c.panel : c.surface,
      }}>
      <Txt variant="small" style={{ fontWeight: '600', color: isCopy ? c.tone('#FFFFFF') : c.textMuted }}>
        {title}
      </Txt>
      {kinds.map((k) => (
        <Txt key={k} variant="small" style={{ color: isCopy ? c.text : c.textSoft }}>
          <Txt variant="heading" style={{ fontSize: 20, lineHeight: 25, color: isCopy ? c.text : c.textSoft }}>
            {s[k].toLocaleString(t.common.locale)}
          </Txt>{' '}
          {b.counts[k](s[k])}
        </Txt>
      ))}
    </View>
  );
  return (
    <View
      style={{
        padding: loose ? space.lg : 14,
        borderRadius: loose ? radius.lg : 18,
        backgroundColor: loose ? c.surface : c.panel,
      }}>
      <Txt variant="subheading">{b.copyOf(shortDate(date, t))}</Txt>
      {copy.lastSession ? (
        <Txt variant="small" muted style={{ marginTop: 2 }}>
          {b.lastSession(shortDate(copy.lastSession, t))}
        </Txt>
      ) : null}
      <View style={{ marginTop: 14, marginBottom: 14, flexDirection: 'row', gap: space.sm }}>
        {column(b.yours, now, false)}
        {column(b.theCopy, copy, true)}
      </View>
      {bodyPhotos ? <Txt style={{ marginBottom: 14 }}>{t.bodyLog.backup.brings(bodyPhotos)}</Txt> : null}
      <Warning>{b.replacesAll(Platform.OS === 'web')}</Warning>
      <ZoneContext value="panel">
        <View style={{ marginTop: 14, gap: space.sm }}>
          <Button title={b.replace} disabled={busy} onPress={onReplace} />
          <Button kind="secondary" title={t.common.cancel} disabled={busy} onPress={onCancel} />
        </View>
      </ZoneContext>
    </View>
  );
}
