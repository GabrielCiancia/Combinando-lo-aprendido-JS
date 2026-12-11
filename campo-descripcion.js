/**
 * Campo de edición de la descripción.
 * @module campo-descripcion
 */
const { CampoEdicion } = require('./campo-edicion');
const V = require('./validaciones');
const { recortar } = require('./utilidades');

/** Subclase concreta: un espacio borra la descripción. */
class CampoDescripcion extends CampoEdicion {
  /**
   * @param {string} texto
   * @returns {{ok: boolean, valor?: string, error?: string}}
   */
  validar(texto) {
    return recortar(texto) === '' ? { ok: true, valor: '' } : V.parsearDescripcion(texto);
  }
}

module.exports = { CampoDescripcion };
