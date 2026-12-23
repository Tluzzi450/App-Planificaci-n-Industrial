#!/usr/bin/env node
// datos/*.json → index.html. Reescribe sólo los bloques que cambiaron.
const {fs,path,HTML,DATOS,BLOQUES,ubicar,escribir}=require("./datos-html");
let html=fs.readFileSync(HTML,"utf8"),n=0;
for(const [k,f] of BLOQUES){
 const p=path.join(DATOS,f); if(!fs.existsSync(p)){ console.log(`· falta datos/${f}, se saltea`); continue; }
 const nuevo=JSON.parse(fs.readFileSync(p,"utf8")), u=ubicar(html,k);
 if(JSON.stringify(nuevo)===JSON.stringify(u.valor)){ console.log(`= ${k} sin cambios`); continue; }
 html=html.slice(0,u.desde)+escribir(k,nuevo)+html.slice(u.fin); n++; console.log(`✓ ${k} ← datos/${f}`);
}
if(n) fs.writeFileSync(HTML,html);
console.log(n?`\n${n} bloque(s) aplicado(s). Falta: npm run version -- AAAA.MM.DD y npm test`:"\nNada que aplicar.");
