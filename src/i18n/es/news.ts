// «Qué hay de nuevo», en español. Antes de armar un APK se escribe aquí lo que trae su número: sin eso `npm run apk` no sigue.
// Pocas cosas, las que la persona va a notar, y dónde encontrarlas. Lo que solo cambia en iPhone no va mientras no salga ahí.
export const news = {
  title: 'Qué hay de nuevo',
  row: 'Lo que cambió en cada versión',
  version: (version: string): string => `Versión ${version}`,
  close: 'Entendido',
  changes: {
    '1.0.1': [
      {
        title: 'Contar un problema',
        text: 'Si algo sale mal, en Ajustes, Ayuda, se arma un mensaje con los datos del celular. Lo lees y eliges a quién mandarlo.',
      },
      {
        title: 'La app avisa cuando algo falla',
        text: 'Antes se podía cerrar o no decir nada. Ahora te dice qué pasó y te deja intentar otra vez.',
      },
      {
        title: 'Esta lista',
        text: 'Sale una vez con cada versión nueva y queda en Ajustes, Ayuda.',
      },
    ],
  },
};
