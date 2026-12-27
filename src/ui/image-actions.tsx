// Lo común de las imágenes para compartir: el marco de la vista previa, y guardarla o compartirla.
import { type ReactNode, type RefObject, useState } from 'react';
import { View } from 'react-native';
import type Svg from 'react-native-svg';

import { IMAGE_SCALE, IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { CAN_SAVE_IMAGE, CAN_SHARE_IMAGE, saveImage, shareImage } from '@/ui/image-files';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { Squares } from '@/ui/squares';
import { svgToPng } from '@/ui/svg-png';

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
  const [busy, setBusy] = useState(false);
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
          <Button tight title={k.share} icon="share" disabled={disabled} onPress={() => send('share')} />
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
      {message?.ok ? (
        <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          {message.text}
        </Txt>
      ) : message ? (
        <Warning>{message.text}</Warning>
      ) : null}
    </Wide>
  );
}
