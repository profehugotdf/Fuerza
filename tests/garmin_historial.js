// node tests/garmin_historial.js — parte pura del Historial de actividades de fuerza importadas del reloj en Mi plan
const fs = require('fs'), assert = require('assert');
const h = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const a = h.indexOf('/*GARMINF-INI*/'), b = h.indexOf('/*GARMINF-FIN*/');
const { entradasGarminFuerza, textoSerieGarmin } = new Function(h.slice(a, b) + '; return {entradasGarminFuerza, textoSerieGarmin};')();
const reg = [
  { id: 'garmin_1', fecha: '2026-12-20', deporte: 'fuerza', duracionSeg: 3000, tss: 30 },
  { id: 'garmin_2', fecha: '2026-12-22', deporte: 'fuerza', duracionSeg: 1800, tss: 20 },
  { id: 'garmin_3', fecha: '2026-12-22', deporte: 'bici', duracionSeg: 1800 },
  { id: 'fuerza_x', fecha: '2026-12-22', deporte: 'fuerza' },
  { id: 'garmin_4', fecha: '2026-12-24', deporte: 'fuerza' }, null, { deporte: 'fuerza' }];
const ses = [{ fecha: '2026-12-20', duracionMin: 51 }, { fecha: '2026-12-22', duracionMin: 45 }];
let r = entradasGarminFuerza(reg, ses);
assert.deepStrictEqual(r.map(x => x.id), ['garmin_4', 'garmin_2'], 'esconde la ya registrada (±3 min) y las que no son de fuerza/garmin');
assert.strictEqual(entradasGarminFuerza(reg, [{ fecha: '2026-12-22', duracionMin: 20 }]).length, 3, 'misma fecha con otra duración: se muestra');
assert.deepStrictEqual(entradasGarminFuerza(null, null), []);
assert.strictEqual(textoSerieGarmin({ reps: 8, kg: 42.5 }), '8 × 42,5 kg');
assert.strictEqual(textoSerieGarmin({ reps: 6, kg: 0 }), '6 reps (peso corporal)');
assert.strictEqual(textoSerieGarmin({ reps: null, kg: null, durSeg: 40.2 }), '40 s');
console.log('garmin_historial OK');
