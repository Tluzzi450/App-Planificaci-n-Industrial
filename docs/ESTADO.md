# Estado del proyecto — 31 de diciembre de 2026

## Versiones

- **2026.12.31b**: pantalla «Hoy», la primera al abrir la app.
- La 2026.12.31: en el celular la barra de solapas va fija abajo.
- La 2026.12.28c sumó el encabezado nuevo.
- La 2026.12.28b (28/12/2026) sumó avisos del calendario académico con anticipación y antes del cierre de inscripciones.
- La 2026.12.28 sumó, sobre la 2026.12.14:
  - notificaciones push (ver `NOTIFICACIONES.md`), ya conectadas al script por `AVISOS_URL` en `config.js`;
  - lector de horarios que acepta «Industrial» e «Ingeniería Industrial» (la web cambió el rótulo en 2027; sin esto
    reconoce sólo las 5 comisiones de Inglés y pisa el resto);
  - aviso con las materias que quedarían sin horario antes de aplicar un pegado, y recién aplica con un segundo clic;
  - las 5 mesas que faltaban en `CATALOGO.mesas`: de mayo de 2027 a febrero–marzo de 2028.

## Pendientes

### 1. Notificaciones: terminar de confirmar
Publicadas el 28/12/2026; Tomás hizo una primera prueba y anduvo. Falta ver en uso real el aviso de un cambio de grupo entre
dos personas y el diario de las 8.

### 2. Reglas de Firestore: resuelto
Las de esta carpeta se publicaron en la consola el 23/12/2026.

### 3. Restos del sistema de avisos anterior
El repo ya está limpio. Falta borrar los secretos de GitHub que usaba y revocar esa clave: ver el final de `NOTIFICACIONES.md`.

### 4. Horarios 2027
El 14/12/2026 la página estaba a medio cargar: 70 comisiones de Industrial contra 113 del ciclo 2026. Faltaban tres materias de
primer año (Sistemas de Representación, Informática I, Pensamiento Sistémico), todo quinto y las 15 electivas; ninguna carrera
tenía aulas. Se decidió esperar. Cuando esté completa:
1. Tomás guarda el código fuente (Ctrl+U) en un archivo.
2. `node herramientas/importar-horarios.js pagina.html` — mirar qué materias se perderían.
3. Si está bien: repetir con `--guardar`, después `aplicar-datos.js`.
4. Cambiar `const CICLO`, el «horarios oficiales FRH 2026» del pie y el «cursando en 2026» del simulador.
   «Hoy» también usa `CICLO` para avisar que el horario es de un año anterior.
   **Ojo:** `anioBase()` sale de `CICLO`, así que los años ya planificados en el simulador se corren uno.
5. `npm run version`, `npm test`, revisar en el navegador.

### 5. Reconfirmar el calendario 2027
Las fechas salieron de https://frh.utn.edu.ar/calendario/ (Res. CD 500/2026) el 14/12/2026, leídas con un extractor automático.
Conviene cotejarlas a ojo una vez, sobre todo las de verano de 2028. El inicio de clases 2028 figura como propuesto.

## Ideas conversadas, sin decidir

- **Cómo venís en lo que cursás**: parciales, recuperatorios y TP por materia. La condición de promoción la carga el
  estudiante, porque cambia según la cátedra.
- **Mes y año de aprobación** (opcional por materia): habilita ritmo, evolución del promedio y proyección de egreso.
- **Apuntes y enlaces por materia**, compartidos con el grupo. Requiere reglas nuevas.
- **Vencimiento de la regularidad**: necesita la fecha anterior y el plazo de la normativa, que no está verificado.
- **Adaptarla a otras carreras**: ver `OTRAS-CARRERAS.md`.

La recomendación fue empezar por la primera.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Avisos | Notificaciones push desde el 23/12/2026, a pedido de Tomás: un aviso diario (hoy, mañana, 3 días) y los cambios de grupo al momento. Ver `NOTIFICACIONES.md`. En la app: pin rojo a 3 días o menos (no aparece en Calendario compartido), «Eventos próximos» del grupo a 7 días, burbujas en las solapas, .ics con alarmas y Google Calendar |
| Burbujas | Sin eventos no se muestra nada, nunca «0». Mismo criterio en Agenda y Calendario compartido |
| Encabezado | Título «Ingeniería Industrial», logo a la derecha y, en el celular, un solo renglón con el isotipo (lo eligió Tomás el 28/12/2026). Sólo tema y avatar; lo demás en el menú de cuenta. Anillo verde = sincronizado, amarillo = no |
| Solapas en el celular | Fijas abajo (hasta 720 px): Hoy, Materias, Horario, Agenda y «Más», que abre Calendario compartido, Mapa, Simulador y Avance. En la compu siguen arriba (pedido de Tomás, 31/12/2026) |
| Hoy | Pantalla de inicio (pedido de Tomás, 31/12/2026). Se arma con el horario elegido, la agenda, el calendario académico y los grupos; no guarda datos propios. Un día de examen manda el examen. Ahí no van el pin ni el banner de inscripción. Si el horario cargado es de otro ciclo, lo aclara |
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
