const {chk,fin,iso,esperar,abrir,ir,conGrupo,GRP,EVG}=require("./base");
(async()=>{

console.log("\n=== 1. EL HISTOGRAMA SÓLO MUESTRA LO QUE HAY ===");
{
 const s=await abrir({estados:{1:"aprobada",2:"aprobada",3:"aprobada"},notas:{1:9,2:9,3:6}});
 ir(s.d,"avance"); await esperar(350); s.d.querySelector("#verMetricas").click(); await esperar(250);
 const cols=[...s.d.querySelectorAll(".met-histo .col")];
 const notas=cols.map(c=>c.querySelector(".n").textContent);
 chk(notas.join(",")==="6,9",`sólo el 6 y el 9 — ${notas.join(",")}`);
 chk(!cols.some(c=>c.querySelector(".c").textContent.trim()===""),"ninguna columna sin número");
 chk(!s.d.querySelector(".met-histo .b.cero"),"y ninguna barra fantasma");
 const una=await abrir({estados:{1:"aprobada"},notas:{1:8}});
 ir(una.d,"avance"); await esperar(350); una.d.querySelector("#verMetricas").click(); await esperar(250);
 const c2=[...una.d.querySelectorAll(".met-histo .col")].map(c=>c.querySelector(".n").textContent);
 chk(c2.join(",")==="8",`con una sola nota, una sola columna — ${c2.join(",")}`);
 chk(s.w.errores.length===0,"sin errores");
}

console.log("\n=== 2. EL LINK ES TEXTO, SIN LÍNEA DEBAJO ===");
{
 const s=await abrir({}); ir(s.d,"avance"); await esperar(300);
 const css=[...s.d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 const regla=css.split("\n").find(l=>l.includes(".met-link{"));
 chk(regla&&!/border-bottom/.test(css.slice(css.indexOf(".met-link{"),css.indexOf(".met-panel"))),
     "sin border-bottom en .met-link");
 chk(!!s.d.querySelector("#verMetricas"),"el link sigue estando");
}

console.log("\n=== 3. EL PIN NO APARECE EN CALENDARIO COMPARTIDO ===");
{
 const ex=[{id:1,o:1,tipo:"parcial",fecha:iso(1),notas:""}];
 const g=await conGrupo([GRP("g1","Comisión 3I5",{a:EVG("Parcial de Física",iso(1))})],{examenes:ex});
 await esperar(250);
 chk(!g.d.querySelector(".pin-caja"),"en el grupo no hay pin");
 chk(!!g.d.querySelector(".gr-prox"),"pero sí el aviso de próximos");
 ir(g.d,"agenda"); await esperar(300);
 chk(!!g.d.querySelector(".pin-caja"),"y al volver a la agenda el pin vuelve");
 ir(g.d,"materias"); await esperar(300);
 chk(!!g.d.querySelector(".pin-caja"),"también en materias");
 ir(g.d,"compartido"); await esperar(300);
 chk(!g.d.querySelector(".pin-caja"),"y se va de nuevo en el grupo");
 chk(g.w.errores.length===0,"sin errores");
}

console.log("\n=== 4. MAYÚSCULA AL EMPEZAR ===");
{
 const s=await abrir({estados:{1:"aprobada",2:"regular",3:"cursando"},notas:{1:9},
   examenes:[{id:1,o:2,tipo:"parcial",fecha:iso(2),notas:""}]});
 ir(s.d,"avance"); await esperar(350);
 const t=s.d.querySelector("#tilesAvance").textContent;
 for(const q of ["Obligatorias aprobadas","De la carga horaria","Promedio","Finales pendientes","Cursando ahora"])
  chk(t.includes(q),q);
 ir(s.d,"agenda"); await esperar(300);
 const ag=s.d.querySelector("#vista-agenda").textContent;
 chk(/Editar/.test(ag)&&!/>editar</.test(s.d.querySelector("#vista-agenda").innerHTML),"los botones Editar / Eliminar");
 chk(/Tuyo/.test(ag)&&/Calendario/.test(ag),"la leyenda del calendario");
 const mes=s.d.querySelector(".cal-cab")?.textContent||ag;
 chk(/[A-ZÁÉÍÓÚ]\w+ de 20\d\d/.test(mes),`el mes encabeza con mayúscula — ${(mes.match(/\w+ de 20\d\d/)||[""])[0]}`);
 ir(s.d,"mapa"); await esperar(350);
 const mp=s.d.querySelector("#vista-mapa").textContent;
 chk(/Correlativa de cursada/.test(mp)&&/Debe estar aprobada/.test(mp)&&/Electiva/.test(mp),"la leyenda del mapa");
 chk(s.w.errores.length===0,"sin errores");
}

console.log("\n=== 5. LA CUENTA REGRESIVA TAMBIÉN ===");
{
 const s=await abrir({examenes:[{id:1,o:1,tipo:"parcial",fecha:iso(5),notas:""}]});
 ir(s.d,"agenda"); await esperar(300);
 const h=s.d.querySelector("#vista-agenda").innerHTML;
 chk(!/>en \d+ días</.test(h),"sin «en N días» en minúscula");
 const g=await conGrupo([GRP("g1","C3I5",{a:EVG("Parcial",iso(4))})]);
 await esperar(250);
 const gh=g.d.querySelector(".gr-prox").innerHTML;
 chk(/En \d+ días|Es hoy|Mañana/.test(gh),"y en el grupo arranca con mayúscula");
}
fin();
})();
