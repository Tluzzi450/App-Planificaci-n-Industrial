const {chk,fin,iso,esperar,abrir,ir,conGrupo,GRP,EVG}=require("./base");
(async()=>{
const s=await abrir({estados:{1:"aprobada"},notas:{1:9},
 examenes:[{id:1,o:1,tipo:"parcial",fecha:iso(2),notas:""},
           {id:2,o:2,tipo:"final",fecha:iso(20),notas:""}]});

console.log("\n=== TODAS LAS VISTAS ===");
for(const v of ["hoy","materias","grilla","agenda","compartido","mapa","simulador","avance"]){
 ir(s.d,v); await esperar(130);
 chk(!s.d.querySelector("#vista-"+v).hidden,`'${v}'`);
}

console.log("\n=== LO DE CADA SOLAPA ===");
ir(s.d,"agenda"); await esperar(250);
chk(s.d.querySelectorAll("#vista-agenda .burbuja").length===2,"la agenda con sus exámenes");
chk(!!s.d.querySelector("#btnIcsExamenes"),"exportar al calendario");
chk(!!s.d.querySelector("#vista-agenda a.cal"),"el botón de Google Calendar");
chk(!!s.d.querySelector(".pin-caja"),"el pin de inminentes");
ir(s.d,"materias"); await esperar(200);
chk(s.d.querySelectorAll("#contMaterias .card").length>0,"las materias");
chk(!!s.d.querySelector(".nota-final"),"con su nota");
ir(s.d,"mapa"); await esperar(300);
chk(s.d.querySelectorAll("#mapaCont .gnode").length===57,"el mapa con 57 materias");
ir(s.d,"simulador"); await esperar(300);
chk(!!s.d.querySelector("#btnCorrel"),"el simulador");
ir(s.d,"grilla"); await esperar(300);
chk(!!s.d.querySelector("#filtrosCom"),"los filtros de comisión");
chk(!!s.d.querySelector("#btnOptimizar"),"y el armado automático");
ir(s.d,"avance"); await esperar(300);
chk(s.d.querySelectorAll("#tilesAvance .tile").length===6,"las 6 fichas de Mi avance");
chk(!!s.d.querySelector("#verMetricas"),"con el enlace de métricas");

console.log("\n=== EL ENCABEZADO ===");
for(const [id,q] of [["btnTema","el tema"],["btnExportar","exportar"],["btnImportar","importar"],
                     ["btnReiniciar","reiniciar"],["btnInstalarApp","instalar"],["btnActualizarApp","actualizar"]])
 chk(!!s.d.querySelector("#"+id),q);

console.log("\n=== EL CALENDARIO COMPARTIDO ===");
{
 const g=await conGrupo([GRP("g1","Comisión 3I5",{a:EVG("Parcial de Física",iso(4))})]);
 chk(!!g.d.querySelector("#grUnirse2"),"entrar con un código");
 chk(!!g.d.querySelector("#grIcs"),"la exportación del grupo");
 chk(g.d.querySelectorAll("#grCont .burbuja").length===1,"el evento");
 chk(g.d.querySelectorAll("#grCont a.cal").length===1,"con Google Calendar");
 chk(!!g.d.querySelector(".gr-prox"),"y el aviso de eventos próximos");
 chk(g.w.errores.length===0,g.w.errores.length?g.w.errores.join(" · "):"sin errores");
}

console.log("\n=== SIN ERRORES ===");
chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"ninguno");
fin();
})();
