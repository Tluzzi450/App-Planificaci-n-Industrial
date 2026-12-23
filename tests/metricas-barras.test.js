const {chk,fin,esperar,abrir,ir}=require("./base");
(async()=>{
const EST={estados:{1:"aprobada",2:"aprobada",3:"aprobada",4:"aprobada"},
           notas:{1:9,2:7,3:7,4:10}};
const s=await abrir(EST); ir(s.d,"avance"); await esperar(350);
s.d.querySelector("#verMetricas").click(); await esperar(300);
const cols=()=>[...s.d.querySelectorAll(".met-histo .col")];

console.log("\n=== 1. ARRANCA SIN NADA ELEGIDO ===");
chk(!s.d.querySelector(".met-lista"),"sin listado todavía");
chk(!!s.d.querySelector(".met-ayuda"),"pero con la invitación a tocar una barra");
chk(!s.d.querySelector(".met-histo.eligiendo"),"ninguna barra apagada");
chk(cols().every(c=>c.tagName==="BUTTON"),"cada barra es un botón");
chk(cols().every(c=>c.getAttribute("aria-pressed")==="false"),"ninguna marcada");

console.log("\n=== 2. ELEGIR UNA BARRA ===");
{
 const c7=cols().find(c=>c.dataset.nota==="7");
 c7.click(); await esperar(200);
 const l=s.d.querySelector(".met-lista");
 chk(!!l,"aparece el listado");
 const its=[...l.querySelectorAll(".it .nom")].map(x=>x.textContent);
 chk(its.length===2,`las 2 materias con 7 — ${its.length}`);
 const esperadas=["Análisis Matemático I","Álgebra y Geometría Analítica",
                  "Física I","Química General","Ingeniería y Sociedad",
                  "Sistemas de Representación","Fundamentos de Informática"];
 chk(its.every(n=>esperadas.includes(n)),`y son del plan — ${its.join(" / ")}`);
 chk(/con 7/.test(l.querySelector(".cab").textContent),"el encabezado dice qué nota es");
 chk(!!l.querySelector(".it .niv"),"cada una con su nivel");
}

console.log("\n=== 3. SE RESALTA Y LAS DEMÁS SE APAGAN ===");
{
 chk(!!s.d.querySelector(".met-histo.eligiendo"),"el histograma entra en modo selección");
 const sel=cols().filter(c=>c.classList.contains("sel"));
 chk(sel.length===1&&sel[0].dataset.nota==="7",`sólo la del 7 — ${sel.map(c=>c.dataset.nota)}`);
 chk(sel[0].getAttribute("aria-pressed")==="true","marcada también para el lector de pantalla");
 const css=[...s.d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 chk(/\.met-histo\.eligiendo \.col:not\(\.sel\) \.b\{opacity:\.3\}/.test(css),"las otras barras bajan a 30%");
}

console.log("\n=== 4. CAMBIAR Y SOLTAR ===");
{
 cols().find(c=>c.dataset.nota==="10").click(); await esperar(200);
 const its=[...s.d.querySelectorAll(".met-lista .it .nom")];
 chk(its.length===1,`una sola con 10 — ${its.length}`);
 chk(cols().filter(c=>c.classList.contains("sel"))[0].dataset.nota==="10","se movió la marca");
 cols().find(c=>c.dataset.nota==="10").click(); await esperar(200);
 chk(!s.d.querySelector(".met-lista"),"tocarla de nuevo la suelta");
 chk(!s.d.querySelector(".met-histo.eligiendo"),"y vuelven todas a full");
 chk(!!s.d.querySelector(".met-ayuda"),"con la invitación otra vez");
}

console.log("\n=== 5. LA ✕ TAMBIÉN SUELTA ===");
{
 cols().find(c=>c.dataset.nota==="9").click(); await esperar(200);
 chk(!!s.d.querySelector("#metCerrarNota"),"está la cruz");
 s.d.querySelector("#metCerrarNota").click(); await esperar(200);
 chk(!s.d.querySelector(".met-lista"),"y suelta la selección");
}

console.log("\n=== 6. NO SE PIERDE EL RESTO ===");
{
 cols().find(c=>c.dataset.nota==="7").click(); await esperar(200);
 const cajas=[...s.d.querySelectorAll("#panelMetricas .met-caja h4")].map(x=>x.textContent);
 chk(cajas.some(x=>/Distribución/.test(x)),"sigue el histograma");
 chk(cajas.some(x=>/Avance por nivel/.test(x)),"sigue el avance por nivel");
 chk(s.d.querySelectorAll("#tilesAvance .tile").length===6,"y las fichas de arriba");
 // al cerrar el panel se olvida la selección
 s.d.querySelector("#verMetricas").click(); await esperar(250);
 s.d.querySelector("#verMetricas").click(); await esperar(300);
 chk(!s.d.querySelector(".met-lista"),"al cerrar y abrir, arranca limpio");
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
fin();
})();
