# Gym · registro de entrenamiento

> Nombre provisional. App móvil y web para anotar pesos y repeticiones, seguir una rutina semanal y recibir sugerencias de sobrecarga progresiva.

**Estado:** en desarrollo activo, una función a la vez. Uso personal hoy, diseñada para publicarse después.

## Qué hace hoy

- **Catálogo de 50 ejercicios** organizados por zona (pecho, espalda, hombros, brazos, piernas, core), con un buscador que ignora tildes y entiende nombres alternativos ("jalon", "hack", "remo v").
- **Variantes por ejercicio**, según la máquina o el equipo (por ejemplo, 3 máquinas de curl predicador más la polea). El historial irá separado por variante.
- **Kilos o libras por máquina**: anotas lo que dice la máquina y la app convierte. Internamente todo se guarda en kg.
- **Ejercicios y variantes propios**, con su músculo principal.
- Funciona **sin internet** y guarda los datos en el propio aparato.

## Hoja de ruta

| Versión | Contenido |
|---|---|
| **V1** (en curso) | ✅ Catálogo con variantes · Rutina semanal y pantalla "Hoy" · Anotar series y "la última vez" · Temporizador de descanso · Cambios sobre la marcha y mover/saltar días · Sugerencia de sobrecarga progresiva · Historial, gráficas y récords por zona · Meta de fuerza · Copia de seguridad |
| **V2** | Registro de molestias e indicaciones profesionales · Perfil · Semana de descarga · Máquinas en 3D · Rutina en modo ciclo |
| **V3** | Cuenta y sincronización en la nube · Health Connect · Plan premium con 3D personalizado |
| **V4** | Cuerpo 3D geométrico con rangos de fuerza por músculo |

## Tecnología

- **[Expo](https://expo.dev) SDK 58** (React Native 0.88 + React 19): una sola base de código para Android, iOS y web.
- **Expo Router**: navegación basada en archivos.
- **expo-sqlite**: base de datos local con migraciones versionadas, también en web (WebAssembly).
- **TypeScript** estricto, **Jest** para pruebas y **ESLint**.

## Cómo está organizada

```
src/
├── domain/   Reglas puras, sin pantallas ni base de datos (unidades, músculos y zonas, búsqueda). Con pruebas.
├── db/       Base de datos local: migraciones, catálogo inicial y acceso a datos.
├── ui/       Componentes visuales reutilizables.
├── theme/    Colores y medidas (escala de negros con acento rojo oscuro).
└── app/      Pantallas (Expo Router).
```

Algunas decisiones de diseño:

- **La lógica del dominio está separada de React y de SQLite.** Así se prueba con pruebas unitarias rápidas y se podrá reutilizar al sincronizar con un servidor.
- **Los ejercicios de fábrica tienen ids de texto fijos y los propios usan UUID.** Así el historial sobrevive a las actualizaciones del catálogo y se puede sincronizar en la nube más adelante.
- **Las migraciones son de solo agregar** (`PRAGMA user_version`): nunca se edita una migración ya publicada.
- El vocabulario del dominio (ejercicio, variante, sesión, serie…) está definido en [`CONTEXT.md`](CONTEXT.md).

## Ejecutar

```bash
npm install
npx expo start          # celular con Expo Go (escanear el QR)
npx expo start --web    # navegador
```

## Probar

```bash
npm test                # pruebas unitarias
npx tsc --noEmit        # tipos
npx expo lint           # estilo
```
