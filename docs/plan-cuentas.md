# Cuenta y copia en la nube

Acordado con Julián el 2026-12-31. Sirve para guardar los datos y recuperarlos en otro celular.

## Qué se acordó

- Entrenar nunca pide cuenta ni internet. La cuenta solo hace falta para lo que la necesita: la nube y, después, comparar con amigos y premium. Solo mayores de 18. (Apple puede rechazar una app que obliga a entrar sin necesitarlo: regla 5.1.1(v).)
- Se entra con Google; con Apple cuando haya cuenta de Apple. Con código al correo, después: necesita dominio. Se guarda el correo y un número interno, sin nombre ni foto.
- Supabase, en Estados Unidos (Virginia, `us-east-1`). El país no se cambia sin mudar todo.
- La copia tiene dos partes:
  - **Abierta:** ejercicios, rutinas, entrenos, metas, y la fecha, distancia y tiempo de las salidas. Vuelve con solo entrar.
  - **Cerrada con el código de recuperación:** peso, medidas, molestias, indicaciones, fecha de nacimiento y sexo, notas, recorridos, datos del reloj y fotos de las máquinas. Ni quien hizo la app la puede leer.
- Las fotos del cuerpo nunca se suben.
- Lo que no esté dicho que es abierto va cerrado (`OPEN` en `src/domain/cloud-parts.ts`).
- Quien pierde el código y tiene el celular lo vuelve a ver ahí. Quien pierde los dos recupera solo la parte abierta.
- Para ver el código o borrar la cuenta la app pide huella, cara o PIN. Entrar lo comprueba Google.
- Se sube al salir de la app, si algo cambió. Quedan las 3 últimas.
- A los 2 años sin entrar se borra lo de la nube, con un aviso al correo un mes antes. Lo del celular no se toca.
- Al entrar en otro celular se ofrece traer la copia. Desde ahí solo ese sube, y el anterior avisa.
- La cuenta se borra desde la app y desde una página web (lo piden las tiendas).
- Gratis para todos. Lo premium será otra cosa y se comprueba en el servidor.

No incluye: dos celulares a la vez, amigos, premium ni anuncios.

## Partes

1. Separar lo abierto de lo cerrado y el código de recuperación, dentro del celular. Hecha el 2026-12-31, sin pantallas todavía.
2. El servidor: Julián crea las cuentas de Supabase y Google. Su código va en un repositorio privado aparte (`C:\Proyectos\fortka-servidor`). Proyecto `fortka-pruebas` creado el 2026-12-31. Las copias van en tablas y no como archivos sueltos: así, al borrar la cuenta se va todo junto y el mismo servidor deja solo 3 y comprueba qué celular sube. El SQL ya está puesto y probado. «Entrar con Google» está prendido (un cliente Web y uno de Android) y la entrada con correo y contraseña, apagada. Hecha el 2026-12-31. Con solo el correo, Google deja entrar a cualquiera aunque la app esté en prueba: antes de pasarle a alguien un APK con cuentas, cerrar las cuentas nuevas en Supabase. Lo más simple hasta terminar la parte 5: armarlo sin `EXPO_PUBLIC_GOOGLE_CLIENT` en `.env`, y la cuenta no sale. El permiso de hoy dice que Fortka no tiene cuentas ni servidor.
3. Entrar, subir y recuperar, con datos inventados. Lo que no se ve, hecho el 2026-12-31: la sesión va en el llavero o almacén cifrado y no en la base; una app recién instalada no sube nada encima de lo que había hasta que la persona decide; si sube otro celular, este para. Las pantallas y el botón de Google, hechos el mismo día y probados en la web con una nube de mentira: entrar (Ajustes o bienvenida), código de recuperación, traer la copia con o sin código, dejar lo de este celular, y avisos; ya van con el diseño del tablero. El botón es un módulo propio con la pieza oficial de Google (Credential Manager): una biblioteca menos. En iPhone la cuenta no sale hasta tener cuenta de Apple; ahí el texto de Face ID tendrá que nombrar también el código. El 2027-01-01, con el APK 1.0.1 en el S24, Julián entró con Google de verdad y la copia subió; falta traerla en otro celular. Las fotos de las máquinas, aparte desde el 2027-01-01 (`sql/004-fotos-aparte.sql`, puesto y probado ese día, 16 de 16): cada una va cerrada con el código, sube una sola vez y el servidor borra las que ya no usa ninguna de las 3 copias; hasta 4 MB cada una. Dentro de la copia ocuparían el triple y no cabrían en sus 5 MB. La copia pasa a la versión 2, que la app 1.0.1 no sabe abrir.
4. Borrar la cuenta, política nueva (sube `POLICY.version`) y permiso, y borrar a los 2 años. «Borrar mi cuenta» hecha el 2027-01-01 en la app y probada en la web con la nube de mentira; en el servidor, `sql/002-borrar-cuenta.sql` puesto y probado el mismo día (12 de 12); falta probarla en el celular con el próximo APK. Borra a la persona, sus copias, sus sesiones y lo que el registro de entradas de Supabase guarda con su correo. «Borrar todos mis datos» también borra la cuenta, menos si la usa otro celular o si la sesión se cerró, y lo dice; va primero lo de la nube, y si no hay internet no se borra nada. Política, condiciones y permiso, hechos el 2027-01-01 y vistos en la web: entrar a la cuenta es un permiso aparte (`nube`), con su texto encima del botón; quien ya estaba adentro lo ve en el aviso general, y mientras no acepte no sube nada. El servidor guarda la versión aceptada y la fecha, antes que la primera copia. Al quitar el permiso de salud, las medidas o lo del reloj, la siguiente subida deja solo la última copia. Google manda también el nombre y la foto y Supabase los guardaba: `sql/003-permiso-y-nombre.sql` los quita y no los deja entrar más; también cierra `rls_auto_enable`. Puesto el 2027-01-01; desde afuera, sin cuenta, no deja llamar nada. Falta volver a entrar con Google en el celular. Los registros técnicos de Supabase duran 1 día en el plan gratis y 7 en Pro. Para cuando se publique (Julián, 2027-01-01): el correo un mes antes y el borrado a los 2 años, y la página web para borrar. La primera cuenta es del 2027-01-01, así que antes de diciembre de 2028 no hay a quién avisar, y la política no lo promete todavía: al hacerlo, sube de versión. El correo, con Resend (gratis hasta 3.000 al mes y 100 al día; exige dominio propio, que también sirve para las páginas web y el código al correo).
5. Revisión de seguridad. Hasta aquí no sube datos nadie más que Julián. Hecha el 2027-01-01: `docs/seguridad.md`.

## Lo que falta confirmar antes de publicar

- Supabase gratis se pausa tras una semana casi sin uso y, según sus términos, el contrato de protección de datos parece no cubrirlo. El plan pago cuesta desde 25 dólares al mes. Preguntarle a Supabase antes de que suba datos otra persona.
- La lista de países de la SIC que se leyó es la de 2017 (Circular 005: Estados Unidos está). En enero de 2026 salió otra norma sobre cláusulas modelo. Lo revisa un abogado.
- Una persona natural no se inscribe en el registro de bases de datos (Decreto 090 de 2018): confirmar que siga igual.
- Volver privado el código de la app: deja de ser portafolio y GitHub gratis alcanzaría para unas 2 pruebas de iPhone al mes.
- Google pide 12 personas probando 14 días seguidos a las cuentas personales nuevas.
