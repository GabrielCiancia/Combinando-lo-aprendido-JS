/**
 * Clase abstracta: define cómo se presenta una tarea.
 * Las subclases deben sobreescribir formatear(). formatearLista() es un método
 * plantilla que usa formatear() de cada subclase (polimorfismo).
 * @module formateador
 */
class Formateador {
  constructor() {
    if (new.target === Formateador) {
      throw new TypeError('Formateador es abstracta: usá una subclase.');
    }
  }

  /**
   * Presenta una tarea. Debe ser sobreescrito por cada subclase.
   * @abstract
   * @param {import('./tarea').Tarea} _tarea
   * @returns {string}
   * @throws {Error} Si la subclase no lo implementa.
   */
  formatear(_tarea) {
    throw new Error(`${this.constructor.name} debe implementar formatear().`);
  }

  /**
   * Presenta una lista de tareas usando formatear() de la subclase.
   * @param {import('./tarea').Tarea[]} tareas
   * @param {string} [mensajeVacio] Texto si la lista está vacía.
   * @returns {string}
   */
  formatearLista(tareas, mensajeVacio = 'No hay tareas para mostrar.') {
    return tareas.length === 0 ? mensajeVacio : tareas.map((t) => this.formatear(t)).join('\n');
  }
}

module.exports = { Formateador };
