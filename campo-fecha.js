/**
 * Campo de edición del vencimiento.
 * @module campo-fecha
 */
const { CampoEdicion } = require('./campo-edicion');
const V = require('./validaciones');
const { recortar } = require('./utilidades');

/** Subclase concreta: un espacio borra el vencimiento (null). */
class CampoFecha extends CampoEdicion {
  /**
   * @param {string} texto
   * @returns {{ok: boolean, valor?: Date|null, error?: string}}
   */
  validar(texto) {
    return recortar(texto) === '' ? { ok: true, valor: null } : V.parsearFecha(texto);
  }
}

module.exports = { CampoFecha };
