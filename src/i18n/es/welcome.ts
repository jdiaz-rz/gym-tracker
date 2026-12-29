// Bienvenida: la animación al abrir y los pasos de la primera vez.
import { IPHONE } from '../device';

export const welcome = {
  enter: (app: string) => `${app}, entrar`,
  motto: 'Mejor que ayer',
  /** La frase grande, en dos renglones. */
  headline: ['Mejor', 'que ayer'] as [string, string],
  text: 'Anota tus series, mira cuánto subes en cada ejercicio y llega siempre con un plan.',
  start: 'Empezar',
  haveCopy: 'Ya tengo una copia de mis datos',
  noAccount: 'Sin crear cuenta. Tus datos quedan en tu celular.',
  noAccountWeb: 'Sin crear cuenta. Tus datos quedan en este navegador.',
  step: (n: number, of: number) => `Paso ${n} de ${of}`,
  skip: 'Saltar',
  unit: {
    title: '¿En qué pesas?',
    text: 'Es para tu peso corporal y para los ejercicios nuevos.',
    names: { kg: 'Kilogramos', lb: 'Libras' },
    note: {
      kg: 'Si una máquina de tu gimnasio está en libras, la cambias en su ficha y la app hace la cuenta.',
      lb: 'Si una máquina de tu gimnasio está en kilos, la cambias en su ficha y la app hace la cuenta.',
    },
    next: { kg: 'Seguir con kilos', lb: 'Seguir con libras' },
  },
  routine: {
    title: '¿Cuántos días\nentrenas?',
    text: 'Elige cuántos y verás una rutina para empezar. Después la cambias como quieras.',
    more: 'Ver más rutinas de ejemplo',
    scratch: 'Armar la mía desde cero',
    ai: 'Crear con una IA',
    use: 'Usar esta rutina',
    pickMine: (name: string) => `Volver a «${name}»`,
    empty: 'Todavía no tiene días. Los puedes agregar después en Rutinas.',
  },
  you: {
    title: 'Un poco\nde ti',
    text: 'Todo es opcional. Sirve para darte un rango y mejores sugerencias.',
    weight: (unit: string) => `Sirve para tus rangos y para dominadas y fondos (${unit})`,
    privacy: `Se guarda solo en este celular y, si la tienes activada, en la ${IPHONE ? 'copia de iCloud de tu iPhone' : 'copia de Google de tu Android'}. Lo cambias o lo borras en Ajustes, Perfil.`,
    done: 'Listo',
  },
  ready: {
    title: 'Todo listo',
    text: 'Esta es tu primera semana.',
    perWeek: (n: number): string => (n === 1 ? '1 día a la semana' : `${n} días a la semana`),
    inOrder: (n: number): string => (n === 1 ? '1 día, en orden' : `${n} días, en orden`),
    firstDay: 'Tu primer día',
    today: (day: string) => `Empezar hoy con ${day}`,
    monday: 'Empezar el lunes',
    nextMonday: 'Empezar el próximo lunes',
    go: 'Entrar',
  },
};
