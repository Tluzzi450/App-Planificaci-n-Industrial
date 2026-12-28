> Escrita para el paquete `planificador-base.zip` (octubre 2026). En este repo `app/` es la raíz,
> `datos/` se genera con `node herramientas/extraer-datos.js` y las versiones se cambian con `npm run version`.

# Cómo recrear el planificador para otra carrera

Este paquete tiene la aplicación completa y lo necesario para adaptarla. No hace
falta instalar nada para que funcione: es un solo archivo HTML con todo adentro.
Node sólo se usa para las dos herramientas de `herramientas/`, que te ahorran
editar a mano un archivo de 370 KB.

---

## Qué hay acá

```
app/                  la aplicación, lista para publicar
  index.html          todo: interfaz, lógica y datos embebidos
  sw.js               service worker (funciona sin internet y avisa de versiones nuevas)
  manifest.webmanifest  para que se instale como app en el celular
  config.js.ejemplo   plantilla de Firebase — copiala como config.js
  firestore.rules     reglas de seguridad de la base
  icon-*.png, icon.svg  íconos de reemplazo (cambialos)

datos/                lo que cambia en cada carrera
  carrera.json        nombre, plan, cómo reconocer sus comisiones
  catalogo.json       materias, correlativas, mesas de examen
  comisiones.json     horarios del cuatrimestre
  calendario.json     calendario académico de la facultad

herramientas/
  revisar-datos.js    busca errores en los JSON ANTES de aplicarlos
  aplicar-datos.js    mete los JSON dentro de index.html
```

**Por qué los datos están embebidos en el HTML.** Para que la app sea un solo
archivo: así anda abriéndola sin servidor, se puede mandar por mail, y funciona
sin internet una vez cargada. El precio es que editarlos ahí adentro es
incómodo, y para eso están las dos herramientas.

---

## Probarlo tal cual está

Abrí `app/index.html` en el navegador. Vas a ver el planificador de Ingeniería
Industrial funcionando: materias, correlativas, horarios, agenda.

Sin `config.js` no hay cuentas ni calendarios compartidos, y eso es
intencional: la app detecta que no está y sigue andando con el progreso
guardado en el navegador. Podés dejarlo así si no querés Firebase.

---

## Adaptarlo a otra carrera

El orden importa: primero los datos, después la marca, Firebase al final.

### 1. `datos/carrera.json`

```json
{
  "slug": "industrial",
  "nombre": "Ingeniería Industrial",
  "normativa": "Plan 2023 (Ord. 1908/2141)",
  "fuente": "Ordenanzas UTN 1908 y 2141 (plan 2023)",
  "horarios": {
    "carrera": "Industrial",
    "planActual": "2023",
    "planesViejos": ["2007"],
    "regexIngles": "^(IN|I)[12]-I"
  }
}
```

`nombre` y `normativa` son lo que se lee en pantalla. El bloque `horarios` sólo
importa si vas a usar el importador de horarios desde la web de la facultad
(ver más abajo): dice cómo reconocer las comisiones de esta carrera entre todas
las que publica el sitio.

### 2. `datos/catalogo.json` — el plan de estudios

Es el archivo que más trabajo da y el que define todo lo demás.

```json
{
  "carrera": "Ingeniería Industrial - UTN FRH - Plan 2023",
  "integradoraFinal": 42,
  "electivasHs": 10,
  "materias": [
    { "o": 1, "nombre": "Análisis Matemático I", "nivel": 1, "hs": 5 },
    { "o": 101, "nombre": "Industria 4.0 (Elec.)", "nivel": 5, "hs": 3, "electiva": true }
  ],
  "correlativas": {
    "18": { "c": [10, 11], "a": [1, 3, 4, 5, 7, 8] }
  },
  "mesas": [
    { "nombre": "Febrero–Marzo 2026", "desde": "2026-02-18", "hasta": "2026-03-10",
      "llamados": 3, "inscDesde": "2026-02-09", "inscHasta": "2026-03-06" }
  ],
  "reglasEspeciales": {
    "42": "Para rendir Proyecto Final se requieren aprobadas TODAS las anteriores."
  }
}
```

| Campo | Qué es |
|---|---|
| `o` | número de orden, único. Es la identidad de la materia en todo el resto del archivo |
| `nivel` | año de la carrera (1 a 5). Las electivas igual llevan uno |
| `hs` | horas cátedra semanales. De acá sale el porcentaje de carga horaria |
| `electiva: true` | no cuenta como obligatoria y suma a `electivasHs` |
| `correlativas` | por cada materia: `c` = hay que tener **cursadas**, `a` = hay que tener **aprobadas** |
| `integradoraFinal` | el `o` de la materia que exige todas las demás aprobadas |
| `reglasEspeciales` | texto libre que se muestra en la ficha de esa materia |

Una materia cuatrimestral se marca con `"cuatrimestral": true` y cuenta la mitad
de horas para el total de electivas.

### 3. `datos/comisiones.json` — los horarios

```json
{
  "fuente": "https://horarios.frh.utn.edu.ar/",
  "comisiones": [
    { "curso": "2I6", "materia": "Administración General", "plan": "2023",
      "modalidad": "presencial", "carrera": "Industrial", "recursantes": false,
      "docentes": ["APELLIDO, Nombre"],
      "bloques": [{ "dia": 3, "inicio": 465, "fin": 645, "aula": "312" }] }
  ]
}
```

- `dia`: **1 = lunes**, 6 = sábado (el 0 no se usa).
- `inicio` y `fin`: **minutos desde medianoche**. 465 = 7:45, 645 = 10:45.
- `materia` tiene que coincidir con el `nombre` del catálogo. Si la facultad la
  publica con otro nombre, el validador te lo avisa.

Si tu facultad publica los horarios en una web, puede convenirte escribir un
conversor en vez de cargarlos a mano: son cientos de comisiones por
cuatrimestre. La app además trae un importador para el formato de
horarios.frh.utn.edu.ar, en «Armar horario» → «Actualizar horarios»; si tu
fuente es otra, hay que adaptar la función `parsearHorariosFRH` del index.

### 4. `datos/calendario.json` — el calendario académico

```json
[
  { "d": "2026-02-18", "h": "2026-03-10", "t": "Exámenes finales", "k": "acad" },
  { "d": "2026-02-16", "h": "2026-02-17", "t": "Carnaval", "k": "feriado" }
]
```

`d` es el día de inicio, `h` el de fin (si dura un solo día, poné el mismo),
`t` el texto y `k` vale `"acad"` o `"feriado"`.

### 5. Revisar y aplicar

```bash
node herramientas/revisar-datos.js    # primero esto
node herramientas/aplicar-datos.js    # y recién después esto
```

El validador busca lo que no se ve mirando el JSON: correlativas que apuntan a
materias inexistentes, **ciclos** entre materias (que dejarían a dos materias
bloqueándose entre sí para siempre), materias sin comisiones, fechas imposibles
como `2026-13-99`, horarios que terminan antes de empezar.

Si marca errores, arreglalos antes de aplicar. Los avisos (`·`) no rompen nada
pero conviene mirarlos: «materia sin comisiones» casi siempre es un nombre que
no coincide.

### 6. La marca

En `app/index.html`, a mano:

- `<title>` y la etiqueta `<meta name="description">`, arriba de todo.
- El `<h1>` y el `<small>` del encabezado (buscá `class="head-tit"`).
- El logo: es un `<svg>` embebido dentro de `<span class="logo-marca">`.
  Reemplazá el SVG entero por el de tu facultad. En el celular se usa el isotipo, en `<span class="logo-iso">`.
- Los colores están en `:root` del `<style>`: `--marca`, `--acento`, `--petrol`.
  Hay un segundo juego para el tema oscuro, en `html[data-tema="oscuro"]`.

En `app/manifest.webmanifest`: `name`, `short_name`, `description`,
`theme_color`.

Los íconos (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`,
`apple-touch-icon.png`, `icon.svg`) son de reemplazo: cambialos por los de tu
facultad, respetando los tamaños. El `maskable` necesita margen alrededor
porque Android lo recorta.

---

## Firebase (opcional)

Sólo hace falta para cuentas y calendarios compartidos. Sin esto la app anda
igual, guardando todo en el navegador de cada estudiante.

1. Creá un proyecto en la consola de Firebase.
2. **Authentication** → habilitá *Google* como proveedor.
3. **Authentication → Settings → Authorized domains**: agregá el dominio donde
   vas a publicar (por ejemplo `tuusuario.github.io`).
4. **Firestore Database** → creá la base.
5. **Reglas**: pegá el contenido de `app/firestore.rules` y publicá.
   Hacelo **antes** de subir la app.
6. Copiá `config.js.ejemplo` como `config.js` y pegá los datos de tu proyecto.

Sobre la seguridad: los valores de `config.js` se publican con la app y eso está
bien, no son secretos. Lo que protege los datos son las reglas de Firestore y la
lista de dominios autorizados. **Nunca** subas al repositorio una credencial de
cuenta de servicio: esa sí da acceso total al proyecto.

Las reglas están escritas para que cada estudiante vea sólo lo suyo y los
calendarios compartidos sólo sus integrantes. Si las cambiás, probá antes en el
simulador de reglas de la consola.

---

## Publicar

Con GitHub Pages:

1. Creá un repositorio y subí **el contenido de `app/`** a la raíz (no la
   carpeta `app` adentro).
2. Settings → Pages → Source: `main`, carpeta `/ (root)`.
3. A los pocos minutos queda en `https://tuusuario.github.io/turepo/`.

Esa dirección es la que va en los dominios autorizados de Firebase.

---

## Mantenimiento

**Cada vez que publiques un cambio, subí `VERSION` en `sw.js`.** Es lo que hace
que a los estudiantes les aparezca el aviso de versión nueva. Si no la cambiás,
siguen viendo la anterior.

```js
const VERSION = "2026.10.16";   // cambiá esto en cada publicación
```

El HTML se sirve siempre **por red primero**, así que un cambio de datos llega
aunque te olvides de la versión; lo que queda viejo son los íconos y el
manifest.

Cada cuatrimestre vas a querer actualizar `comisiones.json` (horarios nuevos) y
`calendario.json` (fechas nuevas). El catálogo sólo cambia si cambia el plan.

---

## Cosas que te vas a encontrar

**Una materia aparece sin comisiones.** Casi siempre el nombre en
`comisiones.json` no coincide exacto con el del catálogo. El validador lo avisa.
La app ignora tildes, mayúsculas y los sufijos tipo `(Elec.)` al comparar, pero
no adivina si cambió una palabra.

**Dos materias se bloquean entre sí.** Es un ciclo en las correlativas. El
validador lo detecta y te dice el camino completo.

**El optimizador de horarios tarda.** Con muchas comisiones por materia las
combinaciones se disparan. Los filtros de comisión están justamente para eso:
acotando por modalidad o por turno vuelve a responder rápido.

**Nadie recibe notificaciones al celular.** No existen: ese módulo se quitó. Lo
que hay son avisos dentro de la app (el pin rojo) y exportación a Google
Calendar o a un archivo `.ics`, que sí alerta desde el calendario del teléfono.
