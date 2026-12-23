#!/usr/bin/env node
// index.html → datos/*.json (para editarlos cómodo). La fuente de verdad es SIEMPRE index.html.
const {fs,path,HTML,DATOS,BLOQUES,ubicar}=require("./datos-html");
const html=fs.readFileSync(HTML,"utf8"); fs.mkdirSync(DATOS,{recursive:true});
for(const [k,f] of BLOQUES){ fs.writeFileSync(path.join(DATOS,f),JSON.stringify(ubicar(html,k).valor,null,1)+"\n"); console.log(`✓ ${k} → datos/${f}`); }
