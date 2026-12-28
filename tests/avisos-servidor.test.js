// El enviador (avisos/Codigo.gs) con los servicios de Google simulados
const fs=require("fs"),path=require("path"),vm=require("vm"),{chk,fin}=require("./base");
const src=fs.readFileSync(path.join(__dirname,"..","avisos","Codigo.gs"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const tv=v=>Array.isArray(v)?{arrayValue:{values:v.map(tv)}}:v&&typeof v==="object"?{mapValue:{fields:tf(v)}}:{stringValue:String(v)};
const tf=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,tv(v)]));
const jwt=uid=>"a."+Buffer.from(JSON.stringify({user_id:uid,nombre:"Ñandú"})).toString("base64url")+".b";

/* db: { "ruta/doc": {campos} } · fcm(fid) → [código, cuerpo] */
function armar(db,{ahora="2027-06-07T11:30:00Z",fcm=()=>[200,"{}"],modificado,pagina=html}={}){
 const props={CUENTA:JSON.stringify({project_id:"p",client_email:"x@p",private_key:"k"})},cache={},env=[],borrados=[];
 const R=(c,t)=>({getResponseCode:()=>c,getContentText:()=>typeof t==="string"?t:JSON.stringify(t)});
 const doc=r=>({name:"projects/p/databases/(default)/documents/"+r,fields:tf(db[r]),updateTime:modificado||new Date(Date.parse(ahora)-2000).toISOString()});
 const hijos=(padre,col)=>Object.keys(db).filter(r=>r.startsWith(padre+col+"/")&&r.slice((padre+col+"/").length).split("/").length===1);
 function fetch(u,o={}){
  if(u.includes("oauth2")) return R(200,{access_token:"SA"});
  if(u.includes("github.io")) return R(200,pagina);
  const ruta=u.split("/documents")[1], auth=(o.headers||{}).Authorization;
  if(ruta.endsWith(":runQuery")){
   const q=JSON.parse(o.payload).structuredQuery,p=ruta.replace(":runQuery","").slice(1),f=q.where&&q.where.fieldFilter;
   const vals=f&&f.value.arrayValue.values.map(v=>v.stringValue);
   if(vals&&vals.length>30) throw new Error("más de 30 valores");
   return R(200,[{readTime:""},...hijos(p?p+"/":"",q.from[0].collectionId).filter(r=>{ if(!f) return true;
     const x=db[r][f.field.fieldPath]; return f.op==="IN"?vals.includes(x):x.some(y=>vals.includes(y)); }).map(r=>({document:doc(r)}))]);
  }
  if(ruta.endsWith(":batchGet")) return R(200,JSON.parse(o.payload).documents.map(n=>{const r=n.split("/documents/")[1];return db[r]?{found:doc(r)}:{missing:n}}));
  const r=ruta.slice(1);
  if(o.method==="delete"){ borrados.push(r); delete db[r]; return R(200,"{}"); }
  // lectura con la sesión de la persona: mismas condiciones que las reglas
  const t=auth.replace("Bearer ",""), uid=JSON.parse(Buffer.from(t.split(".")[1],"base64url")).user_id;
  if(t.endsWith(".falso")) return R(401,"{}");
  const g=r.startsWith("grupos/")&&db[r.split("/").slice(0,2).join("/")];
  if(g?!g.miembros.includes(uid):r!=="usuarios/"+uid) return R(403,"{}");
  return db[r]?R(200,doc(r)):R(404,"{}");
 }
 class F extends Date{constructor(...a){a.length?super(...a):super(ahora)} static now(){return Date.parse(ahora)}}
 const c=vm.createContext({console:{log(){},warn(){},error(){}},Date:F,
  UrlFetchApp:{fetch,fetchAll:rs=>rs.map(o=>{const m=JSON.parse(o.payload).message;env.push(m);return R(...fcm(m.fid))})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v}})},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>{cache[k]=v}})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  Utilities:{base64EncodeWebSafe:x=>Buffer.from(x).toString("base64url"),computeRsaSha256Signature:()=>[1,2],
   base64DecodeWebSafe:s=>Buffer.from(s,"base64url"),newBlob:b=>({getDataAsString:()=>b.toString("utf8")}),
   formatDate:(d,z,f)=>{const l=new Date(+d-3*36e5);return f==="H"?String(l.getUTCHours()):l.toISOString().slice(0,10)}}});
 vm.runInContext(src,c);
 return {env,borrados,props,db,correr:s=>vm.runInContext(s,c),pedir:o=>vm.runInContext("atender("+JSON.stringify(o)+")",c)};
}
const EV={titulo:"Física I",fecha:"2027-06-10",hora:"18:00",tipo:"parcial",detalle:"",autor:"ana",autorNombre:"Ana",creado:"t1",actualizado:"t1"};
const base=(x={})=>({
 "aparatos/fAna":{uid:"ana"},"aparatos/fBeto":{uid:"beto"},"aparatos/fBeto2":{uid:"beto"},"aparatos/fOtro":{uid:"otro"},
 "grupos/g1":{nombre:"Comisión 3I5",miembros:["ana","beto","caro"]},"grupos/g1/eventos/e1":EV,...x});
const fids=s=>s.env.map(m=>m.fid).sort().join(",");

console.log("\n=== 1. CAMBIOS EN EL CALENDARIO COMPARTIDO ===");
{
 const s=armar(base()), p={accion:"evento",grupo:"g1",evento:"e1",token:jwt("ana")};
 const r=s.pedir(p);
 chk(r.ok&&fids(s)==="fBeto,fBeto2",`le llega al resto, en todos sus aparatos, y no a quien lo cargó ni a ajenos — ${fids(s)}`);
 const d=s.env[0].data;
 chk(d.titulo==="Comisión 3I5: evento nuevo",`título — ${d.titulo}`);
 chk(d.cuerpo==="Ana agregó Física I · Parcial · Jueves 10 de junio, 18:00 hs",`texto — ${d.cuerpo}`);
 chk(d.url==="./?v=compartido&g=g1","abre ese grupo");
 chk(Object.values(d).every(v=>typeof v==="string"),"los datos son todos texto, como exige Firebase");
 s.pedir(p); chk(s.env.length===2,"el mismo cambio no se avisa dos veces");
}
{
 const s=armar(base({"grupos/g1/eventos/e1":{...EV,actualizado:"t2",editor:"beto",editorNombre:"Beto"}}));
 s.pedir({accion:"evento",grupo:"g1",evento:"e1",token:jwt("beto")});
 chk(fids(s)==="fAna"&&/^Beto modificó/.test(s.env[0].data.cuerpo)&&/modificado$/.test(s.env[0].data.titulo),`si otro lo modifica, se entera quien lo cargó — ${s.env[0]&&s.env[0].data.cuerpo}`);
 const n=s.env.length;
 chk(!s.pedir({accion:"evento",grupo:"g1",evento:"e1",token:jwt("ana")}).ok&&s.env.length===n,"nadie puede avisar por un cambio ajeno");
}
{
 const s=armar(base());
 chk(!s.pedir({accion:"evento",grupo:"g1",evento:"e1",token:jwt("otro")}).ok,"quien no es del grupo no puede avisar");
 chk(!s.pedir({accion:"evento",grupo:"g1",evento:"e1",token:jwt("ana").replace(/b$/,"falso")}).ok,"con sesión falsa tampoco");
 chk(!s.pedir({accion:"evento",grupo:"../usuarios",evento:"e1",token:jwt("ana")}).ok,"ni con una ruta armada");
 chk(!s.env.length,"y no salió nada");
 const v=armar(base(),{modificado:"2027-06-07T11:00:00Z"});
 chk(!v.pedir({accion:"evento",grupo:"g1",evento:"e1",token:jwt("ana")}).ok&&!v.env.length,"un cambio viejo no se avisa");
}

console.log("\n=== 2. AVISO DIARIO ===");
const st=ex=>({datos:JSON.stringify({examenes:ex})});
{
 const s=armar(base({"usuarios/beto":st([{id:1,o:1,fecha:"2027-06-08",tipo:"final",hora:""},{id:2,o:null,materiaLibre:"Inglés",fecha:"2027-06-09",tipo:"tp"}])}));
 s.correr("revisarInminentes()");
 chk(fids(s)==="fAna,fBeto,fBeto2",`sólo a quien tiene algo — ${fids(s)}`);
 const b=s.env.find(m=>m.fid==="fBeto").data,a=s.env.find(m=>m.fid==="fAna").data;
 chk(b.titulo==="Tenés 2 eventos cerca",`junta todo en un solo aviso — ${b.titulo}`);
 chk(b.cuerpo==="Mañana: Análisis Matemático I · Final\nEn 3 días, 18:00 hs: Física I · Parcial (Comisión 3I5)",`por fecha, con el nombre de la materia — ${JSON.stringify(b.cuerpo)}`);
 chk(!/Inglés/.test(b.cuerpo),"lo que está a 2 días no se avisa (ya se avisó a 3)");
 chk(a.titulo==="En 3 días: Física I · Parcial (Comisión 3I5)"&&a.url==="./?v=compartido&g=g1",`con uno solo, va en el título — ${a.titulo}`);
 const n=s.env.length; s.correr("revisarInminentes()");
 chk(s.env.length===n,"una sola vez por día aunque corra cada hora");
}
{
 const s=armar(base({"usuarios/beto":st([{id:1,o:6,fecha:"2027-06-10",tipo:"parcial"}])}));
 s.correr("revisarInminentes()");
 chk(s.env.find(m=>m.fid==="fBeto").data.titulo==="En 3 días: Física I · Parcial","lo mismo en la agenda y en el grupo se avisa una vez");
}
for(const [h,q] of [["2027-06-07T09:00:00Z","a las 6"],["2027-06-08T02:30:00Z","a las 23:30"]]){
 const s=armar(base(),{ahora:h}); s.correr("revisarInminentes()"); chk(!s.env.length,`${q} no molesta`);
}
{
 const s=armar({"aparatos/f1":{uid:"u"}},{ahora:"2027-03-28T12:00:00Z"}); s.correr("revisarInminentes()");
 chk(s.env.length===1&&/^Mañana: Inicio de clases/.test(s.env[0].data.titulo),`las fechas de la facultad, el día antes — ${s.env[0]&&s.env[0].data.titulo}`);
 const el=dia=>{const x=armar({"aparatos/f1":{uid:"u"}},{ahora:dia+"T12:00:00Z"});x.correr("revisarInminentes()");return x.env.map(m=>m.data.titulo).join()};
 for(const [dia,q,quiero] of [
  ["2027-04-16","calendario académico, 3 días antes","En 3 días: Inscripción a exámenes por autogestión"],
  ["2027-04-17","nada 2 días antes",""],
  ["2027-04-19","nada el día que empieza",""],
  ["2027-04-23","el cierre de una inscripción, el día antes","Mañana: Último día · Inscripción a exámenes por autogestión"],
  ["2027-05-07","el final de lo que no es inscripción no se avisa",""],
  ["2027-05-22","un feriado no se avisa 3 días antes",""],
  ["2027-05-24","y sí el día antes","Mañana: Día de la Revolución de Mayo"]]){
  const r=el(dia); chk(r===quiero,`${q} — ${JSON.stringify(r)}`);
 }
 const filas=html.slice(html.indexOf("const CALENDARIO_ACAD = [")).split("\n];")[0].match(/\{d:"/g).length;
 const leidas=s.correr("datosDeLaApp().facultad.length");
 chk(leidas===filas,`se leen todas las fechas del calendario — ${leidas} de ${filas}`);
 const t=armar(base({"usuarios/beto":{datos:"{roto"}}),{pagina:"<html>otra cosa</html>"}); t.correr("revisarInminentes()");
 chk(t.env.length===3,"con datos rotos o la página cambiada, el resto sale igual");
}
{
 const muchos={}; for(let i=0;i<75;i++){ muchos["aparatos/d"+i]={uid:"u"+i}; muchos["usuarios/u"+i]=st([{o:1,fecha:"2027-06-07",tipo:"final"}]); }
 const s=armar(muchos); s.correr("revisarInminentes()");
 chk(s.env.length===75,`con 75 personas no se pasa de los topes de Firestore — ${s.env.length}`);
}

console.log("\n=== 3. APARATOS MUERTOS Y FALLAS ===");
{
 const s=armar(base(),{fcm:f=>f==="fBeto"?[404,'{"errorCode":"UNREGISTERED"}']:[200,"{}"]});
 s.correr("revisarInminentes()");
 chk(s.borrados.join()==="aparatos/fBeto","se borra el aparato que ya no existe, y sólo ese");
 const t=armar(base(),{fcm:()=>[404,'{"status":"NOT_FOUND"}']}); let e="";
 try{ t.correr("revisarInminentes()"); }catch(x){ e=x.message; }
 chk(!t.borrados.length&&/No se pudo enviar/.test(e),"un proyecto mal configurado no borra aparatos y avisa el error");
 chk(!t.props.ULTIMO_DIA,"y queda para reintentar a la hora siguiente");
}

console.log("\n=== 4. LA PRUEBA ===");
{
 const s=armar(base({"usuarios/beto":st([])}));
 chk(s.pedir({accion:"prueba",fid:"fBeto",token:jwt("beto")}).ok&&fids(s)==="fBeto","llega sólo al aparato que la pide");
 chk(!s.pedir({accion:"prueba",fid:"fAna",token:jwt("beto")}).ok&&s.env.length===1,"no sirve para mandarle a otro");
 chk(!s.pedir({accion:"otra",token:"x"}).ok&&!s.pedir(null).ok,"un pedido raro se rechaza");
}
chk(!/BEGIN PRIVATE|private_key"\s*:/.test(src),"sin claves en el archivo");
fin();
