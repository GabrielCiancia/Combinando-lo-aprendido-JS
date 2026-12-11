/**
 * Formato de una línea por tarea, para listados.
 * @module formateador-linea
 */
const { Formateador } = require('./formateador');
const { ESTRELLAS, vencimientoTexto } = require('./vista');

/** Subclase concreta: una línea por tarea con id, estado, dificultad y vencimiento. */
class FormateadorLinea extends Formateador {
  /**
   * @param {import('./tarea').Tarea} t
   * @returns {string}
   */
  formatear(t) {
    return `[${t.id}] ${t.titulo} | ${t.estado} | ${ESTRELLAS[t.dificultad]} | vence: ${vencimientoTexto(t)}`;
  }
}

module.exports = { FormateadorLinea };
