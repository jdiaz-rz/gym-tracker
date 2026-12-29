// Una foto del cuerpo, leída de su base al mostrarla y sin dejar copia en los archivos temporales.
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { readPhoto } from '@/db/body-photos';
import type { BodyPhoto as Photo } from '@/domain/body-log';
import { shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { radius, useTheme } from '@/theme';

export function BodyPhoto({ photo, whole }: { photo: Photo; /** Se ve completa, sin recortar. */ whole?: boolean }) {
  const c = useTheme();
  const k = useT();
  const [image, setImage] = useState<{ id: string; jpeg: string } | null>(null);
  useEffect(() => {
    let alive = true;
    readPhoto(photo.id).then((jpeg) => alive && jpeg !== null && setImage({ id: photo.id, jpeg }));
    return () => {
      alive = false;
    };
  }, [photo.id]);
  return (
    <View style={{ aspectRatio: 3 / 4, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.surfaceRaised }}>
      {image?.id === photo.id ? (
        <Image
          source={{ uri: `data:image/jpeg;base64,${image.jpeg}` }}
          cachePolicy="none"
          contentFit={whole ? 'contain' : 'cover'}
          accessibilityLabel={k.bodyLog.photoOf(k.bodyLog.poses[photo.pose], shortDate(photo.date, k))}
          style={{ flex: 1 }}
        />
      ) : null}
    </View>
  );
}
