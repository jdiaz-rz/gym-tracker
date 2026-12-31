# Seguridad

Revisión completa del 2026-12-29, con las ocho áreas de OWASP MASVS como guía. Se repite antes de tener cuentas o servidor y antes de publicar.

| Área                 | Cómo está                                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Datos guardados      | En la carpeta privada de la app. Lo borrado se tapa con ceros (`secure_delete`), también los puntos del GPS. Las fotos del cuerpo van en su propia base, fuera de Google e iCloud. |
| Archivos de paso     | Las fotos achicadas y el GPX compartido se borran al usarlos; las copias e imágenes compartidas, al abrir la app una hora después.                                                 |
| Copia de datos       | Contraseña opcional (AES-256-GCM, PBKDF2 con 600.000 vueltas); sin ella, la app lo dice. La automática queda en Descargas/Fortka; en iPhone, en la carpeta que elija la persona.                                                  |
| Candado de las fotos | Huella, cara o PIN; se cierra al salir. En Android no salen en capturas; en iPhone se tapan al cambiar de app.                                                                     |
| Internet             | Solo el fondo del mapa (HTTPS), y solo si se prende. No hay cuentas, servidor, anuncios ni estadísticas.                                                                           |
| Entradas de afuera   | GPX y copias se revisan al leerlos y los valores nunca se pegan en el SQL. Los enlaces `gym://` abren pantallas; ninguno borra ni comparte datos.                                  |
| Permisos             | Sin micrófono ni ubicación permanente. Del reloj, solo leer.                                                                                                                       |
| Repositorio          | Sin claves ni datos personales en todo el historial. Las acciones de GitHub van fijadas y con permiso de solo leer.                                                                |
| Piezas de terceros   | `npm audit`: lo que queda solo corre al armar la app o en funciones que Fortka no usa (`css-select` de `react-native-svg`).                                                        |
