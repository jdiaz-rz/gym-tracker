// Textos de «Contar un problema», en español.
export const problem = {
  title: 'Contar un problema',
  row: 'Arma un mensaje para mandarlo a quien te pasó la app',
  intro:
    'Cuenta qué hiciste y qué pasó. Fortka arma el mensaje y tú eliges a quién mandárselo, por ejemplo por WhatsApp.',
  field: '¿Qué pasó?',
  placeholder: 'Por ejemplo: guardé una serie y no apareció.',
  preview: 'Esto es todo lo que se manda',
  privacy: 'No lleva tus entrenos, tu peso ni tu ubicación. Antes de enviarlo lo puedes cambiar.',
  send: 'Elegir a quién mandarlo',
  copied: 'Copiado. Pégalo donde quieras mandarlo.',
  notSent: 'No se pudo abrir. Mantén presionado el mensaje para copiarlo.',
  message: {
    title: 'Problema en Fortka',
    version: (version: string, built: string | null): string =>
      `Versión: ${version}${built ? `, armada el ${built}` : ''}`,
    model: (model: string): string => `Celular: ${model}`,
    system: (system: string): string => `Sistema: ${system}`,
    language: (language: string): string => `Idioma: ${language}`,
    error: (at: string, where: string): string => `Último error: ${at}${where ? `, en ${where}` : ''}`,
  },
};
