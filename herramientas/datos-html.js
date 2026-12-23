// Lee y escribe las constantes de datos embebidas en index.html
const fs=require("fs"),path=require("path"),vm=require("vm");
const raiz=path.join(__dirname,".."), HTML=path.join(raiz,"index.html"), DATOS=path.join(raiz,"datos");
const BLOQUES=[["CARRERA","carrera.json"],["CATALOGO","catalogo.json"],["COMISIONES_RAW","comisiones.json"],["CALENDARIO_ACAD","calendario.json"]];
function ubicar(html,k){
 const a=`const ${k} = `, i=html.indexOf(a); if(i<0) throw new Error(`no encontré ${k} en index.html`);
 const desde=i+a.length, fin=k==="CALENDARIO_ACAD"?html.indexOf("\n];",desde)+3:html.indexOf("\n",desde);
 return {desde,fin,valor:JSON.parse(JSON.stringify(vm.runInNewContext("("+html.slice(desde,fin).trim().replace(/;$/,"")+")")))};
}
const escribir=(k,v)=>k!=="CALENDARIO_ACAD"?JSON.stringify(v)+";"
 :"[\n"+v.map(e=>`  {d:${JSON.stringify(e.d)},${e.h&&e.h!==e.d?` h:${JSON.stringify(e.h)},`:""} t:${JSON.stringify(e.t)}, k:${JSON.stringify(e.k)}},`).join("\n")+"\n];";
module.exports={fs,path,raiz,HTML,DATOS,BLOQUES,ubicar,escribir};
