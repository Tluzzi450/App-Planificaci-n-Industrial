#!/usr/bin/env node
/* Código fuente de horarios.frh.utn.edu.ar (lo baja una persona: Ctrl+U) → datos/comisiones.json
 *   node herramientas/importar-horarios.js pagina.html            sólo informa
 *   node herramientas/importar-horarios.js pagina.html --guardar  escribe datos/comisiones.json
 * Usa el MISMO lector que la app (parsearHorariosFRH), así no hay dos versiones. */
const fs=require("fs"),path=require("path"),{abrir,esperar}=require("../tests/base");
const [archivo,op]=process.argv.slice(2); if(!archivo){ console.error("Falta el archivo HTML"); process.exit(1); }
(async()=>{
 const s=await abrir({}); await esperar(300); s.w.__h=fs.readFileSync(archivo,"utf8"); const ev=x=>s.w.eval(x);
 const nuevas=JSON.parse(ev("JSON.stringify(parsearHorariosFRH(__h))"));
 const M=JSON.parse(ev("JSON.stringify(MATERIAS)")), ord=c=>{ s.w.__n=c.materia; return ev("porNombre[norm(__n)]"); };
 const luego=new Set(nuevas.map(ord)), ahora=new Set(ev("COMISIONES").map(c=>c.orden));
 const anio=[...new Set([...s.w.__h.matchAll(/Año académico&quot;:&quot;(\d{4})/g)].map(m=>m[1]))];
 const pierde=M.filter(m=>ahora.has(m.o)&&!luego.has(m.o));
 console.log(`Año académico en la página: ${anio.join(", ")||"no figura"}`);
 console.log(`${nuevas.length} comisiones para ${[...luego].filter(o=>o!==undefined).length} materias; con aula: ${nuevas.filter(c=>c.bloques.some(b=>b.aula)).length}`);
 console.log(`Nombres que no están en el plan: ${[...new Set(nuevas.filter(c=>ord(c)===undefined).map(c=>c.materia))].join(", ")||"ninguno"}`);
 console.log(`Materias que hoy tienen horario y lo perderían (${pierde.length}): ${pierde.map(m=>m.nombre).join(", ")||"ninguna"}`);
 if(op==="--guardar"){
  const por=Object.fromEntries(M.map(m=>[m.o,m])), carrera=ev("CARRERA.horarios.carrera"), d=path.join(__dirname,"..","datos");
  const out=nuevas.map(c=>({...c,carrera,recursantes:/-R$/.test(c.curso),nivel:String((por[ord(c)]||{}).nivel||"")}));
  fs.mkdirSync(d,{recursive:true}); fs.writeFileSync(path.join(d,"comisiones.json"),JSON.stringify({fuente:"https://horarios.frh.utn.edu.ar/",comisiones:out},null,1)+"\n");
  console.log("✓ datos/comisiones.json escrito. Falta aplicar-datos y cambiar CICLO.");
 }
 process.exit(0);
})();
