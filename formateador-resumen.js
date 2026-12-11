/**
 * Formato compacto: solo id y título. Se usa en listas de referencia.
 * @module formateador-resumen
 */
const { Formateador } = require('./formateador');

/** Subclase concreta: "[id] título". */
class FormateadorResumen extends Formateador {
  /**
   * @param {import('./tarea').Tarea} t
   * @returns {string}
   */
  formatear(t) {
    return `[${t.id}] ${t.titulo}`;
  }
}

module.exports = { FormateadorResumen };
