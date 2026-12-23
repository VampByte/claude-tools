---
name: figma-a-elementor
description: Construye o adapta páginas de WordPress a partir de un diseño de Figma con widgets básicos de Elementor (no Atomic), usando los conectores de Figma y EMCP. Úsalo al pasar un Figma a Elementor, crear una landing nueva, clonar o rediseñar una página existente, montar una página de gracias con formulario de HubSpot, o publicar y reemplazar esas páginas. También al escribir /figma-a-elementor.
---

# De Figma a Elementor (widgets básicos)

Contenedores y widgets normales. Nunca Atomic, ni un bloque HTML para algo que ya
resuelve un widget.

**Invocación:** `/figma-a-elementor`, sola o con los datos que ya se tengan (enlaces de
Figma, página base, URL final). Tomar lo que venga y preguntar solo lo que falte.

## 0. Conectores obligatorios
Comprobar los dos con una lectura real, no solo que aparezcan en la lista:
1. **Figma:** leer el nodo que pasó el usuario. Cargar antes el skill de Figma
   `figma-design-to-code`, si está disponible.
2. **EMCP de WordPress:** leer los datos del sitio y confirmar que el dominio es el
   del encargo. Cada web tiene su propio conector.

Si falta uno, **detenerse**, decir cuál y pedir que lo conecte. No construir a partir
de capturas ni pedir claves por el chat.

Opcionales: Claude en Chrome (revisión visual) y acceso a archivos y terminal.

## 1. Datos del encargo
Preguntar en un solo mensaje solo lo que falte:
- ¿Página **nueva** o basada en una **existente**? ¿Cuál?
- **URL final exacta** de la landing y de la página de gracias.
- Figma de escritorio y móvil. Si falta el móvil, proponer uno.
- Formulario de HubSpot. No asumir el de otra página.
- WhatsApp: número, mensaje y código.
- SEO: quién define título, descripción, H1, noindex e imagen social.

Anotarlo en una **ficha** y actualizarla con ID, URL, respaldos, decisiones y
pendientes. Con acceso a archivos, guardarla como `ficha-NOMBRE.md`; si no, repetirla
en el chat en cada aprobación. Nunca incluir claves.

## 2. Revisar sin modificar
**Siempre**
- Qué hay hoy en cada URL final: página, borrador, redirección o nada.
- HubSpot: campos, filas, **redirección** y UTM por defecto.
- WPCode: qué fragmentos cargarán y si su condición está **activada**, no solo guardada.
- Figma: tipografías, imágenes pequeñas, fondos difíciles y textos por confirmar.

**Página existente**
- Exportarla como respaldo.
- Buscar shortcodes en los bloques que se quitarán: pueden contener CSS del formulario.
- Anotar textos, etiquetas y SEO que ya puso el usuario.

**Página nueva**
- Elegir una página del mismo sitio como referencia de plantilla, tipografías,
  formulario y pie.
- Listar lo que no se hereda: CSS de página, CSS del formulario, botones flotantes,
  SEO e imagen social.

**Aprobación 1.** Mostrar las secciones con el widget de cada una, las URL, el
formulario y los riesgos. Esperar el sí.

## 3. Construir en borrador
- Existente: trabajar sobre un clon. Nueva: crear la página en borrador, con la misma
  plantilla que la de referencia.
- Avanzar por secciones y comparar cada una con Figma.
- Leer los ID después de importar: `import-template` los regenera.
- Formulario: USIL Utilities con etiquetas flotantes, si el sitio lo tiene. Las
  columnas dependen de las filas de HubSpot; revisarlas si cambia el formulario.
- Imágenes en WebP al doble del tamaño visible y con texto alternativo. Si Figma solo
  tiene una pequeña, pedir el original.
- Títulos con efectos: exportar a 3x y comparar.
- Animaciones: recorrido corto por CSS y respetar `prefers-reduced-motion`. Elementor
  desplaza el 100 % del alto.
- Secciones de color seguidas: `margin-top: -1px` en cada una, o asoma una línea clara
  en algunas pantallas.
- Pie con espacio inferior en tablet y móvil para los botones flotantes.

## 4. Respetar el trabajo del usuario
- No cambiar textos, etiquetas HTML ni SEO que haya tocado.
- Releer la página antes de cada tanda de cambios.
- Pedirle que recargue el editor de Elementor antes de guardar.
- Quitar bloques antiguos solo si lo pide, y con respaldo.

## 5. Verificar
Purgar la caché. Una sesión iniciada puede recibir CSS antiguo y mostrar elementos que
el público no ve. Los borradores requieren sesión; repetir la revisión sin sesión en
cuanto se publique.

- **Con terminal, Node 22 o superior y Chrome** (solo páginas públicas):
  `node verificar.mjs URL [carpeta-de-capturas]`. El script está junto a este archivo.
- **Sin ellos, o en borrador:** Claude en Chrome a los mismos anchos.
- **Sin ninguno:** pedir capturas al usuario y decir qué quedó sin comprobar.

Revisar a 360, 390, 412, 768 y 1366 px, **mirando las imágenes**. El script no detecta todo:
- [ ] Sin desplazamiento lateral, textos cortados ni líneas entre secciones
- [ ] Un solo H1 y un solo WhatsApp, sin nada encima
- [ ] Formulario vacío, relleno y con un error, sin enviarlo
- [ ] Enlaces y botones llevan a su destino
- [ ] Coincide con Figma

**Aprobación 2.** Pasar los enlaces del borrador y las diferencias con Figma.

## 6. Publicar
**Aprobación 3.** Mostrar esta tabla y esperar el sí:

| URL final | Página que entra | Página que sale | Respaldo |
|---|---|---|---|

1. URL ocupada: pasar la página actual a borrador como "(anterior, hasta FECHA)". No
   borrar nada. URL libre: comprobar que no tenga una redirección antigua.
2. Asignar slug y página superior. Cambiar la portada solo si la URL es la portada.
3. **Revisar el plugin Redirection:** crea un 301 al cambiar el slug de una página
   publicada y puede desviar la URL antigua.
4. Purgar la caché y abrir sin sesión todas las URL implicadas, también las antiguas.
5. Repetir la verificación en la página pública.
6. Pedir al usuario un envío de prueba **antes de difundir la URL**: debe llegar a la
   página de gracias y aparecer en HubSpot con su campaña.

## 7. Entregar
URL, respaldos, cómo volver atrás, qué se comprobó, qué no y pendientes.

## Límites conocidos
| Situación | Qué hacer |
|---|---|
| Cloudflare bloquea guardar código en WPCode | No rodearlo; que lo guarde el usuario |
| `update-code-snippet` no edita WPCode | Solo sirve para Custom Code de Elementor Pro |
| Caduca la sesión de Cloudflare Access | Pedir al usuario que vuelva a entrar |
| El cambio no se ve | Purgar Elementor y caché del sitio; probar sin sesión |
| Falta una herramienta de EMCP | Decirlo y dar los pasos para hacerlo en wp-admin |
