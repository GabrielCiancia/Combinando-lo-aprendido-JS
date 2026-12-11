/**
 * Clase abstracta para un campo editable de una tarea.
 * parsear() es el método plantilla: Enter (texto vacío) no modifica el campo;
 * cualquier otro texto se valida con validar(), que cada subclase sobreescribe.
 * @module campo-edicion
 */
class CampoEdicion {
  constructor() {
    if (new.target === CampoEdicion) {
      throw new TypeError('CampoEdicion es abstracta: usá una subclase.');
    }
  }

  /**
   * Interpreta la respuesta del usuario.
   * @param {string} texto
   * @returns {{ok: boolean, valor?: *, error?: string}} valor undefined = no modificar.
   */
  parsear(texto) {
    return texto === '' ? { ok: true, valor: undefined } : this.validar(texto);
  }

  /**
   * Valida un texto no vacío. Debe ser sobreescrito por cada subclase.
   * @abstract
   * @param {string} _texto
   * @returns {{ok: boolean, valor?: *, error?: string}}
   * @throws {Error} Si la subclase no lo implementa.
   */
  validar(_texto) {
    throw new Error(`${this.constructor.name} debe implementar validar().`);
  }
}

module.exports = { CampoEdicion };
