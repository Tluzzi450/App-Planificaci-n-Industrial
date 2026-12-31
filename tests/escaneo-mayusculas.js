const {iso,esperar,abrir,ir,conGrupo,GRP,EVG}=require("./base");
const vistos=new Set();
function dump(doc,et){
  const malos=[];
  const walk=n=>{
    for(const c of n.childNodes){
      if(c.nodeType===3){
        const t=c.textContent.trim();
        if(t && /^[a-záéíóúñü]/.test(t) && !/^(https?|www\.|[a-z]+@|horarios\.)/.test(t)){
          const prev=c.previousSibling;
          const antes=prev? (prev.textContent||"").trim():"";
          // si el texto previo del mismo bloque termina en palabra, puede ser continuación
          malos.push(JSON.stringify(t.slice(0,70))+(antes?"   [tras: "+JSON.stringify(antes.slice(-30))+"]":""));
        }
      } else if(c.nodeType===1){
        if(c.hidden || c.tagName==="SCRIPT"||c.tagName==="STYLE") continue;
        for(const a of ["placeholder","title","aria-label"]){
          const v=c.getAttribute&&c.getAttribute(a);
          if(v && /^[a-záéíóúñü]/.test(v.trim()) && !/@/.test(v)) malos.push(a+"= "+JSON.stringify(v.slice(0,70)));
        }
        walk(c);
      }
    }
  };
  walk(doc.body);
  for(const m of malos) if(!vistos.has(m)){ vistos.add(m); console.log(et+" | "+m); }
}
(async()=>{
const EST={estados:{1:"aprobada",2:"aprobada",3:"regular",4:"cursando"},notas:{1:9,2:7},
 examenes:[{id:1,o:3,tipo:"parcial",fecha:iso(2),notas:""},{id:2,o:4,tipo:"final",fecha:iso(20),notas:""}]};
const s=await abrir(EST);
for(const v of ["hoy","materias","grilla","agenda","compartido","mapa","simulador","avance"]){
  ir(s.d,v); await esperar(320); dump(s.d,v);
}
// panel de métricas abierto
const bm=s.d.querySelector("#verMetricas"); if(bm){ bm.click(); await esperar(250); dump(s.d,"métricas"); }
const g=await conGrupo([GRP("g1","Comisión 3I5",{a:EVG("Parcial de Física",iso(4))})]);
await esperar(250); dump(g.d,"grupo");
console.log("\n--- total:",vistos.size);
process.exit(0);   // «Hoy» deja un reloj andando y el proceso no terminaría solo
})();
