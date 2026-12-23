# Estado del proyecto — 23 de diciembre de 2026

## Versiones

- **Publicada** (repo público, revisado el 23/12/2026): `2026.12.14`.
- **En esta carpeta**: `2026.12.23b`. Todavía sin publicar. Suma:
  - notificaciones push (ver `NOTIFICACIONES.md`), apagadas hasta cargar `AVISOS_URL` en `config.js`;
  - lector de horarios que acepta «Industrial» e «Ingeniería Industrial» (la web cambió el rótulo en 2027; sin esto
    reconoce sólo las 5 comisiones de Inglés y pisa el resto);
  - aviso con las materias que quedarían sin horario antes de aplicar un pegado, y recién aplica con un segundo clic;
  - las 5 mesas que faltaban en `CATALOGO.mesas`: de mayo de 2027 a febrero–marzo de 2028.

## Pendientes

### 1. Publicar 2026.12.23b y encender las notificaciones
Primero, resolver el punto 2. La puesta en marcha es la de `NOTIFICACIONES.md`. Falta la prueba de punta a punta con Firebase
y celulares reales: hasta ahora se probó con un Firestore local y el envío simulado.

### 2. Confirmar las reglas de Firestore
El `firestore.rules` del repo es **anterior** al de esta carpeta: no permite los campos `editor` / `editorNombre` ni que un
miembro edite eventos ajenos, y la app publicada usa las dos cosas. No se sabe cuál está activa en la consola.
Tomás tiene que comparar en Firebase → Firestore → Reglas y publicar la de esta carpeta si no es la misma.

### 3. Limpiar el repo
Se quitan cinco subidas sueltas que la app no usa: `index (1).html`, `index_2.html`, `manifest_1.webmanifest`,
`pin-unificado.html` y `semaforo.html`.

También se quitan `.github/workflows/avisos.yml` y `enviar-avisos.js`: los reemplaza `avisos/Codigo.gs`. `icon-notif.png` se queda.
Una vez publicado, se pueden borrar los secretos de GitHub que usaban y revocar esa clave.

### 4. Horarios 2027
El 14/12/2026 la página estaba a medio cargar: 70 comisiones de Industrial contra 113 del ciclo 2026. Faltaban tres materias de
primer año (Sistemas de Representación, Informática I, Pensamiento Sistémico), todo quinto y las 15 electivas; ninguna carrera
tenía aulas. Se decidió esperar. Cuando esté completa:
1. Tomás guarda el código fuente (Ctrl+U) en un archivo.
2. `node herramientas/importar-horarios.js pagina.html` — mirar qué materias se perderían.
3. Si está bien: repetir con `--guardar`, después `aplicar-datos.js`.
4. Cambiar `const CICLO`, el «Horarios 2026» del encabezado y el «cursando en 2026» del simulador.
   **Ojo:** `anioBase()` sale de `CICLO`, así que los años ya planificados en el simulador se corren uno.
5. `npm run version`, `npm test`, revisar en el navegador.

### 5. Reconfirmar el calendario 2027
Las fechas salieron de https://frh.utn.edu.ar/calendario/ (Res. CD 500/2026) el 14/12/2026, leídas con un extractor automático.
Conviene cotejarlas a ojo una vez, sobre todo las de verano de 2028. El inicio de clases 2028 figura como propuesto.

## Ideas conversadas, sin decidir

- **Cómo venís en lo que cursás**: parciales, recuperatorios y TP por materia. La condición de promoción la carga el
  estudiante, porque cambia según la cátedra.
- **«Hoy»**: clases del día y lo inminente, arriba de la Agenda. No necesita datos nuevos.
- **Mes y año de aprobación** (opcional por materia): habilita ritmo, evolución del promedio y proyección de egreso.
- **Apuntes y enlaces por materia**, compartidos con el grupo. Requiere reglas nuevas.
- **Vencimiento de la regularidad**: necesita la fecha anterior y el plazo de la normativa, que no está verificado.
- **Adaptarla a otras carreras**: ver `OTRAS-CARRERAS.md`.

La recomendación fue empezar por las dos primeras.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Avisos | Notificaciones push desde el 23/12/2026, a pedido de Tomás: un aviso diario (hoy, mañana, 3 días) y los cambios de grupo al momento. Ver `NOTIFICACIONES.md`. En la app: pin rojo a 3 días o menos (no aparece en Calendario compartido), «Eventos próximos» del grupo a 7 días, burbujas en las solapas, .ics con alarmas y Google Calendar |
| Burbujas | Sin eventos no se muestra nada, nunca «0». Mismo criterio en Agenda y Calendario compartido |
| Encabezado | Sólo tema y avatar; lo demás en el menú de cuenta. Anillo verde = sincronizado, amarillo = no |
| Eventos de grupo | Edita cualquier miembro y figura «editado por»; borra sólo el autor o quien creó el grupo |
| Básicas | Sólo comisiones de Industrial, tanto en los datos embebidos como al importar |
| Mapa | Tocar fija una materia. Color de línea = tipo de correlativa; anillo y pulso = dirección. «¿Y si la apruebo?» no guarda nada |
| Mi avance | Seis fichas. «Métricas» se abre junto al promedio; sin «aprobados en primera» ni «finales rendibles hoy» |
| Histograma | Sólo notas cargadas; tocar una barra lista las materias |

## Deudas chicas

- El filtro «Incluir recursantes» no cambia nada en Industrial: los datos marcan recursante sólo si el curso termina en `-R`,
  y acá los cursos son del estilo `2I6R`.
- `chipsOrigen` todavía contempla comisiones de otra carrera, que ya no llegan.

## Sobre las pruebas

`tests/base.js` levanta la app en jsdom con un Firestore falso (`conGrupo`, `GRP`, `EVG`). Casi todas las suites se recuperaron del
historial; la general de métricas se perdió y sólo quedó cubierta la parte de las barras. No hay pruebas automáticas de las reglas de
Firestore: las de `aparatos` se probaron a mano con el emulador el 23/12/2026.
