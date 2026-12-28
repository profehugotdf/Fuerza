// node tests/maniqui.js — esqueleto del maniquí, IK, animación y los ejercicios de Técnica
const fs = require('fs'), assert = require('assert');
const h = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = h.slice(h.indexOf('/*MANIQUI-INI*/'), h.indexOf('/*MANIQUI-FIN*/'));
const t = h.slice(h.indexOf('/*TECNICA-INI*/'), h.indexOf('/*TECNICA-FIN*/'));
const A = new Function(m + t + '; return {MQ,mqPose,mqIK2,mqLerp,mqPoseEnTiempo,mqDuracionRepeticion,mqProyectar,mqResaltado,TEC_EJERCICIOS,tecCuadros};')();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const cerca = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < (tol || 1e-6), msg + ': ' + a + ' vs ' + b);
const verbose = process.argv.includes('-v');

// longitudes de los huesos se conservan, también con IK y con abducción
['i', 'd'].forEach(k => {
  const J = A.mqPose({tl: 20, td: 30, mL: 120, sL: 200, fi: 40, b: 150, a: 100}, 1);
  cerca(dist(J['cadera_' + k], J['rodilla_' + k]), A.MQ.muslo, 1e-9, 'muslo ' + k);
  cerca(dist(J['rodilla_' + k], J['tobillo_' + k]), A.MQ.pierna, 1e-9, 'pierna ' + k);
  cerca(dist(J['hombro_' + k], J['codo_' + k]), A.MQ.brazo, 1e-9, 'brazo ' + k);
  cerca(dist(J['codo_' + k], J['muneca_' + k]), A.MQ.antebrazo, 1e-9, 'antebrazo ' + k);
  const K = A.mqPose({mun: {ref: 'N', d: [0.2, 0.1]}, codo: -1}, 1);
  cerca(dist(K['hombro_' + k], K['codo_' + k]), A.MQ.brazo, 1e-9, 'brazo IK ' + k);
  cerca(dist(K['codo_' + k], K['muneca_' + k]), A.MQ.antebrazo, 1e-9, 'antebrazo IK ' + k);
});
// parado: la persona mide ~1 y los pies tocan el piso
const P = A.mqPose({}, 1);
cerca(Math.min(P.tobillo_i[1], P.punta_i[1]), A.MQ.tobillo - 0 * 1, 0.05, 'pies cerca del piso');
assert.ok(P.cabeza[1] > 0.95 && P.cabeza[1] < 1.1, 'altura total ~1: ' + P.cabeza[1]);
// IK: alcanza el objetivo cuando se puede
const r = A.mqIK2([0, 0], [0.2, 0.15], 0.186, 0.146, 1);
const cod = [0.186 * Math.cos(r.t1 * Math.PI / 180), 0.186 * Math.sin(r.t1 * Math.PI / 180)];
cerca(cod[0] + 0.146 * Math.cos(r.t2 * Math.PI / 180), 0.2, 1e-9, 'IK y'); cerca(cod[1] + 0.146 * Math.sin(r.t2 * Math.PI / 180), 0.15, 1e-9, 'IK z');
// objetivo imposible: queda estirado, sin romperse
const r2 = A.mqIK2([0, 0], [5, 0], 0.186, 0.146, 1); assert.ok(Number.isFinite(r2.t1) && Number.isFinite(r2.t2));
// animación: empieza y termina en la primera pose, y es continua
const e0 = A.TEC_EJERCICIOS[0];
const cu = A.tecCuadros(e0, 'bien');
const dur = A.mqDuracionRepeticion(cu);
assert.deepStrictEqual(A.mqPoseEnTiempo(cu, 0), cu[0].pose); assert.deepStrictEqual(A.mqPoseEnTiempo(cu, dur), cu[0].pose);
let maxSalto = 0, prev = A.mqPoseEnTiempo(cu, 0);
for(let x = 0.01; x <= dur; x += 0.01){ const q = A.mqPoseEnTiempo(cu, x); maxSalto = Math.max(maxSalto, Math.abs(q.mL - prev.mL), Math.abs(q.tl - prev.tl)); prev = q; }
assert.ok(maxSalto < 4, 'sin saltos bruscos: ' + maxSalto);
// proyección: de costado la persona que mira a +z queda mirando a la derecha
assert.ok(A.mqProyectar([0, 0, 1], 90, 0).x > 0.99); assert.ok(Math.abs(A.mqProyectar([1, 0, 0], 90, 0).x) < 1e-9);
assert.ok(A.mqProyectar([1, 0, 0], 0, 0).x > 0.99);
// resaltado de músculos
assert.deepStrictEqual(A.mqResaltado({pecho: 1, triceps: 0.5, hombros: 0.5}), {dorsal: 1, brazo: 0.5, hombro: 0.5});

// cada ejercicio: nunca atraviesa el piso, las manos llegan a donde deben y el lazo es continuo
A.TEC_EJERCICIOS.forEach(ej => {
  const variantes = [['bien', ej.bien]].concat(ej.errores.map(x => [x.id, x.cuadros]));
  assert.ok(ej.claves.length >= 3 && ej.errores.length >= 1, ej.nombre + ': tiene claves y errores');
  variantes.forEach(([nombre, cuadros]) => {
    for(let x = 0; x <= A.mqDuracionRepeticion(cuadros); x += 0.1){
      const J = A.mqPose(A.mqPoseEnTiempo(cuadros, x), 1);
      let minY = 9, minCual = '';
      Object.keys(J).forEach(k => { if(k[0] !== '_' && J[k][1] < minY){ minY = J[k][1]; minCual = k; } });
      if(ej.banco){ /* en el banco la espalda y la cadera quedan a la altura de la pelvis */ }
      assert.ok(minY > -0.03, ej.nombre + '/' + nombre + ' t=' + x.toFixed(1) + ': ' + minCual + ' bajo el piso (' + minY.toFixed(3) + ')');
    }
    // estado en cada cuadro clave
    cuadros.forEach((q, i) => {
      const J = A.mqPose(q.pose, 1);
      if(verbose) console.log(ej.nombre + '/' + nombre + '#' + i, 'cabeza y=' + J.cabeza[1].toFixed(2), 'hombro', J.hombro_d.map(v => v.toFixed(2)).join(','), 'muñeca', J.muneca_d.map(v => v.toFixed(2)).join(','), 'cadera', J.cadera_d.map(v => v.toFixed(2)).join(','));
      if(q.pose.mun){
        const hS = J.hombro_d, w = J.muneca_d;
        const ref = q.pose.mun.ref === 'N' ? [J.cuello[1], J.cuello[2]] : q.pose.mun.ref === 'S' ? [hS[1], hS[2]] : [0, 0];
        const obj = [ref[0] + q.pose.mun.d[0], ref[1] + q.pose.mun.d[1]];
        const d = Math.hypot(w[1] - obj[0], w[2] - obj[1]);
        assert.ok(d < 0.012, ej.nombre + '/' + nombre + '#' + i + ': la muñeca no llega al objetivo (error ' + d.toFixed(3) + ')');
      }
    });
  });
});
console.log('maniqui OK');
