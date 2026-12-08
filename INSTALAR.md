# ARQ.A — Cómo conectar el botón editor (una sola vez)

El botón **+** del sitio guarda lo que agregas en una planilla de Google. Para conectarlo:

## 1. Crear la planilla
1. En Google Drive (idealmente con la cuenta de Dereojo): **Nuevo › Hojas de cálculo de Google**.
2. Ponle de nombre **ARQ.A — contenidos**.

## 2. Pegar el programa
1. En la planilla: **Extensiones › Apps Script**.
2. Borra lo que aparece y pega todo el contenido de `apps-script/Code.gs`.
3. En la línea `const CLAVE_INICIAL = 'CAMBIA-ESTA-CLAVE';` escribe tu clave de edición entre las comillas.
4. Guarda (ícono de disco).

## 3. Crear las hojas
1. Arriba, en el menú de funciones, elige **configurar** y haz clic en **Ejecutar**.
2. Google pide permisos: **Revisar permisos › tu cuenta › Configuración avanzada › Ir a ARQ.A (no seguro) › Permitir**.
   (Aparece "no seguro" porque el programa es tuyo y no está verificado por Google; es normal.)
3. Se crean las hojas **Enlaces** y **Fragmentos** con sus listas desplegables y los dos primeros enlaces.
4. Vuelve a poner `CAMBIA-ESTA-CLAVE` en la línea de la clave y guarda: la clave ya quedó guardada aparte y no hace falta dejarla escrita en el código.

## 4. Publicarlo como aplicación web
1. **Implementar › Nueva implementación**, tipo **Aplicación web**.
2. **Ejecutar como:** Yo. **Quién tiene acceso:** Cualquier persona.
3. **Implementar**. Copia la **URL de la aplicación web** (termina en `/exec`).

## 5. Conectarlo al sitio
En el repositorio `arqa`, abre `config.js` y pega:
- en `API`, la URL `/exec`;
- en `PLANILLA`, la dirección de la planilla.

(O pásale ambas direcciones a Claude y lo actualiza.)

## Cómo se usa
- Entra una vez a **https://arqa.dereojo.cl/?editar**. Desde ese navegador aparece el botón **+** abajo a la izquierda.
- Para quitarlo: **https://arqa.dereojo.cl/?salir**.
- El público nunca ve el botón; y sin la clave no se puede guardar nada.

## La planilla
- **Enlaces:** cada fila es un enlace. Se muestra en «Para saber más» de los videos de las **Personas** indicadas (todas sus entrevistas), de los **Fragmentos** indicados (F###) o de los que tienen los **Conceptos** indicados.
- **Fragmentos:**
  - Fila con un **ID existente** (por ejemplo `F003`) y un enlace en **Video**: le pone ese video al fragmento. Así se cargan los enlaces de Vimeo.
  - Fila con **ID nuevo**: crea un nodo nuevo en el universo (necesita Título, Persona y Tema principal).
  - **Otros temas** van separados por punto y coma (;), porque algunos nombres de tema llevan comas.
- Puedes corregir o borrar filas a mano. Los cambios se ven en el sitio en un minuto como máximo.

## Si cambias el código de Apps Script
**Implementar › Gestionar implementaciones › editar (lápiz) › Versión: Nueva versión › Implementar.** La URL se mantiene.
