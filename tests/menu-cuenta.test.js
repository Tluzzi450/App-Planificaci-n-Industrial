const {chk,fin,esperar,abrir}=require("./base");
(async()=>{
const s=await abrir({estados:{1:"aprobada"}}); await esperar(350);
const d=s.d, $=q=>d.querySelector(q);

console.log("\n=== 0. LA CARRERA VA PRIMERO ===");
{
 chk($("header h1").textContent==="Ingeniería Industrial","el título es la carrera");
 const orden=[...$(".head-int").children].map(e=>e.className).join(" ");
 chk(orden==="logo-iso head-tit logo-marca head-acc",`el logo completo queda a la derecha — ${orden}`);
}

console.log("\n=== 1. ARRIBA QUEDAN DOS BOTONES ===");
{
 const sueltos=[...d.querySelectorAll(".head-acc > .btn")].map(b=>b.id);
 chk(sueltos.length===1&&sueltos[0]==="btnTema",`sólo el tema afuera — ${sueltos.join(",")||"ninguno"}`);
 chk(!!$(".head-acc .cuenta #btnCuenta"),"y el avatar de la cuenta");
 for(const id of ["btnSync","btnExportar","btnImportar","btnReiniciar","btnInstalarApp","btnActualizarApp","inpImportar"])
   chk(!!$("#menuCuenta #"+id),`${id} quedó adentro del menú`);
}

console.log("\n=== 2. ARRANCA CERRADO Y ABRE AL TOCARLO ===");
{
 chk($("#menuCuenta").hidden,"cerrado al entrar");
 chk($("#btnCuenta").getAttribute("aria-expanded")==="false","y anunciado como cerrado");
 $("#btnCuenta").click(); await esperar(120);
 chk(!$("#menuCuenta").hidden,"abre");
 chk($("#btnCuenta").getAttribute("aria-expanded")==="true","y lo anuncia");
 $("#btnCuenta").click(); await esperar(120);
 chk($("#menuCuenta").hidden,"y vuelve a cerrar");
}

console.log("\n=== 3. SE CIERRA SOLO ===");
{
 $("#btnCuenta").click(); await esperar(120);
 d.body.click(); await esperar(120);
 chk($("#menuCuenta").hidden,"al tocar afuera");
 $("#btnCuenta").click(); await esperar(120);
 d.dispatchEvent(new s.w.KeyboardEvent("keydown",{key:"Escape",bubbles:true})); await esperar(120);
 chk($("#menuCuenta").hidden,"con Escape");
 $("#btnCuenta").click(); await esperar(120);
 $("#btnExportar").click(); await esperar(200);
 chk($("#menuCuenta").hidden,"y al elegir una opción");
}

console.log("\n=== 4. LA CABECERA DICE QUIÉN SOS ===");
{
 $("#btnCuenta").click(); await esperar(150);
 const t=$("#mcCab").textContent;
 chk(/Sin cuenta/.test(t),`sin sesión lo dice — «${t.slice(0,40)}»`);
 chk(/este dispositivo/.test(t),"y explica dónde quedan los datos");
 chk($("#avaIni").textContent==="··","el avatar sin iniciales");
 chk($("#btnCuenta").classList.contains("sync-pend"),"y el círculo en amarillo: no está sincronizado");
 $("#btnCuenta").click(); await esperar(100);
 s.w.eval('usuario={uid:"u1",displayName:"Tomas Thiago LUZZI",email:"tluzzi450@alumnos.frh.utn.edu.ar"}; pintarMenuCuenta();');
 await esperar(120);
 chk($("#avaIni").textContent==="TL",`las iniciales — ${$("#avaIni").textContent}`);
 chk($("#btnCuenta").classList.contains("sync-ok"),"y el círculo en verde al haber sesión");
 $("#btnCuenta").click(); await esperar(150);
 const t2=$("#mcCab").textContent;
 chk(/Tomas Thiago LUZZI/.test(t2),"el nombre");
 chk(/tluzzi450@alumnos\.frh\.utn\.edu\.ar/.test(t2),"el correo");
 $("#btnCuenta").click(); await esperar(100);
}

console.log("\n=== 5. LAS ACCIONES SIGUEN SIENDO LAS MISMAS ===");
{
 chk(/Reiniciar plan de Industrial/.test($("#btnReiniciar").textContent),
     `el reiniciar nombra la carrera — «${$("#btnReiniciar").textContent}»`);
 chk(typeof $("#btnExportar").onclick==="function","exportar tiene su acción");
 chk(typeof $("#btnImportar").onclick==="function","importar también");
 chk(typeof $("#btnReiniciar").onclick==="function","y reiniciar");
 chk(typeof $("#btnInstalarApp").onclick==="function","instalar");
 chk(typeof $("#btnActualizarApp").onclick==="function","buscar actualización");
 chk(typeof $("#btnTema").onclick==="function","y el tema, que quedó afuera");
}

console.log("\n=== 6. EL BOTÓN DE SESIÓN OCULTO NO SE CUELA ===");
{
 const css=[...d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 chk(/\.menu-cuenta \.btn\[hidden\]\{display:none\}/.test(css),
     "hay regla para que hidden gane sobre el display del menú");
 chk(!$("#btnSync").hidden,"con Firebase configurado, el de sesión se ve");
 chk(/Iniciar sesión/.test($("#btnSync").textContent),
     `y sin sesión invita a entrar — «${$("#btnSync").textContent}»`);
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
console.log("\n=== 7. EL SEMÁFORO DE LA SINCRONIZACIÓN ===");
{
 const b=$("#btnCuenta");
 const estado=()=>b.classList.contains("sync-ok")?"verde"
              :b.classList.contains("sync-pend")?"amarillo":"neutro";
 s.w.eval('usuario=null; pushPendiente=false; ultimaSync=null; pintarMenuCuenta();'); await esperar(100);
 chk(estado()==="amarillo",`sin sesión, amarillo — ${estado()}`);
 s.w.eval('usuario={uid:"u1",email:"a@b.c"}; ultimaSync=new Date(); pintarMenuCuenta();'); await esperar(100);
 chk(estado()==="verde",`con sesión y al día, verde — ${estado()}`);
 s.w.eval('pushPendiente=true; pintarMenuCuenta();'); await esperar(100);
 chk(estado()==="amarillo",`con cambios sin subir, amarillo — ${estado()}`);
 chk(/Guardando cambios/.test(b.title),`y el title lo dice — «${b.title}»`);
 s.w.eval('pushPendiente=false; pintarMenuCuenta();'); await esperar(100);
 chk(estado()==="verde",`al terminar vuelve a verde — ${estado()}`);
 chk(/Sin cambios pendientes/.test(b.title),"y el title también");
 // el color nunca va solo
 $("#btnCuenta").click(); await esperar(150);
 chk(/Sin cambios pendientes/.test($("#mcCab").textContent),"la cabecera repite el estado en palabras");
 $("#btnCuenta").click(); await esperar(100);
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
console.log("\n=== 8. EL COLOR VA EN EL CONTORNO Y SE ANIMA ===");
{
 const css=[...d.querySelectorAll("style")].map(x=>x.textContent).join("\n");
 chk(/\.btn\.ava\.sync-ok>span\{--sem:#4f9e22\}/.test(css),"el verde pinta el anillo, no el relleno");
 chk(/\.btn\.ava\.sync-pend>span\{--sem:#cc8200\}/.test(css),"y el amarillo igual");
 chk(/\.btn\.ava\.con-sesion>span\{background:var\(--marca\);color:#fff\}/.test(css),
     "el relleno vuelve a ser el azul de la marca con sesión");
 chk(/@keyframes avaOnda/.test(css)&&/@keyframes avaLatir/.test(css),"están las dos animaciones");
 chk(/prefers-reduced-motion/.test(css),"y se apagan para quien pide menos movimiento");
 const a=$("#avaIni"), b=$("#btnCuenta");
 a.classList.remove("cambio");
 s.w.eval('usuario=null; pushPendiente=false; ultimaSync=null; semAnterior=null; pintarMenuCuenta();');
 await esperar(100);
 chk(!a.classList.contains("cambio"),"la primera pintada no dispara la onda");
 s.w.eval('usuario={uid:"u1",email:"a@b.c"}; ultimaSync=new Date(); pintarMenuCuenta();');
 await esperar(100);
 chk(a.classList.contains("cambio"),"al pasar a verde sí");
 chk(b.classList.contains("sync-ok")&&b.classList.contains("con-sesion"),"con el anillo verde y el relleno de sesión");
 s.w.eval('pintarMenuCuenta();'); await esperar(100);
 chk(a.classList.contains("cambio"),"repintar sin cambio de estado no la vuelve a lanzar");
 chk(s.w.errores.length===0,s.w.errores.length?s.w.errores.join(" · "):"sin errores");
}
fin();
})();