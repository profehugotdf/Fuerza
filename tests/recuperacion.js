// node tests/recuperacion.js — prueba la parte pura de recuperación muscular, series por semana y último peso (entre /*RECUP-INI*/ y /*RECUP-FIN*/)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const a = src.indexOf('/*RECUP-INI*/'), b = src.indexOf('/*RECUP-FIN*/');
assert(a > 0 && b > a, 'no están los marcadores');
const f = new Function(src.slice(a, b) + '; return {diasEntreISO, diasRecuperacionPara, calcularFatigaMuscular, seriesPorGrupoEnVentana, zonaSeriesSemana, ultimosValoresDeEjercicio, pesoSugeridoParaSerie};')();
const cerca = (x, y, t) => assert(Math.abs(x - y) <= t, x + ' vs ' + y);
const norm = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// fechas
assert.strictEqual(f.diasEntreISO('2026-12-20', '2026-12-24'), 4);
assert.strictEqual(f.diasEntreISO('2026-12-24', '2026-12-24'), 0);
assert.strictEqual(f.diasEntreISO('2026-12-30', '2026-01-02'.replace('2026', '2027')), 3); // cruce de año

// tiempo de recuperación según series efectivas
cerca(f.diasRecuperacionPara(0), 1.5, 1e-9);
cerca(f.diasRecuperacionPara(6), 2.5, 1e-9);
cerca(f.diasRecuperacionPara(12), 3.5, 1e-9);
cerca(f.diasRecuperacionPara(40), 3.5, 1e-9); // tope

// una sesión fuerte de cuádriceps (12 series efectivas): recupera en 3,5 días
const hoy = '2026-12-24';
let r = f.calcularFatigaMuscular([{ fecha: '2026-12-24', aportes: { cuadriceps: 12 } }], hoy);
cerca(r.cuadriceps.fatiga, 1, 1e-9); assert.strictEqual(r.cuadriceps.diasDesde, 0);
cerca(r.cuadriceps.diasParaRecuperar, 3.5 * (1 - 0.15), 1e-9); // 2,975 días
r = f.calcularFatigaMuscular([{ fecha: '2026-12-22', aportes: { cuadriceps: 12 } }], hoy);
cerca(r.cuadriceps.fatiga, 1 - 2 / 3.5, 1e-9); // hace 2 días
cerca(r.cuadriceps.diasParaRecuperar, 3.5 * 0.85 - 2, 1e-9);
r = f.calcularFatigaMuscular([{ fecha: '2026-12-19', aportes: { cuadriceps: 12 } }], hoy); // hace 5 días: recuperado
assert.strictEqual(r.cuadriceps.fatiga, 0); assert.strictEqual(r.cuadriceps.diasParaRecuperar, 0);
assert.strictEqual(r.cuadriceps.diasDesde, 5);

// una serie suelta secundaria (0,3 series efectivas) casi no marca
r = f.calcularFatigaMuscular([{ fecha: hoy, aportes: { gemelos: 0.3 } }], hoy);
assert(r.gemelos.fatiga < REC_UMBRAL(), 'no debería pintar fatiga');
function REC_UMBRAL(){ return 0.15; }
assert.strictEqual(r.gemelos.diasParaRecuperar, 0);

// dos sesiones se suman, con tope 1, y toma la fecha más reciente
r = f.calcularFatigaMuscular([
  { fecha: '2026-12-23', aportes: { espalda: 6 } },
  { fecha: '2026-12-24', aportes: { espalda: 6 } },
], hoy);
assert.strictEqual(r.espalda.fatiga, 1); assert.strictEqual(r.espalda.ultimoISO, '2026-12-24'); assert.strictEqual(r.espalda.diasDesde, 0);

// fecha futura o inválida se ignora; sin aportes no crea grupos
r = f.calcularFatigaMuscular([{ fecha: '2026-12-30', aportes: { pecho: 9 } }, { fecha: 'xx', aportes: { pecho: 9 } }, { fecha: hoy, aportes: { pecho: 0 } }], hoy);
assert.deepStrictEqual(r, {});
assert.deepStrictEqual(f.calcularFatigaMuscular(null, hoy), {});

// series por semana
const ev = [
  { fecha: '2026-12-24', aportes: { pecho: 4, triceps: 2 } },
  { fecha: '2026-12-18', aportes: { pecho: 4 } },  // hace 6 días: entra
  { fecha: '2026-12-17', aportes: { pecho: 9 } },  // hace 7 días: no entra
];
const sem = f.seriesPorGrupoEnVentana(ev, hoy, 7);
assert.deepStrictEqual(sem, { pecho: 8, triceps: 2 });
assert.strictEqual(f.zonaSeriesSemana(9.9), 'bajo'); assert.strictEqual(f.zonaSeriesSemana(10), 'ideal');
assert.strictEqual(f.zonaSeriesSemana(20), 'ideal'); assert.strictEqual(f.zonaSeriesSemana(20.5), 'alto');

// último peso usado
const ses = [
  { id: 'a', fecha: '2026-12-01', ejercicios: [{ nombre: 'Press de Banca', carga: 'peso', series: [{ cantidad: 8, valor: 40 }, { cantidad: 8, valor: 42.5 }] }] },
  { id: 'b', fecha: '2026-12-10', ejercicios: [{ nombre: 'press de banca', carga: 'peso', series: [{ cantidad: 0, valor: null }] }] }, // sesión en vivo sin pesos: se saltea
  { id: 'c', fecha: '2026-12-12', ejercicios: [{ nombre: 'Dominadas', carga: 'rpe', series: [{ cantidad: 5, valor: 7 }] }] },
];
let u = f.ultimosValoresDeEjercicio(ses, 'PRESS DE BANCA', norm);
assert.strictEqual(u.fecha, '2026-12-01'); assert.deepStrictEqual(u.valores, [40, 42.5]);
assert.strictEqual(f.ultimosValoresDeEjercicio(ses, 'Dominadas', norm), null); // RPE no es peso
assert.strictEqual(f.ultimosValoresDeEjercicio(ses, 'Remo', norm), null);
assert.strictEqual(f.ultimosValoresDeEjercicio(ses, '', norm), null);
// el más reciente gana aunque esté más abajo en el arreglo
ses.push({ id: 'd', fecha: '2026-12-20', ejercicios: [{ nombre: 'Press de banca', carga: 'peso', series: [{ cantidad: 8, valor: '45' }] }] });
u = f.ultimosValoresDeEjercicio(ses, 'press de banca', norm);
assert.strictEqual(u.fecha, '2026-12-20'); assert.deepStrictEqual(u.valores, [45]);
// peso por serie: la serie 1 y 2 usan lo suyo; las siguientes repiten el último
assert.strictEqual(f.pesoSugeridoParaSerie([40, 42.5], 0), 40);
assert.strictEqual(f.pesoSugeridoParaSerie([40, 42.5], 1), 42.5);
assert.strictEqual(f.pesoSugeridoParaSerie([40, 42.5], 3), 42.5);
assert.strictEqual(f.pesoSugeridoParaSerie([null, 42.5], 0), null);

console.log('recuperacion OK');
