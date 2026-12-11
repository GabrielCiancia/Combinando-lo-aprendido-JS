/**
 * Campo de edición con opciones numeradas (estado o dificultad).
 * @module campo-opcion
 */
const { CampoEdicion } = require('./campo-edicion');
const V = require('./validaciones');

/** Subclase concreta: elige una opción por número. */
class CampoOpcion extends CampoEdicion {
  /**
   * @param {string[]} opciones Opciones válidas, en orden de presentación.
   */
  constructor(opciones) {
    super();
    /** @type {string[]} */
    this.opciones = opciones;
  }

  /**
   * @param {string} texto
   * @returns {{ok: boolean, valor?: string, error?: string}}
   */
  validar(texto) {
    return V.parsearOpcion(this.opciones)(texto);
  }
}

module.exports = { CampoOpcion };
