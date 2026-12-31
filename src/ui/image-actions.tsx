// Lo común de las imágenes para compartir: el marco de la vista previa, y guardarla o compartirla.
import { type ReactNode, type RefObject, useState } from 'react';
import { Pressable, View } from 'react-native';
import type Svg from 'react-native-svg';

import { IMAGE_SCALE, IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { CAN_SAVE_IMAGE, CAN_SHARE_IMAGE, saveImage, shareImage } from '@/ui/image-files';
import { Warning, Wide } from '@/ui/pieces';
import { Icon } from '@/ui/icon';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { Squares } from '@/ui/squares';
import { svgToPng } from '@/ui/svg-png';
import { useBusy } from '@/ui/use-busy';

/** El ancho de la vista previa en la pantalla. */
export const previewWidth = (shape: ImageShape) => (shape === 'historia' ? 220 : 300);

/** El dibujo con su borde; si es transparente, con cuadros detrás y lo que significan. */
export function ImageFrame({
  shape,
  clear,
  label,
  children,
}: {
  shape: ImageShape;
  clear: boolean;
  label: string;
  children: ReactNode;
}) {
  const c = useTheme();
  const k = useT().image;
  const { width, height } = IMAGE_SIZES[shape];
  const shown = previewWidth(shape);
  return (
    <>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${k.preview}. ${label}`}
        style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: c.tone('#3A3A3A') }}>
        {clear ? <Squares width={shown} height={(shown * height) / width} /> : null}
        <View>{children}</View>
      </View>
      {clear ? (
        <Txt variant="small" muted style={{ textAlign: 'center' }}>
          {k.clear}
        </Txt>
      ) : null}
    </>
  );
}

/** `name`: el del archivo al guardarla, sin «.png». */
export function useImageSend(drawing: RefObject<Svg | null>, shape: ImageShape, name: string) {
  const k = useT().image;
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useBusy();
  const send = async (how: 'save' | 'share') => {
    if (!drawing.current || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const { width, height } = IMAGE_SIZES[shape];
      const png = await svgToPng(drawing.current, width * IMAGE_SCALE, height * IMAGE_SCALE);
      if (how === 'share') await shareImage(png);
      else {
        await saveImage(`${name}.png`, png);
        setMessage({ ok: true, text: CAN_SHARE_IMAGE ? k.saved : k.downloaded });
      }
    } catch (e) {
      setMessage({ ok: false, text: k.failed(e instanceof Error ? e.message : String(e)) });
    } finally {
      setBusy(false);
    }
  };
  return { send, busy, message, clearMessage: () => setMessage(null) };
}

/** Los mismos dos botones, arriba a la derecha: así siguen a la vista mientras se cambia la imagen. */
export function ImageHeaderActions({ sender: { send, busy } }: { sender: ReturnType<typeof useImageSend> }) {
  const c = useTheme();
  const k = useT().image;
  const how = CAN_SHARE_IMAGE ? 'share' : 'save';
  if (!CAN_SHARE_IMAGE && !CAN_SAVE_IMAGE) return null;
  return (
    <View style={{ marginRight: -10, flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
      {CAN_SHARE_IMAGE && CAN_SAVE_IMAGE ? (
        <IconButton icon="import" label={k.save} disabled={busy} onPress={() => send('save')} />
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => send(how)}
        style={({ pressed }) => ({
          minHeight: 46,
          paddingHorizontal: 18,
          borderRadius: 15,
          backgroundColor: c.accent,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 9,
          opacity: busy ? 0.6 : pressed ? 0.75 : 1,
        })}>
        <Icon name={how === 'share' ? 'share' : 'import'} size={22} color={c.onAccent} mono />
        <Txt style={{ fontSize: 16, fontWeight: '600', color: c.onAccent }}>
          {how === 'share' ? k.share : k.download}
        </Txt>
      </Pressable>
    </View>
  );
}

/** Cómo salió guardarla o compartirla. */
export function ImageMessage({ message }: { message: ReturnType<typeof useImageSend>['message'] }) {
  if (!message) return null;
  return message.ok ? (
    <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
      {message.text}
    </Txt>
  ) : (
    <Warning>{message.text}</Warning>
  );
}

export function ImageActions({
  sender: { send, busy, message },
  waiting,
}: {
  sender: ReturnType<typeof useImageSend>;
  /** Todavía falta algo del dibujo. */
  waiting?: boolean;
}) {
  const k = useT().image;
  const disabled = busy || waiting;
  return (
    <Wide style={{ marginTop: space.sm, gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {CAN_SHARE_IMAGE ? (
          // En iPhone va solo, porque guardar está en su menú de compartir: ahí ocupa todo el ancho.
          <View style={CAN_SAVE_IMAGE ? null : { flex: 1 }}>
            <Button
              tight={CAN_SAVE_IMAGE}
              title={k.share}
              icon="share"
              disabled={disabled}
              onPress={() => send('share')}
            />
          </View>
        ) : null}
        {CAN_SAVE_IMAGE ? (
          <View style={{ flex: 1 }}>
            <Button
              tight={CAN_SHARE_IMAGE}
              title={CAN_SHARE_IMAGE ? k.save : k.download}
              icon="import"
              kind={CAN_SHARE_IMAGE ? 'secondary' : 'primary'}
              disabled={disabled}
              onPress={() => send('save')}
            />
          </View>
        ) : null}
      </View>
      <ImageMessage message={message} />
    </Wide>
  );
}
