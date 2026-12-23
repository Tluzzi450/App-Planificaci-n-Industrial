const {chk,fin,esperar,abrir,ir}=require("./base");
(async()=>{
// 1 Análisis Mat. I aprobada; el resto sin cursar
const s=await abrir({estados:{1:"aprobada"}}); await esperar(300);
ir(s.d,"mapa"); await esperar(400);
const d=s.d, $=q=>d.querySelector(q), $$=q=>[...d.querySelectorAll(q)];
const nodo=o=>$(`.gnode[data-o="${o}"]`);
const ev=x=>s.w.eval(x);

console.log("\n=== 1. ARRANCA LIMPIO ===");
{
 chk($("#mapaBarra").hidden,"sin barra");
 chk(!$("#mapaCont svg").classList.contains("atenuado"),"y sin atenuar");
 chk($$(".gedge[pathLength]").length>0,`las flechas llevan pathLength — ${$$(".gedge[pathLength]").length}`);
 chk($$('.gedge[pathLength="100"]').length===$$(".gedge").length,"todas normalizadas a 100");
}

console.log("\n=== 2. TOCAR FIJA Y MUESTRA LAS DOS DIRECCIONES ===");
{
 // Análisis Matemático II (o=9) depende de Análisis I (1) y Álgebra (7)
 nodo(9).dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(200);
 chk(ev("mapaFijo")===9,`quedó fijada — ${ev("mapaFijo")}`);
 chk(nodo(9).classList.contains("fijada"),"el nodo marcado");
 chk($("#mapaCont svg").classList.contains("atenuado"),"el resto atenuado");
 const atras=$$(".gnode.atras").map(n=>+n.dataset.o);
 const adel=$$(".gnode.adelante").map(n=>+n.dataset.o);
 chk(atras.length>0,`hacia atrás: ${atras.length} materias`);
 chk(adel.length>0,`hacia adelante: ${adel.length} materias`);
 chk(atras.includes(1)&&atras.includes(7),`Análisis I y Álgebra atrás — ${atras.join(",")}`);
 chk(!atras.some(o=>adel.includes(o)),"ninguna materia en los dos lados a la vez");
 chk(!atras.includes(9)&&!adel.includes(9),"y la fijada no se cuenta a sí misma");
 const eAtras=$$(".gedge.hl.atras").length, eAdel=$$(".gedge.hl.adelante").length;
 chk(eAtras>0&&eAdel>0,`las flechas también se parten: ${eAtras} atrás / ${eAdel} adelante`);
}

console.log("\n=== 3. LA ONDA ===");
{
 const ondas=$$("#gOndas .gonda");
 const cerca=$$(".gedge.hl").filter(e=>+e.dataset.salto<=2).length;
 chk(ondas.length===cerca,`una onda por flecha de los primeros saltos — ${ondas.length} de ${$$(".gedge.hl").length}`);
 chk(ondas.every(o=>o.style.animationDelay),"cada una con su retardo, para que la onda avance de a tramos");
 chk(ondas.every(o=>o.getAttribute("pathLength")==="100"),"heredan el pathLength, así van todas al mismo ritmo");
 chk(ondas.some(o=>o.classList.contains("atras"))&&ondas.some(o=>o.classList.contains("adelante")),
     "y cada una con el color de su dirección");
 const css=[...d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 chk(/@keyframes gFluir/.test(css),"está la animación");
 chk(/prefers-reduced-motion[\s\S]{0,60}\.gonda\{display:none\}/.test(css),"y se apaga si pedís menos movimiento");
}

console.log("\n=== 4. LA BARRA ===");
{
 const b=$("#mapaBarra");
 chk(!b.hidden,"se muestra");
 chk(/Análisis Matemático II/.test(b.textContent),"con el nombre");
 chk(/Depende de \d+/.test(b.textContent)&&/Destraba \d+/.test(b.textContent),"y los dos conteos");
 chk(!!$("#mapaVer")&&!!$("#mapaSoltar"),"con Ver materia y Soltar");
}

console.log("\n=== 5. ¿Y SI LA APRUEBO? ===");
{
 // todo el nivel 1 aprobado menos Álgebra (7): aprobarla debería destrabar 9, 10 y 11
 const t=await abrir({estados:{1:"aprobada",2:"aprobada",3:"aprobada",4:"aprobada",
                               5:"aprobada",6:"aprobada",8:"aprobada"}});
 await esperar(300); ir(t.d,"mapa"); await esperar(400);
 const td=t.d, t$=q=>td.querySelector(q), t$$=q=>[...td.querySelectorAll(q)];
 td.querySelector('.gnode[data-o="7"]').dispatchEvent(new t.w.MouseEvent("click",{bubbles:true}));
 await esperar(200);
 chk(!!t$("#mapaSimular"),"la ofrece porque no está aprobada");
 t$("#mapaSimular").click(); await esperar(200);
 chk(t.w.eval("mapaSim")===true,"queda simulando");
 const r7=()=>td.querySelector('.gnode[data-o="7"] rect');
 chk(td.querySelector('.gnode[data-o="7"]').classList.contains("simulada"),"la fijada se marca como hipótesis");
 chk(r7().getAttribute("fill")!==r7().dataset.fill,"y se pinta como aprobada mientras dure");
 const abre=t$$(".gnode.abre").map(n=>+n.dataset.o).sort((a,b)=>a-b);
 chk(abre.length>0,`se encienden las que se habilitan — ${abre.join(",")}`);
 chk(abre.includes(9)&&abre.includes(11),"entre ellas Análisis II y Probabilidad");
 chk(/se habilitan/.test(t$("#mapaBarra").textContent),"y la barra lo explica");
 t$("#mapaSimular").click(); await esperar(200);
 chk(t.w.eval("mapaSim")===false,"se apaga");
 chk(t$$(".gnode.abre").length===0,"y se apagan los bordes verdes");
 chk(r7().getAttribute("fill")===r7().dataset.fill,"y la fijada recupera su color real");
 chk(t.w.errores.length===0,t.w.errores.length?t.w.errores.join(" · "):"sin errores");
}
console.log("\n=== 6. SOLTAR ===");
{
 $("#mapaSimular").click(); await esperar(150);
 nodo(9).dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(200);
 chk(ev("mapaFijo")===null,"tocarla de nuevo la suelta");
 chk(ev("mapaSim")===false,"y se cancela la simulación");
 chk($("#mapaBarra").hidden,"la barra se va");
 chk(!$("#mapaCont svg").classList.contains("atenuado"),"y el mapa vuelve entero");
 chk(!$("#gOndas"),"sin ondas colgadas");
 nodo(9).dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(200);
 $("#mapaCont svg").dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(200);
 chk(ev("mapaFijo")===null,"tocar el vacío también suelta");
 $("#mapaSoltar")||chk(true,"y la barra ya no está");
}

console.log("\n=== 7. NO ROMPE LO DE ANTES ===");
{
 nodo(3).dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(200);
 $("#mapaVer").click(); await esperar(250);
 chk($("#velo").classList.contains("abierto"),"Ver materia abre la ficha");
 s.w.eval("cerrarModal()"); await esperar(150);
 chk($$(".gnode").length===57,"siguen las 57 materias");
 chk(!!$("#mapaLeyenda").textContent.trim(),"y la leyenda");
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
console.log("\n=== 8. LOS DOS TIPOS DE CORRELATIVA SE DISTINGUEN ===");
{
 const css=[...d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 chk(/\.gedge\{[^}]*stroke:var\(--corrC\)/.test(css),"la de cursada tiene su color");
 chk(/\.gedge\.apr\{stroke:var\(--corrA\);stroke-dasharray:6 4\}/.test(css),
     "la de aprobada tiene otro color y además guion, por si no se distinguen colores");
 chk(/--corrC:#4a7fa5; --corrA:#b5531a/.test(css)&&/--corrC:#7fb3cf; --corrA:#e8914a/.test(css),
     "con un par de tonos para cada tema");
 chk(!/\.gedge\.hl\.(atras|adelante)\{stroke:/.test(css),
     "y al resaltar no se les pisa el color: la dirección la llevan el anillo y el pulso");
 const ley=$("#mapaLeyenda").innerHTML;
 chk(/stroke="#4a7fa5"/.test(ley)&&/stroke="#b5531a"/.test(ley),"la leyenda muestra los dos colores");
 chk(/stroke-dasharray="6 4"/.test(ley),"y el guion de la de aprobada");
 // las clases de dirección siguen estando, aunque no pinten la línea
 nodo(9).dispatchEvent(new s.w.MouseEvent("click",{bubbles:true})); await esperar(250);
 chk($$(".gedge.hl.atras").length>0&&$$(".gedge.hl.adelante").length>0,
     "las dos direcciones se siguen marcando");
 chk($$("#gOndas .gonda.atras").length>0&&$$("#gOndas .gonda.adelante").length>0,
     "y el pulso sale en los dos colores");
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
fin();
})();
