/**
 * Utilidades funcionales base (del código original del curso) y helpers generales.
 * Todas las funciones de este módulo son puras.
 * @module utilidades
 */

/**
 * Compone funciones de izquierda a derecha: pipe(f, g)(x) = g(f(x)).
 * @param {...Function} fns Funciones a encadenar.
 * @returns {Function} Función que aplica las funciones en orden.
 */
const pipe = (...fns) => (x) => fns.reduce((acc, f) => f(acc), x);

/**
 * Compone funciones de derecha a izquierda: compose(f, g)(x) = f(g(x)).
 * @param {...Function} fns Funciones a componer.
 * @returns {Function} Función que aplica las funciones en orden inverso.
 */
const compose = (...fns) => (x) => fns.reduceRight((acc, f) => f(acc), x);

/**
 * Congela un objeto o arreglo para impedir modificaciones.
 * @template T
 * @param {T} x Valor a congelar.
 * @returns {Readonly<T>} El mismo valor, congelado.
 */
const congelar = (x) => Object.freeze(x);

/**
 * Quita espacios al inicio y al final.
 * @param {string} texto
 * @returns {string}
 */
const recortar = (texto) => texto.trim();

/**
 * Pasa a minúsculas.
 * @param {string} texto
 * @returns {string}
 */
const minusculas = (texto) => texto.toLowerCase();

/**
 * Recorta y pasa a minúsculas, para comparar textos sin distinguir formato.
 * @param {string} texto
 * @returns {string}
 */
const normalizarTexto = compose(minusculas, recortar);

/**
 * Medianoche local del día de la fecha recibida.
 * @param {Date} fecha
 * @returns {Date}
 */
const inicioDelDia = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());

/**
 * Devuelve un resultado de validación según una condición. Centraliza la lógica
 * condicional de validación para no repetirla en cada parser.
 * @template T
 * @param {boolean} condicion Si es true, el resultado es exitoso.
 * @param {T} valor Valor del resultado exitoso.
 * @param {string} error Mensaje si la condición no se cumple.
 * @returns {{ok: true, valor: T} | {ok: false, error: string}}
 */
const validarCondicion = (condicion, valor, error) =>
  condicion ? { ok: true, valor } : { ok: false, error };

/**
 * Ejecuta la acción asociada a una clave en un mapa de acciones.
 * Reemplaza los switch y las cadenas de if por una búsqueda en una tabla.
 * @param {Object<string, Function>} acciones Mapa clave -> función.
 * @param {string} clave Clave validada previamente.
 * @param {...*} args Argumentos para la acción.
 * @returns {*} Lo que devuelva la acción.
 */
const despachar = (acciones, clave, ...args) => acciones[clave](...args);

module.exports = {
  pipe,
  compose,
  congelar,
  recortar,
  minusculas,
  normalizarTexto,
  inicioDelDia,
  validarCondicion,
  despachar,
};
