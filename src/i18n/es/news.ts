// «Qué hay de nuevo», en español. Antes de armar un APK se escribe aquí lo que trae su número: sin eso `npm run apk` no sigue. Su icono va en `NEWS_LOOK`.
// Pocas cosas, las que la persona va a notar, y dónde encontrarlas. Lo que solo cambia en iPhone no va mientras no salga ahí.
export const news = {
  title: 'Qué hay de nuevo',
  row: 'Lo que cambió en cada versión',
  version: (version: string): string => `Versión ${version}`,
  close: 'Entendido',
  changes: {
    '1.0.0': [
      {
        title: 'La primera versión',
        text: 'Gimnasio, Running, Caminata y Ciclismo, sin cuenta y sin internet.',
      },
    ],
    '1.0.1': [
      {
        title: 'Cuenta y copia en la nube',
        text: 'Si cambias de celular, entras y vuelven tus datos. Para entrenar no hace falta.',
      },
      {
        title: 'Copia de seguridad, en su pantalla',
        text: 'Ahí se prende la automática, se le pone contraseña y se importa otra.',
      },
      {
        title: 'Contar un problema',
        text: 'Arma el mensaje con los datos del celular y eliges a quién mandarlo.',
      },
      {
        title: 'La app avisa cuando algo falla',
        text: 'Antes se podía cerrar o no decir nada. Ahora te deja intentar otra vez.',
      },
    ],
  },
};
