// node tests/musculos2.js — detalle fino, equilibrio, comparación semanal y ajuste por salto
const fs = require('fs'), assert = require('assert');
const h = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const rec = h.slice(h.indexOf('/*RECUP-INI*/'), h.indexOf('/*RECUP-FIN*/'));
const m2 = h.slice(h.indexOf('/*MUSC2-INI*/'), h.indexOf('/*MUSC2-FIN*/'));
const A = new Function(rec + m2 + '; return {repartoFino,extrasFinos,gruposFinosDe,aFinoDisciplina,equilibrioMuscular,compararSemanas,ajustarFatigaPorSalto,calcularFatigaMuscular,fechaISOMasDiasPuro};')();
const norm = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, m + ': ' + a + ' vs ' + b);

// reparto
assert.deepStrictEqual(A.repartoFino('hombros', 'Elevación lateral', norm), { deltoides_lat: 1 });
assert.deepStrictEqual(A.repartoFino('hombros', 'Press de hombro', norm), { deltoides_ant: 0.5, deltoides_lat: 0.5 });
assert.deepStrictEqual(A.repartoFino('pecho', 'Press inclinado con mancuernas', norm), { pecho_sup: 1 });
assert.deepStrictEqual(A.repartoFino('pecho', 'Fondos', norm), { pecho_inf: 1 });
assert.deepStrictEqual(A.repartoFino('abdominales', 'Plancha lateral', norm), { oblicuos: 1 });
assert.strictEqual(A.repartoFino('espalda', 'Remo', norm), null);
// cada reparto suma 1
['Elevación lateral','Press de hombro','Face pull','Algo raro','Press inclinado','Fondos','Russian twist','Plancha','Carga'].forEach(n => ['hombros','pecho','abdominales'].forEach(g => {
  const r = A.repartoFino(g, n, norm); cerca(Object.values(r).reduce((a, b) => a + b, 0), 1, g + ' ' + n);
}));
// el total de un grupo básico se conserva al repartirlo (sin extras)
const f1 = A.gruposFinosDe({ pecho: 1, hombros: 0.5, triceps: 0.5 }, 'Press de banca', true, norm);
cerca(f1.pecho_sup + f1.pecho_inf, 1, 'pecho se conserva'); cerca(f1.deltoides_ant, 0.5, 'hombro de press de banca = anterior'); cerca(f1.triceps, 0.5, 'tríceps sin cambios');
// extras: solo si no fue ajustado a mano
const f2 = A.gruposFinosDe({ espalda: 1, biceps: 0.5 }, 'Remo con barra', false, norm);
cerca(f2.deltoides_post, 0.5, 'remo suma deltoides posterior');
assert.strictEqual(A.gruposFinosDe({ espalda: 1 }, 'Remo con barra', true, norm).deltoides_post, undefined, 'ajustado a mano: sin extras');
cerca(A.gruposFinosDe({ cuadriceps: 1 }, 'Sentadilla', false, norm).aductores, 0.3, 'sentadilla suma aductores');
cerca(A.gruposFinosDe({}, 'Elevación de tibial', false, norm).tibial, 1, 'tibial');
// disciplinas
const dr = A.aFinoDisciplina({ gemelos: 1, abdominales: 0.3 }, 'correr', norm);
cerca(dr.tibial, 0.4, 'correr suma tibial'); cerca(dr.abdominales + dr.oblicuos, 0.3, 'abdominales se reparten');
assert.strictEqual(A.aFinoDisciplina({ gemelos: 1 }, 'bici', norm).tibial, undefined);

// equilibrio
let eq = A.equilibrioMuscular({ pecho: 6, hombros: 2, triceps: 2, espalda: 3, biceps: 1 });
assert.strictEqual(eq.empujeTiron.pctA, 71); assert.strictEqual(eq.empujeTiron.estado, 'a');
assert.strictEqual(eq.cadena, null, 'pocas series de piernas: no compara');
eq = A.equilibrioMuscular({ cuadriceps: 5, abdominales: 1, gluteos: 3, isquiotibiales: 3 });
assert.strictEqual(eq.cadena.pctA, 50); assert.strictEqual(eq.cadena.estado, 'ok');
assert.strictEqual(A.equilibrioMuscular({ espalda: 8, biceps: 2, pecho: 2 }).empujeTiron.estado, 'b');

// comparación
const hoy = '2026-12-24';
assert.strictEqual(A.fechaISOMasDiasPuro(hoy, -7), '2026-12-17');
assert.strictEqual(A.fechaISOMasDiasPuro('2026-12-31', 1), '2027-01-01');
const ev = [{ fecha: '2026-12-23', aportes: { pecho: 6 } }, { fecha: '2026-12-20', aportes: { pecho: 3, espalda: 2 } },
  { fecha: '2026-12-15', aportes: { pecho: 4, gemelos: 3 } }, { fecha: '2026-12-05', aportes: { pecho: 99 } }];
const c = A.compararSemanas(ev, hoy);
const pecho = c.find(x => x.grupo === 'pecho'), esp = c.find(x => x.grupo === 'espalda'), gem = c.find(x => x.grupo === 'gemelos');
assert.deepStrictEqual([pecho.actual, pecho.previa, pecho.dif, pecho.pct], [9, 4, 5, 125]);
assert.deepStrictEqual([esp.actual, esp.previa, esp.pct], [2, 0, null]);
assert.deepStrictEqual([gem.actual, gem.previa, gem.pct], [0, 3, -100]);
assert.strictEqual(c[0].grupo, 'pecho', 'ordenado por lo más trabajado');

// ajuste por salto
const fat = A.calcularFatigaMuscular([{ fecha: '2026-12-23', aportes: { cuadriceps: 6, pecho: 6 } }], hoy);
let r = A.ajustarFatigaPorSalto(fat, { fecha: '2026-12-24', difPct: -6 }, hoy);
cerca(r.fatiga.cuadriceps.fatiga, Math.min(1, fat.cuadriceps.fatiga + 0.15), 'bono 5 %');
assert.strictEqual(r.fatiga.pecho.fatiga, fat.pecho.fatiga, 'el pecho no cambia');
assert.ok(r.fatiga.cuadriceps.porSalto && r.ajuste.bonus === 0.15 && r.ajuste.afectados.join() === 'cuadriceps');
r = A.ajustarFatigaPorSalto(fat, { fecha: '2026-12-24', difPct: -12 }, hoy);
assert.strictEqual(r.ajuste.bonus, 0.3);
assert.strictEqual(A.ajustarFatigaPorSalto(fat, { fecha: '2026-12-24', difPct: -3 }, hoy).ajuste, null, 'baja chica: sin ajuste');
assert.strictEqual(A.ajustarFatigaPorSalto(fat, { fecha: '2026-12-10', difPct: -12 }, hoy).ajuste, null, 'salto viejo: sin ajuste');
assert.strictEqual(A.ajustarFatigaPorSalto(fat, null, hoy).ajuste, null);
assert.deepStrictEqual(A.ajustarFatigaPorSalto({}, { fecha: hoy, difPct: -12 }, hoy).ajuste.afectados, [], 'sin piernas trabajadas: nadie afectado');
// sin fatiga previa en piernas: no inventa
assert.strictEqual(A.ajustarFatigaPorSalto({}, { fecha: hoy, difPct: -12 }, hoy).fatiga.cuadriceps, undefined);
console.log('musculos2 OK');
