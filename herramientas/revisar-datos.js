#!/usr/bin/env node
/* Revisa los JSON de datos/ antes de aplicarlos.
 *
 *   node herramientas/extraer-datos.js   (primero, crea datos/)
 *   node herramientas/revisar-datos.js
 *
 * Busca los errores que de verdad aparecen al cargar una carrera nueva: una
 * correlativa que apunta a una materia que no existe, un ciclo entre materias,
 * una materia sin comisiones, fechas al revés. Son los que no se ven mirando el
 * JSON y después rompen la app en silencio.
 */
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, "..");
const leer = f => JSON.parse(fs.readFileSync(path.join(raiz, "datos", f), "utf8"));

let errores = 0, avisos = 0;
const mal  = m => { console.log("  ✗ " + m); errores++; };
const ojo  = m => { console.log("  · " + m); avisos++; };
const bien = m => console.log("  ✓ " + m);

const cat = leer("catalogo.json");
const com = leer("comisiones.json");
const cal = leer("calendario.json");

console.log("\n=== CATÁLOGO ===");
const ordenes = new Set();
for (const m of cat.materias){
  if (m.o == null || typeof m.o !== "number") mal(`materia sin número de orden: ${m.nombre}`);
  if (ordenes.has(m.o)) mal(`número de orden repetido: ${m.o} (${m.nombre})`);
  ordenes.add(m.o);
  if (!m.nombre) mal(`materia ${m.o} sin nombre`);
  if (!m.electiva && (m.nivel == null)) mal(`${m.nombre} no tiene nivel`);
  if (typeof m.hs !== "number" || m.hs <= 0) ojo(`${m.nombre} sin horas cátedra`);
}
bien(`${cat.materias.length} materias, ${cat.materias.filter(m=>m.electiva).length} electivas`);

console.log("\n=== CORRELATIVAS ===");
let refs = 0;
for (const [o, c] of Object.entries(cat.correlativas)){
  if (!ordenes.has(+o)) mal(`correlativas de una materia inexistente: ${o}`);
  for (const lista of [c.c || [], c.a || []])
    for (const x of lista){
      refs++;
      if (!ordenes.has(x)) mal(`la materia ${o} pide la ${x}, que no está en el plan`);
    }
}
bien(`${Object.keys(cat.correlativas).length} materias con correlativas, ${refs} referencias`);

/* Un ciclo haría que dos materias se bloqueen entre sí para siempre y la app
   las mostraría como imposibles de cursar, sin decir por qué. */
const visto = {}, pila = new Set();
let ciclos = 0;
function recorrer(o, camino){
  if (pila.has(o)){ mal(`ciclo de correlativas: ${[...camino, o].join(" → ")}`); ciclos++; return; }
  if (visto[o]) return;
  visto[o] = 1; pila.add(o);
  const c = cat.correlativas[o] || { c:[], a:[] };
  for (const x of [...(c.c||[]), ...(c.a||[])]) recorrer(x, [...camino, o]);
  pila.delete(o);
}
for (const o of ordenes) recorrer(o, []);
if (!ciclos) bien("sin ciclos: toda materia se puede llegar a cursar");

console.log("\n=== COMISIONES ===");
const norm = s => (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"")
  .replace(/\s*\((int|elec|elect|electiva)\.?\)\s*/gi," ").replace(/\s+/g," ").trim().toLowerCase();
const porNombre = new Map(cat.materias.map(m => [norm(m.nombre), m]));
const conCom = new Set();
const huerfanas = new Set();
for (const c of (com.comisiones || [])){
  const m = porNombre.get(norm(c.materia));
  if (m) conCom.add(m.o); else huerfanas.add(c.materia);
  for (const b of (c.bloques || [])){
    if (b.inicio >= b.fin) mal(`${c.curso} ${c.materia}: un bloque termina antes de empezar`);
    if (b.dia < 0 || b.dia > 6) mal(`${c.curso} ${c.materia}: día fuera de rango (${b.dia})`);
  }
}
bien(`${(com.comisiones||[]).length} comisiones`);
for (const h of huerfanas) ojo(`comisión de "${h}": ese nombre no existe en el plan (¿falta un ALIAS?)`);
const sinCom = cat.materias.filter(m => !conCom.has(m.o));
if (sinCom.length) ojo(`${sinCom.length} materias sin ninguna comisión: ${sinCom.slice(0,5).map(m=>m.nombre).join(", ")}${sinCom.length>5?"…":""}`);
else bien("todas las materias tienen al menos una comisión");

console.log("\n=== CALENDARIO ===");
/* No alcanza con el formato: "2026-13-99" tiene la forma correcta y no existe.
   Se arma la fecha y se comprueba que el navegador la entienda igual. */
const fecha = f => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const d = new Date(f + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0,10) === f;
};
for (const e of cal){
  if (!fecha(e.d)) mal(`fecha mal escrita: ${e.d} (${e.t})`);
  if (e.h && !fecha(e.h)) mal(`fecha de fin mal escrita: ${e.h} (${e.t})`);
  if (e.h && e.h < e.d) mal(`"${e.t}" termina antes de empezar`);
  if (!e.t) mal(`una entrada sin texto (${e.d})`);
}
bien(`${cal.length} entradas`);
if (cat.mesas) for (const m of cat.mesas){
  if (m.hasta < m.desde) mal(`mesa "${m.nombre}" termina antes de empezar`);
  if (m.inscHasta && m.inscDesde && m.inscHasta < m.inscDesde)
    mal(`inscripción de "${m.nombre}" termina antes de empezar`);
}

console.log("\n=== OTROS ===");
if (cat.integradoraFinal != null && !ordenes.has(cat.integradoraFinal))
  mal(`integradoraFinal apunta a la materia ${cat.integradoraFinal}, que no existe`);
else if (cat.integradoraFinal != null) bien(`integradora final: ${cat.materias.find(m=>m.o===cat.integradoraFinal).nombre}`);
if (cat.electivasHs && !cat.materias.some(m=>m.electiva))
  ojo("pide horas de electivas pero no hay ninguna materia marcada como electiva");

console.log(errores ? `\n✗ ${errores} error(es)${avisos?` y ${avisos} aviso(s)`:""}`
  : avisos ? `\n✓ sin errores · ${avisos} aviso(s) para mirar`
  : "\n✓ todo en orden");
process.exit(errores ? 1 : 0);
