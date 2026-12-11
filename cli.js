/**
 * Interfaz de consola. Cada menú es una función que recibe el contexto
 * { preguntar, repo, tareas } y devuelve el contexto actualizado.
 * Las reglas de negocio están en validaciones, consultas y entidades.
 * @module cli
 */
const readline = require('readline');
const path = require('path');
const V = require('./validaciones');
const C = require('./consultas');
const vista = require('./vista');
const { Tarea } = require('./tarea');
const { RepositorioTareas } = require('./repositorio-tareas');
const { congelar, despachar } = require('./utilidades');
const { FormateadorLinea } = require('./formateador-linea');
const { FormateadorDetalle } = require('./formateador-detalle');
const { FormateadorResumen } = require('./formateador-resumen');
const { CampoTitulo } = require('./campo-titulo');
const { CampoDescripcion } = require('./campo-descripcion');
const { CampoOpcion } = require('./campo-opcion');
const { CampoFecha } = require('./campo-fecha');

/** Instancias de cada formateador. Cada una responde a formatear() según su subclase. */
const LINEA = new FormateadorLinea();
const DETALLE = new FormateadorDetalle();
const RESUMEN = new FormateadorResumen();

/** Campos editables, uno por atributo. Cada uno sabe validar su propio tipo. */
const CAMPOS_EDICION = congelar({
  titulo: new CampoTitulo(),
  descripcion: new CampoDescripcion(),
  estado: new CampoOpcion(V.ESTADOS),
  dificultad: new CampoOpcion(V.DIFICULTADES),
  vencimiento: new CampoFecha(),
});

const ARCHIVO = process.env.TAREAS_ARCHIVO || path.join(__dirname, 'tareas.json');

/** Etiqueta mostrada -> campo interno para ordenar. */
const ORDENES = congelar({
  'Alfabético': 'titulo',
  'Vencimiento': 'vencimiento',
  'Creación': 'creacion',
  'Dificultad': 'dificultad',
});

/** Filtros del menú "Ver mis tareas", indexados por opción. */
const FILTROS_VER = congelar({
  '1': { nombre: 'Todas las tareas', aplicar: C.vigentes },
  '2': { nombre: 'Pendientes', aplicar: C.filtrarPorEstado('Pendiente') },
  '3': { nombre: 'En curso', aplicar: C.filtrarPorEstado('En Curso') },
  '4': { nombre: 'Terminadas', aplicar: C.filtrarPorEstado('Terminada') },
  '5': { nombre: 'Canceladas', aplicar: C.filtrarPorEstado('Cancelada') },
});

const MENU_PRINCIPAL = congelar([
  '1) Ver mis tareas',
  '2) Buscar una tarea',
  '3) Agregar una tarea',
  '4) Consultas y estadísticas',
  '0) Salir',
]);

const MENU_VER = congelar([
  '1) Todas',
  '2) Pendientes',
  '3) En curso',
  '4) Terminadas',
  '5) Canceladas',
  '0) Volver',
]);

/** Error que indica que la entrada se cerró (por ejemplo, fin de un archivo redirigido). */
class EntradaCerrada extends Error {
  constructor() {
    super('Entrada cerrada.');
    this.name = 'EntradaCerrada';
  }
}

/**
 * Crea el lector de entrada. Usa el iterador asíncrono de readline, que no pierde
 * líneas que llegan juntas (por ejemplo, al redirigir la entrada).
 * @param {NodeJS.ReadableStream} input Fuente de entrada.
 * @returns {{preguntar: (texto: string) => Promise<string>, cerrar: () => void}}
 * @throws {EntradaCerrada} Si la entrada se cierra mientras se espera una respuesta.
 */
const crearLector = (input) => {
  const rl = readline.createInterface({ input, terminal: false });
  const lineas = rl[Symbol.asyncIterator]();
  return {
    preguntar: async (texto) => {
      process.stdout.write(texto);
      const { value, done } = await lineas.next();
      if (done) throw new EntradaCerrada();
      return value;
    },
    cerrar: () => rl.close(),
  };
};

/**
 * Pregunta hasta obtener una respuesta válida. Informa el error de cada intento.
 * @param {(texto: string) => Promise<string>} preguntar
 * @param {string} texto Pregunta a mostrar.
 * @param {Function} parser Parser que devuelve { ok, valor, error }.
 * @returns {Promise<*>} Valor validado.
 */
const pedirValido = async (preguntar, texto, parser) => {
  const resultado = parser(await preguntar(texto));
  return resultado.ok
    ? resultado.valor
    : (console.log(resultado.error), pedirValido(preguntar, texto, parser));
};

/**
 * Quita los campos sin cambio (undefined). Conserva null, que significa borrar.
 * @param {object} entradas
 * @returns {object}
 */
const armarCambios = (entradas) =>
  Object.fromEntries(Object.entries(entradas).filter(([, valor]) => valor !== undefined));

/**
 * Guarda la lista en el archivo y devuelve el contexto actualizado.
 * @param {object} ctx
 * @param {Tarea[]} tareas
 * @returns {object} Nuevo contexto.
 */
const guardar = (ctx, tareas) => {
  ctx.repo.guardar(tareas);
  return { ...ctx, tareas };
};

/**
 * Pide los datos de una tarea nueva, campo por campo.
 * @param {Function} preguntar
 * @returns {Promise<object>} Datos validados.
 */
const pedirDatosTarea = async (preguntar) => ({
  titulo: await pedirValido(preguntar, 'Título (máx 100): ', V.parsearTitulo),
  descripcion: await pedirValido(preguntar, 'Descripción (opcional, máx 500): ', V.parsearDescripcion),
  estado: await pedirValido(
    preguntar,
    `Estado ${vista.formatearOpciones(V.ESTADOS)} [Enter = Pendiente]: `,
    V.parsearOpcion(V.ESTADOS, 'Pendiente')
  ),
  dificultad: await pedirValido(
    preguntar,
    `Dificultad ${vista.formatearOpciones(V.DIFICULTADES)} [Enter = Fácil]: `,
    V.parsearOpcion(V.DIFICULTADES, 'Fácil')
  ),
  prioridad: await pedirValido(
    preguntar,
    `Prioridad ${vista.formatearOpciones(V.PRIORIDADES)} [Enter = Media]: `,
    V.parsearOpcion(V.PRIORIDADES, 'Media')
  ),
  etiquetas: await pedirValido(preguntar, 'Etiquetas separadas por coma (opcional): ', V.parsearEtiquetas),
  vencimiento: await pedirValido(preguntar, 'Vencimiento AAAA-MM-DD (opcional): ', V.parsearFecha),
});

/**
 * Muestra una lista y permite abrir el detalle de una tarea.
 * Después de cada detalle, vuelve a mostrar la lista.
 * @param {object} ctx Contexto actual.
 * @param {string} titulo Encabezado del listado.
 * @param {(tareas: Tarea[]) => Tarea[]} criterio Filtra y ordena las tareas a mostrar.
 * @param {string} mensajeVacio Texto si la lista queda vacía.
 * @returns {Promise<object>} Contexto actualizado.
 */
const listado = async (ctx, titulo, criterio, mensajeVacio) => {
  const lista = criterio(ctx.tareas);
  console.log(`\n-- ${titulo} (${lista.length}) --`);
  console.log(LINEA.formatearLista(lista, mensajeVacio));
  return lista.length === 0 ? ctx : seleccionarDetalle(ctx, titulo, criterio, mensajeVacio, lista);
};

/**
 * Pide el id de una tarea de la lista. 0 vuelve al menú anterior.
 * @param {object} ctx
 * @param {string} titulo
 * @param {Function} criterio
 * @param {string} mensajeVacio
 * @param {Tarea[]} lista Tareas mostradas.
 * @returns {Promise<object>}
 */
const seleccionarDetalle = async (ctx, titulo, criterio, mensajeVacio, lista) => {
  const id = await pedirValido(ctx.preguntar, 'Id para ver el detalle (0 = volver): ', V.parsearIdOCero(lista));
  return id === 0 ? ctx : listado(await menuDetalle(ctx, id), titulo, criterio, mensajeVacio);
};

/**
 * Muestra el detalle de una tarea y ejecuta la acción elegida (E, D o 0).
 * @param {object} ctx
 * @param {number} id
 * @returns {Promise<object>}
 */
const menuDetalle = async (ctx, id) => {
  const tarea = ctx.tareas.find((t) => t.id === id);
  console.log(DETALLE.formatear(tarea));
  const eleccion = await pedirValido(
    ctx.preguntar,
    'E = editar, D = eliminar, 0 = volver: ',
    V.parsearEnLista(['e', 'd', '0'])
  );
  return despachar(ACCIONES_DETALLE, eleccion, ctx, id);
};

/**
 * Pide confirmación y elimina lógicamente la tarea si se confirma.
 * @param {object} ctx
 * @param {number} id
 * @returns {Promise<object>}
 */
const confirmarEliminacion = async (ctx, id) => {
  const respuesta = await pedirValido(ctx.preguntar, '¿Eliminar esta tarea? (s/n): ', V.parsearEnLista(['s', 'n']));
  return respuesta === 'n' ? ctx : eliminarTarea(ctx, id);
};

/**
 * Marca la tarea como eliminada y guarda.
 * @param {object} ctx
 * @param {number} id
 * @returns {object}
 */
const eliminarTarea = (ctx, id) => {
  const ahora = new Date();
  console.log('Tarea eliminada.');
  return guardar(ctx, ctx.tareas.map((t) => (t.id === id ? t.eliminar(ahora) : t)));
};

/**
 * Edita los campos de una tarea. Enter no modifica; un espacio borra descripción o vencimiento.
 * Al terminar, vuelve al detalle con los datos actualizados.
 * @param {object} ctx
 * @param {number} id
 * @returns {Promise<object>}
 */
const menuEditar = async (ctx, id) => {
  const actual = ctx.tareas.find((t) => t.id === id);
  console.log('Enter = no modificar. Un espacio = borrar descripción o vencimiento.');
  const pedirCampo = (texto, campo) =>
    pedirValido(ctx.preguntar, texto, (respuesta) => CAMPOS_EDICION[campo].parsear(respuesta));
  const cambios = armarCambios({
    titulo: await pedirCampo(`Título [${actual.titulo}]: `, 'titulo'),
    descripcion: await pedirCampo('Descripción: ', 'descripcion'),
    estado: await pedirCampo(`Estado ${vista.formatearOpciones(V.ESTADOS)} [actual: ${actual.estado}]: `, 'estado'),
    dificultad: await pedirCampo(
      `Dificultad ${vista.formatearOpciones(V.DIFICULTADES)} [actual: ${actual.dificultad}]: `,
      'dificultad'
    ),
    vencimiento: await pedirCampo(`Vencimiento AAAA-MM-DD [actual: ${vista.vencimientoTexto(actual)}]: `, 'vencimiento'),
  });
  const ahora = new Date();
  const nuevoCtx = guardar(ctx, ctx.tareas.map((t) => (t.id === id ? t.actualizar(cambios, ahora) : t)));
  console.log('Tarea guardada.');
  return menuDetalle(nuevoCtx, id);
};

/**
 * Pide el orden y muestra las tareas del filtro elegido.
 * @param {object} ctx
 * @param {string} eleccion Opción del menú "Ver mis tareas".
 * @returns {Promise<object>}
 */
const listarSegunFiltro = async (ctx, eleccion) => {
  const orden = await pedirValido(
    ctx.preguntar,
    `Ordenar por ${vista.formatearOpciones(Object.keys(ORDENES))} [Enter = Alfabético]: `,
    V.parsearOpcion(Object.keys(ORDENES), 'Alfabético')
  );
  const { nombre, aplicar } = FILTROS_VER[eleccion];
  return listado(
    ctx,
    nombre,
    (tareas) => C.ordenarPor(ORDENES[orden])(aplicar(tareas)),
    'No hay tareas para esta condición.'
  );
};

/**
 * Menú "Ver mis tareas". Se repite hasta elegir 0.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const menuVerTareas = async (ctx) => {
  console.log(vista.formatearMenu('VER MIS TAREAS', MENU_VER));
  const eleccion = await pedirValido(ctx.preguntar, 'Opción: ', V.parsearEnLista(['0', '1', '2', '3', '4', '5']));
  return eleccion === '0' ? ctx : menuVerTareas(await listarSegunFiltro(ctx, eleccion));
};

/**
 * Busca tareas por título y muestra los resultados.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const menuBuscar = async (ctx) => {
  const texto = (await ctx.preguntar('Texto a buscar en los títulos (vacío = volver): ')).trim();
  return texto === ''
    ? ctx
    : listado(
        ctx,
        `Resultados para "${texto}"`,
        (tareas) => C.ordenarPor('titulo')(C.buscarPorTitulo(texto)(tareas)),
        `No se encontraron tareas con "${texto}".`
      );
};

/**
 * Agrega una tarea nueva con id, creación y última edición automáticos.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const accionAgregar = async (ctx) => {
  const datos = await pedirDatosTarea(ctx.preguntar);
  const ahora = new Date();
  const nueva = new Tarea({
    ...datos,
    id: C.siguienteId(ctx.tareas),
    creacion: ahora,
    ultimaEdicion: ahora,
  });
  console.log('Tarea guardada.');
  return guardar(ctx, [...ctx.tareas, nueva]);
};

/**
 * Lista las tareas que comparten etiqueta con una tarea de referencia.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const ejecutarRelacionadas = async (ctx) => {
  const activas = C.vigentes(ctx.tareas);
  console.log(RESUMEN.formatearLista(activas));
  const id = await pedirValido(ctx.preguntar, 'Id de la tarea de referencia: ', V.parsearId(activas));
  return listado(
    ctx,
    `Relacionadas con la tarea ${id}`,
    (tareas) => {
      const origen = tareas.find((t) => t.id === id);
      return origen ? C.ordenarPor('titulo')(C.tareasRelacionadas(origen)(tareas)) : [];
    },
    'No hay tareas relacionadas (comparten una etiqueta).'
  );
};

/**
 * Adapta un filtro para ordenar el resultado por título.
 * @param {(tareas: Tarea[]) => Tarea[]} filtro
 * @returns {(tareas: Tarea[]) => Tarea[]}
 */
const porTitulo = (filtro) => (tareas) => C.ordenarPor('titulo')(filtro(tareas));

/**
 * Consultas del menú "Consultas y estadísticas", indexadas por opción.
 * Cada entrada tiene un nombre visible y una acción que devuelve el contexto.
 */
const CONSULTAS = congelar({
  '1': {
    nombre: 'Estadísticas',
    ejecutar: async (ctx) => {
      console.log(vista.formatearEstadisticas(C.estadisticas(ctx.tareas)));
      return ctx;
    },
  },
  '2': {
    nombre: 'Tareas de prioridad alta',
    ejecutar: (ctx) => listado(ctx, 'Prioridad alta', porTitulo(C.tareasAltaPrioridad), 'No hay tareas de prioridad alta.'),
  },
  '3': {
    nombre: 'Tareas vencidas',
    ejecutar: (ctx) =>
      listado(
        ctx,
        'Vencidas',
        (tareas) => C.ordenarPor('vencimiento')(C.tareasVencidas(new Date())(tareas)),
        'No hay tareas vencidas.'
      ),
  },
  '4': { nombre: 'Tareas relacionadas a una tarea', ejecutar: (ctx) => ejecutarRelacionadas(ctx) },
});

const MENU_CONSULTAS = congelar([
  ...Object.entries(CONSULTAS).map(([clave, { nombre }]) => `${clave}) ${nombre}`),
  '0) Volver',
]);

/**
 * Menú "Consultas y estadísticas". Se repite hasta elegir 0.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const menuConsultas = async (ctx) => {
  console.log(vista.formatearMenu('CONSULTAS', MENU_CONSULTAS));
  const eleccion = await pedirValido(
    ctx.preguntar,
    'Opción: ',
    V.parsearEnLista(['0', ...Object.keys(CONSULTAS)])
  );
  return eleccion === '0' ? ctx : menuConsultas(await CONSULTAS[eleccion].ejecutar(ctx));
};

/**
 * Acciones del menú de detalle, indexadas por tecla.
 * @type {Object<string, Function>}
 */
const ACCIONES_DETALLE = congelar({
  e: (ctx, id) => menuEditar(ctx, id),
  d: (ctx, id) => confirmarEliminacion(ctx, id),
  '0': (ctx) => ctx,
});

/**
 * Acciones del menú principal, indexadas por opción.
 * @type {Object<string, Function>}
 */
const ACCIONES_PRINCIPAL = congelar({
  '1': menuVerTareas,
  '2': menuBuscar,
  '3': accionAgregar,
  '4': menuConsultas,
});

/**
 * Menú principal. Se repite hasta elegir 0.
 * @param {object} ctx
 * @returns {Promise<object>}
 */
const menuPrincipal = async (ctx) => {
  console.log(vista.formatearMenu('TAREAS', MENU_PRINCIPAL));
  const eleccion = await pedirValido(ctx.preguntar, 'Opción: ', V.parsearEnLista(['0', '1', '2', '3', '4']));
  return eleccion === '0' ? ctx : menuPrincipal(await despachar(ACCIONES_PRINCIPAL, eleccion, ctx));
};

/**
 * Mensaje a mostrar cuando termina la sesión por un error.
 * @param {Error} error
 * @returns {string}
 */
const mensajeDeError = (error) =>
  error instanceof EntradaCerrada
    ? '\nEntrada cerrada. Lo guardado hasta ahora se conserva.'
    : `Error: ${error.message}`;

/**
 * Punto de entrada: abre el archivo, ejecuta el menú principal y cierra la entrada.
 * @returns {Promise<void>}
 */
const main = async () => {
  const lector = crearLector(process.stdin);
  try {
    const repo = new RepositorioTareas(ARCHIVO);
    await menuPrincipal({ preguntar: lector.preguntar, repo, tareas: repo.cargar() });
    console.log('Chau!');
  } catch (error) {
    const esCierre = error instanceof EntradaCerrada;
    (esCierre ? console.log : console.error)(mensajeDeError(error));
    process.exitCode = esCierre ? 0 : 1;
  } finally {
    lector.cerrar();
  }
};

main();
