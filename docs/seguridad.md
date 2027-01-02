# Seguridad

Revisión completa del 2026-12-29, con las ocho áreas de OWASP MASVS como guía, y de la cuenta y lo agregado desde entonces el 2027-01-01. Se repite antes de publicar.

| Área                 | Cómo está                                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Datos guardados      | En la carpeta privada de la app. Lo borrado se tapa con ceros (`secure_delete`), también los puntos del GPS. Las fotos del cuerpo van en su propia base, fuera de Google e iCloud. |
| Archivos de paso     | Las fotos achicadas y el GPX compartido se borran al usarlos; las copias e imágenes compartidas, al abrir la app una hora después.                                                 |
| Copia de datos       | Contraseña opcional (AES-256-GCM, PBKDF2 con 600.000 vueltas); sin ella, la app lo dice. La automática queda en Descargas/Fortka; en iPhone, en la carpeta que elija la persona.                                                  |
| Candado de las fotos | Huella, cara o PIN; se cierra al salir. No salen en capturas de pantalla (en iPhone, falta comprobarlo en uno real); en iPhone además se tapan al cambiar de app.                                                                     |
| Internet             | El fondo del mapa, solo si se prende, y la cuenta, solo si se entra (HTTPS las dos). Sin anuncios ni estadísticas. |
| Entradas de afuera   | GPX y copias se revisan al leerlos y los valores nunca se pegan en el SQL. Los enlaces `gym://` abren pantallas; ninguno borra ni comparte datos.                                  |
| Permisos             | Sin micrófono ni ubicación permanente. Del reloj, solo leer.                                                                                                                       |
| Repositorio          | Sin claves ni datos personales en todo el historial. Las acciones de GitHub van fijadas y con permiso de solo leer.                                                                |
| Piezas de terceros   | `npm audit`: lo que queda solo corre al armar la app o en funciones que Fortka no usa (`css-select` de `react-native-svg`).                                                        |

## La cuenta y la nube (2027-01-01)

| Qué | Cómo está |
| --- | --- |
| Entrar | Solo con Google: ni correo y contraseña, ni teléfono, ni anónimo. El pase de Google lleva un número de un solo uso, y la app no ve la contraseña. |
| Sesión | En el almacén cifrado del celular, fuera de las copias y de la de Google. El pase de una hora vive solo en la memoria. |
| Servidor | Cada quien lee solo lo suyo y nadie escribe en las tablas directamente, solo con las funciones. Probado con personas inventadas (`fortka-servidor/pruebas/`) y desde afuera sin sesión. |
| Lo cerrado | AES-256-GCM con un código al azar de 100 bits, que nunca se manda. El nombre de las fotos no dice nada. |
| Lo abierto | El servidor lo puede leer, a propósito. Con el código, la app nota si alguien lo cambió; sin el código, solo recibe las tablas que ella misma pone ahí. |
| Ver el código o borrar la cuenta | Huella, cara o PIN. Ni al verlo ni al escribirlo sale en capturas. Quien tenga acceso total al celular lo podría leer de la base, igual que los datos. |
| Claves | En la app solo van las públicas. Ninguna secreta en los dos repositorios ni en su historial. |
| Otras apps | Solo pueden abrir pantallas con `gym://`. Lo más que hace un enlace es mover o deshacer el cambio del día, como el widget. |

Antes de dejar entrar a más personas:

- Un tope de espacio por persona y un freno a las subidas muy seguidas: hoy una cuenta podría llenar los 500 MB del plan gratis.
- Plan pago de Supabase (respaldo del servidor y que no se pause) y su contrato de datos.
- El borrado a los 2 años y la página web para borrar la cuenta.
