/**
 * Pruebas del proyecto. Ejecutar con: node pruebas.js
 * Sin dependencias externas. Usa archivos temporales: no toca tareas.json.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const V = require('./validaciones');
const C = require('./consultas');
const vista = require('./vista');
const { Tarea } = require('./tarea');
const { RepositorioTareas } = require('./repositorio-tareas');
const { Formateador } = require('./formateador');
const { FormateadorLinea } = require('./formateador-linea');
const { FormateadorDetalle } = require('./formateador-detalle');
const { FormateadorResumen } = require('./formateador-resumen');
const { CampoEdicion } = require('./campo-edicion');
const { CampoTitulo } = require('./campo-titulo');
const { CampoDescripcion } = require('./campo-descripcion');
const { CampoOpcion } = require('./campo-opcion');
const { CampoFecha } = require('./campo-fecha');

const ahora = new Date(2026, 11, 2, 12, 0);
const crear = (datos) => new Tarea({ creacion: ahora, ...datos });

const pruebas = [];
const prueba = (nombre, fn) => pruebas.push({ nombre, fn });

prueba('parsearTitulo rechaza vacío y títulos de más de 100 caracteres', () => {
  assert.equal(V.parsearTitulo('   ').ok, false);
  assert.equal(V.parsearTitulo('x'.repeat(101)).ok, false);
  assert.equal(V.parsearTitulo('  Hola  ').valor, 'Hola');
});

prueba('parsearOpcion usa el valor por defecto con Enter y rechaza fuera de rango', () => {
  assert.equal(V.parsearOpcion(V.ESTADOS, 'Pendiente')('').valor, 'Pendiente');
  assert.equal(V.parsearOpcion(V.ESTADOS)('9').ok, false);
  assert.equal(V.parsearOpcion(V.ESTADOS)('2').valor, 'En Curso');
});

prueba('parsearFecha valida fechas reales en formato AAAA-MM-DD', () => {
  assert.equal(V.parsearFecha('').valor, null);
  assert.equal(V.parsearFecha('2026-02-30').ok, false);
  assert.equal(V.parsearFecha('05/12/2026').ok, false);
  const fecha = V.parsearFecha('2026-12-05').valor;
  assert.equal(fecha.getDate(), 5);
  assert.equal(fecha.getMonth(), 11);
});

prueba('parsearEnLista ignora mayúsculas y rechaza opciones fuera del menú', () => {
  assert.equal(V.parsearEnLista(['e', '0'])(' E ').valor, 'e');
  assert.equal(V.parsearEnLista(['e', '0'])('x').ok, false);
});

prueba('parsearIdOCero acepta 0 para volver', () => {
  const tareas = [crear({ id: 1, titulo: 'a' })];
  assert.equal(V.parsearIdOCero(tareas)('0').valor, 0);
  assert.equal(V.parsearIdOCero(tareas)('1').valor, 1);
  assert.equal(V.parsearIdOCero(tareas)('7').ok, false);
});

prueba('campos de edición: Enter no modifica, espacio borra, valor nuevo se acepta', () => {
  assert.equal(new CampoTitulo().parsear('').valor, undefined);
  assert.equal(new CampoDescripcion().parsear('').valor, undefined);
  assert.equal(new CampoDescripcion().parsear('   ').valor, '');
  assert.equal(new CampoDescripcion().parsear('hola').valor, 'hola');
  assert.equal(new CampoFecha().parsear('   ').valor, null);
  assert.equal(new CampoOpcion(V.ESTADOS).parsear('').valor, undefined);
  assert.equal(new CampoOpcion(V.ESTADOS).parsear('3').valor, 'Terminada');
});

prueba('las clases abstractas no se pueden instanciar', () => {
  assert.throws(() => new Formateador(), TypeError);
  assert.throws(() => new CampoEdicion(), TypeError);
});

prueba('herencia: cada subclase es un Formateador y un formateador responde a formatear()', () => {
  const formateadores = [new FormateadorLinea(), new FormateadorDetalle(), new FormateadorResumen()];
  assert.ok(formateadores.every((f) => f instanceof Formateador));
  assert.equal(typeof formateadores[0].formatearLista, 'function');
});

prueba('polimorfismo: el mismo mensaje formatear() produce salidas distintas por subclase', () => {
  const t = crear({ id: 1, titulo: 'Estudiar', dificultad: 'Difícil' });
  const salidas = [new FormateadorLinea(), new FormateadorDetalle(), new FormateadorResumen()]
    .map((f) => f.formatear(t));
  assert.equal(new Set(salidas).size, 3);
  assert.match(salidas[0], /★★★/);
  assert.equal(salidas[2], '[1] Estudiar');
});

prueba('sobreescritura obligatoria: una subclase sin formatear() lanza error', () => {
  class Incompleto extends Formateador {}
  assert.throws(() => new Incompleto().formatear(crear({ id: 1, titulo: 'a' })), /debe implementar formatear/);
});

prueba('método plantilla: formatearLista usa formatear() de la subclase', () => {
  const lista = [crear({ id: 1, titulo: 'a' }), crear({ id: 2, titulo: 'b' })];
  assert.equal(new FormateadorResumen().formatearLista(lista), '[1] a\n[2] b');
  assert.equal(new FormateadorResumen().formatearLista([], 'vacío'), 'vacío');
});

prueba('parsearEtiquetas normaliza y elimina duplicados', () => {
  assert.deepEqual(V.parsearEtiquetas(' A, b, a,').valor, ['a', 'b']);
});

prueba('actualizar y eliminar devuelven copias sin modificar la original', () => {
  const original = crear({ id: 1, titulo: 'a' });
  const cambiada = original.actualizar({ titulo: 'b' }, ahora);
  const borrada = original.eliminar(ahora);
  assert.equal(original.titulo, 'a');
  assert.equal(cambiada.titulo, 'b');
  assert.equal(original.eliminada, false);
  assert.equal(borrada.eliminada, true);
});

prueba('las etiquetas de una tarea son inmutables', () => {
  const t = crear({ id: 1, titulo: 'a', etiquetas: ['x'] });
  assert.throws(() => t.etiquetas.push('y'));
});

prueba('orden alfabético en español ignora acentos y mayúsculas', () => {
  const tareas = [
    crear({ id: 2, titulo: 'Zeta' }),
    crear({ id: 1, titulo: 'Árbol' }),
    crear({ id: 3, titulo: 'beta' }),
  ];
  assert.deepEqual(C.ordenarPor('titulo')(tareas).map((t) => t.id), [1, 3, 2]);
});

prueba('orden por vencimiento (sin fecha va al final)', () => {
  const tareas = [
    crear({ id: 1, titulo: 'a', vencimiento: new Date(2027, 0, 1) }),
    crear({ id: 2, titulo: 'b' }),
    crear({ id: 3, titulo: 'c', vencimiento: new Date(2026, 5, 1) }),
  ];
  assert.deepEqual(C.ordenarPor('vencimiento')(tareas).map((t) => t.id), [3, 1, 2]);
});

prueba('vencida = el día de vencimiento ya pasó (hoy todavía no vence)', () => {
  const tareas = [
    crear({ id: 1, titulo: 'ayer', vencimiento: new Date(2026, 11, 1) }),
    crear({ id: 2, titulo: 'hoy', vencimiento: new Date(2026, 11, 2) }),
    crear({ id: 3, titulo: 'mañana', vencimiento: new Date(2026, 11, 3) }),
  ];
  assert.deepEqual(C.tareasVencidas(ahora)(tareas).map((t) => t.id), [1]);
});

prueba('vencidas excluyen terminadas, canceladas y eliminadas', () => {
  const ayer = new Date(2026, 11, 1);
  const tareas = [
    crear({ id: 1, titulo: 'a', vencimiento: ayer }),
    crear({ id: 2, titulo: 'b', vencimiento: ayer, estado: 'Terminada' }),
    crear({ id: 3, titulo: 'c', vencimiento: ayer, estado: 'Cancelada' }),
    crear({ id: 4, titulo: 'd', vencimiento: ayer }).eliminar(ahora),
  ];
  assert.deepEqual(C.tareasVencidas(ahora)(tareas).map((t) => t.id), [1]);
});

prueba('tareas relacionadas comparten etiqueta y no incluyen la propia', () => {
  const origen = crear({ id: 1, titulo: 'a', etiquetas: ['final'] });
  const tareas = [
    origen,
    crear({ id: 2, titulo: 'b', etiquetas: ['final', 'js'] }),
    crear({ id: 3, titulo: 'c', etiquetas: ['otra'] }),
  ];
  assert.deepEqual(C.tareasRelacionadas(origen)(tareas).map((t) => t.id), [2]);
});

prueba('prioridad alta excluye eliminadas', () => {
  const tareas = [
    crear({ id: 1, titulo: 'a', prioridad: 'Alta' }),
    crear({ id: 2, titulo: 'b', prioridad: 'Alta' }).eliminar(ahora),
    crear({ id: 3, titulo: 'c', prioridad: 'Baja' }),
  ];
  assert.deepEqual(C.tareasAltaPrioridad(tareas).map((t) => t.id), [1]);
});

prueba('estadísticas: total y porcentajes, sin contar eliminadas', () => {
  const tareas = [
    crear({ id: 1, titulo: 'a', estado: 'Pendiente', dificultad: 'Fácil' }),
    crear({ id: 2, titulo: 'b', estado: 'Terminada', dificultad: 'Difícil' }),
    crear({ id: 3, titulo: 'c' }).eliminar(ahora),
  ];
  const e = C.estadisticas(tareas);
  assert.equal(e.total, 2);
  assert.equal(e.porEstado.find((f) => f.valor === 'Pendiente').porcentaje, 50);
  assert.equal(e.porDificultad.find((f) => f.valor === 'Difícil').cantidad, 1);
});

prueba('estadísticas sin tareas no dividen por cero', () => {
  const e = C.estadisticas([]);
  assert.equal(e.total, 0);
  assert.equal(e.porEstado[0].porcentaje, 0);
});

prueba('buscar por título ignora mayúsculas y espacios', () => {
  const tareas = [crear({ id: 1, titulo: 'Alfajor' }), crear({ id: 2, titulo: 'Beta' })];
  assert.deepEqual(C.buscarPorTitulo('  ALF ')(tareas).map((t) => t.id), [1]);
});

prueba('siguienteId es el máximo + 1', () => {
  assert.equal(C.siguienteId([]), 1);
  assert.equal(C.siguienteId([crear({ id: 7, titulo: 'a' })]), 8);
});

prueba('la vista muestra "Sin datos" y estrellas según la dificultad', () => {
  const texto = new FormateadorDetalle().formatear(crear({ id: 1, titulo: 'x', dificultad: 'Medio' }));
  assert.match(texto, /Sin datos/);
  assert.match(texto, /★★☆/);
});

prueba('el repositorio devuelve lista vacía si no hay archivo', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  try {
    assert.equal(new RepositorioTareas(path.join(dir, 'no.json')).cargar().length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

prueba('el repositorio guarda y vuelve a leer con fechas reales', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  try {
    const repo = new RepositorioTareas(path.join(dir, 't.json'));
    const vence = new Date(2026, 11, 5);
    repo.guardar([crear({ id: 1, titulo: 'a', vencimiento: vence, etiquetas: ['x'] })]);
    const [leida] = repo.cargar();
    assert.equal(leida.titulo, 'a');
    assert.ok(leida.vencimiento instanceof Date);
    assert.equal(leida.vencimiento.getTime(), vence.getTime());
    assert.deepEqual([...leida.etiquetas], ['x']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

prueba('flujo completo por consola: menús, búsqueda, edición, eliminación y opción inválida', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  const archivo = path.join(dir, 'tareas.json');
  const entrada = [
    '9',                                                    // opción inválida
    '3', 'Estudiar', '', '1', '1', '1', 'final, js', '2020-01-01',
    '3', 'Comprar', '', '', '', '', '', '',
    '1', '1', '', '0', '0',                                 // ver todas, volver
    '4', '1', '0',                                          // estadísticas, volver
    '2', 'estud', '1', 'e', '', ' ', '', '3', ' ', '0', '0', // buscar, editar, volver
    '1', '1', '', '2', 'd', 's', '0', '0', '0',             // ver, eliminar Comprar, salir
  ].join('\n') + '\n';
  try {
    const res = spawnSync(process.execPath, [path.join(__dirname, 'cli.js')], {
      input: entrada,
      env: { ...process.env, TAREAS_ARCHIVO: archivo },
      encoding: 'utf8',
    });
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /Opción inválida/);
    assert.match(res.stdout, /Total de tareas: 2/);
    assert.match(res.stdout, /Tarea guardada\./);
    assert.match(res.stdout, /Tarea eliminada\./);
    assert.match(res.stdout, /Chau!/);

    const guardadas = JSON.parse(fs.readFileSync(archivo, 'utf8'));
    const estudiar = guardadas.find((t) => t.id === 1);
    assert.equal(guardadas.length, 2);
    assert.equal(guardadas.find((t) => t.id === 2).eliminada, true);
    assert.equal(estudiar.titulo, 'Estudiar');
    assert.equal(estudiar.dificultad, 'Difícil');
    assert.equal(estudiar.vencimiento, null);
    assert.equal(estudiar.descripcion, '');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

let fallos = 0;
for (const { nombre, fn } of pruebas) {
  try {
    fn();
    console.log(`✔ ${nombre}`);
  } catch (error) {
    fallos++;
    console.log(`✘ ${nombre}\n    ${error.message.split('\n')[0]}`);
  }
}
console.log(fallos === 0
  ? `\nTodas las pruebas pasaron (${pruebas.length}).`
  : `\n${fallos} de ${pruebas.length} pruebas fallaron.`);
process.exitCode = fallos === 0 ? 0 : 1;
