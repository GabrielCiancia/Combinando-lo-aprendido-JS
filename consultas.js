/**
 * Consultas, ordenamientos y estadísticas (funcional).
 * Funciones puras: no modifican la lista recibida y devuelven resultados nuevos.
 * @module consultas
 */
const { ESTADOS, DIFICULTADES } = require('./validaciones');
const P = require('./predicados');
const { pipe, congelar } = require('./utilidades');

/**
 * Crea un comparador numérico a partir de un extractor de valor.
 * @param {(t: import('./tarea').Tarea) => number} extractor
 * @returns {(a: import('./tarea').Tarea, b: import('./tarea').Tarea) => number} -1, 0 o 1.
 */
const comparar = (extractor) => (a, b) => {
  const x = extractor(a);
  const y = extractor(b);
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * Compara títulos en orden alfabético español, sin distinguir acentos ni mayúsculas.
 * @param {import('./tarea').Tarea} a
 * @param {import('./tarea').Tarea} b
 * @returns {number}
 */
const compararTitulos = (a, b) =>
  a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' });

/** Comparadores disponibles, indexados por campo. */
const COMPARADORES = congelar({
  titulo: compararTitulos,
  vencimiento: comparar((t) => (t.vencimiento === null ? Infinity : t.vencimiento.getTime())),
  creacion: comparar((t) => t.creacion.getTime()),
  dificultad: comparar((t) => DIFICULTADES.indexOf(t.dificultad)),
});

/**
 * Porcentaje redondeado a un decimal. Devuelve 0 si el total es 0.
 * @param {number} parte
 * @param {number} total
 * @returns {number}
 */
const porcentaje = (parte, total) =>
  total === 0 ? 0 : Math.round((parte / total) * 1000) / 10;

/**
 * Quita las tareas eliminadas lógicamente.
 * @param {import('./tarea').Tarea[]} tareas
 * @returns {import('./tarea').Tarea[]}
 */
const vigentes = (tareas) => tareas.filter(P.noEliminada);

/**
 * Crea un filtro a partir de un predicado.
 * @param {Function} predicado
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const filtrar = (predicado) => (tareas) => tareas.filter(predicado);

/**
 * Crea una función que devuelve una copia ordenada por el campo indicado.
 * @param {'titulo'|'vencimiento'|'creacion'|'dificultad'} campo
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const ordenarPor = (campo) => (tareas) => [...tareas].sort(COMPARADORES[campo]);

/**
 * Filtra tareas activas por estado.
 * @param {string} estado
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const filtrarPorEstado = (estado) => filtrar(P.todas(P.noEliminada, P.tieneEstado(estado)));

/**
 * Filtra tareas activas cuyo título contiene el texto.
 * @param {string} texto
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const buscarPorTitulo = (texto) => filtrar(P.todas(P.noEliminada, P.contieneTexto(texto)));

/**
 * Tareas activas de prioridad alta.
 * @param {import('./tarea').Tarea[]} tareas
 * @returns {import('./tarea').Tarea[]}
 */
const tareasAltaPrioridad = filtrar(P.todas(P.noEliminada, P.esAltaPrioridad));

/**
 * Tareas activas relacionadas con el origen (comparten etiqueta).
 * @param {import('./tarea').Tarea} origen
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const tareasRelacionadas = (origen) => filtrar(P.todas(P.noEliminada, P.esRelacionadaCon(origen)));

/**
 * Tareas activas vencidas a la fecha de referencia.
 * @param {Date} ahora
 * @returns {(tareas: import('./tarea').Tarea[]) => import('./tarea').Tarea[]}
 */
const tareasVencidas = (ahora) => filtrar(P.todas(P.noEliminada, P.estaVencida(ahora)));

/**
 * Cantidad y porcentaje de tareas por cada valor de un campo.
 * @param {'estado'|'dificultad'} campo
 * @param {string[]} valores Valores posibles, en orden de presentación.
 * @returns {(tareas: import('./tarea').Tarea[]) => Array<{valor: string, cantidad: number, porcentaje: number}>}
 */
const distribucion = (campo, valores) => (tareas) => {
  const total = tareas.length;
  return valores.map((valor) => {
    const cantidad = tareas.filter((t) => t[campo] === valor).length;
    return { valor, cantidad, porcentaje: porcentaje(cantidad, total) };
  });
};

/**
 * Estadísticas sobre tareas activas: total y distribuciones por estado y dificultad.
 * Se arma con pipe: primero filtra las vigentes y después calcula el resumen.
 * @type {(tareas: import('./tarea').Tarea[]) => Readonly<object>}
 */
const estadisticas = pipe(vigentes, (activas) =>
  congelar({
    total: activas.length,
    porEstado: distribucion('estado', ESTADOS)(activas),
    porDificultad: distribucion('dificultad', DIFICULTADES)(activas),
  })
);

/**
 * Próximo ID disponible: máximo actual más uno.
 * @param {import('./tarea').Tarea[]} tareas
 * @returns {number}
 */
const siguienteId = (tareas) => tareas.reduce((max, t) => Math.max(max, t.id), 0) + 1;

module.exports = {
  vigentes,
  ordenarPor,
  filtrarPorEstado,
  buscarPorTitulo,
  tareasAltaPrioridad,
  tareasRelacionadas,
  tareasVencidas,
  estadisticas,
  siguienteId,
};
