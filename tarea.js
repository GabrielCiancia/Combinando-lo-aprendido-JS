/**
 * Entidad de dominio que representa una tarea (OOP).
 * Es inmutable: cualquier cambio devuelve una instancia nueva.
 * @module tarea
 */

/**
 * @typedef {object} DatosTarea
 * @property {number} id Identificador único.
 * @property {string} titulo Título, hasta 100 caracteres.
 * @property {string} [descripcion=''] Descripción, hasta 500 caracteres.
 * @property {string} [estado='Pendiente'] Uno de los estados válidos.
 * @property {string} [dificultad='Fácil'] Fácil, Medio o Difícil.
 * @property {string} [prioridad='Media'] Alta, Media o Baja.
 * @property {string[]} [etiquetas=[]] Etiquetas para relacionar tareas.
 * @property {Date} creacion Fecha de creación.
 * @property {Date} [ultimaEdicion] Última edición (por defecto, la creación).
 * @property {Date|null} [vencimiento=null] Fecha de vencimiento, si la hay.
 * @property {boolean} [eliminada=false] Marca de eliminación lógica.
 */

/**
 * Tarea del dominio. Expone solo lectura y comportamientos de cambio.
 */
class Tarea {
  /** @type {Readonly<object>} Atributos internos. Nunca se modifican después de crear. */
  #datos;

  /**
   * Crea una tarea a partir de sus atributos.
   * @param {DatosTarea} datos
   */
  constructor(datos) {
    this.#datos = Object.freeze({
      id: datos.id,
      titulo: datos.titulo,
      descripcion: datos.descripcion ?? '',
      estado: datos.estado ?? 'Pendiente',
      dificultad: datos.dificultad ?? 'Fácil',
      prioridad: datos.prioridad ?? 'Media',
      etiquetas: Object.freeze([...(datos.etiquetas ?? [])]),
      creacion: datos.creacion,
      ultimaEdicion: datos.ultimaEdicion ?? datos.creacion,
      vencimiento: datos.vencimiento ?? null,
      eliminada: datos.eliminada ?? false,
    });
  }

  /** @returns {number} Identificador único. */
  get id() { return this.#datos.id; }

  /** @returns {string} Título. */
  get titulo() { return this.#datos.titulo; }

  /** @returns {string} Descripción ('' si no tiene). */
  get descripcion() { return this.#datos.descripcion; }

  /** @returns {string} Estado actual. */
  get estado() { return this.#datos.estado; }

  /** @returns {string} Dificultad. */
  get dificultad() { return this.#datos.dificultad; }

  /** @returns {string} Prioridad. */
  get prioridad() { return this.#datos.prioridad; }

  /** @returns {readonly string[]} Etiquetas, inmutables. */
  get etiquetas() { return this.#datos.etiquetas; }

  /** @returns {Date} Fecha de creación. */
  get creacion() { return this.#datos.creacion; }

  /** @returns {Date} Fecha de la última edición. */
  get ultimaEdicion() { return this.#datos.ultimaEdicion; }

  /** @returns {Date|null} Fecha de vencimiento, o null. */
  get vencimiento() { return this.#datos.vencimiento; }

  /** @returns {boolean} true si la tarea fue eliminada lógicamente. */
  get eliminada() { return this.#datos.eliminada; }

  /**
   * Devuelve una copia con los cambios aplicados. La original no se modifica.
   * @param {Partial<DatosTarea>} cambios Campos a reemplazar.
   * @param {Date} ahora Momento de la edición, para "Última edición".
   * @returns {Tarea}
   */
  actualizar(cambios, ahora) {
    return new Tarea({ ...this.#datos, ...cambios, ultimaEdicion: ahora });
  }

  /**
   * Eliminación lógica: devuelve una copia marcada como eliminada.
   * @param {Date} ahora Momento de la eliminación.
   * @returns {Tarea}
   */
  eliminar(ahora) {
    return this.actualizar({ eliminada: true }, ahora);
  }

  /**
   * Representación plana, lista para guardar en JSON.
   * @returns {object}
   */
  aJSON() {
    return { ...this.#datos };
  }
}

module.exports = { Tarea };
