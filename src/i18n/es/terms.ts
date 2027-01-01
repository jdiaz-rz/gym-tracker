// Las condiciones de uso: para qué sirve la app, qué decide la persona y hasta dónde responde quien la hizo.
// Si cambia algo importante, sube `POLICY.version`: se aceptan junto con la política de datos.
import { ACCOUNTS, IPHONE } from '../device';

export const terms = {
  title: 'Condiciones de uso',
  intro: 'Qué puedes esperar de la app y qué depende de ti.',
  sections: [
    {
      title: 'Qué es Fortka',
      text: [
        'Es un cuaderno de entrenamiento que hace cuentas con lo que anotas. No es un producto médico y no reemplaza a un médico, un fisioterapeuta ni un entrenador.',
      ],
    },
    {
      title: 'Tú decides cómo entrenas',
      text: [
        'Los pesos, las series, las rutinas y los planes que propone son orientación general. La app no sabe cómo te sientes hoy ni si haces bien el movimiento.',
        'Entrenar tiene riesgos, también el de lesionarte. Tú decides si sigues una sugerencia, con cuánto peso y cuándo parar, y entrenas bajo tu propia responsabilidad.',
      ],
    },
    {
      title: 'Primero tu salud',
      text: [
        'Habla con un médico antes de empezar si tienes una enfermedad o una lesión, si estás en embarazo o si llevas mucho tiempo sin hacer ejercicio.',
        'Si sientes dolor en el pecho, mareo o falta de aire, para y llama a emergencias. Los avisos sobre molestias no son un diagnóstico.',
      ],
    },
    {
      title: 'En la calle',
      text: [
        'Mira el camino y no el celular, y respeta las normas de tránsito. El GPS y el mapa pueden fallar: no los uses para orientarte ni en una emergencia.',
      ],
    },
    {
      title: 'Los números son aproximados',
      text: [
        `Las calorías, los rangos, la fuerza estimada, las distancias${IPHONE ? '' : ', lo que llega del reloj'} y los dibujos de los ejercicios pueden no ser exactos ni coincidir con tu máquina.`,
      ],
    },
    {
      title: 'Tus copias dependen de ti',
      text: [
        ...(ACCOUNTS
          ? [
              'Tus datos están en tu celular. Si lo pierdes, se daña o borras la app sin tener una copia, no se pueden recuperar.',
              'Con una cuenta hay una copia en la nube, pero puede fallar o dejar de estar disponible: guarda también una en un archivo. Si pierdes tu código de recuperación, lo que va cerrado no lo puede abrir nadie.',
            ]
          : [
              'Tus datos están en tu celular y quien hizo la app no tiene una copia. Si lo pierdes, se daña o borras la app sin tener una guardada, no se pueden recuperar.',
            ]),
      ],
    },
    {
      title: 'La app se entrega como está',
      text: [
        'Es gratis y está en prueba. Puede tener errores, un aviso puede no sonar, y puede cambiar o dejar de estar disponible. No se promete que llegues a un resultado.',
      ],
    },
    {
      title: 'Hasta dónde responde quien la hizo',
      text: [
        'Hasta donde la ley lo permite, quien hizo Fortka no responde por lesiones, daños, pérdida de datos ni otros perjuicios que resulten de usar la app, de seguir sus sugerencias o de no poder usarla.',
        'Tampoco responde por servicios de otros, como el mapa, el reloj, las copias en la nube o la IA que elijas: cada uno tiene sus condiciones.',
        'Esto no te quita ningún derecho que la ley te dé, ni libera a nadie de lo que la ley no permite excluir.',
      ],
    },
    {
      title: 'Para quién y con qué ley',
      text: ['Es para personas de 18 años o más. Se aplica la ley de Colombia.'],
    },
    {
      title: 'Si esto cambia',
      text: ['Si cambia algo importante, la app te lo muestra y te vuelve a preguntar antes de seguir.'],
    },
  ],
};
