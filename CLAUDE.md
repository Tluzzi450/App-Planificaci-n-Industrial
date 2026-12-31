# Planificador Académico — Ingeniería Industrial, UTN FRH (Haedo)

PWA para planificar la carrera: materias y correlativas, armado de horarios, agenda de exámenes,
calendarios compartidos, mapa, simulador y avance. Herramienta no oficial, hecha por Tomás (estudiante).
**Hablale en español rioplatense.** Los textos de la app, los comentarios y los commits también van en español.

- Publicada en https://tluzzi450.github.io/App-Planificaci-n-Industrial/ (GitHub Pages, raíz de la rama principal)
- Repo: `tluzzi450/App-Planificaci-n-Industrial` · Firebase: `app-planificacion-industrial`
- Estado, pendientes y decisiones: @docs/ESTADO.md — leelo antes de proponer cambios.

## Comandos

```bash
npm install                 # una sola vez (jsdom, sólo para pruebas y herramientas)
npm test                    # todas las suites; `npm test -- mapa` corre una
npm run version -- 2027.03.01   # cambia la versión en index.html y sw.js a la vez
npm run servir              # http://localhost:8080
node herramientas/extraer-datos.js   # index.html → datos/*.json
node herramientas/revisar-datos.js   # valida correlativas, fechas, nombres
node herramientas/aplicar-datos.js   # datos/*.json → index.html
node herramientas/importar-horarios.js pagina.html [--guardar]
```

## Arquitectura

**Todo vive en `index.html`** (~400 KB): CSS, HTML, JS y datos. Sin build, sin frameworks, sin dependencias en
ejecución salvo Firebase por CDN. Es a propósito: anda sin servidor y sin conexión. No lo partas en módulos sin acordarlo.
No lo leas entero: buscá las secciones por sus comentarios `/* ===== NOMBRE ===== */`.

| Archivo | Qué es |
|---|---|
| `index.html` | la app completa y la única fuente de verdad de los datos |
| `sw.js` | service worker: red primero para el HTML, caché primero para el resto. `VERSION` descarta la caché |
| `firestore.rules` | reglas; se publican **a mano** en la consola de Firebase |
| `config.js` | configuración web de Firebase. Es pública por diseño; sin ella la app anda sin cuentas |
| `avisos/Codigo.gs` | envía las notificaciones; se pega **a mano** en Google Apps Script. Ver `docs/NOTIFICACIONES.md` |
| `datos/` | generado y fuera de git; no es la fuente de verdad |

**Datos embebidos:** `CARRERA`, `CATALOGO` (57 materias, correlativas, mesas), `COMISIONES_RAW` (315, de las que se usan
las de Industrial), `CALENDARIO_ACAD`, `CICLO`.
- Correlativas: `c` = tener **cursada**, `a` = tener **aprobada**. `o` es el número de orden, la identidad de la materia.
- Bloques horarios: `dia` 1 = lunes; `inicio`/`fin` en minutos desde medianoche.
- **Las mesas están dos veces**: en `CATALOGO.mesas` (banner, Mi avance) y en `CALENDARIO_ACAD`. Hay que tocar las dos;
  `importador-mesas.test.js` falla si no coinciden.

**Estado del usuario:** objeto `ST`, en `localStorage` bajo `planificador-industrial-frh-v1`. Guardar con `guardar()`, repintar
con `render()`. Materias: `sin | cursando | regular | aprobada | desaprobada`. La grilla se guarda como
`curso|materia` (`claveCom`), no por id. No cambies la forma de `ST` sin migración: hay estudiantes con datos cargados.

**Vistas** (`data-vista`): `hoy materias grilla agenda compartido mapa simulador avance`, en orden fijo. Abre en `hoy`.

**Firestore:** `usuarios/{uid}` (sólo su dueño), `grupos/{gid}` con `eventos` y `comentarios` (sólo miembros, hasta 10),
`invitaciones/{codigo}` (se lee por código exacto, no se puede listar), `aparatos/{fid}` (dispositivos con notificaciones; nadie los lee).

## Cómo trabajar

1. Reproducí primero, después arreglá, y dejá una prueba que falle sin el arreglo.
2. Al cambiar código: `npm test`, `npm run version`, y recién ahí commit.
3. Lo visual se mira en un navegador real, en claro, oscuro y a 390 px de ancho. jsdom no calcula layout.
4. Subir a la rama principal **es publicar**. Pedí confirmación antes de cada push.
5. Si cambian las reglas de Firestore, Tomás las publica en la consola **antes** de subir la app.

## Trampas conocidas

- Un `display` explícito le gana al atributo `hidden`. Agregá `.clase[hidden]{display:none}`.
- `overflow-x:auto` también recorta en vertical: corta burbujas y desplegables.
- Desborde en celular: usar `minmax(0,1fr)`, no `1fr`.
- Medí el contraste, no lo estimes: texto ≥ 4.5:1, íconos y bordes ≥ 3:1. Blanco sobre `--ambar` da 1.9:1.
- `COMISIONES`, `ST`, etc. son `let`/`const`: no están en `window`. En las pruebas usá `w.eval("ST")`.
- Los datos que vienen de afuera (pegados, importados, de grupos) pasan por `limpiar()` y `escHTML()`.
- Toda frase visible empieza con mayúscula; `cap()` lo hace para las fechas. `node tests/escaneo-mayusculas.js` lista sospechosas.
- Las animaciones respetan `prefers-reduced-motion`.

## No hacer sin pedido explícito

- Volver a agregar Práctica Supervisada, chat grupal (hay comentarios por evento) o solapas reordenables.
- Estadísticas que comparen estudiantes: las reglas lo impiden a propósito.
- Automatizar la bajada de `horarios.frh.utn.edu.ar`. El código fuente lo copia una persona.
- Subir claves privadas o la cuenta de servicio de Firebase. Va sólo en las Propiedades del script de Apps Script.
