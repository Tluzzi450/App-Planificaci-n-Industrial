#!/usr/bin/env node
// npm run version -- 2027.03.01   cambia la versión en index.html y sw.js a la vez
const fs=require("fs"),path=require("path"),v=process.argv[2];
if(!/^\d{4}\.\d{2}\.\d{2}[a-z]?$/.test(v||"")){ console.error("Uso: npm run version -- AAAA.MM.DD[letra]"); process.exit(1); }
for(const [f,re,n] of [["index.html",/Versión \d{4}\.\d{2}\.\d{2}[a-z]?/g,`Versión ${v}`],["sw.js",/const VERSION = "[^"]+"/g,`const VERSION = "${v}"`]]){
 const p=path.join(__dirname,"..",f), s=fs.readFileSync(p,"utf8"); if((s.match(re)||[]).length!==1) throw new Error("ancla de versión en "+f);
 fs.writeFileSync(p,s.replace(re,n)); console.log(`✓ ${f} → ${v}`);
}
