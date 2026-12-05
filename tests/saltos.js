// node tests/saltos.js — prueba la parte pura del test de saltos (entre /*SALTO-INI*/ y /*SALTO-FIN*/)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const a = src.indexOf('/*SALTO-INI*/'), b = src.indexOf('/*SALTO-FIN*/');
assert(a > 0 && b > a, 'no están los marcadores');
const { calcularSalto, mejoresPorDia, comparacionConPromedio } = new Function(src.slice(a, b) + '; return {calcularSalto, mejoresPorDia, comparacionConPromedio};')();
const cerca = (x, y, t) => assert(Math.abs(x - y) <= t, x + ' vs ' + y);
// 480 ms de vuelo a 250 cuadros/s = 120 cuadros → h = 9.81·0.48²/8 = 28.25 cm
let r = calcularSalto('cmj', 250, {despegue: 200, aterrizaje: 320});
cerca(r.alturaCm, 28.3, 0.06); assert.strictEqual(r.vueloMs, 480); cerca(r.errCm, 0.4, 0.2);
// 30 cuadros/s: el error por cuadro es grande y avisa
r = calcularSalto('cmj', 30, {despegue: 10, aterrizaje: 20});
assert(r.errCm > 2 && r.avisos.some(x => /cuadros\/s/.test(x)));
// errores de marcas
assert(calcularSalto('cmj', 240, {despegue: 5}).error);
assert(calcularSalto('cmj', 240, {despegue: 9, aterrizaje: 9}).error);
assert(calcularSalto('cmj', 0, {despegue: 1, aterrizaje: 9}).error);
// DJ: contacto 200 ms y vuelo 480 ms → RSI = 0.283 / 0.2 = 1.41
r = calcularSalto('dj', 250, {contacto: 150, despegue: 200, aterrizaje: 320});
assert.strictEqual(r.contactoMs, 200); cerca(r.rsi, 1.41, 0.01);
assert(calcularSalto('dj', 250, {despegue: 200, aterrizaje: 320}).error);
assert(calcularSalto('dj', 250, {contacto: 210, despegue: 200, aterrizaje: 320}).error);
// historial: mejor por día y comparación con el promedio
const L = [['2026-11-01', 30], ['2026-11-01', 31], ['2026-11-08', 32], ['2026-11-15', 30], ['2026-11-22', 27]].map(([fecha, alturaCm]) => ({tipo: 'cmj', fecha, alturaCm}));
assert.deepStrictEqual(mejoresPorDia(L, 'cmj').map(x => x.alturaCm), [31, 32, 30, 27]);
const c = comparacionConPromedio(L, 'cmj', 28);
cerca(c.promedioCm, 31, 0.01); cerca(c.difPct, -12.9, 0.1);
assert.strictEqual(comparacionConPromedio(L.slice(0, 3), 'cmj', 28), null);
console.log('saltos OK');
