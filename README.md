# Mis finanzas

App web instalable para llevar ingresos, gastos, tarjetas y préstamos. Sugiere qué gastos bajar y cuánto pagar a cada deuda. No tiene dependencias ni paso de compilación.

## Dónde están los datos

En esta versión de prueba no hay servidor. Los datos se guardan en el navegador de cada dispositivo, cifrados con AES-GCM y una clave derivada de la contraseña (PBKDF2, 600 000 iteraciones). La contraseña no se guarda. Este repositorio no contiene datos de nadie: **no subas aquí copias ni archivos exportados**.

## Quién puede tener cuenta

No hay registro abierto. Cada cuenta necesita un pase firmado para su usuario, que se comprueba en cada entrada. El código de dueño activa la cuenta principal, y desde ella se crean invitaciones. Otra persona puede proponer una invitación, pero cada una la firma el dueño y sirve para un solo usuario. El código no está en este repositorio. Sin cuenta solo se puede abrir el ejemplo, con datos ficticios que no se guardan.

Mientras no haya servidor, esta comprobación ocurre en el navegador: alguien con conocimientos técnicos podría copiar este código público y usar su propia versión vacía. No le daría acceso a los datos de nadie.

## Cuentas y bitácora

Cada cuenta es un bloque cifrado aparte, con su propia clave. Dentro va su bitácora: accesos, cambios de movimientos, deudas, fijos y ajustes. El dueño no puede ver la de sus invitados. Los intentos fallidos se guardan fuera del cifrado (solo la hora) hasta la siguiente entrada correcta.

## Recuperar una contraseña

La clave que cifra los datos se guarda envuelta por la contraseña y, aparte, por la recuperación. Para abrir esta última hacen falta a la vez las tres respuestas del usuario y la aprobación firmada del dueño, que vale 24 horas y solo para esa solicitud. El dueño no recibe las respuestas ni los datos. La cuenta principal se recupera con su código de dueño y sus propias respuestas.

## Activar Gmail y Outlook

Los identificadores van en `config.js`. Son públicos por diseño, no son secretos. Dirección de retorno en ambos casos, exacta y con la barra final:

    https://hectbaez.github.io/mis-finanzas/

**Gmail** (console.cloud.google.com)
1. Crea un proyecto y habilita *Gmail API*.
2. Configura la pantalla de consentimiento como *Externa*, en modo de prueba, y agrega tu correo como usuario de prueba.
3. Crea credenciales: *ID de cliente de OAuth*, tipo *Aplicación web*. Agrega la dirección de retorno en *URI de redireccionamiento autorizados*.
4. Copia el ID de cliente en `googleClientId`.

**Outlook** (entra.microsoft.com, *Registros de aplicaciones*)
1. Nuevo registro que admita cuentas de cualquier organización y cuentas personales.
2. Plataforma *Aplicación de página única (SPA)* con la dirección de retorno.
3. Permiso delegado de Microsoft Graph: `Mail.Read`.
4. Copia el ID de aplicación en `microsoftClientId`.

Ambos permisos son de solo lectura. El token se usa para una búsqueda y no se guarda.

## Archivos

- `app.js`: pantallas, cálculos y cuenta
- `correo.js`: Gmail y Microsoft Graph
- `excel.js`: lee .xlsx y .csv para la carga inicial, dentro del dispositivo
- `lector.js`: reconoce movimientos en los avisos, dentro del dispositivo
- `sw.js`: permite abrir la app sin conexión
