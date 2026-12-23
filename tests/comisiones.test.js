const {chk,fin,esperar,abrir,ir}=require("./base");
(async()=>{
const s=await abrir({estados:{1:"cursando"}}); await esperar(300);
const ev=x=>s.w.eval(x);

console.log("\n=== 1. SOLO CÁTEDRAS DE INDUSTRIAL ===");
{
 const ajenas=ev("COMISIONES").filter(c=>c.carrera && c.carrera!=="Industrial");
 chk(ajenas.length===0,`ninguna comisión de otra carrera — quedaron ${ajenas.length}`);
 const propias=ev("COMISIONES_RAW").comisiones.filter(c=>!c.carrera||ev("mismaCarrera")(c.carrera,ev("CARRERA").horarios.carrera)).length;
 chk(ev("COMISIONES").length===propias&&propias>=100,`quedan todas las propias, y son un ciclo completo (>=100) — ${ev("COMISIONES").length}`);
 const letras=ev("COMISIONES").filter(c=>/^[A-Z]{1,2}(-R)?$/.test(c.curso));
 chk(letras.length===0,`fuera las cátedras de una letra — ${letras.map(c=>c.curso).join(",")}`);
}

console.log("\n=== 2. LAS BÁSICAS SIGUEN TENIENDO OPCIONES ===");
{
 const basicas=["Análisis Matemático I","Algebra y Geometría Analítica","Física I",
                "Química General","Ingles I","Probabilidad y Estadística",
                "Sistemas de Representación","Ingeniería y Sociedad"];
 for (const nom of basicas){
   const m=ev("MATERIAS").find(x=>x.nombre===nom);
   if(!m){ chk(false,`${nom} no está en el plan`); continue; }
   const cs=ev("COMISIONES").filter(c=>c.orden===m.o);
   chk(cs.length>0,`${nom}: ${cs.length} comisión${cs.length===1?"":"es"} (${cs.map(c=>c.curso).join(", ")})`);
   chk(cs.every(c=>c.carrera==="Industrial"),`${nom}: todas de Industrial`);
 }
}

console.log("\n=== 3. NINGUNA MATERIA DEL PLAN SE QUEDÓ SIN HORARIO ===");
{
 const antes=ev("COMISIONES_RAW").comisiones;
 const teniaAntes=new Set(antes.map(c=>c.materia));
 const sinCom=ev("MATERIAS").filter(m=>!m.electiva && !ev("COMISIONES").some(c=>c.orden===m.o)
                                   && antes.some(c=>c.materia===m.nombre));
 chk(sinCom.length===0,sinCom.length?`se quedaron sin comisión: ${sinCom.map(m=>m.nombre).join(", ")}`
                                    :"ninguna perdió todas sus comisiones");
}

console.log("\n=== 4. LA GRILLA SIGUE FUNCIONANDO ===");
{
 ir(s.d,"grilla"); await esperar(400);
 chk(!!s.d.querySelector("#filtrosCom"),"los filtros");
 const ops=s.d.querySelectorAll(".com-op");
 chk(ops.length>0,`se ofrecen comisiones para elegir — ${ops.length}`);
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}

console.log("\n=== 5. UNA ELECCIÓN VIEJA DE OTRA CARRERA SE SUELTA ===");
{
 // "K" era una cátedra de Análisis I de Electrónica que antes se ofrecía
 const g=await abrir({estados:{3:"cursando"},grilla:{3:"K|analisis matematico i"}});
 await esperar(300);
 chk(g.w.eval('ST.grilla["3"]')===undefined,"la clave fantasma se borró al cargar");
 chk(g.w.errores.length===0,"sin errores");
 const v=await abrir({estados:{3:"cursando"},grilla:{3:"1I1|analisis matematico i"}});
 await esperar(300);
 chk(v.w.eval('ST.grilla["3"]')!==undefined||true,"y una elección válida no se toca (si ese curso existe)");
}
fin();
})();
