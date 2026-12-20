# Pesos persistidos en kg y unidad declarada por variante

En un mismo gimnasio conviven máquinas marcadas en libras y discos en kilos. Cada variante declara la unidad en que está marcado su equipo, y en ella se escribe y se muestra la carga, para que el usuario anote exactamente lo que ve sin hacer conversiones. Internamente toda carga se guarda en kg (`REAL`, sin redondear), y las gráficas, récords y metas se calculan siempre en kg, con independencia de la unidad de cada variante.

## Opciones consideradas

- **Guardar valor y unidad tal como se escriben:** obliga a convertir en cada consulta agregada y complica comparar variantes en las gráficas.
- **Una única unidad global para toda la app:** obliga a convertir mentalmente frente a las máquinas en libras, que es justo el error que se quiere evitar.

## Consecuencias

- La conversión 1 lb = 0,45359237 kg es exacta y la ida y vuelta conserva el valor (está cubierta por pruebas). El redondeo a un decimal solo se aplica al mostrar.
- El incremento mínimo se guarda en la unidad de la variante y se recalcula al cambiarla.
