# La copia en la nube va en dos partes: una abierta y otra cerrada con un código

Los entrenos se guardan de forma que el servidor los puede leer; el peso, las molestias, las notas y los recorridos van cerrados con una llave que solo tiene la persona.

**Alternativas:**

- **Todo cerrado:** nadie más lo lee, pero quien pierde el celular y el código pierde todo, justo cuando necesita la copia. Tampoco dejaría comparar niveles entre amigos.
- **Todo abierto:** se recupera siempre, a cambio de responder por los datos de salud y por dónde vive cada persona si alguien entra al servidor.

**Regla:** una tabla o columna nueva va cerrada hasta que se escriba en `OPEN` (`src/domain/cloud-parts.ts`). Una prueba falla si hay una sin clasificar. Pasar algo de cerrado a abierto exige cambiar la política y volver a pedir permiso.
