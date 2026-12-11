/**
 * Formato de detalle completo de una tarea.
 * @module formateador-detalle
 */
const { Formateador } = require('./formateador');
const { SIN_DATOS, ESTRELLAS, vencimientoTexto, fechaHora } = require('./vista');

/**
 * Línea de detalle con etiqueta alineada.
 * @param {string} etiqueta
 * @param {*} valor
 * @returns {string}
 */
const fila = (etiqueta, valor) => `${(etiqueta + ':').padEnd(16)}${valor}`;

/** Subclase concreta: todos los atributos, con "Sin datos" para los vacíos. */
class FormateadorDetalle extends Formateador {
  /**
   * @param {import('./tarea').Tarea} t
   * @returns {string}
   */
  formatear(t) {
    return [
      fila('ID', t.id),
      fila('Título', t.titulo),
      fila('Descripción', t.descripcion === '' ? SIN_DATOS : t.descripcion),
      fila('Estado', t.estado),
      fila('Dificultad', `${ESTRELLAS[t.dificultad]}  (${t.dificultad})`),
      fila('Prioridad', t.prioridad),
      fila('Vencimiento', vencimientoTexto(t)),
      fila('Etiquetas', t.etiquetas.length === 0 ? SIN_DATOS : t.etiquetas.map((e) => `#${e}`).join(' ')),
      fila('Creación', fechaHora(t.creacion)),
      fila('Última edición', fechaHora(t.ultimaEdicion)),
    ].join('\n');
  }
}

module.exports = { FormateadorDetalle };
