// Campo corto con el texto centrado que no estorba al deslizar la pantalla.
// En Android, un campo centrado se cree deslizable hacia los lados y se queda con el gesto: la hoja no se mueve si el
// dedo empieza sobre él. Por eso ahí el campo no recibe el dedo; lo recibe este botón, que lo enfoca al tocarlo.
import { type ComponentRef, useRef } from 'react';
import { Keyboard, Platform, Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { Input } from '@/ui/input';

export function CenteredInput(props: TextInputProps) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  if (Platform.OS !== 'android') return <Input {...props} />;

  const press = () => {
    const field = ref.current;
    if (!field) return;
    if (!field.isFocused()) return field.focus();
    if (Keyboard.isVisible()) {
      // Segundo toque: el cursor al final, para borrar solo la última cifra.
      const end = props.value?.length ?? 0;
      return field.setSelection(end, end);
    }
    // Se cerró el teclado con «atrás» y el campo sigue enfocado: enfocarlo otra vez no lo abriría.
    field.blur();
    field.focus();
  };
  return (
    // El lector de pantalla usa el campo de adentro, que tiene el nombre.
    <Pressable accessible={false} onPress={press}>
      <View pointerEvents="none">
        <Input ref={ref} {...props} />
      </View>
    </Pressable>
  );
}
