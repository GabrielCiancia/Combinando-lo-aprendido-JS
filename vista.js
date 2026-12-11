/**
 * Helpers de presentación: fechas, menús y estadísticas. No contiene reglas de negocio.
 * El formato de tareas está en las clases Formateador y sus subclases.
 * @module vista
 */
const { congelar } = require('./utilidades');

/** Texto que se muestra cuando un atributo no tiene valor. */
const SIN_DATOS = 'Sin datos';

/** Representación con estrellas de cada dificultad. */
const ESTRELLAS = congelar({ 'Fácil': '★☆☆', 'Medio': '★★☆', 'Difícil': '★★★' });

/**
 * Rellena un número con cero a la izquierda hasta dos dígitos.
 * @param {number} n
 * @returns {string}
 */
const dosDigitos = (n) => String(n).padStart(2, '0');

/**
 * Fecha en formato AAAA-MM-DD, en hora local.
 * @param {Date} f
 * @returns {string}
 */
const fechaCorta = (f) => `${f.getFullYear()}-${dosDigitos(f.getMonth() + 1)}-${dosDigitos(f.getDate())}`;

/**
 * Fecha y hora en formato AAAA-MM-DD HH:MM, en hora local.
 * @param {Date} f
 * @returns {string}
 */
const fechaHora = (f) => `${fechaCorta(f)} ${dosDigitos(f.getHours())}:${dosDigitos(f.getMinutes())}`;

/**
 * Texto del vencimiento de una tarea, o "Sin datos".
 * @param {import('./tarea').Tarea} t
 * @returns {string}
 */
const vencimientoTexto = (t) => (t.vencimiento === null ? SIN_DATOS : fechaCorta(t.vencimiento));

/**
 * Bloque de menú con título y opciones.
 * @param {string} titulo
 * @param {string[]} opciones
 * @returns {string}
 */
const formatearMenu = (titulo, opciones) => `\n===== ${titulo} =====\n${opciones.join('\n')}`;

/**
 * Opciones en una línea, numeradas desde 1.
 * @param {string[]} opciones
 * @returns {string}
 */
const formatearOpciones = (opciones) => opciones.map((o, i) => `${i + 1}) ${o}`).join('  ');

/**
 * Bloque de distribución con título y una línea por valor.
 * @param {string} titulo
 * @param {Array<{valor: string, cantidad: number, porcentaje: number}>} filas
 * @returns {string}
 */
const formatearDistribucion = (titulo, filas) =>
  [`-- ${titulo} --`, ...filas.map((f) => `${f.valor}: ${f.cantidad} (${f.porcentaje}%)`)].join('\n');

/**
 * Resumen estadístico completo.
 * @param {{total: number, porEstado: Array, porDificultad: Array}} e
 * @returns {string}
 */
const formatearEstadisticas = (e) =>
  [
    `Total de tareas: ${e.total}`,
    formatearDistribucion('Por estado', e.porEstado),
    formatearDistribucion('Por dificultad', e.porDificultad),
  ].join('\n');

module.exports = {
  SIN_DATOS,
  ESTRELLAS,
  fechaCorta,
  fechaHora,
  vencimientoTexto,
  formatearMenu,
  formatearOpciones,
  formatearEstadisticas,
};
