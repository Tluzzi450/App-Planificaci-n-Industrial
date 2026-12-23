// Corre todas las suites: npm test   (o: npm test -- mapa)
const {spawnSync}=require("child_process"),fs=require("fs"),path=require("path");
const f=process.argv[2]||""; let mal=0;
for(const t of fs.readdirSync(__dirname).filter(x=>x.endsWith(".test.js")&&x.includes(f)).sort()){
 const r=spawnSync(process.execPath,[path.join(__dirname,t)],{encoding:"utf8"});
 const ok=r.status===0; if(!ok) mal++;
 console.log(`${ok?"✓":"✗"} ${t}  (${(r.stdout.match(/✓ (?!TODAS)/g)||[]).length} comprobaciones)`);
 if(!ok) console.log((r.stdout.split("\n").filter(l=>l.includes("✗")).join("\n")||r.stderr.slice(-1500)));
}
console.log(mal?`\n${mal} suite(s) con fallas`:"\nTodo en orden"); process.exit(mal?1:0);
