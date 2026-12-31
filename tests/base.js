const fs=require("fs"),{JSDOM}=require("jsdom");
const html=fs.readFileSync(require("path").join(__dirname,"..","index.html"),"utf8");
let bad=0;const chk=(c,m)=>{console.log((c?"  ✓ ":"  ✗ ")+m);if(!c)bad++};
const fin=()=>{console.log(bad?`\n✗ ${bad} falla(s)`:"\n✓ TODAS LAS PRUEBAS PASARON");process.exit(bad?1:0)};
const hoy=new Date();const iso=n=>{const d=new Date(hoy);d.setDate(d.getDate()+n);
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const esperar=(ms=300)=>new Promise(r=>setTimeout(r,ms));
function fakeFB(gs){const db={};for(const g of gs) db[g.id]={...g,__ev:g.__ev||{}};
 return {doc:(_,...p)=>({__p:p,ruta:p.join("/")}),collection:(_,...p)=>({__p:p}),
  query:(c,...w)=>({__c:c}),where:()=>({}),orderBy:()=>({}),limit:()=>({}),
  async getDocs(x){ if(x.__c) return {docs:Object.values(db).map(g=>({id:g.id,data:()=>g})),empty:false};
   const gid=x.__p[1],ev=(db[gid]||{}).__ev||{};
   return {docs:Object.entries(ev).map(([id,d])=>({id,data:()=>d})),empty:false}; },
  async addDoc(){return {id:"x"}},async setDoc(){},async deleteDoc(){},async updateDoc(){},
  async getDoc(){return {exists:()=>false}},serverTimestamp:()=>""};}
async function abrir(est={},op={}){
 const base={version:1,estados:{},notas:{},aplazos:{},grilla:{},sim:{asumir:true,anios:[]},
  manuales:[],horarios:null,examenes:[],_mseq:0,_eseq:1};
 const store={"planificador-industrial-frh-v1":JSON.stringify({...base,...est})};
 const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://x.io/A/",
  beforeParse(w){
   Object.defineProperty(w,"localStorage",{value:{getItem:k=>store[k]??null,
    setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]},clear:()=>{}}});
   w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
   w.HTMLCanvasElement.prototype.getContext=()=>null;
   if(op.avisos) w.AVISOS_URL=op.avisos;
   if(op.ahora){ const D=w.Date, fijo=new D(op.ahora).getTime();   // reloj quieto: "2027-04-07T17:10"
    w.Date=class extends D{constructor(...x){x.length?super(...x):super(fijo)} static now(){return fijo}}; }
   w.FB_CONFIG={apiKey:"X",authDomain:"x.firebaseapp.com",projectId:"x"};
   w.errores=[];w.addEventListener("error",e=>w.errores.push(e.message));
  }});
 const w=dom.window;
 await new Promise(r=>{w.document.readyState==="complete"?r():w.addEventListener("load",r);setTimeout(r,350)});
 return {w,d:w.document,store};
}
const ir=(d,v)=>d.querySelector(`.nav-int button[data-vista="${v}"]`).click();
const EVG=(t,f,x={})=>({titulo:t,fecha:f,hora:"",tipo:"parcial",detalle:"",
 autor:"u2",autorNombre:"Beto",creado:"",actualizado:"",...x});
const GRP=(id,nom,ev={})=>({id,nombre:nom,codigo:"AAAA-BBBB",creador:"u1",
 miembros:["u1"],nombres:{u1:"Ana"},creado:"",actualizado:"",__ev:ev});
async function conGrupo(grupos,est={},op={}){
 const s=await abrir(est,op);
 s.w.__F=fakeFB(grupos);
 s.w.eval('usuario={uid:"u1",displayName:"Ana"}; FB={A:{},F:window.__F,auth:{},db:{}};');
 s.d.querySelector('.nav-int button[data-vista="compartido"]').click();
 await esperar(500); return s;
}
module.exports={html,chk,fin,iso,esperar,abrir,ir,conGrupo,GRP,EVG,fakeFB};

