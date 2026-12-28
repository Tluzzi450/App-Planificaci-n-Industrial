# Notificaciones

Llegan aunque la app esté cerrada. Son dos:

- **Lo inminente:** un solo aviso por día, desde las 8, con lo que cada uno tiene hoy, mañana o en 3 días (agenda propia y
  grupos). El calendario académico, 3 días y 1 día antes; las inscripciones, también el día antes del cierre; los feriados,
  sólo el día antes.
- **Calendario compartido:** cuando alguien agrega o modifica un evento, le llega al resto del grupo.

## Cómo funciona

| Pieza | Qué hace |
|---|---|
| `index.html`, sección NOTIFICACIONES | anota el dispositivo en `aparatos/{fid}` y, al guardar un evento de grupo, llama al script |
| `sw.js` | muestra el aviso y abre la solapa que corresponde |
| `avisos/Codigo.gs` | el que envía. Corre en Google Apps Script, no en GitHub Pages |
| `config.js`, `AVISOS_URL` | la dirección del script. **Vacía = la app no muestra nada de notificaciones** |

Por qué Apps Script: es gratis, no pide tarjeta ni una cuenta nueva y responde en el momento. Cloud Functions exige el plan Blaze,
con tarjeta. La tarea de GitHub Actions que se usaba antes corría una vez por día y no se enteraba de los cambios del grupo.

## Puesta en marcha (una sola vez, unos 15 minutos)

1. **Reglas.** En [Firestore → Reglas](https://console.firebase.google.com/project/app-planificacion-industrial/firestore/rules),
   pegar `firestore.rules` y publicar.
2. **Clave.** En [Cuentas de servicio](https://console.firebase.google.com/project/app-planificacion-industrial/settings/serviceaccounts/adminsdk),
   «Generar nueva clave privada». Baja un archivo `.json`. **No va al repo ni a un chat**: da acceso total a la base.
3. **Script.** En [script.google.com](https://script.google.com/home/projects/create), con una cuenta de Gmail personal
   (las de la facultad pueden tener bloqueado el acceso público), pegar `avisos/Codigo.gs` en lugar de lo que aparece y guardar.
4. **Cargar la clave.** Configuración del proyecto (engranaje) → Propiedades del script → Agregar. Propiedad: `CUENTA`.
   Valor: todo el contenido del `.json`. Guardar y borrar el `.json` de la computadora.
5. **Instalar.** En el editor, elegir la función `instalar` y tocar Ejecutar. La primera vez Google pide permiso y advierte que la
   app no está verificada (es tuya): Configuración avanzada → Ir al proyecto. Tiene que terminar en «Todo listo».
6. **Publicar el script.** Implementar → Nueva implementación → Aplicación web. Ejecutar como: **Yo**. Acceso: **Cualquier persona**.
   Copiar la dirección que termina en `/exec`.
7. **Conectar la app.** Poner esa dirección en `AVISOS_URL`, dentro de `config.js`, y publicar la app.
8. **Probar.** Avatar → Notificaciones → Activar → Enviar una prueba.

## Mantenimiento

- **Cambiar el script:** pegar la versión nueva y después Implementar → Administrar implementaciones → editar → Versión: Nueva.
  Con «Nueva implementación» cambia la dirección y la app queda llamando a la vieja.
- **Si algo falla:** Google le manda un correo al dueño del script. El detalle está en script.google.com → Ejecuciones.
- **Si la prueba no llega:** revisar que en Firebase → Configuración → Cloud Messaging figure habilitada la API V1, y que la clave
  de API web no tenga restricciones que dejen afuera a «Firebase Installations» y «FCM Registration».
- **Apagar todo:** dejar `AVISOS_URL` vacía y borrar el activador en script.google.com.
- **Topes gratuitos** (diciembre de 2026): 20.000 pedidos y 90 minutos de activadores por día en Apps Script, 50.000 lecturas por
  día en Firestore. Con decenas de personas no se llega ni cerca.
- **iPhone:** sólo con la app instalada en la pantalla de inicio. La app lo explica.

## Restos del sistema anterior

Ya no se usan los secretos de GitHub `VAPID_PUBLICA`, `VAPID_PRIVADA`, `VAPID_CONTACTO` y `FIREBASE_CUENTA`, ni la colección
`avisos` de Firestore. Se pueden borrar, y revocar la clave vieja de la cuenta de servicio.
