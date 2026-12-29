// El campo de texto de la app: su letra crece con la del celular, pero no más que la de los textos.
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { growthOf } from '@/ui/primitives';

export function Input(props: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>> }) {
  return <TextInput maxFontSizeMultiplier={growthOf(StyleSheet.flatten(props.style)?.fontSize ?? 15)} {...props} />;
}
