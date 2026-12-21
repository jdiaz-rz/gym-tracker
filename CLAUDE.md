# Gym (nombre provisional)

## Qué es
- **Hace:** registro de entrenamiento de fuerza: muestra la sesión del día según la rutina, registra peso y repeticiones por serie y sugiere sobrecarga progresiva.
- **La uso en:** Android (principal) y web; iOS soportado por la misma base de código.
- **Para quién:** uso personal en V1; arquitectura preparada para multiusuario, sincronización y plan premium.
- **Primera versión:** rutina semanal y pantalla Hoy, registro de series por variante, unidades por variante (kg/lb), temporizador de descanso, edición de la sesión en curso, mover/saltar días, sugerencia de sobrecarga, historial con gráficas y récords por zona, meta de fuerza, exportar/importar datos, foto del equipo con zoom.
- **No incluye por ahora:** V2: molestias e indicaciones profesionales, perfil, descarga, modelos 3D de máquinas, modo ciclo. V3: cuentas y sincronización (Supabase), Health Connect, premium. V4: mapa corporal 3D con rangos de fuerza.

## Cómo está hecha
- **Tecnología:** Expo SDK 58 (React Native 0.88, React 19), Expo Router, expo-sqlite, react-native-svg (gráficas), expo-file-system/sharing/document-picker (copia), expo-image-picker/image-manipulator y gesture-handler (fotos con zoom), TypeScript estricto, Jest.
- **Ejecutar:** `npx expo start` (Expo Go) · `npx expo start --web`
- **Probar:** `npm test` · `npx tsc --noEmit` · `npx expo lint`

## Mapa
- `CONTEXT.md`: lenguaje del dominio. Los nombres del código y de la conversación salen de aquí.
- `docs/adr/`: decisiones de arquitectura con su contexto.
- `src/domain/`: lógica pura sin dependencias de React ni de SQLite (unidades, anatomía, catálogo, búsqueda, rutina y qué toca cada día, lectura de cargas y resumen de series). Cubierta por pruebas unitarias.
- `src/db/migrations.ts`: esquema y migraciones versionadas con `PRAGMA user_version` (solo se agregan, nunca se editan).
- `src/db/catalog-seed.ts`, `src/db/catalog.ts`, `src/db/catalog-fixes.ts`: catálogo de fábrica con ids estables, su acceso a datos y los arreglos que se repiten al importar.
- `src/db/routine-seed.ts`, `src/db/example-routines.ts`, `src/db/routine.ts`: rutina de fábrica Arnold Split, las demás rutinas de ejemplo (solo se copian) y lectura/cambios de la rutina activa.
- `src/db/session.ts`: sesiones y series: anotar, corregir, borrar, la vez anterior y progreso del día.
- `src/app/`: pantallas y navegación (Expo Router); `(tabs)/` contiene las pestañas. `src/db/testing/node-sqlite.ts`: SQLite de Node para las pruebas. `docs/ideas.md`: ideas pendientes.
- `src/ui/day-plan.tsx`: lista de ejercicios de un día con biseries y progreso; carga de la rutina activa.
- `src/app/sesion/[id].tsx`, `src/ui/set-row.tsx`: hoja para anotar las series de un ejercicio de hoy y su fila con flechas para carga y repeticiones.
- `src/ui/rest-timer.tsx`, `rest-bar.tsx`, `rest-control.tsx`, `rest-alerts.ts`: temporizador de descanso compartido, su barra flotante, el control de tiempo en la hoja y sus avisos (notificaciones y vibración).
- `src/app/ajustes.tsx` (lista de apartados), `src/app/ajuste/[seccion].tsx` y `src/ui/settings-sections.tsx` (cada apartado), `src/db/settings.ts`, `src/ui/top-bar.tsx`: ajustes y el botón que lleva a ellos.
- `src/domain/week.ts`, `src/db/week.ts`, `src/ui/use-week.ts`: semana en curso (días movidos, saltados, hechos en parte y ejercicios sumados).
- `src/domain/progression.ts`, `src/ui/suggestion-card.tsx`: sugerencia de carga (doble progresión) y fuerza estimada (Epley).
- `src/domain/records.ts`, `src/db/progress.ts`, `src/app/(tabs)/progreso.tsx`, `src/app/progreso/[id].tsx`, `src/app/meta.tsx`, `src/ui/line-chart.tsx`, `src/ui/goal-bar.tsx`: récords, metas (a tiempo o atrasado), gráfica e historial por variante.
- `src/domain/calendar.ts`, `src/db/calendar.ts`, `src/ui/calendar.tsx`, `src/ui/year-strip.tsx`, `src/ui/calendar-prefs.ts`, `src/app/calendario/[anio].tsx`, `src/app/historial/[fecha].tsx`: calendario en Progreso (mes en cuadros grandes o pequeños, año por meses, todos los años en cuadritos, colores simples y lo que se hizo un día).
- `src/domain/backup.ts`, `src/db/backup.ts`, `src/ui/backup-*.ts(x)`: copia de seguridad (exportar, importar, deshacer y aviso en Hoy).
- `src/domain/machine.ts`, `src/db/machine.ts`, `src/ui/machine-card.tsx`, `src/ui/photo-files.ts`, `src/app/foto/[id].tsx`: foto, ajustes con nivel (4 de fábrica y propios) y nota de la máquina por variante, y visor con zoom.
- `src/app/cambiar-dia.tsx`: intercambiar, correr la semana, saltar hoy y sumar ejercicios de otro día.
- `src/domain/today.ts`, `src/db/today.ts`, `src/app/editar-hoy.tsx`, `src/ui/today-editor.tsx`, `today-notice.tsx`, `today-plan.tsx`: cambios de hoy (orden, cambiar, agregar, quitar, series, repeticiones, esfuerzo, descanso), también desde la hoja de cada ejercicio, y pasarlos a la rutina.
- `src/domain/day-draft.ts`, `src/db/routine-edit.ts`, `src/db/routines.ts`, `src/app/editar-dia/[id].tsx`, `editar-rutina/[id].tsx`, `mis-rutinas.tsx`, `src/ui/day-editor.tsx`, `src/ui/rotation-section.tsx`, `rotation-status.tsx`, `src/db/rotation.ts`: Mis rutinas (crear vacía o copia, copiar una de ejemplo, borrar, usar desde hoy o el lunes, turnar rutinas), días de cada rutina (agregar, duplicar, quitar) y editar un día para siempre. `src/db/saved-days.ts`, `usar-dia-guardado.tsx`, `saved-days-section.tsx`, `day-actions.tsx`: días guardados.
- `src/theme/index.ts`, `src/ui/primitives.tsx`: paleta, espaciado y tipografía; componentes base (texto, botón, chip, tarjeta, campo).
- `metro.config.js`: soporte de WebAssembly y cabeceras COOP/COEP para SQLite en web. `src/i18n/`: idioma actual (`useT()`, `texts()`) y textos por área en `es/` (el de referencia) y `en/`, unidos en `es.ts` y `en.ts`. `src/i18n/en/factory.ts` y `src/db/factory-names.ts`: nombres de fábrica en inglés y cómo se aplican al leer la base.
- `scripts/generate-icons.js` (`npm run icons`): genera ícono, Android adaptable, splash y favicon desde un único SVG; fuente en `assets/brand/icon.svg`.

## Decisiones
- 2026-12-20, idiomas español e inglés sin librerías: cada texto es una clave en `src/i18n/es.ts` y `en.ts` (funciones para plurales y datos); las pantallas usan `useT()`, que las redibuja al cambiar, y pasan `t` a las funciones que arman textos (con React Compiler, leer el idioma por dentro dejaría textos viejos); fuera de pantalla se usa `texts()`. Automático sigue al celular (español si está en español, si no inglés), con opción fija en Ajustes > Idioma (ajuste `language`). Se traduce lo fijo y lo de fábrica, no lo que escribe la persona. La base guarda en español lo que pone la app (ejercicios y variantes por su id; nombres de rutina, días y notas por su texto) y lo traduce al leerlo; al guardar, `storedText` lo devuelve a español, así sigue al idioma y la copia sirve en cualquiera. Un ejercicio o texto de rutina nuevo necesita su traducción en `en/factory.ts` (una prueba lo exige).
- 2026-12-20, un ejercicio por puesto y variantes solo de equipo: la migración 13 repartió los puestos mezclados en orden de la semana; la 14 pasó los agarres y posiciones a ejercicios propios (la variante conserva su id, así sus series, metas y fotos la siguen) y puso nombres en español, los más usados. `catalog-fixes.ts` repite estos arreglos al importar una copia vieja. El código de "elegir/alternar" sigue pero ya no se usa.
- 2026-12-20, el calendario no guarda nada: se calcula al abrirlo con las series guardadas (borrar series lo cambia). Qué tocaba cada día sale de la rutina usada esa semana (tabla `week_routine`, que se anota al abrir Hoy o Semana) con los cambios guardados; semanas de antes del 2026-12-21 usan la activa.
- 2026-12-20, los días guardados viven en una rutina oculta (`dias-guardados`) sin días de la semana, así se editan con Editar día. Usarlo una semana lo pone en `planned_day` de esa fecha y el día que tocaba queda saltado; la semana suma esos días a la rutina al cargar. Sus cambios de hoy no se ofrecen para la rutina.
- 2026-12-21, turno de rutinas (ajuste `rotation`, `src/domain/rotation.ts`): no guarda qué tocó cada semana, se calcula con el lunes de inicio, las semanas de cada rutina y las semanas repetidas; al abrir Hoy, Semana o Mis rutinas pone como activa la que toca. Elegir otra a mano lo apaga; borrar una la saca y lo reinicia con la de ahora.
- 2026-12-20, cambiar de rutina desde el próximo lunes queda programado (ajuste `next_routine`) y se aplica al abrir la app ese día; desde hoy, los días de la nueva que ya pasaron quedan saltados esta semana. Borrar una rutina o un día deja las series en el historial sin ejercicio programado. Agregar o duplicar un día en la rutina activa pregunta desde cuándo; quitarlo vale desde ya. Editar un día usa un borrador y un solo Guardar; elegir un día de la semana ocupado intercambia los dos días. En la rutina activa se pregunta si cuenta desde esta semana o desde el próximo lunes (este guarda las fechas de esta semana).
- 2026-12-20, el descanso elegido en la hoja (o con la barra) vale solo hoy, como series, repeticiones y esfuerzo, y se ofrece pasarlo a la rutina; antes se recordaba para siempre. La lista de Hoy muestra lo de hoy (series, esfuerzo, descanso elegido).
- 2026-12-20, foto de la máquina (una por variante, achicada a 1600 px en JPEG) guardada en la base en base64 y no como archivo: funciona igual en web y celular y viaja sola en la copia. Más fotos por variante no hacen falta: la nota de ajustes cubre el detalle (asiento, respaldo).
- 2026-12-20, copia de seguridad en un archivo JSON con todas las tablas; importar reemplaza todo (solo las columnas que existen, así sirven copias viejas) y guarda lo anterior en la base para deshacer. Aviso en Hoy a los 14 días con series nuevas. La copia automática llega con la nube en V3; al compilar la app propia, Android además respalda sus datos en Google Drive.
- 2026-12-20, récords por variante (la mejor fuerza estimada; la primera sesión no cuenta como récord). La lista de récords muestra primero la carga máxima. La meta se cumple levantando la carga de verdad (al menos 1 repetición) y la fecha límite es opcional; "a tiempo" se mide contra una línea recta desde el día en que se creó, con la carga más alta de ese día como punto de partida.
- 2026-12-20, la sugerencia de carga mira solo el peso de trabajo (la carga más alta) de las dos sesiones anteriores con esa variante: sube si todas las series programadas llegaron al tope, baja si dos veces seguidas alguna quedó bajo el mínimo.
- 2026-12-20, los cambios de hoy se guardan como la lista completa de ese día (day_item); un ejercicio agregado solo hoy no existe en la rutina y sus series van sin ejercicio programado hasta que se pase a la rutina. La pregunta "también en mi rutina" es un aviso que se va solo: si no se toca, queda solo hoy.
- 2026-12-19, los cambios de días se guardan por semana (lunes a domingo) encima de la rutina, que no se toca; un día con series no se mueve. La sesión queda ligada al día que toca hoy, aunque la serie sea de un ejercicio sumado.
- 2026-12-19, SQLite local-first (ADR 0001), ids estables de fábrica y UUID del usuario (0002), pesos en kg con unidad por variante (0003) y SQL explícito sin ORM (0004).
- 2026-12-19, un solo color de acento (#761414) reservado a superficies, bordes e iconos; nunca como color de texto, porque no tiene contraste suficiente sobre fondo oscuro. Alertas en ámbar; las del descanso usan el rojo de fondo con texto blanco.
- 2026-12-19, sobrecarga progresiva por doble progresión (todas las series en el tope del rango → subir el incremento mínimo de la variante) y fuerza estimada con Epley para gráficas, récords y metas.
- 2026-12-19, proyecto fuera de OneDrive: la sincronización degrada `node_modules`.
- 2026-12-19, el ejercicio programado indica el ejercicio, no la variante: la variante se elige en la sesión, así cambiar de máquina no obliga a editar la rutina.
- 2026-12-19, alternancia por sesión (no por semana ni por paridad de fecha): se propone la opción que no se hizo la vez anterior; sin historial, la primera.
- 2026-12-19, carga anotada como la ve la persona: total con barra; una mancuerna (con el total aparte) si la variante es par de mancuernas; lastre en peso corporal.
- 2026-12-19, una sesión por fecha local, creada con la primera serie; cada serie se guarda al tocar ✓, sin botón de terminar.
- 2026-12-19, temporizador guarda la hora de fin, no un contador: no se desfasa en segundo plano. Avisos con notificaciones locales programadas (funcionan en Expo Go); con la app abierta solo vibra para no duplicar. Ícono provisional "Ascenso"; se rehará con `generate-icons.js`.

## Estado
- **Funciona:** catálogo con variantes; rutina Arnold Split; Hoy con el día que toca y su progreso; hoja para anotar carga, repeticiones y en reserva por variante, con la vez anterior y la carga propuesta; corregir y borrar series; total de mancuernas; máximo y última vez en la ficha con conversión kg/lb. Temporizador de descanso con tiempo elegido por ejercicio, barra en todas las pantallas, avisos a 10 s y al final, modo manual en Ajustes. Mover días de la semana: intercambiar, correr, saltar, sumar ejercicios de otro día y aviso de días sin hacer. Editar hoy: orden, cambiar, agregar o quitar ejercicios y series/repeticiones, con opción de pasarlo a la rutina. Sugerencia de carga con peso ya puesto (o solo consejo, en Ajustes) y fuerza estimada. Pestaña Progreso: metas con barra y ritmo, récords por zona, gráfica (fuerza estimada o peso de trabajo) e historial con trofeos; aviso de nuevo récord con vibración. Copia de seguridad: exportar (guardar en Documentos/Gym o compartir), importar con resumen y deshacer, y aviso en Hoy. Foto de la máquina (cámara o galería, se puede eliminar), ajustes con flechas (asiento, respaldo, rodillo, polea/soporte y propios; pueden quedar vacíos) y nota por variante, en Hoy y en la ficha, con visor a pantalla completa y zoom. Verificado en web y con pruebas sobre SQLite real; el catálogo también en Android.
- **Sigue:** la próxima idea de `docs/ideas.md` (lo primero: mejorar textos e íconos). El turno de rutinas ya se probó en el celular.
- **Problemas conocidos:** no se pueden renombrar ni archivar ejercicios o variantes; el tema claro no se puede elegir; en web no hay avisos con la app cerrada; en web, dos pestañas a la vez no pueden abrir la misma base; sin permiso de alarmas exactas Android puede retrasar un poco el aviso.

## Actualizaciones
- 2026-12-21: turnar rutinas: eligen dos o más y la app cambia sola cada lunes; en Semana se ve la próxima y se puede repetir la de esta semana.
- 2026-12-21: cuatro rutinas de ejemplo nuevas (cuerpo completo, torso/pierna, push/pull/legs y la combinada), con los días de la semana que usa cada una.
- 2026-12-21: los nombres de la rutina, los días y las notas que trae la app cambian con el idioma aunque ya estén en uso.
- 2026-12-21: idioma, parte 3: ejercicios, variantes y rutina de ejemplo en inglés, y la búsqueda encuentra en español y en inglés.
- 2026-12-20/21: idioma, partes 1 y 2: Ajustes > Idioma (automático, español o inglés) y toda la app en inglés (pantallas, fechas, avisos).
- 2026-12-20: nombres de ejercicios en español (los más usados) y los agarres o posiciones como ejercicios propios (jalón neutro, remo agarre ancho, tríceps con barra, sentadilla goblet…), con su historial.
- 2026-12-20: un ejercicio por puesto (Pierna y Pecho/Espalda ya no mezclan ejercicios) y dos pesos muertos nuevos: sumo y piernas rígidas.
- 2026-12-20: calendario: el mes también en cuadritos pequeños, y opción "Solo entrenado y descanso" (en el calendario y en Ajustes).
- 2026-12-20: calendario: vista "Años" con cada año en una tira de cuadritos, del más nuevo al más viejo.
