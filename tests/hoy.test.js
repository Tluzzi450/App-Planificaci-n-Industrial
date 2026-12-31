/* La pantalla «Hoy»: qué muestra según el día. Cada caso fija el reloj. */
const {chk,fin,esperar,abrir,conGrupo,GRP,EVG,ir}=require("./base");
const EST={estados:{13:"regular",14:"regular",16:"cursando",17:"cursando",19:"cursando"},
 grilla:{16:"IN1-I2|ingles i",17:"3I4|costos y presupuestos",19:"3I4|comercializacion"}};
for(let o=1;o<=12;o++) EST.estados[o]="aprobada";
const ex=(id,o,tipo,fecha,hora="",x={})=>({id,o,tipo,fecha,hora,detalle:"",notas:"",...x});
const caso=async(ahora,examenes=[],est={})=>{
 const s=await abrir({...EST,examenes,...est},{ahora});
 const v=s.d.querySelector("#vista-hoy"), t=q=>[...v.querySelectorAll(q)].map(x=>x.textContent.replace(/\s+/g," ").trim());
 return {...s,v,tit:t("h2")[0],pral:t(".hoy-pral")[0]||"",filas:t(".hoy-fila"),todo:t(".hoy")[0]};
};
(async()=>{
console.log("\n=== DÍA DE CURSADA ===");
let s=await caso("2026-04-08T17:10",[ex(1,17,"tp","2026-04-10")]);
chk(s.w.eval("vista")==="hoy"&&!s.v.hidden,"es la pantalla de inicio");
chk(s.tit==="Hoy cursás 2 materias",s.tit);
chk(/Empieza en 1 h 20 min.*Comercialización.*18:30 a 20:45.*1102.*3I4/.test(s.pral),s.pral);
chk(/21:00 *Costos y Presupuestos/.test(s.filas[0]),s.filas[0]);
chk(s.filas.some(x=>/^2 ?días ?Entrega de TP/.test(x)),"la entrega, en 2 días");
chk(s.filas.some(x=>/^12 ?días ?Inscripción a exámenes ?Abre el 20 de abril/.test(x)),"la inscripción que abre");
chk(!s.d.querySelector(".pin-caja")&&!s.d.querySelector(".banner"),"sin el pin ni el banner, que repetirían lo mismo");
chk(!/ciclo 2026/.test(s.todo),"el horario del año no lleva aclaración");
s=await caso("2026-04-08T19:00"); chk(/^Ahora, hasta las 20:45/.test(s.pral),"durante la clase: "+s.pral);
s=await caso("2026-04-08T23:30"); chk(s.tit==="Terminaste por hoy"&&/es mañana.*Inglés I|es mañana.*Ingles I/.test(s.pral),s.tit+" · "+s.pral);

console.log("\n=== SIN CLASES ===");
s=await caso("2026-04-13T10:00"); chk(s.tit==="Hoy no cursás"&&/en 2 días.*Comercialización.*Miércoles 15/.test(s.pral),s.pral);
s=await caso("2026-04-02T10:00"); chk(s.tit==="Hoy no hay clases"&&/Malvinas/.test(s.todo)&&!/18:30 a 20:00/.test(s.pral),"un feriado que cae en día de cursada");
s=await caso("2026-11-26T10:00"); chk(s.tit==="Hoy cursás 1 materia","el día del no docente se cursa: "+s.tit);

s=await caso("2026-09-09T10:00"); chk(s.tit==="Hoy cursás 2 materias","el segundo cuatrimestre: "+s.tit);
s=await caso("2026-12-02T10:00"); chk(s.tit==="Época de finales","diciembre, ya sin clases: "+s.tit);

console.log("\n=== EXÁMENES ===");
s=await caso("2026-05-05T15:00",[ex(1,13,"final","2026-05-05","18:00")]);
chk(s.tit==="Hoy rendís un final"&&/Empieza en 3 h.*Final de Física II.*18:00/.test(s.pral),s.pral);
chk(/Mañana/.test(s.todo)&&s.filas.some(x=>/18:30 *Comercialización/.test(x)),"y lo de mañana");
chk(!/Cómo te fue/.test(s.todo),"todavía no pregunta cómo te fue");
s=await caso("2026-05-06T15:00",[ex(1,19,"parcial","2026-05-06")]);
chk(/Parcial de Comercialización.*18:30 a 20:45.*1102/.test(s.pral)&&!s.filas.some(x=>/^18:30 *Comerc/.test(x)),"un parcial toma hora y aula de su clase, sin repetirla");
s=await caso("2026-05-05T21:00",[ex(1,13,"final","2026-05-05","18:00")]);
const nota=s.v.querySelector('[data-hoy="nota:1"]'); chk(!!nota,"al terminar pregunta cómo te fue");
nota.click(); const $=q=>s.d.querySelector(q), poner=v=>{$("#hoyNota").value=v;$("#hoyNota").oninput()};
poner("2"); chk($("#hoyAprob").hidden,"con un 2 no ofrece aprobarla");
poner("11"); $("#hoyGuardar").click(); chk(s.w.eval("ST.examenes[0].nota")===undefined,"no acepta un 11");
poner("8"); chk(!$("#hoyAprob").hidden,"con un 8 sí");
$("#hoyGuardar").click();
chk(s.w.eval("ST.examenes[0].nota")===8&&s.w.eval("est(13)")==="aprobada"&&s.w.eval("ST.notas[13]")===8,"guarda la nota y aprueba la materia");
chk(!s.v.querySelector('[data-hoy="nota:1"]'),"y deja de preguntar");

console.log("\n=== RECESO Y FINALES ===");
s=await caso("2027-01-10T12:00");
chk(s.tit==="Estás de receso"&&/Inscripción a exámenes.*9 de febrero.*6 de marzo.*30 días/.test(s.pral),s.pral);
chk(s.filas.some(x=>/^2 ?Finales que podés rendir/.test(x)),"los finales habilitados");
chk(s.filas.some(x=>/^78 ?días ?Inicio de clases/.test(x)),"cuándo empiezan las clases");
chk(s.filas.some(x=>/Del 16 de febrero al 10 de marzo/.test(x)),"los finales, entre dos meses");
s=await caso("2027-02-20T12:00"); chk(s.tit==="Época de finales"&&/^Ahora.*Inscripción/.test(s.pral),s.tit+" · "+s.pral);
s=await caso("2026-07-22T12:00"); chk(s.tit==="Estás de receso"||/próxima clase/.test(s.pral),"receso de invierno: "+s.tit+" · "+s.pral);

console.log("\n=== OTRO CICLO, SIN HORARIO, SIN NADA ===");
s=await caso("2027-04-07T17:10"); chk(/ciclo 2026 y puede haber cambiado/.test(s.todo),"avisa que el horario es del año anterior");
s=await caso("2026-04-08T17:10",[],{grilla:{}}); chk(!!s.v.querySelector('[data-hoy="ver:grilla"]'),"sin horario invita a armarlo");
s.v.querySelector('[data-hoy="ver:grilla"]').click(); chk(s.w.eval("vista")==="grilla","y lleva ahí");
s=await caso("2026-04-08T17:10",[],{grilla:{},estados:{}}); chk(!!s.v.querySelector('[data-hoy="ver:materias"]')&&!s.v.querySelector('[data-hoy="ver:grilla"]'),"recién llegado: primero las materias");
chk(s.w.errores.length===0,"sin errores");

console.log("\n=== TOCAR Y GRUPOS ===");
s=await caso("2026-04-08T17:10",[ex(1,17,"tp","2026-04-10")]);
s.v.querySelector('[data-hoy="ex:1"]').click(); s.d.querySelector("#exGuardar").click();
chk(s.w.eval("vista")==="hoy","editar un examen desde acá no te saca de la pantalla");
s.v.querySelector('[data-hoy^="acad:"]').click(); chk(s.w.eval("vista")==="agenda"&&!!s.d.querySelector(".cal-dia.sel"),"una fecha de la facultad abre ese día del calendario");
const g=await conGrupo([GRP("g1","Los de 3I4",{a:EVG("<img src=x>","2026-04-11")})],EST,{ahora:"2026-04-08T17:10"});
ir(g.d,"hoy"); const fg=g.d.querySelector('[data-hoy="gr:g1"]');
chk(!!fg&&/Los de 3I4/.test(fg.textContent)&&!fg.querySelector("img"),"el evento del grupo, sin colar HTML");
fg.click(); await esperar(100); chk(g.w.eval("vista")==="compartido","y abre el calendario compartido");
chk(g.w.errores.length===0,g.w.errores.join()||"sin errores");
fin();
})();
