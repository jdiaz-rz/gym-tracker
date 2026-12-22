<img src="assets/brand/icon.svg" width="96" alt="Ícono de la app" />

# Gym · registro de entrenamiento

> Nombre provisional. App móvil y web para anotar pesos y repeticiones, seguir una rutina semanal y recibir sugerencias de sobrecarga progresiva.

**Estado:** en desarrollo activo, una función a la vez. Uso personal hoy, diseñada para publicarse después.

## Qué hace hoy

- **Catálogo de 50 ejercicios** organizados por zona (pecho, espalda, hombros, brazos, piernas, core), con un buscador que ignora tildes y entiende nombres alternativos ("jalon", "hack", "remo v").
- **Variantes por ejercicio**, según la máquina o el equipo (por ejemplo, 3 máquinas de curl predicador más la polea). El historial va separado por variante.
- **Kilos o libras por máquina**: anotas lo que dice la máquina y la app convierte. Internamente todo se guarda en kg.
- **Ejercicios y variantes propios**, con su músculo principal.
- **Rutina semanal precargada** (Arnold Split, lunes a sábado). La pantalla **Hoy** muestra directamente lo que toca: series, repeticiones, esfuerzo objetivo y descanso. Entiende biseries, ejercicios a elegir ("remo V o pull over") y ejercicios que se turnan de una sesión a otra.
- **Anotar series** tocando el ejercicio en Hoy: carga, repeticiones y repeticiones en reserva. Muestra **la vez anterior** y propone la carga; con mancuernas anotas una y ves el total. Hoy marca lo ya hecho.
- **Temporizador de descanso** que arranca solo al guardar una serie, con el tiempo que elijas por ejercicio. Avisa con vibración 10 s antes y al terminar, aunque el celular esté bloqueado.
- **Mover días de la semana**: intercambiar, correr la semana, saltar un día o sumar ejercicios de un día que quedó sin hacer. La rutina no cambia.
- **Foto de la máquina**: tómale foto a la máquina de tu gym (o elígela de la galería), ábrela en grande con zoom y guarda cómo la dejas: asiento, respaldo y demás niveles con flechas, más una nota.
- **Copia de seguridad**: exportar todos tus datos a un archivo, importarlo en otro celular (con opción de deshacer) y un aviso cada 14 días.
- **Progreso**: metas con barra y si vas a tiempo, récords por zona, gráfica de cada ejercicio (fuerza estimada o peso de trabajo), historial con trofeos y aviso de "¡Nuevo récord!".
- **Sugerencia de peso**: según la vez anterior propone subir, mantener o bajar (doble progresión), cuántas repeticiones esperar y tu fuerza estimada.
- **Editar hoy**: cambiar el orden, cambiar un ejercicio por otro, agregar o quitar uno y ajustar series o repeticiones, solo por hoy o también en la rutina.
- Funciona **sin internet** y guarda los datos en el propio aparato.

## Hoja de ruta

| Versión | Contenido |
|---|---|
| **V1** (lista) | ✅ Catálogo con variantes · ✅ Rutina semanal y pantalla "Hoy" · ✅ Anotar series y "la vez anterior" · ✅ Temporizador de descanso · ✅ Cambios sobre la marcha y mover/saltar días · ✅ Sugerencia de sobrecarga progresiva · ✅ Historial, gráficas y récords por zona · ✅ Metas · ✅ Copia de seguridad · ✅ Foto de la máquina con zoom |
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

### Decisiones de arquitectura

Cada decisión difícil de revertir queda registrada como ADR en [`docs/adr/`](docs/adr):

| ADR | Decisión |
|---|---|
| [0001](docs/adr/0001-persistencia-local-first-sqlite.md) | Persistencia local-first en SQLite: la app funciona sin conexión dentro del gimnasio |
| [0002](docs/adr/0002-ids-estables-y-uuid.md) | Ids estables para el catálogo de fábrica y UUID para los datos del usuario, pensando en sincronizar |
| [0003](docs/adr/0003-pesos-en-kg-unidad-por-variante.md) | Cargas guardadas en kg y unidad (kg/lb) declarada por variante |
| [0004](docs/adr/0004-sql-explicito-sin-orm.md) | SQL explícito con migraciones versionadas en vez de un ORM |

Otros principios:

- **El dominio no depende de React ni de SQLite.** Se prueba con pruebas unitarias rápidas y se podrá reutilizar del lado del servidor.
- **Las migraciones solo se agregan** (`PRAGMA user_version`): una migración publicada nunca se edita.
- **El lenguaje del dominio** (ejercicio, variante, sesión, serie…) está definido en [`CONTEXT.md`](CONTEXT.md), y el código usa esos mismos nombres.

### Desarrollo asistido por IA

El proyecto se desarrolla con [Claude Code](https://claude.com/claude-code) como asistente. El alcance, las decisiones de producto y de arquitectura y la validación de cada función están documentados en el repositorio: [`CLAUDE.md`](CLAUDE.md) (contexto y estado del proyecto), los ADR y el glosario. Cada función se entrega con pruebas y se verifica en el dispositivo antes de pasar a la siguiente.

## Ejecutar

```bash
npm install
npx expo start          # celular con Expo Go (escanear el QR)
npx expo start --web    # navegador
```

### Instalador para Android

```bash
npm run apk             # deja el APK firmado en apk/
```

Se arma en el propio PC (Windows), sin servicios en la nube. Necesita JDK 17, el SDK de Android con NDK 27.1 y CMake 3.22.1 y 3.30.5, y una llave de firma propia indicada en `.env`:

```
GYM_KEYSTORE_FILE=ruta/a/la/llave.jks
GYM_KEYSTORE_PASSWORD=...
GYM_KEY_ALIAS=...
```

## Probar

```bash
npm test                # pruebas unitarias
npx tsc --noEmit        # tipos
npx expo lint           # estilo
```
