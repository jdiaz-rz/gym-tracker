# Ideas pendientes

Cambios e ideas que propuso Julián y todavía no se hacen. Al hacer una, se borra de aquí.

## Después de las versiones planeadas (V2, V3 y V4)

Julián decidió el 2026-12-21 dejarlas para cuando terminen las versiones.


## Mantener pulsado (2026-12-26, idea de Julián)

Hecho todo lo que se escogió: arrastrar para ordenar en Editar hoy, Editar día y los días en orden; sostener un ejercicio en Hoy para entrar a editar ya agarrándolo; sostener una serie guardada o una salida para corregirla, cambiarla o borrarla; y arrastrar un día en Semana a otra fecha. Correr − y + al sostenerlos no lo quiso.

Para otro gesto así: que se sepa que existe, con un botón que haga lo mismo o un texto que lo diga, porque un gesto escondido no se descubre solo.

## Widgets: lo que falta ver (2026-12-27)

- Lo agregado el 30 de diciembre (Hoy muy grande y hace días sin abrir) se vio en el celular simulado en todos los estados, en claro y oscuro. Falta en el S24, con su cuadrícula. Android reusa el widget ya dibujado: lo que se cambia en un estado (tamaño de letra, márgenes) hay que decirlo siempre, o se queda.
- Los del segundo diseño (2026-12-28) se vieron en el celular simulado: todos los estados, descansando, grabando y en pausa. Falta: con la app cerrada a la mitad de una salida, y en la cuadrícula de Samsung.

## Nuevo deporte (dejado para después el 29 de diciembre de 2026)

- Poder crear un deporte propio. Julián prefiere primero pulir lo que ya está y llevar la app a iPhone.

## Fortka en iPhone (lo preguntó el 27 de diciembre de 2026; el 29 pidió ir por ahí después de pulir)

- El simulador de iPhone solo corre en un Mac. Los Mac de GitHub Actions son gratis para repositorios públicos, y este lo es: ahí se podría compilar y ver en un iPhone simulado, sin cuenta de Apple. La receta ya está escrita (`scripts/iphone/` y `.github/workflows/iphone.yml`) y ya corrió dos veces (falta ver el tema claro). Lo que salga de ahí lo ve cualquiera: solo datos inventados.
- Para un iPhone de verdad hace falta la cuenta de Apple (99 dólares al año). Expo compila en la nube desde Windows (15 veces al mes gratis) y TestFlight la reparte; cada versión dura 90 días.
- Preparado el 29 de diciembre: identificador, permisos, GPS con la pantalla apagada, avisos, teclado y textos. El paquete de iPhone se arma en Windows (`npx expo export --platform ios`), pero nada se ha visto en un iPhone. La voz en las salidas se hizo el 31 de diciembre (`modules/voice/`): falta oírla en un iPhone de verdad, con música y con la pantalla apagada.
- Seguridad (`docs/seguridad.md`): la contraseña de la copia quedó hecha el 30 de diciembre; falta decidir si se corre la skill `security-audit` de Cloudflare (existe y es oficial: usa muchos agentes).
- Datos y permisos, hechos el 29 de diciembre. El correo de la app es fortka.app@gmail.com (`POLICY.email`). Antes de publicar: dirección y teléfono del responsable (los pide el Decreto 1377 de 2013), revisar con un abogado (también las condiciones de uso) y poner la política en una página web. Con cuentas: política nueva (sube la versión), en qué país se guarda y repetir la revisión de seguridad.
- Nombre «Fortka», revisado el 29 de diciembre: sin resultados en el registro de marcas de Colombia (SIPI, `*fortka*`), en App Store ni en Google Play. Parecidas en Colombia, todas de otras clases (suplementos, alimentos, abonos): FORTICAPS, FORTICAO, FORTICAN. `fortka.com` tiene dueño; `.app`, `.co`, `.fit` y `.com.co` parecen libres. Revisado otra vez el 31 de diciembre: sigue sin apps con ese nombre; en polaco antiguo quiere decir «puertica». En contra: hay muchas apps de gimnasio que empiezan igual (Forta, Fortis, Fortus, Fortabo) y FORTIS FITNESS es marca registrada en Estados Unidos. Otras opciones que peguen con el logo, sin apps y con `.app` libre: Ferrak, Ferroka y Tenzka (también `.com`), Kuspa y Alzak; falta mirarlas en SIPI. Julián decidió dejar Fortka (2026-12-31). Falta mirar marcas de otros países y, antes de publicar, registrar la marca (clases 9 y 41).
- En iPhone los datos del reloj salen de Apple Salud, no de Health Connect. Los Galaxy Watch4 y posteriores no funcionan con iPhone.
- Hecho el 30 de diciembre con `expo-widgets`: el descanso y la salida en la pantalla bloqueada y en la isla, y el widget de Hoy pequeño y mediano. El mismo día, con el diseño nuevo: Hoy grande, «Tu semana», «Tu salida» y los botones del descanso (−15, +15, Saltar; desde iOS 17). Todo se vio en el iPhone simulado esa noche, y la tarjeta se pone roja sola. La isla abierta ya se ve completa. «+15 s» también suma en la isla (visto el 31). Falta ver Tu salida mediano y Hoy grande ya puestos.
- Copia automática hecha el 30 de diciembre, en una carpeta que elige la persona (iCloud Drive o «En mi iPhone»). Falta verla en el iPhone simulado y, con iCloud Drive, en uno de verdad. Falta el reloj (Apple Salud).
