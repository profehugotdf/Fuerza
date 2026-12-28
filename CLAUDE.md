# Fuerza (repo Fuerza)

> Archivo de instrucciones para Claude (y para cualquiera que trabaje en este repo). Se lee solo al arrancar una conversación con este repo. Si algo de acá deja de ser cierto, actualizalo en el mismo cambio.


Registro de sesiones de fuerza: rutinas, ejercicios y músculos, sesión en vivo con banda de pulso BLE y calorías (Keytel). La carga se calcula por sRPE de Foster.

## Lo propio de este repo

- No tiene número de versión visible. Si se agrega, que sea con el mismo formato que Bici o Kayak.
- `fuerza_sesiones`: `{id, fecha:'AAAA-MM-DD' (sin hora), duracionMin, rpeSesion, tss, ejercicios, tiempoTrabajoMin, tiempoPausaMin, rutinaOrigenId, pulsoPromedio, pulsoMax, calorias, pulsoMuestras}`. Mi plan lo lee así: si cambia el formato, avisar y adaptar Mi plan. Desde el 3-dic las sesiones completas van a IndexedDB `fuerza_almacen` (almacén `datos`, clave `fuerza_sesiones`; `leerSesiones`/`guardarSesiones` con copia en memoria, `initBigStore` migra verificando) y en localStorage queda el mismo arreglo **sin `pulsoMuestras`** y con `_resumen:true` (lo leen Mi plan y Nutrición). Si no se puede guardar, se avisa y la sesión queda en memoria reintentándose (`sesionesSinGuardar`); nunca decir "Guardada" si no se guardó. Al editar se fusiona con la guardada (`Object.assign`) para no perder pulso, curva y calorías.
- **Saltos** (pestaña "🦘 Saltos", 5-dic, pedido de Hugo: "que viva en Fuerza"): test de salto con la cámara. Se carga un video (mejor en cámara lenta), se avanza cuadro a cuadro y se marcan despegue y aterrizaje (y contacto inicial en el DJ) a mano; no hay visión por computadora. Altura = g·t²/8 con el tiempo de vuelo (Bosco); RSI = altura / tiempo de contacto. Se cuentan **cuadros** y no segundos del reproductor, con los cuadros/s de la **grabación** elegidos en pantalla, porque la cámara lenta del Samsung guarda el video estirado (240 → 30 cuadros/s de reproducción); la duración del cuadro se mide con `requestVideoFrameCallback`. Parte pura entre `/*SALTO-INI*/` y `/*SALTO-FIN*/` (`calcularSalto`, `mejoresPorDia`, `comparacionConPromedio`); prueba: `node tests/saltos.js`. El video no se guarda: solo el resultado.
  - Clave compartida **`entrenamiento_saltos`**: `[{id, fecha:'AAAA-MM-DD' (local), hora:'HH:MM', tipo:'cmj'|'sj'|'dj', alturaCm, vueloMs, contactoMs?, rsi?, fpsCaptura, nota?, v:1}]`. Mi plan puede leerla (por ejemplo, CMJ del día contra su promedio de 28 días en "¿Cómo estoy hoy?"). Si falla el guardado se avisa en pantalla y el salto queda en memoria reintentándose (`svSinGuardar`). Si cambia el formato, avisar y adaptar Mi plan.
- **Recuperación muscular y series por semana** (pestaña Músculos, 24-dic, pedido de Hugo: mejorar la figura y los grupos musculares). Tercer modo "Recuperación": pinta cada músculo según su fatiga de hoy y lista cuánto falta para recuperarse y qué grupos están listos. Modelo simple y explicado en pantalla: recuperación de 1,5 a 3,5 días según las series efectivas (series × peso del grupo), fatiga proporcional que baja en línea recta; no mide sueño ni estrés. Se puede sumar Correr/Bici/Kayak con el mismo perfil fijo de `PERFILES_DISCIPLINA`. Debajo, tarjeta "Series por semana" (últimos 7 días, referencia 10–20). Parte pura entre `/*RECUP-INI*/` y `/*RECUP-FIN*/`; prueba: `node tests/recuperacion.js`.
- **Técnica en 3D** (pestaña "🧍 Técnica", 28-dic, Hugo, inspirado en TalktoFit 3D Exercises: "podríamos mejorar nuestra app inspirándonos en esta genialidad"): maniquí hecho con código (sin librerías ni modelos ajenos, sin copiar nada de TalktoFit), dibujado en canvas con proyección ortogonal; se gira arrastrando, con vistas Lado/Frente/3-4, pausa y velocidad ¼×, ½×, 1×, 2×. Cada ejercicio tiene la **forma correcta** y uno o más **errores comunes** con su corrección en una línea. Los músculos que se pintan salen de `obtenerGruposDeEjercicio` (respeta lo personalizado). Esqueleto: ángulos por segmento medidos en el mundo desde "arriba" hacia adelante (0 = arriba, 90 = adelante, 180 = abajo), abducción lateral `fi`/`fp`, apoyo en el piso (`ancla:'pie'`) o en el banco (`ancla:'pelvis'`) y los brazos por IK de dos huesos hacia un punto (`mun`) para que las manos agarren la barra. Parte pura entre `/*MANIQUI-INI*/` y `/*MANIQUI-FIN*/` (motor) y `/*TECNICA-INI*/` y `/*TECNICA-FIN*/` (los 8 ejercicios: sentadilla, peso muerto, press de banca, press militar, flexiones, remo con barra, curl de bíceps, elevación lateral); prueba: `node tests/maniqui.js` (largos de huesos, pies en el piso, muñeca llega al objetivo, animación continua; `-v` imprime las poses). Para agregar un ejercicio: una entrada en `TEC_EJERCICIOS` con `bien` y `errores`, y que `obtenerGruposDeEjercicio(nombre)` le dé sus músculos. Las poses se ajustaron a ojo con capturas: son una guía general, no reemplazan a un entrenador. Pendiente: tocar un músculo en "Músculos" y ver qué ejercicios lo trabajan, proporciones según la altura de la persona, más ejercicios.
- **Peso precargado**: al "Cargar" o "Editar" una rutina, cada serie con carga en KG se completa con el peso de la última sesión que tuvo ese ejercicio (`precargarUltimosPesos`), en gris e itálica hasta que se lo toca; no se guarda como dato hasta guardar la sesión. Desde el 24-dic el modo en vivo también guarda pesos (ver "Modo en vivo con reps y peso"); las sesiones en vivo anteriores quedaron con pesos en `null` y no cuentan como "última vez".
- **Descanso entre series** (modo en vivo con checklist): al tildar un ejercicio arranca una cuenta regresiva con tonos en los últimos 3 s, aviso y vibración al terminar. Tiempo configurable en la pantalla en vivo (clave `fuerza_descanso_seg`, 0 = sin aviso, por defecto 60 s). No aplica al modo guiado.
- **Historial: sesiones importadas del reloj** (24-dic, Hugo: "quisiera poder ver los detalles en el historial"): sobre la lista de Fuerza aparece "⌚ Importadas del reloj (desde Mi plan)" con las entradas `deporte:'fuerza'` e id `garmin_…` de `entrenamiento_forma_registro`; al tocar una se ven los ejercicios, series, repeticiones y kilos que Mi plan guardó en su detalle (IndexedDB `miplan_actividades`, almacén `actividades`, campo `series`; se lee con `leerDetalleGarminMiPlan`, solo lectura, **nunca crea la base**). Se esconde la entrada si Fuerza ya tiene una sesión ese día con duración a ±3 min. Los nombres vienen de la categoría del reloj y se marcan "(Garmin)". Parte pura entre `/*GARMINF-INI*/` y `/*GARMINF-FIN*/`; prueba: `node tests/garmin_historial.js`. Si Mi plan cambia el formato de `series`, adaptar acá.
- **Modo en vivo con reps y peso** (24-dic, issue #2): cada ejercicio del checklist lleva dos campos (`reps` o segundos, y `kg` o RPE; `setDatoVivo`, `precargarDatosVivos`). Arrancan con el objetivo de la rutina y con el peso de la última vez de esa serie (en cursiva gris, `kgSug`, hasta que se toca); al terminar se guardan como `series:[{cantidad, valor}]` de lo que se tildó. Se persisten en `fuerza_sesion_en_vivo` (items con `reps`, `kg`); los estados en vivo viejos sin esos campos se guardan como antes (0 / sin dato). El modo guiado guarda el objetivo.
- **Sin conexión**: `sw.js` (cache-first con actualización en segundo plano, `CACHE_NAME`), `manifest.json` e `icon.svg` están en la raíz del repo. Una versión nueva llega en la segunda apertura; si hay que forzarla en todos los teléfonos, subir el número de `CACHE_NAME`.
- **Músculos, detalle fino** (24-dic): botón "Detalle fino" (clave `fuerza_musculos_fino`). Reparte hombros (anterior/lateral/posterior), pecho (superior/inferior) y abdominales (recto/oblicuos) según el nombre del ejercicio, y suma ayudas chicas: tibial, aductores y deltoides posterior en remos (no si el ejercicio fue ajustado a mano). Las claves de `fuerza_musculos_personalizados` siguen siendo las de los 13 grupos básicos. Tarjetas nuevas: **Equilibrio de la semana** (empuje/tirón y cadena anterior/posterior, 40–60 % = equilibrado, siempre con grupos básicos) y **Esta semana contra la anterior**. En Recuperación, si el CMJ del último día está ≥ 5 % (≥ 10 %) por debajo de su promedio de 28 días, las piernas ya trabajadas suman 0,15 (0,30) de fatiga. Parte pura entre `/*MUSC2-INI*/` y `/*MUSC2-FIN*/`; prueba: `node tests/musculos2.js`.
- **Progreso por ejercicio** (Historial, tarjeta desplegable): gráfico del peso más alto y del 1RM estimado (Epley, hasta 12 reps), récords (peso, 1RM, volumen; el primero no cuenta como batido) y sugerencia de progresión doble (todas las series del peso más alto con ≥ 12 reps → subir 2,5 kg, o 1 kg bajo 20 kg; 8 a 11 → una repetición más; < 8 → mantener). Es una guía. Solo cuenta sesiones con peso y repeticiones cargados. Parte pura entre `/*EJER-INI*/` y `/*EJER-FIN*/`; prueba: `node tests/ejercicios.js`.
- **Resumen semanal para Mi plan**: clave compartida `entrenamiento_fuerza_semanal` = `{v:1, actualizado, semanas:[{inicio:'AAAA-MM-DD' (domingo), sesiones, series, reps, minutos, volumenKg, tss}]}` (últimas 12 semanas, domingo a sábado como Mínimos). Se reescribe al guardar y al abrir (`publicarResumenSemanal`). Mi plan la muestra en la tarjeta de Fuerza de Mínimos; si cambia el formato, adaptar Mi plan.
- Otras claves: `fuerza_rutinas`, `fuerza_planes`, `plan_fuerza`, `fuerza_musculos_personalizados`, `fuerza_sesion_en_vivo` (para recuperar una sesión cortada).
- TSS: `RPE × minutos / 6` (RPE 10 × 60 min = 100), con upsert en `entrenamiento_forma_registro` con `deporte:'fuerza'`. Al borrar una sesión, se borra también su entrada ahí.
- El reloj Garmin no entrega en vivo las series ni las repeticiones por BLE a apps de terceros: no prometerlo.

## Quién y cómo trabajamos

- Usuario: Hugo (profe de educación física y entrenador de triatlón en Ushuaia). Escribe en castellano rioplatense; la app, los textos y los comentarios del código también van en rioplatense.
- Prueba todo en el teléfono: Brave para Android (Samsung S26 Ultra). Manda capturas o videos de pantalla. En Android no hay herramientas de desarrollador: cualquier diagnóstico tiene que estar **adentro de la app** (una tarjeta o un botón de "copiar").
- Si Hugo pega código o un prompt que viene de otra conversación, **primero mirá cómo está el repo ahora** y después actuá. No lo apliques a ciegas.
- **GitHub es la única fuente de verdad.** Arrancá siempre desde lo que está en `main`, nunca desde una copia vieja de otra conversación. Ya pasó: dos versiones de Mi plan se separaron y hubo que unirlas a mano.
- **Pendientes en Issues de GitHub** (Hugo, 3-dic: "a veces no recuerdo en qué chat te hice peticiones"). Al arrancar, mirar los últimos commits y los issues abiertos de este repo (`gh api repos/profehugotdf/Fuerza/issues`; si la sesión no tiene acceso, `add_repo` con `access:"push"`). Lo que Hugo pida y no quede terminado en ese momento, o una propuesta que espera su respuesta, se anota como issue con sus palabras (y lo que mostraba la captura, si hubo). El commit que lo resuelve lo cierra con `Closes #N` en el mensaje (GitHub solo entiende la palabra en inglés). Si un pedido toca varias apps: un issue en cada repo, enlazados entre sí. Al terminar, decirle a Hugo qué issues se cerraron y cuáles siguen abiertos.

## Filosofía de las apps (todas iguales)

- **Un solo `index.html`** con el CSS y el JS adentro. Sin dependencias externas ni build. Funciona sin conexión.
- Hosting: GitHub Pages en `profehugotdf.github.io/<repo>/`. Lo que se sube a `main` se publica solo, en un minuto.
- Pensada para el celular: botones grandes, tolerante a pantallas apagadas y a cortes de señal.
- **No perder datos nunca.** Si guardar falla, que se vea en pantalla, y la sesión no se descarta. Nada de `catch(e){}` mudos en lo que guarda.
- Cambios aditivos: no tocar lo que ya anda (poses, fórmulas calibradas, claves de almacenamiento) salvo que el pedido sea justo eso.

## Cómo entregar un cambio

1. Leer el código que se va a tocar (y lo que lo usa) antes de editar.
2. Si es un bug, primero reproducirlo con una prueba (Node con el pedazo de JS, o Playwright con la página). Después arreglarlo y ver que la prueba pase.
3. Chequear la sintaxis de cada `<script>` (por ejemplo con `node -e "new Function(código)"` o `node --check` sobre el JS extraído).
4. Si la app muestra un número de versión, subirlo y anotar en el comentario de historial **qué se cambió y por qué** (incluido lo que dijo o mostró Hugo).
5. Commit en castellano, directo a `main`, y avisarle a Hugo en pocas líneas qué cambió y cómo probarlo en el teléfono.

## Lo usan otras personas

Además de Hugo, usan las apps su primo, su hermano y compañeros, cada uno en su teléfono y con sus datos (que quedan solo en ese teléfono).

- **Nada personal en el código.** Nada de valores por defecto pensados para Hugo: peso, edad, umbrales, calibraciones de sus equipos, su ciudad, su nombre en los ejemplos. Lo personal se pregunta o se toma del perfil compartido (`entrenamiento_perfil`, `entrenamiento_umbrales`), y si no hay nada, se usa un valor neutro.
- **Los cambios en cómo se guardan los datos tienen que leer lo viejo** (migrar), nunca empezar de cero ni borrar. Una actualización les llega a todos al instante.
- Lo que depende de un equipo (rodillo, sensor, ergómetro) tiene que decir qué hace falta y cómo calibrarlo, para quien no lo tiene configurado.

## Ecosistema compartido (mismo origen profehugotdf.github.io)

Todas las apps comparten `localStorage` (unos 5 MB en total para todas) y pueden leer las claves de las otras.

- `entrenamiento_forma_registro`: `[{fecha:'AAAA-MM-DD', deporte, tss, id, calorias?}]`. Es la Forma combinada (CTL/ATL/TSB con EWMA). Cada app hace upsert **por id** y **nunca** pisa las entradas de otra. La fecha es **local**: no usar `toISOString().slice(0,10)`, porque corre el día (bug que ya pasó).
- `entrenamiento_umbrales`: `{ritmoUmbralCarreraSegKm, pulsoUmbralCarrera, ftpBici, pulsoUmbralBici, pulsoUmbralKayak, historial}`. Se leen como respaldo cuando la app no tiene uno propio. Al escribir, leer el objeto entero y tocar solo lo propio.
- `entrenamiento_perfil`: `{pesoKg, fechaNacimiento, sexo, historialPeso…}`. Mismo criterio que umbrales.
- Resúmenes que lee Mi plan: `correr_sesiones`, `bici_sesiones`, `kayak_sesiones`, `fuerza_sesiones`, `rumbo_sesiones`. Lo pesado (muestras, tracks) va a IndexedDB, y en localStorage queda un resumen sin muestras (`_resumen:true`) con la misma clave.
- TSS:
  - Correr y Kayak: `100 × horas × (valor/umbral)²`.
  - Bici: potencia normalizada/FTP.
  - Fuerza: sRPE de Foster (`RPE × min / 6`).
  - Rumbo: NGP con pendiente para correr, potencia estimada/FTP para bici.
  - Una salida grabada por Rumbo **y** por la app dedicada cuenta una sola vez, la de la dedicada.
- Rumbo abre las otras apps con `#rumbo=` en el link:
  - Bici, Correr y Kayak: `z` + base64url de JSON comprimido con deflate-raw. Bici y Correr reciben el mismo paquete (gpx con la altura, escenas, horizonte, cerros, suelo y `land`: qué hay a cada costado cada 25 m: uso del suelo, casa más cercana con pisos y distancia, tipo de camino); Kayak recibe `app:'kayak'`, puntos, orillas y perfil, horizonte y cerros.
  - Mi plan: base64 de `{v,s:[sesiones]}`, sin comprimir.
- Hay una app de Backup (`profehugotdf.github.io`) que exporta y restaura localStorage e IndexedDB de todas.
