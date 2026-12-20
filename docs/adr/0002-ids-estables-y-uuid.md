# Ids de texto: estables para el catálogo de fábrica, UUID para datos del usuario

Los ejercicios y variantes de fábrica usan ids legibles y fijos (`press-banca`, `press-banca.barra`). Lo que crea el usuario usa UUID v4. No se usan claves autoincrementales.

Con los ids fijos, una migración futura puede ampliar el catálogo con `INSERT OR IGNORE` sin duplicar nada, y el historial de cada persona sigue apuntando al mismo ejercicio entre versiones de la app. Los UUID permiten crear registros en varios dispositivos sin coordinarse, que es lo que exige la sincronización de V3.

**Regla:** un id de fábrica publicado no se renombra ni se reutiliza. Para cambiar el nombre visible se edita `name`, nunca `id`.
