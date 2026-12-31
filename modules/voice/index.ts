// La voz de las salidas en iPhone (código propio en `ios/`); la de Android va en `rest-alarm`. `null` donde no existe.
import { requireOptionalNativeModule } from 'expo';

type VoiceModule = {
  /**
   * Lo dice con la voz del iPhone, bajando la música mientras habla. `wait`: segundos antes de empezar. Devuelve si pudo:
   * puede no tener una voz en ese idioma.
   */
  say(text: string, language: string, wait: number): Promise<boolean>;
};

export const Voice = requireOptionalNativeModule<VoiceModule>('GymVoice');
