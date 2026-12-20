# SQL explícito en vez de un ORM

El acceso a datos se escribe en SQL parametrizado sobre la API de expo-sqlite, con una capa fina de mapeo fila → tipo de dominio en `src/db/`. Las migraciones son una lista ordenada de funciones versionada con `PRAGMA user_version`.

Se descartó Drizzle ORM. Exige un paso de generación de migraciones y configuración adicional de Metro y Babel para importar archivos `.sql`, y con un esquema todavía pequeño ese coste no compensa. Al aislar el SQL en `src/db/`, el dominio no depende de cómo se persiste, y adoptar un ORM más adelante solo cambiaría esa carpeta.
