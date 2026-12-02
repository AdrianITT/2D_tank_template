# Manual de usuario

## CAD 2D · Generador de planos de tanques

> **Versión:** 2 de diciembre de 2026  
> **Ámbito:** editor de planos ortogonales (frontal, lateral y superior) de tanques industriales y sus accesorios.  
> **Modelo de trabajo:** todas las medidas están en milímetros (mm) y todos los ángulos en grados (°).

---

## Índice

1. [Qué es y qué necesitas](#1-qué-es-y-qué-necesitas)
2. [Cómo abrir la aplicación](#2-cómo-abrir-la-aplicación)
3. [Mapa de la pantalla](#3-mapa-de-la-pantalla)
4. [Conceptos que conviene entender](#4-conceptos-que-conviene-entender)
5. [Primeros pasos en cinco minutos](#5-primeros-pasos-en-cinco-minutos)
6. [La hoja y sus datos](#6-la-hoja-y-sus-datos)
7. [Catálogo de piezas](#7-catálogo-de-piezas)
8. [Mover, girar y escalar](#8-mover-girar-y-escalar)
9. [Vistas ligadas y vistas separadas](#9-vistas-ligadas-y-vistas-separadas)
10. [Copias y parámetros propios](#10-copias-y-parámetros-propios)
11. [Grupos de piezas](#11-grupos-de-piezas)
12. [Identificación y globos](#12-identificación-y-globos)
13. [Foto o boceto de referencia](#13-foto-o-boceto-de-referencia)
14. [Modo cilindro paramétrico](#14-modo-cilindro-paramétrico)
15. [Autoguardado y recuperación](#15-autoguardado-y-recuperación)
16. [Exportar e importar](#16-exportar-e-importar)
17. [Deshacer, lienzo nuevo y restablecer](#17-deshacer-lienzo-nuevo-y-restablecer)
18. [Atajos de teclado](#18-atajos-de-teclado)
19. [Recetas prácticas](#19-recetas-prácticas)
20. [Problemas frecuentes](#20-problemas-frecuentes)
21. [Buenas prácticas y límites](#21-buenas-prácticas-y-límites)
22. [Glosario](#22-glosario)

---

## 1. Qué es y qué necesitas

Esta aplicación dibuja un **plano técnico 2D** de un tanque con sus accesorios. No modela en 3D: mantiene tres proyecciones coherentes del mismo equipo y permite colocar, mover, girar, escalar y exportar cada pieza.

### Lo que necesitas

- Un navegador moderno: Chrome, Edge, Firefox o Safari reciente.
- Ratón (o trackpad) y teclado. La mayor parte del trabajo se hace con el ratón; el teclado sirve para precisión y atajos.
- Para desarrollo local: Node.js y npm instalados.

### Lo que hace y lo que no

**Sí hace:**

- Tres vistas: frontal, lateral y superior.
- Tanque paramétrico con cuerpos y tapas intercambiables.
- Boquilla, actuador, tres tramos de tubería, rieles, orejas de izaje y tapón de drenaje.
- Copias independientes de cualquier pieza, con parámetros propios.
- Grupos, globos de identificación, foto de referencia y autoguardado local.
- Exportación a SVG, PNG, DXF y JSON.

**No hace todavía:**

- Croquis libre con líneas y arcos sueltos.
- Modelado 3D, DWG, STEP o PDF.
- Vínculo automático entre el tanque y sus accesorios.
- Varios planos o exportación por lote.
- Sincronizar rotación y escala entre vistas (sí sincroniza traslación; ver [sección 9](#9-vistas-ligadas-y-vistas-separadas)).

---

## 2. Cómo abrir la aplicación

### 2.1 En desarrollo

Desde la carpeta del proyecto:

```bash
npm install
npm run dev
```

Abre en el navegador la dirección que muestra la terminal, normalmente:

```text
http://localhost:5173
```

### 2.2 Con una versión compilada

```bash
npm run build
npm run preview
```

También puedes publicar la carpeta `dist/` en cualquier servidor estático. **No abras `dist/index.html` haciendo doble clic**, porque el navegador bloquea los módulos por seguridad; necesita servirse por HTTP.

### 2.3 La pantalla de inicio

La primera vez, o cuando no hay una sesión guardada, aparece la pantalla **¿Cómo quieres empezar?**

Ofrece dos caminos:

| Camino | Qué hace | Cuándo usarlo |
|---|---|---|
| **Con plantilla** | Carga una configuración de ejemplo completa. | Para empezar rápido desde un tanque ya armado. |
| **Lienzo en blanco** | Hoja simple, sin cuadrícula, sin cotas y sin piezas visibles. | Para dibujar desde cero o calcar una foto. |

Plantillas disponibles:

| Plantilla | Contenido |
|---|---|
| **Estándar · Ø650 × 1450** | Tanque vertical completo, dos orejas de izaje y tapón de drenaje. |
| **Muestreo rápido · hoja simple** | Hoja sin cuadrícula ni estructura, pensada para muestrear o calcar. |
| **Compacto · Ø500 × 1050** | Tanque pequeño con boquilla y tubería ajustadas. |
| **Alto · Ø800 × 1900** | Tanque de mayor altura y diámetro. |
| **Acostado · Ø650 × 1450** | Tanque horizontal con hoja apaisada. |
| **Plantilla nueva · Ø646/655 × 1450** | Hoja técnica clara, escala 1:4, con tapa plana de 161.56 mm. |
| **Acostado poligonal · Ø800** | Tanque horizontal de cuerpo poligonal de cinco caras. |

**Con qué:** botones de la pantalla de inicio.  
**Cómo cerrar:** botón **X**, tecla `Esc` o **Seguir con el ejemplo actual**.  
**Para reabrirla:** botón **Plantillas** de la barra superior, en cualquier momento.

> **Ojo:** si existe un borrador autoguardado, primero verás el aviso **Sesión anterior encontrada** con las opciones **Recuperar** o **Descartar**. Al descartar, se abre la pantalla de inicio para elegir plantilla o lienzo en blanco. La plantilla reemplaza el lienzo actual, pero puedes recuperarlo con **Deshacer**.

---

## 3. Mapa de la pantalla

```text
┌──────────────────────────── Barra superior ────────────────────────────┐
│ Deshacer/Rehacer · Lienzo · Restablecer · Grupo · Plantillas · Presets │
│ Hoja · Modo de dibujo · Orientación del tanque · Autoguardado · Exportar│
├──────────────────┬───────────────────────────────────┬─────────────────┤
│                  │                                   │                 │
│  Paleta          │        Lienzo con tres vistas     │   Inspector     │
│  Árbol de        │        Frontal · Lateral ·        │   o panel       │
│  componentes     │        Superior                   │   Cilindro      │
│                  │                                   │                 │
│  Geometría       │  Ayuda flotante · Foto/boceto     │                 │
│  calculada       │  Barra de transformación · Cámara │                 │
└──────────────────┴───────────────────────────────────┴─────────────────┘
```

### 3.1 Barra superior

De izquierda a derecha:

| Control | Qué hace |
|---|---|
| **Deshacer / Rehacer** | Retrocede o repite cambios del modelo. |
| **Nuevo lienzo en blanco** | Reemplaza todo por una hoja simple vacía. |
| **Restablecer valores** | Vuelve a la configuración estándar de fábrica. |
| **Modo grupo** | Activa la selección múltiple para agrupar piezas. |
| **Plantillas** | Reabre la pantalla para elegir plantilla o lienzo en blanco. |
| **Presets…** | Cambia rápidamente a otra plantilla sin abrir la pantalla. |
| **Plantilla vertical / apaisada** | Cambia la hoja entre 1000 × 1414 y 1414 × 1000. |
| **ISO / SIMPLE / TÉCNICA** | Cambia el estilo de hoja: completa, de muestreo o técnica clara. |
| **Modo libre / Cilindro** | Alterna entre manipulación directa y captura por medidas y ángulos. |
| **Tanque parado / acostado** | Gira las tres proyecciones y el piso del equipo. |
| **Indicador de autoguardado** | Muestra `Guardando…`, `Guardado local`, `Sin guardar` o `Sin cambios`. |
| **Exportar SVG / PNG / DXF** | Descarga el plano en el formato indicado. |
| **Guardar JSON / Cargar JSON** | Guarda o recupera toda la configuración editable. |

### 3.2 Columna izquierda

- **Paleta:** las piezas disponibles. Se arrastran al lienzo o se añaden con el botón **+**.
- **Árbol de componentes:** lista de piezas y copias. Cada fila tiene:
  - **Nombre:** selecciona la pieza.
  - **◉ / ○:** muestra u oculta la pieza en las tres vistas.
  - **Papelera:** elimina la pieza o la copia.
  - **Etiqueta del globo:** número o texto que se dibuja en el plano.
  - **G:** pertenece a un grupo.
  - **P:** la copia tiene parámetros propios.
- **Geometría calculada:** altura total, altura de la tapa superior y longitud de la bajada vertical. Es informativa, no se edita.

### 3.3 Lienzo central

- Las tres vistas se dibujan sobre la misma hoja.
- La **vista activa** es la que se edita con el inspector y la barra de transformación. Se cambia con las pestañas del inspector o con `1`, `2` y `3`.
- La ayuda flotante de la esquina superior izquierda resume los gestos.
- La esquina inferior derecha tiene los controles de cámara y el botón para ocultar paneles.
- La esquina superior derecha tiene el botón **Foto / boceto**.
- La barra inferior central aparece al seleccionar una pieza en **modo libre**.

### 3.4 Columna derecha

- **Inspector:** parámetros de la pieza seleccionada, identificación, variante y transformación por vista.
- **Cilindro:** panel alternativo del modo paramétrico, con medidas, ángulos, derivados y altas de componentes.

---

## 4. Conceptos que conviene entender

### 4.1 Tres vistas, una sola pieza

Cada pieza existe una vez. Lo que cambia es cómo se proyecta:

- **Frontal:** mira el tanque de frente.
- **Lateral:** lo mira desde un costado.
- **Superior:** lo mira desde arriba.

Por eso una pieza puede parecer “en espejo” entre frontal y lateral: es la misma posición física vista desde el otro lado.

### 4.2 Anclaje + desplazamiento

Cada pieza tiene un **anclaje** calculado por el motor (por ejemplo, el centro de la brida o el punto de soldadura). El usuario no guarda coordenadas absolutas: guarda un **desplazamiento** (`dx`, `dy`), una **rotación** y una **escala** respecto de ese anclaje.

- `dx`: milímetros hacia la derecha.
- `dy`: milímetros hacia arriba.
- `rotation`: grados, de −180 a 180.
- `scale`: factor, de 0.4 a 2.5.

El botón **Anclaje** borra ese desplazamiento y devuelve la pieza a su posición calculada.

### 4.3 Transformación por vista

La posición, el giro y la escala se guardan **por vista**. Puedes tener la misma pieza en distinta posición en frontal, lateral y superior. Con **Vistas ligadas** activas, la traslación se proyecta a las otras dos para que representen la misma posición física; el giro y la escala siguen siendo individuales.

### 4.4 Presencia

La visibilidad es la única fuente de presencia. Un indicador **◉** significa que la pieza se dibuja; **○**, que está oculta. No hay una segunda lista de “eliminados”.

### 4.5 Pieza base y copias

- La **pieza base** es la que viene en la plantilla: `Cuerpo del tanque`, `Boquilla superior`, etc.
- Una **copia** se llama `#2`, `#3`… y puede tener parámetros propios sin afectar a la base.
- Todos los tipos de pieza se pueden copiar, incluido el tanque.

### 4.6 Metadatos globales

Los **Datos de la hoja** (título, número de dibujo, escala, empresa, fecha, etc.) son globales. No se duplican por copia. La orientación del tanque y las cotas también son globales.

---

## 5. Primeros pasos en cinco minutos

1. **Elige una plantilla.** Por ejemplo, **Estándar · Ø650 × 1450**.
2. **Ajusta la vista.** Rueda del ratón para acercar o alejar; arrastra el fondo para desplazar; usa los botones de la esquina inferior derecha si te pierdes.
3. **Selecciona una pieza.** Haz clic en el tanque, en una oreja o en su nombre del árbol.
4. **Muévela.** Arrastra la pieza dentro de su vista. Si **Vistas ligadas** está activo, las otras dos vistas se actualizan.
5. **Gírala.** Mantén `Shift` y arrastra, o usa la barra inferior: `−15°`, `+15°`, `−90°`, `+90°`, `0°`.
6. **Ajusta sus medidas.** En el inspector, cambia los campos de **Geometría** y **Variante**.
7. **Mira el resultado.** El plano se redibuja al instante; el autoguardado muestra `Guardando…` y luego `Guardado local`.
8. **Exporta.** Usa **Exportar SVG**, **PNG 300 DPI**, **DXF** o **Guardar JSON**.

---

## 6. La hoja y sus datos

### 6.1 Orientación de la hoja

**Dónde:** barra superior → **Plantilla vertical** / **Plantilla apaisada**, o inspector de **Datos de la hoja** → **Plantilla de hoja**.

| Opción | Medida | Cuándo usarla |
|---|---|---|
| Vertical | 1000 × 1414 | Tanque parado, plano de taller vertical. |
| Apaisada | 1414 × 1000 | Tanque acostado o vistas muy anchas. |

### 6.2 Estilo de hoja

**Dónde:** barra superior → **ISO / SIMPLE / TÉCNICA**, o inspector de **Datos de la hoja** → **Estilo de hoja**.

| Estilo | Qué incluye | Cuándo usarlo |
|---|---|---|
| **ISO A completa** | Marco, zonas A-D/1-4, cuadrícula, cotas y cajetín. | Plano de ingeniería completo. |
| **Hoja simple de muestreo** | Hoja limpia, sin cuadrícula ni estructura. | Muestrear una pieza, calcar una foto o imprimir simple. |
| **Plantilla técnica** | Hoja clara, marco, cajetín horizontal y rótulos de vista. | Presentación final inspirada en un plano de ejemplo. |

### 6.3 Datos de la hoja

Selecciona **Datos de la hoja** en el árbol. El inspector muestra:

| Campo | Qué controla |
|---|---|
| **Título del plano** | Texto principal del cajetín. |
| **Número de dibujo** | Identificador del plano. |
| **Escala** | Rótulo de escala; por ejemplo `1:4`. |
| **Diseñado por** | Autor del plano. |
| **Fecha** | Fecha visible. |
| **Revisión** | Letra o número de revisión. |
| **Centro de trabajo** | Empresa o centro. |
| **Dirección** | Domicilio. |
| **Ubicación del equipo** | Área o cuarto donde se instala. |
| **Identificación del equipo** | Tag del equipo. |
| **Ingeniero** | Responsable técnico. |
| **Material** | Material principal. |
| **Fabricante del equipo** | Fabricante. |
| **Mostrar cuadrícula** | Enciende o apaga la cuadrícula de la hoja. |
| **Mostrar cotas** | Enciende o apaga las cotas del plano. |
| **Mostrar globos de identificación** | Enciende o apaga todos los globos. |

> **Con qué:** campos de texto, casillas y menús del inspector.  
> **Efecto:** se actualiza el cajetín y, cuando corresponde, el dibujo completo.  
> **Global:** estos datos no se duplican por copia.

### 6.4 Cómo se relacionan hoja, tanque y vistas

- Cambiar **vertical/apaisada**, **ISO/SIMPLE/TÉCNICA** o **parado/acostado** no borra los desplazamientos de las piezas.
- La geometría en milímetros no cambia al cambiar de hoja; sólo cambia la distribución y el espacio disponible.
- Si un accesorio queda fuera de la hoja, revisa la vista y el desplazamiento; el motor no lo recoloca solo.

---

## 7. Catálogo de piezas

### 7.1 Cómo añadir una pieza

Tienes cuatro caminos:

| Acción | Resultado |
|---|---|
| **Arrastrar de la paleta al lienzo** | Si la pieza base está visible, crea una **copia** en el punto soltado. Si estaba oculta o eliminada, la **recupera** en ese punto. |
| **Botón + de la paleta** | Añade una copia en la **vista activa**, con la separación inicial del tipo de pieza. |
| **Botón Duplicar del inspector** | Copia la pieza seleccionada conservando sus transforms. |
| **Ctrl/Cmd + D** | Igual que Duplicar, pero con el teclado. |

Al soltar, la pieza queda seleccionada y visible. Si el soltado cae fuera de una vista, no se crea nada.

### 7.2 Resumen del catálogo

| Pieza | Para qué sirve | Campos principales |
|---|---|---|
| **Cuerpo del tanque** | Envolvente principal. | Orientación, diámetro, altura, tapas, cuerpo y base. |
| **Boquilla superior** | Conexión superior con brida o rosca. | Elevación, ángulo, cuello, brida y pernos. |
| **Actuador neumático** | Accionamiento de la boquilla. | Tipo: neumático o manual. |
| **Tubo horizontal alto** | Primer tramo de la tubería inferior. | Diámetro, separación lateral. |
| **Bajada vertical** | Tramo vertical de la tubería. | Diámetro, conexión inferior. |
| **Tubo horizontal bajo** | Tramo final hacia la boquilla del tanque. | Diámetro, conexión inferior. |
| **Rieles Unistrut** | Estructura de soporte. | Separación de rieles. |
| **Oreja de izaje** | Punto de izaje soldado al casco. | Tamaño, ojo, espesor, elevación, ángulo, cara y forma. |
| **Tapón de drenaje** | Tapón roscado en el casco. | Rosca, norma, ángulo, elevación y longitud. |
| **Datos de la hoja** | Cajetín y opciones globales. | Título, número, escala, empresa y toggles. |

---

### 7.3 Cuerpo del tanque

**Dónde:** selecciona **Cuerpo del tanque** en el árbol o en el plano.  
**Con qué:** inspector → **Geometría** y **Variante**.

#### Geometría

| Campo | Unidad | Qué hace |
|---|---|---|
| **Posición del tanque** | — | Parado (eje vertical) o acostado (eje horizontal). En una copia aparece deshabilitado porque es global. |
| **Diámetro exterior** | mm | Diámetro del cuerpo. |
| **Altura del cilindro** | mm | Altura de la parte cilíndrica. |
| **Relación tapa toriesférica/parabólica** | × | Controla el abombado de esas tapas. |
| **Espesor de pared** | mm | Espesor del casco; se usa en cotas y detalles. |
| **Espesor de tapa plana** | mm | Espesor de la placa cuando la tapa es plana. |
| **Ancho de placa base** | mm | Ancho de las placas de anclaje. |
| **Profundidad de la base / ancho** | × ancho | Fondo de la base; `1` produce una base cuadrada. |
| **Profundidad cuerpo prismático** | × Ø | Fondo del cuerpo prismático. |
| **Relación tapa elipsoidal** | × | Abombado de la tapa elipsoidal. |
| **Relación tapa cónica** | × | Altura de la tapa cónica. |
| **Conicidad del cuerpo** | × r | Reducción del cuerpo cónico. |
| **Radio esquina prismática** | × r | Redondeo de las esquinas del cuerpo prismático. |
| **Lados del cuerpo poligonal** | — | De 3 a 12 lados. |

#### Variante

| Campo | Opciones |
|---|---|
| **Sección del cuerpo** | Cilíndrico, prismático, elíptico, cónico o poligonal. |
| **Tipo de base** | Cilíndrica/falda, placas de anclaje, plancha rectangular/cuadrada o con patitas. |
| **Tapa superior** | Plana, toriesférica, semiesférica, elipsoidal, parabólica, cónica o abierta. |
| **Tapa inferior** | Las mismas siete opciones, independientes de la superior. |

> **Ojo:** la opción **Abierta** se dibuja con trazo oculto.  
> **Consejo:** cambia primero la forma y después las medidas; así ves de inmediato qué parámetro afecta a cada tapa.

---

### 7.4 Boquilla superior

**Dónde:** selecciona **Boquilla superior**.  
**Con qué:** inspector → **Geometría** y **Variante**.

| Campo | Unidad | Qué hace |
|---|---|---|
| **Elevación desde piso** | mm | Altura del centro de la boquilla sobre la base. |
| **Ángulo de brida** | ° | Inclinación de la brida. |
| **Longitud de cuello** | mm | Distancia del casco a la brida. |
| **Diámetro de brida** | mm | Tamaño exterior de la brida. |
| **Número de pernos** | — | Cantidad de pernos dibujados. |
| **Unión** | — | Brida o roscada. |

> La tubería inferior se recalcula cuando cambias la elevación o la conexión inferior.

---

### 7.5 Actuador neumático

**Dónde:** selecciona **Actuador neumático**.  
**Con qué:** inspector → **Variante** → **Accionamiento**.

| Opción | Resultado |
|---|---|
| **Neumático** | Dibuja el actuador con su silueta neumática. |
| **Manual** | Dibuja la variante manual. |

El actuador no tiene campos numéricos propios: su forma se deriva de la boquilla y del tanque. Para moverlo, usa **Transform** o arrástralo en el lienzo.

---

### 7.6 Tubería inferior: tres piezas

La tubería no es una sola pieza. Son tres componentes independientes:

1. **Tubo horizontal alto.**
2. **Bajada vertical.**
3. **Tubo horizontal bajo.**

Cada uno se selecciona, mueve, escala, rota, oculta y elimina por separado.

| Campo | Unidad | Dónde aparece | Qué hace |
|---|---|---|---|
| **Diámetro de tubería** | mm | En los tres tramos | Diámetro del tubo. |
| **Separación lateral** | mm | Tubo horizontal alto | Distancia horizontal del primer tramo. |
| **Conexión inferior** | mm | Bajada vertical y tubo bajo | Elevación de la conexión inferior del tanque. |

> **Importante:** en las piezas base, estos campos viven en la configuración global de la tubería. Cambiar el diámetro desde un tramo base cambia el de los tres. Si quieres un tramo distinto, crea una **copia** y edita su campo: la copia queda con la insignia **Propio**.

En la vista superior, los tramos horizontales se ven como líneas y la bajada como un círculo.

---

### 7.7 Rieles Unistrut

**Dónde:** selecciona **Rieles Unistrut**.  
**Campo:** **Separación de rieles** (mm).  
**Con qué:** inspector → **Geometría**.

Controla la distancia entre los rieles de soporte. La forma y el largo se derivan del tanque. Puedes ocultarlos con **◉/○** o con la casilla de accesorios del modo Cilindro.

---

### 7.8 Oreja de izaje

**Dónde:** selecciona **Oreja de izaje** en el árbol, en el plano o añádela desde la paleta.  
**Con qué:** inspector → **Geometría**, **Variante** y **Transform**.

#### Campos

| Campo | Unidad | Qué hace |
|---|---|---|
| **Tamaño exterior** | mm | Tamaño general de la placa. |
| **Diámetro del ojo** | mm | Agujero pasante para el grillete. |
| **Espesor de placa** | mm | Espesor del acero. |
| **Elevación del ojo** | mm | Altura del centro del ojo sobre la base. |
| **Ángulo alrededor** | ° | Posición alrededor del casco (0–360°). |
| **Cara de la placa** | — | **Radial** (fin soldado) o **Tangencial al casco**. |
| **Radio de esquina** | × tamaño | Redondeo de las esquinas. |
| **Lados de la forma poligonal** | — | De 3 a 12. |
| **Relación media luna / elipse** | × | Controla la forma de media luna o elipse. |

#### Formas exteriores

- Triangular.
- Circular.
- Cuadrada / rectangular.
- **Media luna:** placa cerrada formada por dos arcos.
- **Aro abierto (C):** variante abierta, distinta de la media luna.
- Elíptica.
- Poligonal.

#### Copias de oreja

- La pieza base puede tener su propio ángulo y elevación.
- Cada copia puede tener **ángulo, elevación, forma y medidas propias**.
- Para varias orejas repartidas, usa el modo **Cilindro** → **Orejas equidistantes**:
  - **Cantidad:** 1 a 8.
  - **Ángulo inicial:** desde dónde empieza el reparto.
  - **Elevación de las copias:** altura común.
  - Botón **Agregar N orejas**: crea todas en una sola entrada de **Undo**.
- También puedes duplicar una oreja y ajustar su ángulo a mano.

> **Consejo:** para dos orejas enfrentadas, usa ángulos separados por 180°. La plantilla estándar ya trae dos.

---

### 7.9 Tapón de drenaje

**Dónde:** selecciona **Tapón de drenaje** o añádelo desde la paleta.  
**Con qué:** inspector → **Geometría**.

| Campo | Unidad | Qué hace |
|---|---|---|
| **Medida de rosca** | pulgadas | De `1/2"` a `2"`: 1/2, 3/4, 1, 1-1/4, 1-1/2 o 2. |
| **Norma de rosca** | — | **NPT** (cónica) o **BSPP** (cilíndrica). |
| **Ángulo alrededor** | ° | Posición alrededor del casco. |
| **Elevación de la base** | mm | Altura del tapón sobre la base. |
| **Longitud roscada** | mm | Longitud del tramo roscado. |

El cuerpo, la cabeza hexagonal, los trazos de rosca y la línea de centros se dibujan en las tres vistas y en el DXF. Para varios tapones, duplica la pieza o usa **Agregar otro tapón** en el modo Cilindro.

---

## 8. Mover, girar y escalar

### 8.1 Gestos del ratón

| Quiero… | Cómo | Con qué |
|---|---|---|
| Seleccionar | Clic sobre la pieza o su nombre en el árbol. | Ratón. |
| Mover | Arrastrar el cuerpo de la pieza dentro de la vista. | Ratón. |
| Girar | Mantener `Shift` y arrastrar. | Ratón + teclado. |
| Girar en pasos de 15° | Mantener `Alt` mientras giras. | Ratón + teclado. |
| Escalar | Arrastrar una **esquina** del rectángulo de tiradores. | Ratón. |
| Girar con tirador | Arrastrar el **círculo superior** del rectángulo. | Ratón. |
| Mover con precisión | Flechas del teclado: 5 mm; `Shift` + flechas: 20 mm. | Teclado. |
| Mover sólo una pieza de un grupo | `Alt` + arrastre o `Alt` + flechas. | Ratón/teclado + `Alt`. |

Los tiradores aparecen **al pasar el mouse** sobre una pieza, sin necesidad de seleccionarla antes. También aparecen al seleccionarla desde el árbol.

### 8.2 El HUD

Mientras dura un gesto, junto a la pieza aparece un pequeño recuadro:

- **Mover:** `X … · Y … mm`.
- **Girar:** `Rotación …°`.
- **Escalar:** `Escala ×…`.

El HUD y los tiradores son ayudas de edición: **no se exportan**.

### 8.3 Barra flotante de transformación

Aparece abajo al centro cuando hay una pieza seleccionada en **modo libre**.

| Botón | Qué hace |
|---|---|
| `−90°` / `−15°` | Gira a la izquierda. |
| Ángulo central | Muestra la rotación actual. |
| `+15°` / `+90°` | Gira a la derecha. |
| `0°` | Pone la rotación en cero. |
| ↺ | Vuelve al **anclaje** calculado: posición, giro y escala. |
| Duplicar | Crea una copia. |
| Ojo / ojo tachado | Oculta o muestra la pieza. |
| Cadena | Activa o desactiva **Vistas ligadas**. |

### 8.4 Inspector → Transform

Para valores exactos, usa el inspector:

- **Desplazamiento X** (mm).
- **Desplazamiento Y** (mm).
- **Rotación** (°).
- **Escala** (×).

Los sliders y la barra escriben el mismo estado; no hay dos verdades distintas. **Anclaje** devuelve la pieza a su posición calculada.

### 8.5 Límites

- Escala: 0.4 a 2.5.
- Rotación: −180° a 180°.
- Desplazamiento: −900 a 900 mm en los sliders; el arrastre puede llegar más lejos.

---

## 9. Vistas ligadas y vistas separadas

### 9.1 Qué significa “ligadas”

Con **Vistas ligadas** activas (por defecto), al mover una pieza en una vista, las otras dos aplican el **mismo desplazamiento físico proyectado**.

Ejemplo con el tanque parado:

- Mueves una pieza **436.8 mm a la derecha** y **262.1 mm hacia arriba** en frontal.
- En lateral se mueve **−436.8 mm** a la derecha y **262.1 mm** arriba.
- En superior se mueve **436.8 mm** a la derecha y **0 mm** en vertical.

El signo opuesto en lateral no es un error: esa vista dibuja `−x`. Es la misma posición vista desde el otro lado.

### 9.2 Qué se sincroniza y qué no

| Propiedad | ¿Se sincroniza? |
|---|---|
| Desplazamiento (`dx`, `dy`) | **Sí.** |
| Rotación | No; es por vista. |
| Escala | No; es por vista. |
| Visibilidad | No; es global por pieza. |
| Grupos | La traslación del grupo se proyecta si el vínculo está activo. |

### 9.3 Cómo activar o desactivar

**Dónde:** barra flotante → icono de **cadena**.  
**Cómo saber el estado:** el botón se resalta cuando está activo y muestra `Link2`; cuando está separado, muestra `Unlink2`.

- **Ligadas:** mueves una pieza y las tres vistas se mantienen coherentes.
- **Separadas:** cada vista conserva su propia posición. Útil para ajustar una vista que se superpone o para hacer un despiece.

### 9.4 Reset con vistas ligadas

Con el vínculo activo, **Anclaje / ↺** borra la posición, el giro y la escala de la pieza en **las tres vistas**.  
Con las vistas separadas, sólo resetea la vista activa.

### 9.5 Copias y soltados

Duplicar o soltar una pieza desde la paleta también respeta el vínculo:

- La copia nace en la vista donde la sueltas (o en la vista activa si usas **Duplicar** o el **+** de la paleta).
- Su desplazamiento se proyecta a las otras dos.
- Si las vistas están separadas, cada una recibe su propia separación para que la copia no se superponga.

---

## 10. Copias y parámetros propios

### 10.1 Crear copias

| Método | Cómo |
|---|---|
| Paleta **+** | Añade una copia en la vista activa. |
| Arrastrar de la paleta | Crea una copia si la base ya está visible; si estaba oculta, la recupera. |
| Inspector → **Duplicar** | Copia la pieza seleccionada. |
| `Ctrl/Cmd + D` | Igual que Duplicar. |
| Barra flotante → **Duplicar** | Igual, sin abrir el inspector. |

### 10.2 Nombres

- Base: `Boquilla superior`.
- Copias: `Boquilla superior #2`, `#3`, etc.
- En el árbol, la copia aparece debajo de su base.

### 10.3 Parámetros propios

Al seleccionar una copia, el inspector edita sus valores efectivos.

- Si cambias un campo, aparece la insignia **Propio ↺** junto al campo.
- El árbol marca la copia con **P**.
- **Propio ↺** devuelve ese campo al valor heredado.
- La flecha circular del encabezado (**Restablecer copia**) devuelve **todos** los valores heredados.
- Duplicar una copia clona sus cambios; borrarla los elimina.

### 10.4 Qué es global y qué es por copia

| Dato | Alcance |
|---|---|
| Orientación del tanque | Global; en copias aparece deshabilitada. |
| Datos de la hoja | Global. |
| Cotas | Globales. |
| Geometría del tanque | Por pieza: la base y cada copia pueden tener diámetro, altura o tapas distintas. |
| Accesorios | Por pieza. |
| Transformación | Por vista y por pieza. |
| Visibilidad | Por pieza, en las tres vistas. |
| Etiqueta del globo | Por pieza. |

### 10.5 Eliminar

- **Pieza base:** se oculta y se limpian sus transforms. Se recupera con **Undo** o volviendo a soltarla desde la paleta.
- **Copia:** se elimina de verdad; se recupera con **Undo**.
- Si la pieza estaba en un grupo, se retira del grupo; si el grupo queda con menos de dos piezas, se disuelve.

---

## 11. Grupos de piezas

**Dónde:** barra superior → **Modo grupo** (o `Shift + G`).  
**Con qué:** ratón para seleccionar; inspector → **Grupos**.

### 11.1 Crear un grupo

1. Activa **Modo grupo**.
2. Haz clic en dos o más piezas visibles. Cada clic suma o quita.
3. En el inspector, pulsa **Agrupar**.
4. El grupo aparece como `Grupo 1`, `Grupo 2`, etc.

### 11.2 Mover un grupo

- Al arrastrar uno de sus miembros, todos los miembros visibles se desplazan con el mismo delta **en esa vista**.
- Con **Vistas ligadas**, la traslación también se proyecta a las otras vistas.
- `Alt` + arrastre mueve sólo la pieza activa.
- En modo grupo, las flechas también mueven el conjunto; `Alt` + flechas mueven una sola.

### 11.3 Disolver y recuperar

- **Disolver** elimina la membresía, no las piezas.
- Los grupos guardados aparecen como botones en el inspector; al pulsarlos se seleccionan todos sus miembros y se activa el modo grupo.
- Escala y rotación siguen siendo individuales por pieza.

---

## 12. Identificación y globos

**Dónde:** inspector → **Identificación**.  
**Con qué:** campo de texto, casilla, sliders y arrastre del globo en el plano.

### 12.1 Etiqueta

- Campo **Etiqueta del globo**, hasta 12 caracteres.
- Si está vacío, se usa el **número de orden** entre las piezas visibles.
- Puedes escribir `1`, `2`, `T-01`, `A`, etc.
- El número automático cambia si ocultas o eliminas piezas; la etiqueta escrita se conserva.

### 12.2 Mostrar u ocultar

- **Por pieza:** casilla **Mostrar globo en el plano**.
- **Global:** **Datos de la hoja** → **Mostrar globos de identificación**.

### 12.3 Posición y tamaño

- **Arrastra el globo** en el plano para colocarlo donde quieras.
- **Posición X / Y:** milímetros respecto del anclaje de la pieza.
- **Tamaño del número:** de 0.5× a 2.5×.
- **Auto:** devuelve el globo a la colocación automática de esa vista.
- La posición y el tamaño son **por vista**; puedes ajustar el globo de cada proyección por separado.

> El globo se dibuja con su línea de referencia y se exporta a SVG y DXF. No se puede arrastrar si la pieza está oculta.

---

## 13. Foto o boceto de referencia

**Dónde:** esquina superior derecha del lienzo → **Foto / boceto**, o arrastra una imagen hasta ese botón/panel.  
**Con qué:** archivo de imagen (`PNG`, `JPG`, etc.) y los controles del panel.

### 13.1 Cargar

1. Pulsa **Foto / boceto**.
2. Elige una imagen.
3. La foto se coloca en la **vista activa** con opacidad 0.45.

También puedes arrastrar y soltar un archivo de imagen sobre el botón.

### 13.2 Ajustar

| Control | Qué hace |
|---|---|
| **Vista de referencia** | Elige en qué vista se muestra. |
| **Voltear X / Voltear Y** | Espeja la imagen. |
| **Rotación** | Gira la foto para enderezarla. |
| **Escala** | Acerca o aleja la foto. |
| **Opacidad** | La hace más o menos visible. |
| **X / Y** | La desplaza. |
| **Ajustar a vista activa** | Reinicia rotación, escala, posición y espejos. |
| **Ojo / ojo tachado** | Muestra u oculta la referencia. |
| **Papelera** | Quita la referencia. |

La zona disponible se muestra en milímetros y corresponde al área de la vista seleccionada.

> **Importante:** la foto es una guía temporal. **No se guarda en el JSON, no entra en Undo, no se recupera con el autoguardado y no se exporta** a SVG, PNG o DXF.

---

## 14. Modo cilindro paramétrico

**Dónde:** barra superior → **Cilindro** (icono de cilindro).  
**Con qué:** panel derecho **Cilindro · Modo paramétrico**.  
**Para volver:** botón **Libre** del panel o el botón **Modo libre** de la barra.

Este modo no es un motor aparte: escribe sobre la misma configuración y el mismo `buildScene()` que el modo libre.

### 14.1 Cuerpo del cilindro

| Campo | Unidad | Qué hace |
|---|---|---|
| **Posición del tanque** | — | Parado o acostado. |
| **Diámetro exterior** | mm | Diámetro del cuerpo. |
| **Altura del cilindro** | mm | Altura del tramo cilíndrico. |
| **Espesor de pared** | mm | Espesor del casco. |
| **Sección del cuerpo** | — | Cilíndrico, prismático, elíptico, cónico o poligonal. |

### 14.2 Tapa

| Campo | Cuándo aparece | Qué hace |
|---|---|---|
| **Tapa superior / inferior** | Siempre | Elige la forma de cada tapa. |
| **Ángulo de tapa cónica (incl. radio)** | Si la tapa es cónica | Ajusta el ángulo de la tapa. |
| **Relación de abombado (tapa)** | Si la tapa no es cónica | Ajusta el abombado. Las tapas superior e inferior comparten este parámetro. |
| **Espesor de tapa plana** | Siempre | Espesor de la placa cuando la tapa es plana. |
| **Ángulo de conicidad (cuerpo, incl. radio)** | Si el cuerpo es cónico | Ajusta la conicidad del cuerpo. |

### 14.3 Boquilla y bajada

| Campo | Unidad |
|---|---|
| **Elevación desde piso** | mm |
| **Ángulo de brida** | ° |
| **Longitud de cuello** | mm |
| **Diámetro de brida** | mm |
| **Conexión inferior (bajada)** | mm |
| **Diámetro de tubería** | mm |
| **Separación lateral** | mm |
| **Separación de rieles** | mm |

### 14.4 Plantilla profesional y derivados

- **Hoja ISO:** ISO, Simple o Técnica.
- **Plantilla de hoja:** vertical o apaisada.
- **Sector de desarrollo (º):** de 0 a 360. Afecta a los valores derivados, no a la geometría del plano.
- **Derivados de plantilla:**
  - Ø exterior.
  - Ø interior (neutro).
  - Desarrollo del sector.
  - Desarrollo de la línea neutra.
  - Altura total.
  - Ángulo de tapa / cuerpo.

### 14.5 Componentes agregados

El formulario **Agregar componente** captura un tipo, una etiqueta, un ángulo y una distancia.

| Tipo | Efecto en el plano |
|---|---|
| **Boquilla** | Ajusta el ángulo de brida y la elevación de la boquilla. |
| **Tapa superior** | Si el ángulo es mayor que 0, pone la tapa cónica y ajusta su ángulo. |
| **Tapa inferior** | Igual que la superior, pero en la tapa inferior. |
| **Baja** | Ajusta la conexión inferior de la tubería. |
| **Rieles** | Ajusta la separación de rieles. |
| **Oreja de izaje** | Crea una oreja con ángulo, elevación y etiqueta. |
| **Tapón de drenaje** | Crea un tapón con rosca, ángulo, elevación y etiqueta. |
| **Cuerpo / Actuador** | Quedan registrados en la lista; no cambian el modelo desde este formulario. |

> **Ojo:** la lista **Componentes agregados** es un registro de la sesión. Quitar una fila con la papelera **no borra** la pieza del plano; para eso usa **Deshacer** o la papelera del árbol.

### 14.6 Orejas de izaje en modo Cilindro

- **Tamaño exterior**, **diámetro del ojo**, **espesor de placa** y **forma exterior**.
- **Orejas equidistantes:**
  - **Cantidad:** 1 a 8.
  - **Ángulo inicial:** punto de partida.
  - **Elevación de las copias:** altura común.
  - **Agregar N orejas:** crea todas en una sola entrada de Undo.

### 14.7 Tapón de drenaje en modo Cilindro

- **Medida de rosca**, **norma**, **ángulo alrededor**, **elevación de la base** y **longitud roscada**.
- **Agregar otro tapón:** crea una copia con los valores actuales.

### 14.8 Accesorios a incluir

Casillas para mostrar u ocultar:

- Boquilla superior.
- Actuador neumático.
- Tubo horizontal alto.
- Bajada vertical.
- Tubo horizontal bajo.
- Rieles Unistrut.
- Oreja de izaje.
- Tapón de drenaje.

Son las mismas casillas que **◉/○** del árbol; no hay una segunda visibilidad.

---

## 15. Autoguardado y recuperación

### 15.1 Cómo funciona

- El borrador se guarda en el **almacenamiento local del navegador**.
- Se guarda con un pequeño retraso (unos 700 ms) después del último cambio.
- El indicador de la barra muestra el estado:
  - `Guardando…`
  - `Guardado local`
  - `Sin guardar` (error de almacenamiento)
  - `Sin cambios`

### 15.2 Qué se guarda

Sí:

- Tanque, boquilla, tubería, estructura, orejas y tapón.
- Metadatos de la hoja.
- Visibilidad, variantes, placements, grupos y copias.
- Overrides, etiquetas y globos.

No:

- La foto o boceto de referencia.
- La selección, el hover, el zoom o el estado del vínculo entre vistas.
- El historial de Undo.

### 15.3 Recuperar una sesión

Al recargar:

1. Si hay borrador, aparece **Sesión anterior encontrada**.
2. **Recuperar** aplica el borrador.
3. **Descartar** lo borra y abre la pantalla de inicio.

El borrador se valida con el mismo criterio que un JSON importado: si está corrupto, se descarta para no bloquear el arranque.

### 15.4 Si el navegador no guarda

Puede pasar en modo incógnito, con almacenamiento bloqueado o si se superó la cuota. El indicador muestra **Sin guardar**. En ese caso:

- Exporta un **JSON** como respaldo.
- No cierres la pestaña sin exportar.
- Revisa la configuración de almacenamiento del navegador.

> El autoguardado es local a ese navegador y ese equipo. No es una nube ni un historial de versiones.

---

## 16. Exportar e importar

### 16.1 Formatos de salida

| Botón | Archivo | Para qué sirve |
|---|---|---|
| **Exportar SVG** | `plano-tanque.svg` | Vector editable, ideal para imprimir o abrir en Illustrator/Inkscape. |
| **Exportar PNG 300 DPI** | `plano-tanque.png` | Imagen de alta resolución: 3000 × 4242 en vertical o 4242 × 3000 en apaisada. |
| **Exportar DXF** | `plano-tanque.dxf` | Intercambio CAD 2D en milímetros, formato R12. |
| **Guardar JSON** | `configuracion-tanque.json` | Copia de seguridad editable de toda la configuración. |

### 16.2 Qué se exporta y qué no

**Se exporta:**

- La hoja, el marco y el cajetín.
- Las tres vistas y las piezas visibles.
- Cotas, rótulos y globos.
- Los parámetros propios de las copias.

**No se exporta:**

- Tiradores, rectángulo de selección, HUD o barra flotante.
- La foto o boceto de referencia.
- El estado de selección, hover o zoom.
- El estado del vínculo entre vistas.

La exportación limpia esos elementos automáticamente, sin pedirte que los ocultes.

### 16.3 Importar JSON

1. Pulsa **Cargar JSON**.
2. Elige un archivo `.json`.
3. Si hay campos reparables, la aplicación los corrige y muestra un aviso con las advertencias.
4. Si el archivo no es válido, muestra un error y no rompe el plano actual.

La importación es tolerante con JSON antiguos: los campos retirados se ignoran y los datos compatibles se migran. La foto de referencia nunca viene en el JSON.

### 16.4 Flujo recomendado de entrega

1. Revisa título, número, escala, revisión y material.
2. Comprueba que no haya piezas fuera de la hoja.
3. Exporta **SVG** para impresión/edición y **DXF** para CAD.
4. Exporta **PNG** si necesitas una imagen rápida.
5. Guarda el **JSON** como respaldo del plano.
6. Si vas a retomar después, confirma que el indicador diga **Guardado local**.

---

## 17. Deshacer, lienzo nuevo y restablecer

### 17.1 Deshacer y rehacer

- **Deshacer:** `Ctrl/Cmd + Z` o botón de la barra.
- **Rehacer:** `Ctrl/Cmd + Shift + Z`, `Ctrl/Cmd + Y` o botón de la barra.
- Un arrastre completo cuenta como **un solo** paso de Undo.
- Cambiar un slider también agrupa el gesto.
- No entran en Undo: selección, hover, zoom, foto de referencia ni el vínculo entre vistas.

### 17.2 Nuevo lienzo en blanco

**Dónde:** barra superior → **Nuevo lienzo en blanco**, o tecla `N`.  
**Resultado:** hoja simple, sin cuadrícula, sin cotas y sin piezas visibles.  
**Diferencia con Restablecer:** el lienzo nuevo deja todo vacío; **Restablecer valores** vuelve al tanque estándar de fábrica.

### 17.3 Restablecer valores

**Dónde:** barra superior → **Restablecer valores**.  
**Resultado:** vuelve a la configuración estándar y elimina la referencia cargada. También se puede deshacer.

---

## 18. Atajos de teclado

| Atajo | Acción |
|---|---|
| `Ctrl/Cmd + Z` | Deshacer. |
| `Ctrl/Cmd + Shift + Z` | Rehacer. |
| `Ctrl/Cmd + Y` | Rehacer. |
| `Ctrl/Cmd + D` | Duplicar la pieza seleccionada. |
| `Ctrl/Cmd + G` | Agrupar la selección. |
| `Ctrl/Cmd + Shift + G` | Disolver el grupo activo. |
| `1` / `2` / `3` | Vista frontal / lateral / superior. |
| `G` | Mostrar u ocultar la cuadrícula. |
| `Shift + G` | Activar o desactivar el modo grupo. |
| `D` | Mostrar u ocultar las cotas. |
| `H` | Mostrar u ocultar los paneles laterales. |
| `N` | Nuevo lienzo en blanco. |
| `Supr` / `Backspace` | Eliminar la pieza seleccionada. |
| `Esc` | Limpiar la selección; si la pantalla de inicio está abierta, cerrarla. |
| Flechas | Mover 5 mm. |
| `Shift` + flechas | Mover 20 mm. |
| `Alt` + flechas | Mover sólo la pieza activa dentro de un grupo. |
| `Shift` + arrastrar | Girar la pieza. |
| `Alt` durante el giro | Ajustar a pasos de 15°. |
| Rueda del ratón | Zoom. |
| Arrastrar el fondo | Desplazar el lienzo. |

> Los atajos globales se pausan mientras la pantalla de inicio está abierta, para no modificar el lienzo por accidente.

---

## 19. Recetas prácticas

### 19.1 Empezar desde cero

1. **Plantillas** → **Lienzo en blanco**.
2. Arrastra **Cuerpo del tanque** al lienzo o usa su **+**.
3. Ajusta diámetro, altura, tapas y base en el inspector.
4. Añade boquilla, tubería y estructura desde la paleta.
5. Añade orejas y tapón si el equipo los lleva.
6. Ajusta los datos de la hoja.
7. Exporta.

### 19.2 Colocar cuatro orejas equidistantes

1. Ve a **Cilindro**.
2. En **Orejas equidistantes**, pon cantidad `4`, ángulo inicial `45` y la elevación del ojo.
3. Pulsa **Agregar 4 orejas**.
4. Vuelve a **Libre** si quieres moverlas o cambiar su forma una por una.

### 19.3 Copiar una boquilla con brida distinta

1. Selecciona **Boquilla superior**.
2. Pulsa **Duplicar**.
3. Selecciona la copia `#2`.
4. Cambia **Diámetro de brida**; aparecerá **Propio ↺**.
5. Mueve la copia a su posición.
6. Si quieres volver al valor de la base, pulsa **Propio ↺**.

### 19.4 Convertir el tanque en horizontal

1. Barra superior → **Tanque acostado**, o inspector del tanque → **Posición del tanque**.
2. Revisa que la hoja esté apaisada.
3. Ajusta las posiciones de boquilla, tubería y soportes.
4. Comprueba las tres vistas y las cotas.

La geometría en milímetros no cambia; cambia la proyección. Los placements por vista se conservan, así que conviene revisarlos.

### 19.5 Calcar una foto

1. Elige la vista activa.
2. **Foto / boceto** → carga la imagen.
3. Baja la **opacidad** para ver el dibujo debajo.
4. Ajusta **rotación**, **escala**, **X/Y** y espejos.
5. Coloca las piezas siguiendo la foto.
6. Cuando termines, oculta o elimina la referencia. No se exportará.

### 19.6 Preparar una hoja técnica

1. Elige **TÉCNICA** o la plantilla **Plantilla nueva**.
2. Selecciona **Datos de la hoja** y completa título, número, escala, revisión, empresa y material.
3. Activa o desactiva cuadrícula, cotas y globos según el destino.
4. Revisa que las vistas no invadan el cajetín.
5. Exporta **SVG** y **DXF**.

### 19.7 Mover un conjunto como si fuera un skid

1. Activa **Modo grupo**.
2. Selecciona el tanque, la tubería y los soportes.
3. **Agrupar**.
4. Arrastra uno de los miembros: el conjunto se mueve.
5. Usa `Alt` si necesitas mover sólo una pieza.
6. Con **Vistas ligadas**, el movimiento se mantiene coherente en las tres vistas.

---

## 20. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| No aparece una pieza | Está oculta (`○`), se eliminó la copia o la vista no es la correcta. | Actívala con `◉`; recupera la base soltándola desde la paleta; revisa la vista. |
| No puedo arrastrar una pieza | El puntero está sobre el fondo, la pieza está oculta o el gesto empezó fuera de ella. | Empieza el arrastre sobre el cuerpo de la pieza; si está en el árbol, selecciónala primero. |
| Se mueve en las tres vistas y no quiero | **Vistas ligadas** está activo. | Pulsa el icono de cadena de la barra flotante para separarlas. |
| No se mueve en las otras vistas | **Vistas ligadas** está desactivado o el eje no es visible en esa vista. | Activa la cadena; recuerda que sólo se sincroniza la traslación. |
| El giro no se sincroniza | Es intencional: rotación y escala son por vista. | Ajusta cada vista o usa la barra flotante. |
| Cambié una medida y cambió todo | Editaste una pieza base; sus campos son globales para ese tipo. | Crea una copia y edita la copia para tener **Propio**. |
| La copia cambió la pieza base | Revisa que estés editando la copia (`#2`) y no la base. | Selecciona la copia en el árbol; el inspector debe mostrar `#2`. |
| El globo no aparece | La pieza tiene el globo oculto o el interruptor global está apagado. | Activa **Mostrar globo en el plano** y **Mostrar globos de identificación**. |
| El globo está encima de una cota | La colocación automática no encontró un hueco. | Arrastra el globo o ajusta **Posición X/Y**. |
| La foto desapareció al recargar | Es intencional: la foto no se autoguarda. | Vuelve a cargarla; no forma parte del JSON. |
| La foto no sale en el SVG/PNG/DXF | Es intencional: es una guía de edición. | Exporta sin foto; usa la foto sólo para calcar. |
| El autoguardado dice **Sin guardar** | Almacenamiento bloqueado, modo incógnito o cuota llena. | Exporta un JSON; revisa el almacenamiento del navegador. |
| Al recargar no aparece mi trabajo | No se confirmó la recuperación o el borrador se descartó. | Usa **Recuperar** en el aviso; si ya no está, importa el JSON de respaldo. |
| La importación muestra advertencias | El validador reparó campos fuera de rango o tipos incorrectos. | Revisa la lista; el plano se abre con los valores corregidos. |
| El archivo JSON no se importa | No es un JSON válido o es de una versión futura. | Usa un archivo exportado por esta app; revisa el mensaje de error. |
| Una pieza queda fuera de la hoja | El desplazamiento o la escala la sacaron del área. | Pulsa **Anclaje** o reduce el desplazamiento; revisa la vista. |
| Las vistas se superponen | La hoja es pequeña para el contenido o hay muchas piezas. | Cambia a hoja apaisada, usa **Ocultar paneles** o ajusta la cámara. |
| La barra flotante no aparece | No hay pieza seleccionada o estás en modo Cilindro. | Selecciona una pieza en modo **Libre**. |
| `npm run dev` dice que el puerto está ocupado | Ya hay otro servidor Vite de este proyecto. | Usa el servidor existente o ciérralo antes de volver a iniciar. |

---

## 21. Buenas prácticas y límites

### 21.1 Buenas prácticas

- **Trabaja con una vista activa a la vez.** El inspector y la barra flotante editan esa vista.
- **Deja las vistas ligadas** si quieres una sola posición física; sepáralas sólo para ajustes locales.
- **Usa copias** para variantes; no cambies la base si afecta a todo el plano.
- **Agrupa** los conjuntos que se mueven juntos (tanque + tubería + soportes).
- **Nombra los globos** antes de exportar; el número automático cambia si ocultas piezas.
- **Exporta JSON** antes de cambios grandes. El autoguardado es local, no una nube.
- **Revisa la hoja técnica** al final: título, número, escala, revisión y material.
- **Oculta la foto** antes de evaluar el resultado; no se exporta, pero puede confundir en pantalla.

### 21.2 Límites actuales

- No es un CAD general: no dibuja líneas, arcos o cotas sueltas.
- No hay vínculo automático tanque–accesorios.
- La sincronización entre vistas es sólo de traslación.
- No hay cotas por copia ni por vista.
- Una sola foto de referencia a la vez.
- Un solo plano por sesión; no hay lotes.
- Exportación SVG, PNG, DXF y JSON; no PDF, DWG ni STEP.
- El autoguardado vive en el navegador; no se sincroniza entre equipos.

---

## 22. Glosario

| Término | Significado |
|---|---|
| **Anclaje** | Punto de referencia calculado para cada pieza. El transform se aplica respecto de él. |
| **Placement** | Conjunto de desplazamiento, rotación y escala de una pieza en una vista. |
| **Vista activa** | Vista que se edita con el inspector y la barra flotante. |
| **Vistas ligadas** | Modo que proyecta la traslación de una vista a las otras dos. |
| **Override** | Valor propio de una copia que sustituye al heredado. Se marca con **P** y **Propio**. |
| **Globo** | Círculo con la etiqueta de la pieza y una línea que apunta a su anclaje. |
| **Hoja ISO** | Hoja completa con marco, zonas, cuadrícula y cajetín. |
| **Hoja simple** | Hoja limpia para muestreo o calcado. |
| **Plantilla técnica** | Hoja clara con cajetín horizontal y rótulos de vista. |
| **NPT** | Rosca cónica (National Pipe Thread). |
| **BSPP** | Rosca cilíndrica paralela (British Standard Pipe Parallel). |
| **Línea neutra** | Longitud de desarrollo usada para calcular el material de un cuerpo cilíndrico. |
| **Sector de desarrollo** | Porción del desarrollo circular: 90°, 180°, 360°, etc. |
| **HUD** | Recuadro flotante que muestra el valor en vivo durante un gesto. |
| **Grupo** | Conjunto de piezas que comparten la traslación en una vista. |
| **Copia** | Instancia `#2`, `#3`… de una pieza base, con parámetros potencialmente propios. |

---

## Apéndice A · Ruta rápida de referencia

```text
Empezar          → Plantillas / Lienzo en blanco
Editar medidas   → clic en pieza → Inspector → Geometría / Variante
Mover            → arrastrar la pieza
Girar            → Shift + arrastrar, o barra flotante
Escalar          → esquina del rectángulo de tiradores
Precisión        → flechas (5 mm) / Shift + flechas (20 mm)
Copiar           → Duplicar, Ctrl/Cmd + D o + de la paleta
Agrupar          → Modo grupo → seleccionar → Agrupar
Identificar      → Inspector → Identificación
Foto de apoyo    → Foto / boceto (no se exporta)
Modo medidas     → Cilindro
Guardar          → automático + Guardar JSON
Entregar         → Exportar SVG / PNG / DXF
```

## Apéndice B · Documentos relacionados

- [`README.md`](./README.md): resumen técnico, fases y decisiones de arquitectura.
- [`PLAN_FASE_2_EDITOR_LIBRE.md`](./PLAN_FASE_2_EDITOR_LIBRE.md): antecedentes del editor libre.
- [`Planeacion y estructura/PENDIENTES_Y_PLAN.md`](<./Planeacion y estructura/PENDIENTES_Y_PLAN.md>): pendientes, decisiones y registro de avance.

---

*Fin del manual.*
