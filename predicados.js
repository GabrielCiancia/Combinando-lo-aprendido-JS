/**
 * Paradigma lógico: cada predicado expresa una sola idea y devuelve true o false.
 * todas() evalúa en orden y corta en el primer fallo, por eso las condiciones
 * más restrictivas (como noEliminada) van primero.
 * @module predicados
 */
const { normalizarTexto, inicioDelDia } = require('./utilidades');

/** Estados que dan por cerrada una tarea. */
const CERRADAS = Object.freeze(['Terminada', 'Cancelada']);

/**
 * La tarea no fue eliminada lógicamente.
 * @param {import('./tarea').Tarea} t
 * @returns {boolean}
 */
const noEliminada = (t) => !t.eliminada;

/**
 * La tarea no está terminada ni cancelada.
 * @param {import('./tarea').Tarea} t
 * @returns {boolean}
 */
const estaAbierta = (t) => !CERRADAS.includes(t.estado);

/**
 * La tarea tiene el estado indicado.
 * @param {string} estado
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const tieneEstado = (estado) => (t) => t.estado === estado;

/**
 * La tarea tiene prioridad Alta.
 * @param {import('./tarea').Tarea} t
 * @returns {boolean}
 */
const esAltaPrioridad = (t) => t.prioridad === 'Alta';

/**
 * La tarea venció antes del día de referencia y sigue abierta.
 * Hoy todavía no cuenta como vencido.
 * @param {Date} ahora Momento de referencia.
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const estaVencida = (ahora) => {
  const hoy = inicioDelDia(ahora);
  return (t) => t.vencimiento !== null && t.vencimiento < hoy && estaAbierta(t);
};

/**
 * El título contiene el texto buscado, sin distinguir mayúsculas ni espacios.
 * @param {string} texto
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const contieneTexto = (texto) => {
  const buscado = normalizarTexto(texto);
  return (t) => normalizarTexto(t.titulo).includes(buscado);
};

/**
 * Comparte al menos una etiqueta con el origen.
 * @param {import('./tarea').Tarea} origen
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const compartenEtiqueta = (origen) => (t) =>
  t.etiquetas.some((e) => origen.etiquetas.includes(e));

/**
 * Es otra tarea y comparte etiqueta con el origen.
 * @param {import('./tarea').Tarea} origen
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const esRelacionadaCon = (origen) => (t) =>
  t.id !== origen.id && compartenEtiqueta(origen)(t);

/**
 * Conjunción de predicados, evaluados en orden con cortocircuito.
 * @param {...Function} predicados
 * @returns {(t: import('./tarea').Tarea) => boolean}
 */
const todas = (...predicados) => (t) => predicados.every((p) => p(t));

module.exports = {
  noEliminada,
  estaAbierta,
  tieneEstado,
  esAltaPrioridad,
  estaVencida,
  contieneTexto,
  esRelacionadaCon,
  todas,
};
