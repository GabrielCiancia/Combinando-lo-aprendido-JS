# Ejercicio Único: fundamentación de decisiones

## Estructura del proyecto

Todo está en una sola carpeta. Cada archivo tiene una responsabilidad.

| Archivo | Paradigma principal | Responsabilidad |
|---|---|---|
| `tarea.js` | OOP | Entidad `Tarea`, inmutable, con atributos privados y comportamiento (`actualizar`, `eliminar`). |
| `repositorio-tareas.js` | OOP | Lectura y escritura de `tareas.json`. Única clase con efectos sobre el archivo. |
| `validaciones.js` | Funcional y estructurado | Parsers puros que devuelven `{ ok, valor }` o `{ ok, error }`. |
| `predicados.js` | Lógico | Un predicado, una idea. `todas()` corta en el primer fallo. |
| `consultas.js` | Funcional | Filtros, ordenamientos, estadísticas y consultas. Funciones puras de orden superior. |
| `vista.js` | Estructurado | Convierte datos en texto. No calcula reglas. |
| `cli.js` | Estructurado | Menús e interacción. Delega la lógica en los otros módulos. |
| `utilidades.js` | Funcional | `pipe`, `compose`, `congelar`, `validarCondicion`, `despachar` y helpers de fechas. |
| `formateador.js` | OOP (abstracta) | Clase abstracta base de presentación. Define `formatear()` y el método plantilla `formatearLista()`. |
| `formateador-linea.js`, `formateador-detalle.js`, `formateador-resumen.js` | OOP (herencia) | Subclases concretas de `Formateador`. Cada una sobreescribe `formatear()`. |
| `campo-edicion.js` | OOP (abstracta) | Clase abstracta de campo editable. `parsear()` es el método plantilla: Enter no modifica; `validar()` lo implementa cada subclase. |
| `campo-titulo.js`, `campo-descripcion.js`, `campo-fecha.js`, `campo-opcion.js` | OOP (herencia) | Subclases concretas de `CampoEdicion`, una por tipo de atributo. |
| `pruebas.js` | Estructurado | 23 pruebas sin dependencias, incluido un flujo completo por consola. |

## Cumplimiento de la consigna de "Aplicando lo Aprendido 1"

- **Menú principal:** ver tareas, buscar, agregar y consultas. Opciones inválidas se informan y se vuelve a preguntar.
- **Ver mis tareas:** todas, pendientes, en curso, terminadas y canceladas (se agregó canceladas porque es un estado válido). Permite elegir el orden.
- **Listado:** después de listar, se elige un id para abrir el detalle o 0 para volver. Si no hay tareas, se avisa.
- **Detalle:** muestra todos los atributos. Los vacíos aparecen como "Sin datos". La dificultad se muestra con estrellas (★☆☆, ★★☆, ★★★). Con E se edita y con D se elimina.
- **Edición:** Enter no modifica un campo. Un espacio borra la descripción o el vencimiento. La fecha de creación no se puede editar. Se actualiza "Última edición" y se informa que la tarea se guardó.
- **Buscar:** busca en los títulos y muestra el mismo listado. Si no hay resultados, muestra un aviso.
- **Agregar:** los campos se piden por separado. Estado, dificultad y prioridad se eligen por número. La creación se carga automáticamente.
- **Bonus (funcionalidades estándar):**
  - Orden alfabético, por vencimiento, por creación o por dificultad, elegible al listar.
  - Dificultad con estrellas en el detalle.
  - Última edición.
  - Vencimiento al agregar y al editar.

## Requisitos del Ejercicio Único

1. **ID único:** numérico, asignado como máximo + 1.
2. **Eliminación lógica (soft delete):** la tarea queda con `eliminada: true`. Se eligió esta opción porque conserva el historial, permite recuperar datos y encaja con la inmutabilidad, ya que se crea una copia en lugar de quitar un elemento del array.
3. **Persistencia en `tareas.json`:** se escribe en un temporal y se renombra, así no queda un archivo a medio escribir. Un JSON dañado produce un error claro y no se sobrescribe.
4. **Ordenamiento:** por título (alfabético en español), vencimiento, creación y dificultad.
5. **Estadísticas:** total, y cantidad y porcentaje por estado y por dificultad. Se arman con `pipe`. Las eliminadas no cuentan.
6. **Consultas:** tareas de prioridad alta, tareas relacionadas a una tarea y tareas vencidas.
7. **Bonus de la consigna original:** implementados como se describe arriba.

## Decisiones de diseño y conflictos entre paradigmas

- **Inmutabilidad frente a OOP con estado.** La entidad `Tarea` no cambia. `actualizar` y `eliminar` devuelven una instancia nueva, y cada operación genera un array nuevo. Así se respeta la pureza funcional sin renunciar a los objetos.
- **Efectos secundarios.** No se puede evitar leer el teclado ni escribir el archivo. Esa impureza se concentra en `cli.js` y `repositorio-tareas.js`. El resto del código es puro, lo que cumple la proporción 70/30 de funciones puras.
- **Lógica frente a condicionales.** Las reglas son predicados de una sola idea, como `estaVencida` o `esRelacionadaCon`. Las condiciones más restrictivas van primero en `todas()`, por ejemplo `noEliminada`.
- **Menús sin `switch` largo.** Cada opción se asocia a una función en un mapa (`ACCIONES_PRINCIPAL`, `CONSULTAS`). Así se reducen los condicionales y se agregan opciones sin tocar la lógica de control.
- **Fechas en hora local.** La fecha `AAAA-MM-DD` se interpreta como medianoche local. Interpretarla en UTC haría que, en Argentina, una fecha se mostrara un día antes.
- **Vencida.** Una tarea está vencida cuando su día de vencimiento ya pasó y no está terminada ni cancelada. El día de vencimiento todavía no cuenta como vencido.
- **Prioridad.** La consigna pide "prioridad alta", pero la tabla de atributos sólo tiene dificultad. Se agregó `prioridad` (Alta, Media, Baja) como campo independiente.
- **Tareas relacionadas.** Son las que comparten al menos una etiqueta. Es una regla simple, explícita y fácil de justificar.
- **Recursión en los menús.** Los menús se repiten con recursión asíncrona, lo que evita variables mutables. En una sesión muy larga se acumulan promesas. Es una limitación conocida y no afecta el uso normal.

## Ejecución y pruebas

```
node cli.js       # programa
node pruebas.js   # pruebas
```

`tareas.json` se crea junto a los módulos la primera vez que se guarda una tarea. Para usar otra ruta, se define `TAREAS_ARCHIVO`.

## Medición de la proporción de funciones puras

Se midieron 98 funciones con nombre: funciones de nivel superior y métodos de clase, incluidos getters. Se contaron 21 impuras, porque hacen entrada/salida, usan el reloj o escriben en el archivo. Quedan **77 puras (78.6 %)**, por encima del 70 % que pide la consigna.

Las impuras están concentradas en dos archivos: `cli.js` (18, lectura de teclado, mensajes, guardado y el punto de entrada) y `repositorio-tareas.js` (3, lectura y escritura del archivo). El resto es puro. No se cuentan las funciones anónimas ni las auxiliares internas, por eso la cifra es una medida aproximada y no exacta.

## Condicionales

La lógica condicional se centralizó en helpers reutilizables, en lugar de repetirla en cada función:

- `validarCondicion` (en `utilidades.js`) resuelve todas las validaciones de los parsers.
- `despachar` (en `utilidades.js`) reemplaza los `switch` por búsquedas en mapas de acciones: `ACCIONES_PRINCIPAL`, `ACCIONES_DETALLE` y `CONSULTAS`.
- `conValorOpcional` (en `validaciones.js`) resuelve el comportamiento de "Enter no modifica" una sola vez para todos los campos de edición.

Quedan dos sentencias `if` (una en `crearLector` y otra en `exigir`), y el resto son expresiones ternarias. No se eliminaron del todo porque, en esos dos casos, un `if` que lanza una excepción es más claro que una alternativa sin condicional.

## Documentación

Todos los módulos, clases y funciones tienen JSDoc con propósito, parámetros, retorno y excepciones cuando corresponde. Las clases `Tarea` y `RepositorioTareas` documentan sus atributos, getters y métodos.

## Revisión manual

Se ejecutó la interfaz con entrada simulada y se revisaron el menú principal, el alta de una tarea, el listado con orden, el detalle con estrellas, la validación de opciones inválidas y la salida con "Chau!". La salida es legible y coincide con la consigna.


## Programación orientada a objetos: herencia, polimorfismo y abstracción

La consigna pide que una clase tenga una sola responsabilidad, que cada clase esté en su propio archivo, que se oculten los detalles internos, que exista reutilización entre clases relacionadas y que objetos distintos respondan de forma distinta al mismo mensaje. Esto se implementa así:

- **Clases abstractas.** `Formateador` y `CampoEdicion` no se pueden instanciar: si se intenta, lanzan un `TypeError` (se verifica con `new.target`). En JavaScript no hay interfaces ni clases abstractas nativas, así que se simulan con esta comprobación.
- **Herencia.** Tres subclases de `Formateador` (`FormateadorLinea`, `FormateadorDetalle`, `FormateadorResumen`) y cuatro de `CampoEdicion` (`CampoTitulo`, `CampoDescripcion`, `CampoFecha`, `CampoOpcion`) reutilizan el comportamiento común de la clase base.
- **Polimorfismo.** Todas las subclases de `Formateador` responden al mismo mensaje `formatear(tarea)`, pero cada una produce una salida distinta. El método `formatearLista()` de la clase base no conoce el formato concreto: llama a `formatear()` y cada subclase decide cómo presentar la tarea.
- **Método plantilla.** `CampoEdicion.parsear()` define el flujo común (Enter no modifica el campo) y delega en `validar()`, que cada subclase sobreescribe con sus reglas. Así no se repite la lógica de "Enter no modifica" en cada campo.
- **Sobreescritura.** Cada subclase sobreescribe `formatear()` o `validar()`. Si una subclase olvida hacerlo, la clase base lanza un error explícito, y eso se verifica en las pruebas.
- **Sobrecarga.** JavaScript no tiene sobrecarga de métodos por firma. Se usan parámetros opcionales (por ejemplo, `mensajeVacio` en `formatearLista`) para lograr un efecto similar sin ambigüedad.
- **Encapsulamiento.** `Tarea` y `RepositorioTareas` guardan sus atributos en campos privados (`#`) y exponen solo getters y métodos de cambio.
- **Un archivo por clase.** Cada clase tiene su archivo, como pide la consigna.

Los menús usan estas clases directamente. Por ejemplo, `CAMPOS_EDICION` tiene una instancia por atributo, y cada una valida su propio tipo sin que `cli.js` conozca las reglas.
