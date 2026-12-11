/**
 * Validaciones de entrada. Todas las funciones son puras.
 * Cada parser recibe texto y devuelve { ok: true, valor } o { ok: false, error }.
 * En edición: valor undefined = no modificar; null = borrar la fecha.
 * @module validaciones
 */
const { recortar, congelar, validarCondicion } = require('./utilidades');

/** Estados posibles de una tarea. */
const ESTADOS = congelar(['Pendiente', 'En Curso', 'Terminada', 'Cancelada']);
/** Dificultades posibles de una tarea. */
const DIFICULTADES = congelar(['Fácil', 'Medio', 'Difícil']);
/** Prioridades posibles de una tarea. */
const PRIORIDADES = congelar(['Alta', 'Media', 'Baja']);

const LIMITE_TITULO = 100;
const LIMITE_DESCRIPCION = 500;
const MASCARA_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const MENSAJE_FECHA = 'Fecha inválida, usá el formato AAAA-MM-DD.';

/**
 * Valida un título: no vacío y hasta LIMITE_TITULO caracteres.
 * @param {string} texto
 * @returns {{ok: boolean, valor?: string, error?: string}}
 */
const parsearTitulo = (texto) => {
  const limpio = recortar(texto);
  return validarCondicion(
    limpio.length > 0 && limpio.length <= LIMITE_TITULO,
    limpio,
    `El título no puede estar vacío ni pasar de ${LIMITE_TITULO} caracteres.`
  );
};

/**
 * Valida una descripción: hasta LIMITE_DESCRIPCION caracteres. Puede estar vacía.
 * @param {string} texto
 * @returns {{ok: boolean, valor?: string, error?: string}}
 */
const parsearDescripcion = (texto) => {
  const limpio = recortar(texto);
  return validarCondicion(
    limpio.length <= LIMITE_DESCRIPCION,
    limpio,
    `La descripción no puede pasar de ${LIMITE_DESCRIPCION} caracteres.`
  );
};

/**
 * Indica si año, mes y día forman una fecha real (rechaza 2026-02-30).
 * @param {number} anio
 * @param {number} mes Entre 1 y 12.
 * @param {number} dia
 * @returns {boolean}
 */
const esFechaReal = (anio, mes, dia) => {
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
};

/**
 * Valida una fecha AAAA-MM-DD. Texto vacío significa "sin fecha" (null).
 * @param {string} texto
 * @returns {{ok: boolean, valor?: Date|null, error?: string}}
 */
const parsearFecha = (texto) => {
  const limpio = recortar(texto);
  const [anio, mes, dia] = (MASCARA_FECHA.exec(limpio) ?? [null, '0', '0', '0']).slice(1).map(Number);
  return limpio === ''
    ? { ok: true, valor: null }
    : validarCondicion(esFechaReal(anio, mes, dia), new Date(anio, mes - 1, dia), MENSAJE_FECHA);
};

/**
 * Separa y normaliza etiquetas separadas por coma, sin duplicados.
 * @param {string} texto Por ejemplo "Final, JS, final".
 * @returns {{ok: true, valor: string[]}} Por ejemplo ["final", "js"].
 */
const parsearEtiquetas = (texto) => ({
  ok: true,
  valor: [...new Set(texto.split(',').map((e) => e.trim().toLowerCase()).filter((e) => e !== ''))],
});

/**
 * Crea un parser que elige una opción por su número (1-based).
 * @param {string[]} opciones Opciones disponibles.
 * @param {*} [porDefecto] Valor que se devuelve si el texto está vacío.
 * @returns {(texto: string) => {ok: boolean, valor?: *, error?: string}}
 */
const parsearOpcion = (opciones, porDefecto) => (texto) => {
  const limpio = recortar(texto);
  const elegida = opciones[Number(limpio) - 1];
  return limpio === '' && porDefecto !== undefined
    ? { ok: true, valor: porDefecto }
    : validarCondicion(elegida !== undefined, elegida, `Elegí un número entre 1 y ${opciones.length}.`);
};

/**
 * Crea un parser que acepta solo códigos de menú (sin distinguir mayúsculas).
 * @param {string[]} validas Códigos válidos en minúsculas.
 * @param {string} [mensaje] Mensaje de error.
 * @returns {(texto: string) => {ok: boolean, valor?: string, error?: string}}
 */
const parsearEnLista = (validas, mensaje = 'Opción inválida. Elegí una opción del menú.') => (texto) => {
  const limpio = recortar(texto).toLowerCase();
  return validarCondicion(validas.includes(limpio), limpio, mensaje);
};

/**
 * Crea un parser que acepta solo IDs de tareas activas.
 * @param {import('./tarea').Tarea[]} tareas Tareas activas.
 * @returns {(texto: string) => {ok: boolean, valor?: number, error?: string}}
 */
const parsearId = (tareas) => (texto) => {
  const id = Number(recortar(texto));
  return validarCondicion(
    tareas.some((t) => t.id === id),
    id,
    'No existe una tarea activa con ese id.'
  );
};

/**
 * Como parsearId, pero acepta 0 para volver.
 * @param {import('./tarea').Tarea[]} tareas Tareas activas.
 * @returns {(texto: string) => {ok: boolean, valor?: number, error?: string}}
 */
const parsearIdOCero = (tareas) => (texto) =>
  recortar(texto) === '0' ? { ok: true, valor: 0 } : parsearId(tareas)(texto);

module.exports = {
  ESTADOS,
  DIFICULTADES,
  PRIORIDADES,
  parsearTitulo,
  parsearDescripcion,
  parsearFecha,
  parsearEtiquetas,
  parsearOpcion,
  parsearEnLista,
  parsearId,
  parsearIdOCero,
};
