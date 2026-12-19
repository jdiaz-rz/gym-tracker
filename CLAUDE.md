# Gym (nombre provisional)

## Qué es
- **Hace:** muestra la rutina del día, deja anotar peso y repeticiones por serie y recomienda cuándo subir de peso.
- **La uso en:** celular (Android primero) y PC (web).
- **Para quién:** uso personal por ahora; preparada para publicar después (con premium).
- **Primera versión:** rutina semanal + pantalla Hoy, anotar series con variantes, kg/lb por máquina, temporizador, cambios sobre la marcha, mover/saltar día, recomendación de sobrecarga, historial/gráficas/récords por zona, meta (100 kg banca), copia de seguridad, foto con zoom.
- **No incluye por ahora:** V2 molestias/lesiones, perfil, descarga, 3D de máquinas (Sculta), modo ciclo. V3 cuenta/nube (Supabase), Health Connect, premium con Lupa, publicar. V4 cuerpo 3D con rangos.

## Cómo está hecha
- **Tecnología:** Expo SDK 58 (React Native + web), Expo Router, expo-sqlite (datos en el aparato), TypeScript.
- **Ejecutar:** `npx expo start` (celular con Expo Go) · `npx expo start --web` (PC)
- **Probar:** `npm test` · `npx tsc --noEmit` · `npx expo lint`

## Mapa
- `CONTEXT.md`: glosario del dominio (usar estos nombres en código y conversación).
- `src/app/`: pantallas (Expo Router). `(tabs)/` = pestañas.
- `src/domain/`: reglas puras sin pantalla ni base de datos (unidades, músculos y zonas). Con pruebas.
- `src/db/`: base de datos local: `migrations.ts` (tablas y versiones), `catalog-seed.ts` (ejercicios iniciales), `catalog.ts` (leer/guardar catálogo).
- `src/theme/`: colores y medidas.
- `src/ui/primitives.tsx`: piezas visuales reutilizables (texto, botón, chip, tarjeta, campo).
- `metro.config.js`: ajustes para que la base de datos funcione en web.

## Decisiones
- 2026-12-19, proyecto en `C:\Proyectos\gym` fuera de OneDrive: OneDrive daña/ralentiza `node_modules`.
- 2026-12-19, datos solo en el aparato (SQLite) en V1, ids de texto para poder sincronizar con la nube en V3.
- 2026-12-19, pesos guardados en kg y mostrados en la unidad de cada variante o la preferida: anotas lo que ves en la máquina.
- 2026-12-19, colores negro/blanco con rojo oscuro de acento; alertas en ámbar para no confundirlas con el acento.
- 2026-12-19, sobrecarga: regla de rangos (todas las series al tope → subir) + fuerza estimada Epley para gráficas/récords.

## Estado
- **Funciona:** función 1: pestañas Hoy y Ejercicios, catálogo de 50 ejercicios por zona con buscador, detalle con variantes (kg/lb por máquina, salto mínimo, variante por defecto), crear ejercicios y variantes propios. Probado en web; falta probar en el celular.
- **Sigue:** función 2: cargar la rutina Arnold Split (semanal, opciones, alternancia, biseries) y mostrar el día en Hoy.
- **Problemas conocidos:** aún no se pueden borrar ni renombrar ejercicios/variantes. El modo claro existe en colores pero no hay botón para elegirlo.

## Actualizaciones
- 2026-12-19: función 1 lista: catálogo con variantes, kg/lb por máquina y ejercicios propios.
- 2026-12-19: se creó el proyecto y se acordó el plan.
