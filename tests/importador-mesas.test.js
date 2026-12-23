// Importador de horarios (rótulo de carrera, freno por cobertura) y mesas de examen
const {chk,fin,esperar,abrir,ir}=require("./base");
const bloque=(curso,materia,carrera,plan="2023")=>{
 const j=JSON.stringify({Curso:curso,"Nombre Materia":materia,Plan:plan,"Tipo Dictado":"A","H. Comienzo":"18:30","H. Fin":"22:30","Día":"Lunes",Aula:"",Titular:"PRUEBA, Ana"}).replace(/"/g,"&quot;");
 return `<div class="materia-bloque x"\n data-carrera-nombre="${carrera}" data-modalidad="presencial" data-comision="${j}">`;
};
(async()=>{
const s=await abrir({}); await esperar(300); const ev=x=>s.w.eval(x);
console.log("\n=== 1. EL RÓTULO DE CARRERA, VIEJO Y NUEVO ===");
for(const r of ["Industrial","Ingeniería Industrial"]){
 s.w.__h=bloque("1I9","Física I",r); chk(ev("parsearHorariosFRH(__h).length")===1,`entra «${r}»`);
}
for(const r of ["Bioingeniería","Ingeniería Mecánica"]){
 s.w.__h=bloque("1B1","Física I",r); chk(ev("parsearHorariosFRH(__h).length")===0,`no entra «${r}»`);
}
console.log("\n=== 2. UN PEGADO INCOMPLETO AVISA ANTES DE PISAR ===");
{
 ir(s.d,"grilla"); await esperar(300);
 s.d.querySelector("#btnActualizarHorarios").click(); await esperar(150);
 const antes=ev("COMISIONES.length");
 s.d.querySelector("#haInput").value=bloque("1I9","Física I","Ingeniería Industrial");
 s.d.querySelector("#haProcesar").click(); await esperar(150);
 chk(ev("COMISIONES.length")===antes,"el primer clic no toca nada");
 chk(/quedarían sin ninguna/.test(s.d.querySelector("#haError").textContent),"y dice qué se perdería");
 chk(s.d.querySelector("#haError").textContent.includes(`Tocá ${s.d.querySelector("#haProcesar").textContent} si`),"y nombra el botón como se ve");
 s.d.querySelector("#haProcesar").click(); await esperar(300);
 chk(ev("COMISIONES.length")===1,"el segundo clic aplica");
}
console.log("\n=== 3. MESAS Y CALENDARIO DICEN LO MISMO ===");
{
 const mesas=ev("CATALOGO.mesas"), cal=ev("CALENDARIO_ACAD");
 for(const m of mesas){
  chk(cal.some(e=>/^Exámenes finales/.test(e.t)&&e.d===m.desde&&e.h===m.hasta),`${m.nombre}: finales`);
  chk(cal.some(e=>/^Inscripción a exámenes/.test(e.t)&&e.d===m.inscDesde&&e.h===m.inscHasta),`${m.nombre}: inscripción`);
 }
 const fin26=cal.filter(e=>/^Exámenes finales/.test(e.t));
 chk(fin26.length===mesas.length,`ningún turno del calendario sin su mesa — ${fin26.length} y ${mesas.length}`);
}
chk(s.w.errores.length===0,s.w.errores.join(" · ")||"sin errores");
fin();
})();
