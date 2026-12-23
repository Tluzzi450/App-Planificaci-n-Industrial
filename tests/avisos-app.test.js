// La parte de notificaciones que vive en index.html y sw.js
const fs=require("fs"),path=require("path"),vm=require("vm"),{chk,fin,esperar,abrir,conGrupo,GRP,EVG,iso}=require("./base");
const URL_="https://script.google.com/macros/s/X/exec";
const cartel=(s,sel)=>s.d.querySelector(sel);
/* Navegador con notificaciones, Firebase y el script simulados */
function preparar(s,{permiso="default",clave=""}={}){
 const w=s.w,reg={sub:clave?{options:{applicationServerKey:Uint8Array.from(Buffer.from(clave,"base64url"))},unsubscribe:async()=>{reg.sub=null;reg.bajas++}}:null,bajas:0,registros:0,unreg:0,pedidos:[],docs:{},borrados:[]};
 reg.pushManager={getSubscription:async()=>reg.sub};
 Object.defineProperty(w.navigator,"serviceWorker",{configurable:true,value:{ready:Promise.resolve(reg),getRegistration:async()=>reg}});
 w.PushManager=function(){}; w.Notification={permission:permiso,requestPermission:async()=>w.Notification.permission=reg.respuesta||"granted"};
 w.__M={onRegistered:(m,f)=>{reg.cb=f},register:async()=>{reg.registros++;reg.sub=reg.sub||{unsubscribe:async()=>{reg.sub=null;reg.bajas++}};reg.cb("FID1")},unregister:async()=>{reg.unreg++}};
 w.fetch=async(u,o)=>{reg.pedidos.push([u,JSON.parse(o.body),o]);return {json:async()=>({ok:true})}};
 w.__reg=reg;
 w.eval(`mensajeria={M:window.__M,m:{}}; usuario={uid:"u1",displayName:"Ana"};
  FB=FB||{A:{},F:{},db:{}}; FB.auth={currentUser:{getIdToken:async()=>"TOK"}};
  FB.F={...FB.F,doc:(_,...p)=>({ruta:p.join("/")}),setDoc:async(r,d)=>{__reg.docs[r.ruta]=d},deleteDoc:async r=>{__reg.borrados.push(r.ruta)},
   addDoc:async()=>({id:"NUEVO"})};`);
 return reg;
}
(async()=>{
console.log("\n=== 1. SIN CONFIGURAR NO SE VE NADA ===");
{
 const s=await conGrupo([GRP("g1","Uno",{e1:EVG("Física I",iso(2))})]);
 chk(cartel(s,"#btnAvisos").hidden&&[...s.d.querySelectorAll("[data-avisos]")].every(b=>b.hidden),"sin AVISOS_URL no aparece ningún botón");
 const r=preparar(s); s.w.eval('avisarAlGrupo("g1","e1")'); await esperar(50);
 chk(!r.pedidos.length,"ni se llama a ningún lado");
}

const nuevo=(x={})=>conGrupo([GRP("g1","Uno",{e1:EVG("Física I",iso(2))})],x,{avisos:URL_});
const texto=s=>s.d.querySelector("#modal").textContent.replace(/\s+/g," ");
const LL="planificador-aparato-avisos";

console.log("\n=== 2. ACTIVAR, PROBAR Y DESACTIVAR ===");
{
 const s=await nuevo(),r=preparar(s,{clave:"AAAA"});
 chk(!cartel(s,"#btnAvisos").hidden&&!s.d.querySelector("#grCont [data-avisos]").hidden,"con AVISOS_URL aparece en el menú y en el grupo");
 s.d.querySelector("#btnAvisos").click();
 chk(/Lo inminente/.test(texto(s))&&!!s.d.querySelector("#avActivar"),"el panel explica y ofrece activar");
 s.d.querySelector("#avActivar").click(); await esperar(100);
 chk(r.bajas===1&&r.registros===1,"da de baja la suscripción de la versión vieja antes de registrarse");
 const doc=r.docs["aparatos/FID1"];
 chk(doc&&Object.keys(doc).sort().join()==="actualizado,dispositivo,uid"&&doc.uid==="u1","guarda el aparato con los campos que aceptan las reglas");
 chk(/Activadas en este dispositivo/.test(texto(s)),"y lo muestra activado");
 chk(!/FID1/.test(s.store["planificador-industrial-frh-v1"]||""),"no queda en ST, que se sincroniza");
 s.d.querySelector("#avPrueba").click(); await esperar(100);
 const p=r.pedidos[0];
 chk(p&&p[0]===URL_&&p[1].accion==="prueba"&&p[1].fid==="FID1"&&p[1].token==="TOK","la prueba se pide para este aparato");
 chk(!(p[2].headers),"sin encabezados propios, para que no haya consulta previa");
 s.d.querySelector("#avQuitar").click(); await esperar(100);
 chk(r.borrados.includes("aparatos/FID1")&&!r.sub&&r.unreg>0&&!s.store[LL],"desactivar borra el aparato, la suscripción y la marca");
 chk(!!s.d.querySelector("#avActivar"),"y vuelve a ofrecer activarlas");
}
{
 const s=await nuevo(),r=preparar(s); r.respuesta="denied";
 s.w.eval("abrirModalAvisos()"); s.d.querySelector("#avActivar").click(); await esperar(80);
 chk(!r.registros&&/bloqueadas/.test(texto(s)),"si no da permiso no registra nada y explica cómo habilitarlas");
 s.w.eval("usuario=null; abrirModalAvisos()"); 
 s.w.Notification.permission="default"; s.w.eval("abrirModalAvisos()");
 chk(!!s.d.querySelector("#avLogin"),"sin sesión pide iniciarla");
}

console.log("\n=== 3. AL CARGAR O MODIFICAR UN EVENTO ===");
{
 const s=await nuevo(),r=preparar(s),q=x=>s.d.querySelector(x);
 s.w.eval("grModalEvento(null)");
 q("#geMateria").value=[...q("#geMateria").options].map(o=>o.value).find(Boolean); q("#geFecha").value=iso(5); q("#geGuardar").click(); await esperar(80);
 chk(r.pedidos.length===1&&r.pedidos[0][1].accion==="evento"&&r.pedidos[0][1].grupo==="g1"&&r.pedidos[0][1].evento==="NUEVO","el alta avisa con el id nuevo");
 s.w.eval('grModalEvento({id:"e1",titulo:document.querySelector("#geMateria").value,fecha:"2027-05-05",hora:"",tipo:"tp",detalle:"",autor:"u2",autorNombre:"Beto",creado:""})');
 q("#geGuardar").click(); await esperar(80);
 chk(r.pedidos.length===2&&r.pedidos[1][1].evento==="e1","la modificación también");
 s.w.fetch=async()=>{throw new Error("sin red")}; s.w.eval("grModalEvento(null)");
 q("#geMateria").value=[...q("#geMateria").options].map(o=>o.value).find(Boolean); q("#geFecha").value=iso(5); q("#geGuardar").click(); await esperar(80);
 chk(/Evento agregado/.test(q("#toast").textContent),"si el aviso falla, el evento se guarda igual");
}

console.log("\n=== 4. AL VOLVER A ENTRAR ===");
{
 const s=await nuevo(),r=preparar(s,{permiso:"granted"}),marca=x=>s.store[LL]=JSON.stringify(x);
 marca({fid:"FID1",uid:"u1",visto:Date.now()}); await s.w.eval("refrescarAvisos()");
 chk(!r.registros,"el mismo día no vuelve a registrar");
 marca({fid:"VIEJO",uid:"u1",visto:Date.now()-2*864e5}); await s.w.eval("refrescarAvisos()");
 chk(r.registros===1&&r.borrados.includes("aparatos/VIEJO")&&!!r.docs["aparatos/FID1"],"al otro día renueva y reemplaza el identificador viejo");
 marca({fid:"FID1",uid:"otra",visto:Date.now()}); await s.w.eval("refrescarAvisos()");
 chk(!s.store[LL]&&!r.sub,"si entra otra persona, se cortan los avisos de la anterior");
}
{
 const s=await nuevo(); preparar(s);
 s.w.eval('irDesdeAviso("?v=agenda")'); chk(s.w.eval("vista")==="agenda","tocar un aviso abre su solapa");
 s.w.eval('irDesdeAviso("?v=compartido&g=g1")'); chk(s.w.eval("vista")==="compartido"&&s.w.eval("ST.grupoActivo")==="g1","y el grupo que corresponde");
 s.w.eval('irDesdeAviso("?v=<img>&g=x")'); chk(s.w.eval("vista")==="compartido","una dirección rara no hace nada");
}

console.log("\n=== 5. EL SERVICE WORKER ===");
{
 const oy={},mostr=[],abiertas=[],cl=[];
 const self={addEventListener:(t,f)=>oy[t]=f,skipWaiting(){},registration:{scope:"https://x.io/A/",showNotification:async(t,o)=>{mostr.push([t,o])}},
  clients:{matchAll:async()=>cl,openWindow:async u=>{abiertas.push(u)}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","sw.js"),"utf8"),{self,caches:{},location:{origin:"https://x.io"},URL,Response:function(){},fetch(){}});
 const lanzar=async(t,e)=>{let p; oy[t]({...e,waitUntil:x=>{p=x}}); await p;};
 await lanzar("push",{data:{json:()=>({from:"1",data:{titulo:"T",cuerpo:"C",url:"./?v=compartido&g=g1",tag:"z"}})}});
 chk(mostr[0][0]==="T"&&mostr[0][1].body==="C"&&mostr[0][1].tag==="z","muestra el título y el texto que manda el script");
 await lanzar("push",{data:null}); chk(mostr.length===2&&!!mostr[1][0],"aunque llegue vacío muestra algo");
 for(const f of ["icon","badge"]) chk(fs.existsSync(path.join(__dirname,"..",mostr[0][1][f])),`existe ${mostr[0][1][f]}`);
 const not={close(){},data:mostr[0][1].data};
 await lanzar("notificationclick",{notification:not}); chk(abiertas[0]==="https://x.io/A/?v=compartido&g=g1",`cerrada: la abre ahí — ${abiertas[0]}`);
 let m; cl.push({url:"https://x.io/A/index.html",postMessage:x=>{m=x},focus:async()=>{}});
 await lanzar("notificationclick",{notification:not}); chk(abiertas.length===1&&m.irA==="?v=compartido&g=g1","abierta: la trae al frente en esa solapa");
}
fin();
})().catch(e=>{console.log("  ✗ "+e.stack);process.exit(1)});
