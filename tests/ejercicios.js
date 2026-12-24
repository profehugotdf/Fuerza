// node tests/ejercicios.js — progreso por ejercicio, 1RM, récords, progresión y resumen semanal
const fs = require('fs'), assert = require('assert');
const h = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const rec = h.slice(h.indexOf('/*RECUP-INI*/'), h.indexOf('/*RECUP-FIN*/'));
const ej = h.slice(h.indexOf('/*EJER-INI*/'), h.indexOf('/*EJER-FIN*/'));
const A = new Function(rec + ej + '; return {e1rmEstimado,historialEjercicio,recordsEjercicio,sugerirProgresion,inicioSemanaDomingo,resumenSemanalFuerza,diasEntreISO};')();
const norm = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const S = (cant, valor) => ({ cantidad: cant, valor });
const E = (nombre, series, extra) => Object.assign({ nombre, tipo: 'reps', carga: 'peso', series }, extra || {});

// e1RM
assert.strictEqual(A.e1rmEstimado(100, 1), 100);
assert.ok(Math.abs(A.e1rmEstimado(80, 10) - 106.6667) < 1e-3);
assert.strictEqual(A.e1rmEstimado(80, 13), null, 'más de 12 reps no es confiable');
assert.strictEqual(A.e1rmEstimado(0, 5), null); assert.strictEqual(A.e1rmEstimado(50, 0), null);

const ses = [
  { id: 'c', fecha: '2026-12-10', duracionMin: 50, tss: 40, ejercicios: [E('Sentadilla', [S(8, 60), S(8, 60), S(6, 70)]), E('Plancha', [S(60, null)], { tipo: 'tiempo', carga: 'rpe' })] },
  { id: 'a', fecha: '2026-11-20', duracionMin: 45, tss: 30, ejercicios: [E('sentadilla ', [S(10, 50), S(10, 50)])] },
  { id: 'd', fecha: '2026-12-22', duracionMin: 40, tss: 35, ejercicios: [E('Sentadilla', [S(12, 60), S(12, 60), S(12, 60)]), E('Press', [S(0, null)])] },
  { id: 'e', fecha: '2026-12-23', duracionMin: 30, tss: 20, ejercicios: [E('Sentadilla', [S(0, null)])] }, // en vivo sin datos: no cuenta
];
const hist = A.historialEjercicio(ses, 'SENTADILLA', norm);
assert.deepStrictEqual(hist.map(x => x.fecha), ['2026-11-20', '2026-12-10', '2026-12-22'], 'ordenado y sin la sesión vacía');
assert.strictEqual(hist[1].mejorKg, 70); assert.strictEqual(hist[1].repsDelMejor, 6);
assert.strictEqual(hist[1].volumenKg, 60 * 16 + 70 * 6);
assert.ok(Math.abs(hist[1].e1rm - 84) < 0.1, 'e1rm de 70×6 = 84: ' + hist[1].e1rm);
assert.deepStrictEqual(A.historialEjercicio(ses, 'Plancha', norm), [], 'ejercicio por tiempo: sin historial de carga');
assert.deepStrictEqual(A.historialEjercicio(ses, '', norm), []);

// récords
const r = A.recordsEjercicio(hist);
assert.strictEqual(r.pesoMax.valor, 70); assert.strictEqual(r.pesoMax.reciente, false);
assert.strictEqual(r.volumen.valor, 60 * 36); assert.strictEqual(r.volumen.reciente, true, 'la última sesión batió el volumen');
assert.strictEqual(A.recordsEjercicio([hist[0]]).pesoMax.reciente, false, 'el primero no es récord batido');

// progresión
let p = A.sugerirProgresion(hist, '2026-12-24', A.diasEntreISO);
assert.strictEqual(p.tipo, 'subir'); assert.strictEqual(p.kg, 62.5); assert.strictEqual(p.reps, 8);
p = A.sugerirProgresion(A.historialEjercicio([{ id: 'x', fecha: '2026-12-20', ejercicios: [E('Remo', [S(9, 40), S(8, 40), S(8, 40)])] }], 'Remo', norm), '2026-12-24', A.diasEntreISO);
assert.strictEqual(p.tipo, 'reps'); assert.strictEqual(p.reps, 9); assert.strictEqual(p.kg, 40);
p = A.sugerirProgresion(A.historialEjercicio([{ id: 'x', fecha: '2026-12-20', ejercicios: [E('Curl', [S(6, 10), S(5, 10)])] }], 'Curl', norm), '2026-12-24', A.diasEntreISO);
assert.strictEqual(p.tipo, 'mantener');
p = A.sugerirProgresion(A.historialEjercicio([{ id: 'x', fecha: '2026-12-20', ejercicios: [E('Curl', [S(12, 10)])] }], 'Curl', norm), '2026-12-24', A.diasEntreISO);
assert.strictEqual(p.kg, 11, 'menos de 20 kg: sube 1 kg');
p = A.sugerirProgresion(hist, '2027-02-10', A.diasEntreISO);
assert.ok(/Pasaron \d+ días/.test(p.texto), 'más de 21 días: aviso');
assert.strictEqual(A.sugerirProgresion([], '2026-12-24', A.diasEntreISO), null);

// semanas (domingo a sábado): 2026-12-20 es domingo
assert.strictEqual(A.inicioSemanaDomingo('2026-12-20'), '2026-12-20');
assert.strictEqual(A.inicioSemanaDomingo('2026-12-26'), '2026-12-20');
assert.strictEqual(A.inicioSemanaDomingo('2026-12-19'), '2026-12-13');
assert.strictEqual(A.inicioSemanaDomingo('2027-01-02'), '2026-12-27', 'cruza el año');
const sem = A.resumenSemanalFuerza(ses, '2026-12-24', 12);
const ult = sem[sem.length - 1];
assert.strictEqual(ult.inicio, '2026-12-20'); assert.strictEqual(ult.sesiones, 2);
assert.strictEqual(ult.series, 3 + 1 + 1, 'series de d y e (aunque estén vacías)');
assert.strictEqual(ult.volumenKg, 12 * 60 * 3); assert.strictEqual(ult.reps, 36);
assert.strictEqual(A.resumenSemanalFuerza(ses, '2026-12-24', 2).length, 1, 'acota a las últimas 2 semanas (solo la actual tiene datos)');
assert.strictEqual(A.resumenSemanalFuerza(ses, '2026-12-24', 12).length, 3);
console.log('ejercicios OK');
