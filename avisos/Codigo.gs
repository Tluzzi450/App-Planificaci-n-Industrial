/* Enviador de notificaciones del Planificador. Corre en Google Apps Script.
 *
 * GitHub Pages sólo sirve archivos: no puede mandarle nada a un celular que
 * tiene la app cerrada. Este script es la única pieza que corre fuera del
 * navegador, y hace dos cosas:
 *
 *   doPost               la app lo llama apenas alguien carga o modifica un evento
 *                        de un grupo, y le avisa al resto de los integrantes.
 *   revisarInminentes    corre cada hora, pero avisa una sola vez por día, a
 *                        partir de las 8: lo que es hoy, mañana o en 3 días.
 *
 * La puesta en marcha está en docs/NOTIFICACIONES.md. La clave de la cuenta de
 * servicio va en Propiedades del script (CUENTA), NUNCA en este archivo: el
 * repositorio es público.
 */
const APP = "https://tluzzi450.github.io/App-Planificaci-n-Industrial/";
const DIAS_AVISO = [0, 1, 3];     // hoy, mañana y en 3 días (lo que la app llama "Inminente")
const HORA_DESDE = 8, HORA_HASTA = 22;
const MINUTOS_FRESCO = 10;        // un cambio más viejo que esto no se avisa

const TIPOS = { parcial:"Parcial", recuperatorio:"Recuperatorio", tp:"Entrega de TP",
  coloquio:"Coloquio", final:"Final", clase:"Clase o consulta", otro:"Otro" };

/* ================= PUESTA EN MARCHA ================= */

/* Se ejecuta una vez, a mano. Se puede repetir: no duplica el disparador. */
function instalar(){
  const n = listarAparatos().length;      // falla acá si la clave está mal cargada
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "revisarInminentes")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("revisarInminentes").timeBased().everyHours(1).create();
  console.log("Todo listo. Dispositivos con notificaciones activadas: " + n);
}

/* ================= LO QUE LLAMA LA APP ================= */

function doPost(e){
  let r;
  try { r = atender(JSON.parse(e.postData.contents)); }
  catch(err){ console.error(err && err.stack || err); r = { ok:false, error:"No se pudo procesar" }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function atender(p){
  if (!p || typeof p.token !== "string" || p.token.length > 4096) return { ok:false, error:"Pedido inválido" };
  if (p.accion === "evento") return avisarEvento(p);
  if (p.accion === "prueba") return avisarPrueba(p);
  return { ok:false, error:"Pedido inválido" };
}

const idValido = s => typeof s === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(s);

/* Quién llama. El token de sesión no se verifica acá: se usa para leer de
   Firestore, y si está vencido o es falso Firestore rechaza la lectura. Por eso
   esta función sólo vale DESPUÉS de una lectura aceptada con ese mismo token. */
function uidDe(token){
  const medio = String(token).split(".")[1] || "";
  const txt = Utilities.newBlob(Utilities.base64DecodeWebSafe(medio + "=".repeat((4 - medio.length % 4) % 4)))
    .getDataAsString("UTF-8");
  return JSON.parse(txt).user_id;
}

/* Alguien cargó o modificó un evento. Se lee con la sesión de quien llama, así
   que las reglas de Firestore deciden: si no es integrante del grupo, no pasa.
   El contenido sale de la base y no del pedido, para que nadie pueda mandarle a
   los demás un texto inventado. */
function avisarEvento(p){
  if (!idValido(p.grupo) || !idValido(p.evento)) return { ok:false, error:"Pedido inválido" };
  const ruta = "grupos/" + p.grupo;
  const dEv = leer(ruta + "/eventos/" + p.evento, p.token);
  const dGr = dEv && leer(ruta, p.token);
  if (!dEv || !dGr) return { ok:false, error:"Sin acceso" };

  const uid = uidDe(p.token), ev = dEv.datos, g = dGr.datos;
  if (!uid || (ev.editor || ev.autor) !== uid) return { ok:false, error:"El cambio es de otra persona" };
  // la hora la pone el servidor: el reloj del celular puede estar corrido
  if (Date.now() - new Date(dEv.modificado).getTime() > MINUTOS_FRESCO * 60000)
    return { ok:false, error:"El cambio no es reciente" };

  const cache = CacheService.getScriptCache(), k = "ev-" + p.evento + "-" + dEv.modificado;
  if (cache.get(k)) return { ok:true, repetido:true };
  cache.put(k, "1", 3600);

  const alta = !ev.editor && ev.actualizado === ev.creado;
  const quien = (ev.editorNombre || ev.autorNombre || "Alguien");
  const aviso = {
    titulo: recortar(g.nombre || "Calendario compartido", 60) + (alta ? ": evento nuevo" : ": evento modificado"),
    cuerpo: recortar(`${quien} ${alta ? "agregó" : "modificó"} ${ev.titulo} · ${TIPOS[ev.tipo] || "Otro"} · ${cuando(ev)}`, 240),
    url: "./?v=compartido&g=" + p.grupo,
    tag: "gr-" + p.evento,             // dos cambios seguidos del mismo evento no se apilan
  };
  const otros = (g.miembros || []).filter(u => u !== uid);
  return { ok:true, enviados: mandar(aparatosDe(otros).map(a => ({ fid:a.fid, aviso }))).enviados };
}

/* El botón "Enviar una prueba" de la app: le llega sólo a quien la pide. */
function avisarPrueba(p){
  if (!idValido(p.fid)) return { ok:false, error:"Pedido inválido" };
  const uid = uidDe(p.token);
  if (!idValido(uid) || leer("usuarios/" + uid, p.token) === null) return { ok:false, error:"Sin acceso" };
  const mio = aparatosDe([uid]).filter(a => a.fid === p.fid);
  if (!mio.length) return { ok:false, error:"Este dispositivo no está registrado" };
  const r = mandar(mio.map(a => ({ fid:a.fid, aviso:{ titulo:"Las notificaciones funcionan",
    cuerpo:"Te vamos a avisar por acá de lo inminente y de los cambios en tus grupos.",
    url:"./?v=agenda", tag:"prueba" } })));
  return { ok: r.enviados > 0, enviados: r.enviados };
}

/* ================= AVISO DIARIO ================= */

/* Corre cada hora y no una vez por día a propósito: si a las 8 falla la red, a
   las 9 lo vuelve a intentar. ULTIMO_DIA evita que avise dos veces. */
function revisarInminentes(){
  const ahora = new Date(), hora = Number(Utilities.formatDate(ahora, ZONA, "H")), hoy = hoyISO(ahora);
  if (hora < HORA_DESDE || hora >= HORA_HASTA) return;
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty("ULTIMO_DIA") === hoy) return;
  const llave = LockService.getScriptLock();
  if (!llave.tryLock(1000)) return;
  try {
    const envios = armarInminentes(hoy), r = mandar(envios);
    console.log(`${hoy}: ${r.enviados} enviados, ${r.bajas} dispositivos dados de baja, ${r.fallos} fallos`);
    /* Si no salió ninguno es un problema de configuración, no de un aparato:
       el error hace que Google le mande un correo al dueño del script. */
    if (r.fallos && !r.enviados) throw new Error("No se pudo enviar ningún aviso: " + r.detalle);
    props.setProperty("ULTIMO_DIA", hoy);
  } finally { llave.releaseLock(); }
}

function armarInminentes(hoy){
  const aparatos = listarAparatos();
  if (!aparatos.length) return [];
  const uids = [...new Set(aparatos.map(a => a.uid))];
  const fechas = DIAS_AVISO.map(d => sumarDias(hoy, d));
  const { materias, facultad } = datosDeLaApp();

  const porUid = {};
  uids.forEach(u => porUid[u] = []);

  // exámenes propios, de la copia que cada uno sincroniza con su cuenta
  leerUsuarios(uids).forEach(({ uid, datos }) => {
    let st; try { st = JSON.parse(datos); } catch(_){ return; }
    (Array.isArray(st && st.examenes) ? st.examenes : []).forEach(e => {
      if (e && fechas.includes(e.fecha)) porUid[uid].push({ fecha:e.fecha, hora:e.hora,
        q:`${materias[e.o] || e.materiaLibre || "Sin materia"} · ${TIPOS[e.tipo] || "Examen"}`,
        clave:e.fecha + "|" + (materias[e.o] || e.materiaLibre || ""), v:"agenda" });
    });
  });

  // eventos de los grupos: cada grupo se lee una vez, aunque lo compartan varios
  gruposDe(uids).forEach(g => {
    eventosEnFechas(g.id, fechas).forEach(ev => (g.miembros || []).forEach(u => {
      if (!porUid[u]) return;
      const clave = ev.fecha + "|" + ev.titulo;
      // lo mismo cargado en la agenda propia y en el grupo se avisa una sola vez
      if (porUid[u].some(x => x.clave === clave)) return;
      porUid[u].push({ fecha:ev.fecha, hora:ev.hora, clave, v:"compartido&g=" + g.id,
        q:`${ev.titulo} · ${TIPOS[ev.tipo] || "Otro"} (${g.nombre})` });
    }));
  });

  /* Calendario académico: 3 días y 1 día antes de que empiece. Los feriados, sólo
     el día antes: no hay nada que preparar. De las inscripciones se avisa además
     el día antes del cierre, que es lo que no se puede dejar pasar. */
  const manana = sumarDias(hoy, 1), en3 = sumarDias(hoy, 3);
  const deTodos = (fecha, q) => uids.forEach(u => porUid[u].push({ fecha, q, v:"agenda" }));
  facultad.forEach(e => {
    if (e.d === manana || (e.d === en3 && e.k !== "feriado")) deTodos(e.d, e.t);
    if (e.h === manana && /inscripción/i.test(e.t)) deTodos(e.h, "Último día · " + e.t);
  });

  const envios = [];
  aparatos.forEach(a => {
    const its = porUid[a.uid].sort((x, y) =>
      (x.fecha + (x.hora || "")).localeCompare(y.fecha + (y.hora || "")));
    if (its.length) envios.push({ fid:a.fid, aviso:avisoDelDia(its, hoy) });
  });
  return envios;
}

/* Un solo aviso por día, aunque haya varias cosas: tres notificaciones juntas a
   la mañana son la forma más rápida de que alguien las apague. */
function avisoDelDia(its, hoy){
  const falta = f => { const d = Math.round((new Date(f + "T00:00:00Z") - new Date(hoy + "T00:00:00Z")) / 86400000);
    return d === 0 ? "Hoy" : d === 1 ? "Mañana" : `En ${d} días`; };
  const hs = i => i.hora ? `, ${i.hora} hs` : "";
  if (its.length === 1) return { titulo:`${falta(its[0].fecha)}: ${recortar(its[0].q, 80)}`,
    cuerpo:cuando(its[0]), url:"./?v=" + its[0].v, tag:"dia-" + hoy };
  const lineas = its.slice(0, 4).map(i => `${falta(i.fecha)}${hs(i)}: ${recortar(i.q, 80)}`);
  if (its.length > 4) lineas.push(`Y ${its.length - 4} más`);
  return { titulo:`Tenés ${its.length} eventos cerca`, cuerpo:lineas.join("\n"),
    url:"./?v=" + (its.every(i => i.v === its[0].v) ? its[0].v : "agenda"), tag:"dia-" + hoy };
}

/* Los nombres de las materias y el calendario de la facultad viven en el
   index.html publicado, que es su única fuente. Leerlos de ahí evita tener acá
   una segunda copia para mantener. Si algún día cambia el formato, los avisos
   salen igual, sin esos datos. */
function datosDeLaApp(){
  const r = { materias:{}, facultad:[] };
  try {
    const html = UrlFetchApp.fetch(APP + "index.html").getContentText("UTF-8");
    const cat = html.match(/^const CATALOGO = (\{.*\});\s*$/m);
    if (cat) JSON.parse(cat[1]).materias.forEach(m => r.materias[m.o] = m.nombre);
    const i = html.indexOf("const CALENDARIO_ACAD = ["), cal = i < 0 ? "" : html.slice(i, html.indexOf("\n];", i));
    const re = /^\s*\{d:"([\d-]{10})",(?:\s*h:"([\d-]{10})",)?\s*t:"([^"]*)",\s*k:"(\w+)"/gm;
    let m; while ((m = re.exec(cal))) r.facultad.push({ d:m[1], h:m[2], t:m[3], k:m[4] });
    if (!cat || !r.facultad.length) console.warn("El index.html cambió de formato: faltan materias o calendario");
  } catch(e){ console.warn("No se pudo leer la app publicada: " + e); }
  return r;
}

/* ================= ENVÍO ================= */

function mandar(envios){
  const r = { enviados:0, bajas:0, fallos:0, detalle:"" };
  if (!envios.length) return r;
  const url = `https://fcm.googleapis.com/v1/projects/${cuenta().project_id}/messages:send`, auth = permiso();
  for (let i = 0; i < envios.length; i += 50){
    const tanda = envios.slice(i, i + 50);
    let res;
    try {
      res = UrlFetchApp.fetchAll(tanda.map(({ fid, aviso }) => ({ url, method:"post", muteHttpExceptions:true,
        contentType:"application/json", headers:{ Authorization:auth },
        /* Sólo "data": el texto lo arma sw.js. Con "notification", el navegador
           podría mostrarlo por su cuenta y saldría repetido. */
        payload:JSON.stringify({ message:{ fid, data:aviso,
          webpush:{ headers:{ Urgency:"high", TTL:"43200" } } } }) })));
    } catch(e){ r.fallos += tanda.length; r.detalle = String(e); continue; }
    res.forEach((x, j) => {
      const c = x.getResponseCode();
      if (c === 200) return void r.enviados++;
      const txt = x.getContentText();
      /* Desinstalaron la app o le sacaron el permiso: se borra ese aparato. Se
         exige UNREGISTERED porque un 404 a secas también lo da un proyecto mal
         configurado, y ahí se borrarían todos. */
      if (c === 404 && /UNREGISTERED/.test(txt)){ borrarAparato(tanda[j].fid); r.bajas++; return; }
      r.fallos++; r.detalle = c + " " + recortar(txt, 300); console.error(r.detalle);
    });
  }
  return r;
}

/* ================= FIRESTORE ================= */

const cuenta = () => {
  const s = PropertiesService.getScriptProperties().getProperty("CUENTA");
  if (!s) throw new Error("Falta la propiedad CUENTA: ver docs/NOTIFICACIONES.md");
  return JSON.parse(s);
};
const raizDocs = () => `projects/${cuenta().project_id}/databases/(default)/documents`;
const API = "https://firestore.googleapis.com/v1/";

/* Permiso de la cuenta de servicio, válido una hora. Se guarda 50 minutos. */
function permiso(){
  const cache = CacheService.getScriptCache(), g = cache.get("permiso");
  if (g) return g;
  const c = cuenta(), ya = Math.floor(Date.now() / 1000);
  const b64 = x => Utilities.base64EncodeWebSafe(x).replace(/=+$/, "");
  const base = b64(JSON.stringify({ alg:"RS256", typ:"JWT" })) + "." + b64(JSON.stringify({
    iss:c.client_email, aud:"https://oauth2.googleapis.com/token", iat:ya, exp:ya + 3600,
    scope:"https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging" }));
  const jwt = base + "." + b64(Utilities.computeRsaSha256Signature(base, c.private_key));
  const r = JSON.parse(UrlFetchApp.fetch("https://oauth2.googleapis.com/token", { method:"post",
    payload:{ grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer", assertion:jwt } }).getContentText());
  const auth = "Bearer " + r.access_token;
  cache.put("permiso", auth, 3000);
  return auth;
}

/* Firestore devuelve cada valor con su tipo ({stringValue:"…"}): se simplifica. */
function valor(v){
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(valor);
  if ("mapValue" in v) return campos(v.mapValue.fields);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("nullValue" in v) return null;
  return v[Object.keys(v)[0]];
}
const campos = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, valor(v)]));
const idDe = nombre => nombre.split("/").pop();

/* Lee un documento con la sesión de una persona. null = no existe o no puede. */
function leer(ruta, token){
  const r = UrlFetchApp.fetch(API + raizDocs() + "/" + ruta,
    { muteHttpExceptions:true, headers:{ Authorization:"Bearer " + token } });
  const c = r.getResponseCode();
  if (c === 401 || c === 403 || c === 404) return null;
  if (c !== 200) throw new Error("Firestore " + c + ": " + recortar(r.getContentText(), 300));
  const d = JSON.parse(r.getContentText());
  return { datos:campos(d.fields), modificado:d.updateTime };
}

/* De acá para abajo se usa la cuenta de servicio, que no pasa por las reglas. */
function pedir(metodo, cuerpo){
  return JSON.parse(UrlFetchApp.fetch(API + raizDocs() + metodo, { method:"post", contentType:"application/json",
    headers:{ Authorization:permiso() }, payload:JSON.stringify(cuerpo) }).getContentText());
}
function consultar(padre, coleccion, campo, op, valores){
  const q = { from:[{ collectionId:coleccion }] };
  if (campo) q.where = { fieldFilter:{ field:{ fieldPath:campo }, op,
    value:{ arrayValue:{ values:valores.map(v => ({ stringValue:v })) } } } };
  return pedir(padre + ":runQuery", { structuredQuery:q }).filter(x => x.document)
    .map(x => ({ ...campos(x.document.fields), id:idDe(x.document.name) }));
}
const tandas = (xs, n) => { const r = []; for (let i = 0; i < xs.length; i += n) r.push(xs.slice(i, i + n)); return r; };

const comoAparato = a => ({ fid:a.id, uid:a.uid });
const listarAparatos = () => consultar("", "aparatos").map(comoAparato);
const aparatosDe = uids => [].concat(...tandas(uids, 30).map(t => consultar("", "aparatos", "uid", "IN", t))).map(comoAparato);
function borrarAparato(fid){
  UrlFetchApp.fetch(API + raizDocs() + "/aparatos/" + encodeURIComponent(fid),
    { method:"delete", muteHttpExceptions:true, headers:{ Authorization:permiso() } });
}
function gruposDe(uids){
  const m = {};
  tandas(uids, 30).forEach(t => consultar("", "grupos", "miembros", "ARRAY_CONTAINS_ANY", t).forEach(g => m[g.id] = g));
  return Object.values(m);
}
const eventosEnFechas = (gid, fechas) => consultar("/grupos/" + gid, "eventos", "fecha", "IN", fechas);
function leerUsuarios(uids){
  return [].concat(...tandas(uids, 10).map(t => pedir(":batchGet", { mask:{ fieldPaths:["datos"] },
    documents:t.map(u => raizDocs() + "/usuarios/" + u) })))
    .filter(x => x.found).map(x => ({ uid:idDe(x.found.name), datos:campos(x.found.fields).datos }));
}

/* ================= FECHAS Y TEXTOS ================= */

const ZONA = "America/Argentina/Buenos_Aires";
const hoyISO = d => Utilities.formatDate(d, ZONA, "yyyy-MM-dd");
const sumarDias = (iso, n) => new Date(new Date(iso + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
const DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function cuando(e){
  const d = new Date(e.fecha + "T00:00:00Z");
  if (isNaN(d)) return "Sin fecha";
  const dia = DIAS[d.getUTCDay()];
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}${e.hora ? `, ${e.hora} hs` : ""}`;
}
const recortar = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
