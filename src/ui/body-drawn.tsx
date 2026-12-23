// El cuerpo dibujado con las medidas de `domain/body-3d`.
import { bodyParts } from '@/domain/body-3d';
import { BodyScene, type BodySceneProps } from '@/ui/body-scene';

export default function DrawnBody(props: Omit<BodySceneProps, 'parts'>) {
  return <BodyScene {...props} parts={bodyParts()} />;
}
