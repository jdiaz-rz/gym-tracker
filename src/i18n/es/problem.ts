// Textos de «Contar un problema», en español.
export const problem = {
  title: 'Contar un problema',
  /** El mismo botón, donde ya se sabe de qué problema se habla. */
  tell: 'Contar el problema',
  row: 'Arma el mensaje y tú decides si lo mandas',
  kinds: { cerro: 'Se cerró', guardar: 'No guardó', ver: 'Se ve mal', otra: 'Otra cosa' },
  ask: {
    cerro: '¿Qué estabas haciendo cuando se cerró?',
    guardar: '¿Qué guardaste y no quedó?',
    ver: '¿En qué pantalla y qué se ve mal?',
    otra: 'Cuenta qué hiciste y qué pasó.',
  },
  preview: 'Esto es todo lo que se manda',
  privacy: 'No lleva tus entrenos, tu peso ni tu ubicación.',
  /** Solo si hay un correo de Fortka. */
  mailPrivacy:
    'Si escribes a Fortka, también llega tu correo, que se usa solo para responderte y arreglar el problema.',
  mail: 'Escribir a Fortka',
  noMail: (email: string): string =>
    `No se abrió ninguna app de correo. Escribe a ${email}, o mantén presionado el mensaje para copiarlo.`,
  send: 'Mandarlo a otra persona',
  copied: 'Copiado. Pégalo donde quieras mandarlo.',
  notSent: 'No se pudo abrir. Mantén presionado el mensaje para copiarlo.',
  message: {
    title: 'Problema en Fortka',
    version: (version: string): string => `Versión ${version}`,
    error: (at: string, where: string): string => `Último error: ${at}${where ? `, en ${where}` : ''}`,
  },
};
