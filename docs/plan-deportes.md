# Plan: Running, Ciclismo y otros deportes

Acordado con Julián el 2026-12-22. Va antes de la V3, para que las cuentas y la nube ya nazcan sabiendo guardar salidas.

## Qué se acordó

- Un menú arriba a la izquierda («Gym ▾») cambia entre Gym, Running y Ciclismo. La app abre en el último que se usó.
- Cada deporte tiene **su propio calendario**; no se mezclan entre sí ni con el del gimnasio.
- Running y Ciclismo comparten pantallas: Registrar, Historial y Progreso. Running muestra ritmo (min/km) y el tiempo de cada kilómetro; Ciclismo, velocidad (km/h) y metros de subida.
- Una salida se registra con el GPS del celular o se anota a mano (trotadora, bici estática).
- (2026-12-23) Sin clima, lo decidió Julián. La pausa es a mano. «Terminar» se deja presionado. Se avisa en cada kilómetro (cada 5 km en bici) y se puede apagar. La subida en bici sale del GPS, dice «Aproximada» y se puede corregir. Cada deporte tiene su meta de km por semana.
- (2026-12-23) Mapa opcional debajo del recorrido, con OpenFreeMap, e imagen para compartir: fondo de mapa, negro o transparente; distancia, ritmo y tiempo que se quitan uno por uno; color de letra y línea; vertical o cuadrada; oculta 200 m en cada punta. (2026-12-25) Tocando el dibujo se abre en grande y se mueve con los dedos; mientras se graba, el botón «Mapa» muestra por dónde va la persona y la sigue. Las calles se prenden con el mismo interruptor, apagado al principio; sin ellas se ve el camino solo, sin internet.
- (2026-12-25) Caminata es un deporte aparte, con las mismas pantallas que Running. No se le sugieren semanas suaves ni tiene tope por la salida más larga, y sus calorías salen de la tabla de caminar. Una salida se pasa a otro deporte en «Corregir o borrar».
- El detalle muestra el dibujo del recorrido, sin mapa de fondo: funciona sin internet y no se consulta ningún servicio.
- Cada deporte es una ficha de datos (nombre, ícono, si usa GPS, qué mide), para poder agregar otros. Los que miden distancia y tiempo, o solo tiempo, usan las mismas pantallas; los que necesitan algo propio (goles, asaltos) llevan trabajo aparte.
- Privacidad: el permiso de ubicación se pide solo al iniciar una salida con GPS, con «mientras se usa la app» y no «todo el tiempo». Los recorridos quedan en el celular, en las copias que se exporten y en la copia automática de Google. Cualquier salida se puede borrar.

## Orden

1. Prueba del GPS con la pantalla apagada (Ajustes → Prueba del GPS), en el mismo APK de los cambios pendientes del gimnasio. **Hecho el 2026-12-23** con una caminata de 13 minutos; ya se quitó de la app.
2. Menú y registro a mano, con historial y calendario. **Hecho el 2026-12-22** (falta probarlo en el celular).
3. Registro con GPS, detalle con recorrido y kilómetros, y meta de la semana. **Hecho el 2026-12-23** (probado en la web con una salida simulada; falta una real en el celular).
4. Progreso: distancia por semana y mejores marcas. **Hecho el 2026-12-22**, antes que el paso 3 porque no depende del GPS (falta probarlo en el celular).

## Plan de salidas

Acordado con Julián el 2026-12-25. Uno para Running y otro para Ciclismo; el gimnasio no cambia.

1. A mano: días, tipo y km o minutos, se repite cada semana; qué toca en el gimnasio al escoger el día; lo de hoy y la semana en Registrar; mover, saltar o cambiar solo esta semana; la meta sale de sumar el plan. **Hecho el 2026-12-25** (probado en la web).
2. Ayuda de la app: propone un plan según las últimas 4 semanas (si no hay salidas, pregunta cuánto aguanta hoy) y sugiere subir hasta 10 % si se cumplió la semana, con una más suave cada cuarta. En Running ninguna salida pasa en más de 10 % a la más larga de los últimos 30 días ([estudio con 5.200 corredores](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110)). Tras dos semanas o más sin salir, propone volver más suave. Nada cambia sin permiso. **Hecho el 2026-12-25** (probado en la web adelantando el reloj). Los porcentajes de la semana suave (70 %) y de volver (70 %, o la mitad tras cuatro semanas) son prudencia, no salen de un estudio.
3. Avisos: recordatorio opcional, apagado al principio, a la hora que se elija; mientras se graba, «3,2 de 5 km» y un aviso al llegar. **Hecho el 2026-12-25** (la grabación, probada en la web con una salida simulada; las notificaciones solo existen en el celular y faltan por probar ahí). Se programan 3 semanas y se rehacen al abrir la app.

Intervalos guiados: **hechos el 2026-12-28**, se arman al grabar y no hacen parte del plan de la semana. Sin metas de ritmo (en tramos cortos el GPS no es exacto) y sin pausa automática (descansar quieto también es un tramo).

No incluye: planes para una carrera con fecha. No se preguntan ni se guardan lesiones o enfermedades.

## Para después

Traer salidas del reloj (Health Connect, V3).

Hecho el 2026-12-26, las dos apagadas al principio:

- **Pausa automática**, una opción por deporte: tras unos 10 segundos quieto, contando desde que se detuvo, y sigue sola al moverse. La pausa a mano solo se quita a mano. Vibra al pausar y al seguir. Sin señal no decide nada.
- **Voz**: en cada parcial (1 km; 5 en bici) dice distancia, tiempo total y el ritmo de ese kilómetro, o la velocidad en bici; también al llegar a lo del plan, al pausar sola y al seguir. Usa la voz del celular, en el idioma de la app, y la música baja mientras habla.
