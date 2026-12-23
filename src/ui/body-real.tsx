// El cuerpo con músculos de anatomía real.
import { realBodyParts } from '@/domain/body-real';
import { BodyScene, type BodySceneProps } from '@/ui/body-scene';

export default function RealBody(props: Omit<BodySceneProps, 'parts'>) {
  return <BodyScene {...props} parts={realBodyParts()} />;
}
