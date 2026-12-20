# Persistencia local-first en SQLite

La app se usa dentro del gimnasio, donde la señal suele ser mala, y en V1 tiene un solo usuario. Por eso todos los datos viven en una base SQLite en el propio dispositivo (expo-sqlite; en web, mediante WebAssembly). No hay backend ni cuentas: registrar una serie nunca depende de la red, y no se envían datos de entrenamiento ni de salud a terceros.

## Opciones consideradas

- **Backend desde el inicio (Supabase/Postgres):** habría dado sincronización entre dispositivos desde el día uno, a cambio de depender de la red, de introducir autenticación y de tratar datos personales en un servidor antes de necesitarlo.
- **Almacenamiento clave-valor (AsyncStorage/kv-store):** es más simple, pero no sirve para las consultas de historial, récords y agregados por zona que vienen después.

## Consecuencias

- Si se pierde el dispositivo, se pierden los datos. Lo mitiga la exportación/importación de V1 y lo resuelve la sincronización en la nube de V3.
- El esquema se diseña pensando en una sincronización futura: ids globalmente únicos (ADR 0002), sin autoincrementales expuestos y con fechas en ISO 8601.
