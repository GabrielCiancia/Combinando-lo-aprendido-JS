/**
 * Campo de edición del título.
 * @module campo-titulo
 */
const { CampoEdicion } = require('./campo-edicion');
const V = require('./validaciones');

/** Subclase concreta: título de 1 a 100 caracteres. */
class CampoTitulo extends CampoEdicion {
  /**
   * @param {string} texto
   * @returns {{ok: boolean, valor?: string, error?: string}}
   */
  validar(texto) {
    return V.parsearTitulo(texto);
  }
}

module.exports = { CampoTitulo };
