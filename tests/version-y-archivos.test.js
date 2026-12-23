const fs=require("fs"),path=require("path"),{chk,fin}=require("./base");
const r=f=>path.join(__dirname,"..",f), lee=f=>fs.readFileSync(r(f),"utf8");
const vh=(lee("index.html").match(/Versión ([\w.]+)/)||[])[1], vs=(lee("sw.js").match(/const VERSION = "([^"]+)"/)||[])[1];
chk(vh&&vh===vs,`misma versión en index.html y sw.js — ${vh} / ${vs}`);
const js=[...lee("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n");
try{ new Function(js); chk(true,"el script compila"); }catch(e){ chk(false,"sintaxis: "+e.message); }
for(const i of JSON.parse(lee("manifest.webmanifest")).icons) chk(fs.existsSync(r(i.src)),`existe ${i.src}`);
const todo=fs.readdirSync(r("."),{withFileTypes:true}).filter(f=>f.isFile()&&/\.(js|json|html|md|rules)$/.test(f.name)).map(f=>lee(f.name)).join("");
chk(!/-----BEGIN (RSA )?PRIVATE KEY-----|"private_key"\s*:/.test(todo),"sin claves privadas a la vista");
fin();
