/**
 * Persistencia (OOP). Única clase que accede al sistema de archivos.
 * Escribe en un archivo temporal y lo renombra, para no dejar datos a medio escribir.
 * @module repositorio-tareas
 */
const fs = require('fs');
const { Tarea } = require('./tarea');
const { congelar } = require('./utilidades');

/** Campos que se guardan como texto y se reconstruyen como Date. */
const CAMPOS_FECHA = congelar(['creacion', 'ultimaEdicion', 'vencimiento']);

/**
 * Reviver para JSON.parse: convierte las fechas guardadas como texto en Date.
 * @param {string} clave
 * @param {*} valor
 * @returns {*}
 */
const revivir = (clave, valor) =>
  CAMPOS_FECHA.includes(clave) && valor !== null ? new Date(valor) : valor;

/**
 * Lanza un error si la condición no se cumple.
 * @param {boolean} condicion
 * @param {string} mensaje
 * @throws {Error} Si la condición es falsa.
 */
const exigir = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje);
};

/**
 * Lee y valida el contenido del archivo JSON.
 * @param {string} ruta
 * @returns {object[]} Datos crudos de cada tarea.
 * @throws {Error} Si el JSON es inválido o no es una lista.
 */
const leerDatos = (ruta) => {
  let datos;
  try {
    datos = JSON.parse(fs.readFileSync(ruta, 'utf8'), revivir);
  } catch (error) {
    throw new Error(`No se pudo leer ${ruta}: ${error.message}`);
  }
  exigir(Array.isArray(datos), `${ruta} no tiene el formato esperado (se esperaba una lista).`);
  return datos;
};

class RepositorioTareas {
  /** @type {string} Ruta del archivo JSON. */
  #ruta;

  /**
   * @param {string} ruta Archivo donde se guardan las tareas.
   */
  constructor(ruta) {
    this.#ruta = ruta;
  }

  /**
   * Lee las tareas del archivo. Si el archivo no existe, devuelve una lista vacía.
   * @returns {ReadonlyArray<Tarea>}
   * @throws {Error} Si el archivo existe pero está dañado.
   */
  cargar() {
    return fs.existsSync(this.#ruta)
      ? congelar(leerDatos(this.#ruta).map((d) => new Tarea(d)))
      : congelar([]);
  }

  /**
   * Guarda la lista completa. Escribe en un temporal y luego lo renombra.
   * @param {Tarea[]} tareas
   * @returns {void}
   */
  guardar(tareas) {
    const json = JSON.stringify(tareas.map((t) => t.aJSON()), null, 2);
    const temporal = `${this.#ruta}.tmp`;
    fs.writeFileSync(temporal, json, 'utf8');
    fs.renameSync(temporal, this.#ruta);
  }
}

module.exports = { RepositorioTareas };
