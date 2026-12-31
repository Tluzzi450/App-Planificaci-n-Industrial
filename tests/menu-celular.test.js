/* La barra de solapas del celular: cuatro abajo y «Más» con las otras tres. */
const {chk,fin,esperar,abrir,ir}=require("./base");
(async()=>{
const s=await abrir(); await esperar(350);
const d=s.d, $=q=>d.querySelector(q), mas=$("#btnMas"), panel=$("#navMas");
const abierto=()=>panel.classList.contains("abierto")&&mas.getAttribute("aria-expanded")==="true";

const orden=[...d.querySelectorAll(".nav-int button[data-vista]")].map(b=>b.dataset.vista).join(" ");
chk(orden==="materias grilla agenda compartido mapa simulador avance",`el orden de siempre — ${orden}`);
chk([...panel.querySelectorAll("button")].map(b=>b.dataset.vista).join(" ")==="compartido mapa simulador","en «Más» van las tres que no entran");
chk(!abierto(),"arranca cerrado");
mas.click(); chk(abierto(),"tocar «Más» lo abre");
mas.click(); chk(!abierto(),"tocar de nuevo lo cierra");
mas.click(); $("main").click(); chk(!abierto(),"tocar afuera lo cierra");
mas.click(); ir(d,"mapa");
chk(!abierto()&&s.w.eval("vista")==="mapa"&&!$("#vista-mapa").hidden,"elegir una vista la abre y cierra el panel");
chk(mas.classList.contains("activa"),"«Más» queda marcado");
ir(d,"avance"); chk(!mas.classList.contains("activa")&&$(".nav-int .activa").dataset.vista==="avance","y se desmarca al salir");
chk($("#badgeMas").hidden,"sin eventos, «Más» no muestra burbuja");
chk(s.w.errores.length===0,"sin errores");
fin();
})();
