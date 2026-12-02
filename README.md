# Generador Web de Planos Técnicos 2D (CAD Paramétrico)

Editor CAD 2D en navegador para planos ortogonales (frontal, lateral y superior) de un tanque industrial con boquilla, tubería conectada, actuador y estructura de soporte.

> **Manual de usuario:** [`MANUAL_DE_USUARIO.md`](./MANUAL_DE_USUARIO.md) explica paso a paso cómo usar la pantalla de inicio, las piezas, los gestos, las vistas ligadas, los grupos, el autoguardado y las exportaciones.

## Arranque

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc -b && vite build
npm run lint
npm run test     # vitest run
```

## Flujo de ejecución por fases

Las fases se ejecutaron en orden, sin dejar dependencias rotas entre ellas:

| Fase | Entregable | Prioridad |
| --- | --- | --- |
| 1 · Cimientos | Tipos estrictos, defaults, presets por diferencias, store Zustand + zundo, hoja ISO A con cuadrícula, marco A-D/1-4 y cajetín dinámico | Alta |
| 2 · Geometría | `geometry.ts` (escala, anclajes, curvas y todos los puntos derivados), `DimensionLine`, `TankVessel` en tres vistas, cotas de altura y diámetro | Alta |
| 3 · Ensamblajes | `FlangedNozzle`, `PipingLoop`, `PneumaticActuator`, `UnistrutAssembly` y el ensamblado común de vistas | Alta |
| 4 · Interactividad | Selección/hover centralizada, árbol de componentes, inspector generado desde esquema, zoom/pan con control de cámara | Media |
| 5 · Salida | SVG, PNG 300 DPI (3000 × 4242 en vertical y 4242 × 3000 en apaisada), DXF R12 en mm, guardado/carga JSON, presets | Media |
| 6 · Modelo | `variants` y `placements` dispersos, acciones de variante/transform/soltado, esquema ampliado | Alta |
| 7 · Forma | Catálogo de 7 tapas y 5 cuerpos sobre una única fábrica de perfiles, anclajes y transform compartidos | Alta |
| 8 · Paleta | Arrastre de componentes desde el panel izquierdo a frontal, lateral o superior | Alta |
| 9 · Inspector | Bloques Geometría, Variante y Transform por vista, con botón "Anclaje" | Media |
| 10 · Persistencia | JSON, DXF y SVG/PNG con variantes y placements por vista | Media |
| 11 · Manejo | Arrastre libre, escala/rotación con tiradores, nudge con flechas, lienzo ampliado | Alta |
| 12 · Perfiles | 7 tapas (plana, toriesférica, semiesférica, elipsoidal, parabólica, cónica, abierta) y 5 cuerpos (cilíndrico, prismático, elíptico, cónico, poligonal) en las tres vistas y el DXF | Alta |
| 13 · Plantilla | Dos hojas ISO A (vertical 1000×1414 y apaisada 1414×1000) con anclajes, zonas de soltado y cajetín derivados de una sola tabla de layout | Alta |
| 14 · Orientación | Un único `tank.orientation` (`upright`/`horizontal`) gira las tres proyecciones, el piso de las patas, los rieles, las cotas y el DXF sin duplicar configuración | Alta |
| 15 · Muestreo rápido | Hoja simple, preset de muestreo, capa de foto/boceto con ajuste por vista, atajos y menos recálculos/renderizados durante el arrastre | Alta |
| 16 · Borrado y lienzo | Eliminar piezas desde árbol, inspector o `Supr`, y empezar con un lienzo en blanco desde botón, preset o `N` | Alta |
| 17 · Tuberías separadas | La tubería inferior pasa de una pieza a tres componentes independientes: tubo horizontal alto, bajada vertical y tubo horizontal bajo | Alta |
| 18 · Base variable | Falda cilíndrica, placas de anclaje, plancha rectangular/cuadrada o patitas; ancho y profundidad derivados en las tres vistas y en el DXF | Alta |
| 19 · Separación acostado | En plantilla apaisada y vertical, las vistas frontal y lateral del tanque acostado se separan para que no se solapen cotas ni accesorios | Alta |
| 20 · Modo grupo | Selección múltiple, grupos persistentes y desplazamiento sincronizado por vista; `Alt` mueve una pieza sola | Alta |
| 21 · Tubos múltiples | Copias independientes de los tramos horizontales, con posición propia en cada vista y exportación en SVG/DXF/JSON | Alta |
| 22 · Instancias de todo | Copias de cualquier pieza (tanque, boquillas, tubería, rieles, cajas…) con posición propia, borrado real de copias, duplicado por `Ctrl/Cmd+D` e importación tolerante | Alta |
| 23 · Cotas coherentes | Las cotas de plantilla salen de `buildTemplateDimensions()`: la línea y el rótulo miden la misma magnitud en vertical y horizontal; `tt` usa nota con líder | Crítica |
| 24 · Importación segura | `validateConfig()` repara tipos, rangos y enums desde el esquema, migra JSON antiguos y devuelve advertencias legibles | Crítica |
| 25 · Autoguardado | Borrador local con debounce, recuperación confirmada y aviso de guardado; la foto de referencia queda fuera | Crítica |
| 26 · Registro de piezas | `partRegistry.ts` centraliza ids, etiquetas, offsets, campos y variantes; SVG y DXF consumen mapas de dibujantes, sin switches dispersos | Alta |
| 27 · Identificación | Cada pieza tiene una etiqueta editable y un globo numerado en las tres vistas; el número automático sigue el orden de las piezas visibles y se puede reescribir | Alta |
| 28 · Piezas de casco | Oreja de izaje instanciable (7 formas, ojo, espesor y copias con ángulo propio o equidistantes) y tapón de drenaje roscado con medida comercial NPT/BSPP; ambos en SVG, DXF y JSON | Alta |
| 29 · Manipulación directa | Tiradores al pasar el mouse, `Shift` + arrastre para girar, HUD con el ángulo y barra flotante de giro rápido (±15°/±90°, reset, duplicar, ocultar) sin abrir el inspector; las exportaciones siguen limpias | Alta |
| 30 · Vistas ligadas | Mover una pieza en una vista proyecta el mismo desplazamiento a las otras dos con el signo correcto; interruptor para separar las vistas y reset conjunto al volver al anclaje | Alta |
| 31 · Inicio con o sin plantilla | Pantalla de arranque para elegir una plantilla lista o un lienzo en blanco, con botón **Plantillas** en la barra para reabrirla | Alta |

## Reglas de arquitectura (anti-redundancia)

1. **Unidad única:** todo el modelo se guarda en milímetros. La conversión a píxeles existe sólo en `SCALE_FACTOR` dentro de `utils/geometry.ts`.
2. **Geometría derivada, nunca duplicada:** altura total, altura de tapa abombada, extremo de la brida, bajada vertical y anclajes se calculan en `buildScene()`. El grosor de una tapa plana sí es un parámetro físico (`flatHeadThickness`), pero su perfil se deriva en `shapes.ts`; no se guarda ninguna altura calculada. Las cotas calculan su texto desde la distancia entre puntos.
3. **Tres vistas, un ensamblado:** `FrontView`, `SideView` y `TopView` son envoltorios delgados de `ViewAssemblage`. La transformación de coordenadas es una sola función (`viewPoint`).
4. **Visibilidad unificada:** los flags `showLiftingLugs`, `hasActuator`, `showUnistrut` y `showSideCabinet` del plan se sustituyen por un único mapa `visibility: Record<PartId, boolean>`. Para activar/desactivar una pieza hay un solo sitio donde hacerlo.
5. **Esquema único para formularios:** `model/paramSchema.ts` define etiquetas, rangos, unidades y a qué sección pertenece cada campo. El inspector y el árbol lo recorren; no hay campos escritos dos veces.
6. **Historial limpio:** `selectedPart` y `hoveredPart` se excluyen de zundo mediante `partialize`. Mover el ratón no crea entradas de Undo.
7. **Estilos dentro del SVG:** las clases del plano viven en un `<style>` interior del propio SVG, de modo que el archivo exportado se ve igual que en pantalla y el PNG no depende de estilos externos.
8. **Salidas desde la misma escena:** el DXF se construye con los puntos de `Scene`, sin un segundo motor geométrico.
9. **Variantes sin números duplicados:** `headHeight()` deriva la altura de cada tapa; el cuerpo prismático reutiliza `prismaticDepthRatio`. Ninguna variante guarda una medida calculable.
10. **Transform relativo y por vista:** `placements[view][part]` guarda sólo `dx/dy/rotation/scale` sobre el anclaje de `Scene`; un único `<g transform>` por pieza. Mover en una vista no afecta a las otras.
11. **Un gesto = un Undo:** `beginGesture()`/`endGesture()` pausan zundo durante el arrastre y registran un único paso al soltar. Las exportaciones eliminan tiradores y resaltado.
12. **Una fábrica de formas:** `utils/shapes.ts` produce las curvas de tapa y los contornos de cuerpo en milímetros. Ni `TankVessel` ni `dxf.ts` dibujan variantes por separado: ambos consumen los perfiles de `Scene`.
13. **Orientación física única:** `tank.orientation` es el sólo interruptor entre tanque parado y acostado. `buildScene()` deriva ejes, piso, extremos de tapa y puntos de boquilla/actuador/tubería; las vistas y el DXF no guardan una segunda copia de esos valores.
14. **Coordenadas projectadas para el transform:** `placements` se aplica después de `projectToView()`, de modo que arrastre, escala y rotación coincidan en SVG y DXF también en el tanque acostado y en la planta.
15. **Geometría separada de interacción:** `buildScene()` sólo recibe geometría y variantes; mover una pieza no recalcula escena. Las vistas están memoizadas y `SidebarInspector` no se suscribe a selección, hover ni fotografía.
16. **Referencia desechable:** la foto/boceto es una capa de edición fuera del JSON, del historial y de los archivos exportados. No compite con los parámetros: sirve para calcar con opacidad, rotación, escala, desplazamiento y espejo, incluso si la foto está torcida.
17. **Presencia única:** no hay un segundo mapa de "eliminados". `visibility` sigue siendo la única fuente de presencia; eliminar una pieza base la oculta y borra sus `placements`; eliminar una copia la retira de `extraParts`. Ambas se recuperan con Undo o volviendo a soltarlas desde la paleta.
18. **Tubería derivada y fragmentada:** `scene.loop` sigue siendo el único origen de puntos; los tres tramos son `PartId` distintos con anclaje y transform propios por vista. El parámetro `lowerLoop` es la sección de configuración, no una pieza dibujada.
19. **Migración tolerante:** un JSON anterior con `visibility.lowerLoop` o `placements[view].lowerLoop` se reparte al importar entre los tres tramos, sin crear una pieza heredada visible.
20. **Manipulación sin inspector:** `MovablePart` es el único punto de gestos del lienzo. El overlay calcula el AABB ya transformado para que los tiradores no giren con la pieza; `placementRotation.ts` normaliza el ángulo a (−180, 180] y desenvuelve el delta para que el giro cruce el límite sin saltos. `TransformQuickBar` y los sliders del inspector escriben el mismo `placement`; no hay un segundo estado de transformación. El HUD y los tiradores llevan clases propias y se eliminan al exportar.
21. **Vistas ligadas por proyección:** `viewSync.ts` invierte `projectToView()` para convertir el desplazamiento de la vista activa en un movimiento canónico (x radial, y axial, z profundidad) y lo reproyecta a las otras dos. El eje que la vista de origen no puede ver se deja intacto. El vínculo sólo afecta al desplazamiento; rotación y escala siguen siendo por vista. `linkViews` es un estado de UI fuera del historial y del JSON.
20. **Apoyo derivado:** el estilo de base es una variante; `buildScene()` genera líneas, placas y patitas en milímetros para frontal, lateral y planta. Ni el SVG ni el DXF deciden la forma del apoyo.
21. **Layout por orientación física:** `sheetLayout(hoja, orientaciónDelTanque)` ajusta anclajes, zonas y rótulos sin crear otra plantilla. Al acostar el tanque, frontal y lateral se abren para no pisarse; la geometría en mm no cambia.
22. **Grupos sin transform paralelo:** `config.groups` guarda sólo membresías. El desplazamiento de un miembro aplica el mismo delta a los demás en esa vista; escala y rotación siguen siendo individuales y `Alt` permite excepciones.
23. **Copias sin nueva geometría:** `tank#2`, `upperPipe#3`, `lowerPipe#2`, etc. son `PartId` derivados de su tipo base. `config.extraParts` sólo registra qué copias existen; su forma sale de `scene` y su posición de `placements[view][id]`, con un desfase inicial propio de cada tipo en las tres vistas.
24. **Cotas de una sola fuente:** `buildTemplateDimensions()` devuelve extremos en mm y rótulo juntos. `DimensionLine` mide la distancia y escribe ese mismo valor; ninguna cota de plantilla se escribe a mano en la vista. Las magnitudes menores a 2 px usan `LeaderNote`.
25. **Importación validada:** `validateConfig()` deriva tipos y rangos de `PARAM_GROUPS`/`VARIANT_FIELDS`, repara lo recuperable con advertencia y rechaza versiones futuras. La importación y el autoguardado usan el mismo validador.
26. **Borrador local explícito:** el autoguardado sólo persiste `BlueprintConfig`; nunca la foto de referencia, la selección ni el zoom. Al arrancar no se aplica solo: se pide confirmación.
27. **Registro de piezas:** `model/partRegistry.ts` es la fuente de `ALL_PART_IDS`, etiquetas, offsets, campos y variantes. `PART_RENDERERS` y `DXF_DRAWERS` son los únicos mapas de dibujo; agregar una pieza no obliga a editar switches.
28. **Identificación sin duplicar datos:** `config.labels` guarda sólo las etiquetas escritas por el usuario. `effectiveLabels()` completa las faltantes con el número de orden de las piezas visibles; SVG y DXF usan la misma función y el mismo `layoutBalloons()` para no divergir.
29. **Piezas de casco derivadas:** `utils/liftingLug.ts` y `utils/drainPlug.ts` construyen sus puntos en coordenadas canónicas una sola vez y los publican en `scene.lug`/`scene.drainPlug`. Las vistas, las copias, los globos, el DXF y las exportaciones consumen esa escena; ni el SVG ni el DXF recalculan roscas, ojos o espesores.

## Estructura

```text
src/
├── types/blueprint.types.ts       Contratos del modelo (mm)
├── model/
│   ├── defaults.ts                Valores base y clonación profunda
│   ├── presets.ts                 Presets como diferencias sobre el default
│   ├── overrides.ts               Deltas por copia: fusión, saneado y reset
│   ├── partRegistry.ts            Registro único de piezas y campos
│   ├── fieldTypes.ts              Tipos de campo compartidos
│   ├── configValidation.ts        Validación y migración de JSON
│   ├── paramSchema.ts             Fachada de esquema y transforms
│   └── partIcons.ts               Único mapa de iconos (paleta + árbol)
├── store/useBlueprintStore.ts     Estado + Undo/Redo (zundo)
├── utils/
│   ├── geometry.ts                Escala, anclajes, Scene y transformaciones
│   ├── placementRotation.ts       Normalización y giro continuo del ángulo por vista
│   ├── viewSync.ts                Proyección del desplazamiento entre las tres vistas
│   ├── liftingLug.ts              Geometría de la oreja de izaje y sus 7 formas
│   ├── drainPlug.ts               Geometría del tapón roscado y tabla de medidas
│   ├── partScene.ts               Escena efectiva de cada copia (cacheada)
│   ├── shapes.ts                  Única fábrica de tapas y secciones de cuerpo
│   ├── dimensions.ts              Cotas de plantilla en mm canónicos
│   ├── partLabels.ts              Etiquetas efectivas y colocación de globos
│   ├── referenceImage.ts          Carga y ajuste inicial de foto/boceto
│   ├── autosave.ts                Borrador local validado
│   ├── exportBlueprint.ts         SVG / PNG / JSON
│   ├── dxf.ts                     DXF R12 en milímetros
│   └── dxfPartDrawers.ts          Dibujantes DXF por pieza
├── components/
│   ├── canvas/                    Hoja, viewport, cotas, globos y notas con líder
│   ├── parts/                     Piezas, mapas de render y SelectableGroup
│   ├── views/                     Tres proyecciones sobre un ensamblado común
│   └── ui/                        Barra, árbol, inspector, inicio, recuperación y referencia
└── App.tsx
```

## Controles

- **Pantalla de inicio:** al abrir la app sin una sesión guardada se elige entre una **plantilla** (estándar, compacta, alta, acostada, muestreo, plantilla nueva o poligonal) y el **lienzo en blanco**. Si hay un borrador anterior, primero se ofrece recuperarlo; al descartarlo se muestra esta elección. El botón **Plantillas** de la barra superior la reabre en cualquier momento, y la elección se puede deshacer.
- Clic en una pieza del plano o en el árbol → la selecciona; el inspector muestra sus parámetros.
- `◉ / ○` en el árbol → muestra u oculta la pieza en las tres vistas.
- Icono de papelera en el árbol o botón **Eliminar** del inspector → quita la pieza del plano y limpia su transform; se recupera con Undo o volviéndola a soltar desde la paleta.
- Barra superior → Undo/Redo, restablecer, presets y exportaciones. Los toggles **ISO/SIMPLE/TÉCNICA**, **Plantilla vertical/apaisada** y **Tanque parado/acostado** recalculan hoja, proyecciones, cotas y cajetín sin borrar los `placements` por vista. El preset **Muestreo rápido** deja una hoja simple, sin cuadrícula ni estructura, para dibujar o fotografiar; **Plantilla nueva** reproduce la hoja clara de ejemplo con Ø interior/exterior y espesor propios.
- Esquina inferior derecha del visor → acercar, alejar, ajustar y restablecer cámara.
- Arrastrar una pieza de la **Paleta** y soltarla sobre una vista → si la pieza base está visible crea una copia en el punto soltado; si estaba oculta, la recupera.
- **Arrastrar una pieza ya colocada** dentro del plano → la mueve libremente en esa vista (el fondo sigue desplazando el lienzo). **`Shift` + arrastrar** sobre la pieza → la gira alrededor de su anclaje, con el ángulo a la vista; durante el giro, `Alt` ajusta a pasos de 15°.
- **Tiradores sin seleccionar:** al pasar el mouse sobre una pieza aparecen el rectángulo y los tiradores. Esquinas = escalar, círculo superior = rotar; el HUD muestra rotación, escala o desplazamiento mientras dura el gesto. Con la pieza seleccionada: flechas = 5 mm, `Shift` + flechas = 20 mm, `Alt` = mover sólo esa pieza dentro de un grupo.
- **Barra flotante de transformación** (abajo al centro del visor) → ±15°/±90°, rotación a 0°, volver al anclaje, duplicar y ocultar sin abrir el inspector. El inspector conserva los sliders como alternativa precisa.
- **Vistas ligadas** (icono de cadena en la barra flotante, activo por defecto) → al mover una pieza, las otras dos vistas aplican el mismo desplazamiento proyectado: si la mueves a la derecha en frontal, en lateral se mueve a la izquierda porque esa vista dibuja `-x`. El botón de cadena lo desactiva para ajustar una vista por separado; con las vistas ligadas, **Anclaje/↺** devuelve la pieza en las tres vistas.
- Inspector → pestañas Frontal/Lateral/Superior, bloques **Variante** y **Transform**; "Anclaje" devuelve la pieza a su posición calculada.
- Inspector del **Cuerpo del tanque** → **Tipo de base**: cilíndrica/falda, placas de anclaje, plancha rectangular/cuadrada o con patitas. `Ancho de placa base` y `Profundidad de la base / ancho` ajustan su tamaño; `1` produce una base cuadrada.
- La tubería inferior son tres piezas: **Tubo horizontal alto**, **Bajada vertical** y **Tubo horizontal bajo**. Cada una se selecciona, mueve, escala, rota y elimina por separado. En planta se representan como dos tramos y un círculo de bajada; el tramo vertical une directamente el codo superior con la conexión inferior del tanque.
- **Identificación de piezas:** el inspector tiene el bloque **Identificación** con una etiqueta de hasta 12 caracteres. El globo se dibuja junto a la pieza en las tres vistas y en el DXF; si dejas la etiqueta vacía se usa el número de orden entre las piezas visibles. Puedes escribir `1`, `2`, `T-01` o el orden que quieras. El interruptor **Mostrar globos de identificación** está en los datos de la hoja.
- **Varias piezas iguales:** cualquier pieza de la paleta muestra un **+** y el inspector un botón **Duplicar**. Cada copia (`#2`, `#3`…) nace desplazada en frontal, lateral y planta con una separación propia de su tipo (el tanque necesita más aire que un tubo); después se mueve, escala, rota u oculta como cualquier otra. `Ctrl/Cmd+D` duplica la pieza seleccionada. Las copias se borran de verdad (no sólo se ocultan) y se recuperan con Undo.
- **Parámetros propios por copia:** al seleccionar una copia, el inspector edita sus valores efectivos. Si cambias un campo, aparece la insignia **Propio** y el botón **↺** para heredar de nuevo; la flecha del encabezado restablece toda la copia. El árbol marca con **P** las copias editadas. Dos tanques pueden tener distinto diámetro, altura o forma sin afectar al original. Duplicar una copia clona sus cambios; borrarla los elimina. La orientación del tanque, los datos de la hoja y las cotas siguen siendo globales.
- **Modo libre vs. modo cilindro paramétrico:** la barra tiene dos modos. **Libre** (valor por defecto) = arrastrar, soltar, escalar y rotar piezas. **Cilindro** = panel con medidas y ángulos en grados (Ø exterior, espesor, altura, ángulos de tapa cónica, conicidad del cuerpo, ángulo de brida, sector de desarrollo). Escribe sobre la misma configuración del motor y muestra los derivados profesionales (`Bint`, `Dext`, `tt`, `h`, desarrollo π·Ø, línea neutra, altura total). No es un motor aparte. Incluye el alta de componentes con atributos (número/etiqueta, ángulo en grados, distancia en mm) y derivación de desarrollos por sector (90°, 180°, 360°).
- **Oreja de izaje:** pieza instanciable soldada al casco. En el inspector se editan tamaño exterior, diámetro del ojo, espesor, elevación, ángulo, cara (`radial`/`tangencial`) y forma (triangular, circular, cuadrada, media luna, aro abierto C, elíptica o poligonal). El panel **Cilindro** agrega copias por ángulo y distancia y ofrece **«Agregar N orejas»** equidistantes en una sola entrada de Undo. Se dibuja con ojo y líneas ocultas en las tres vistas y en el DXF.
- **Tapón de drenaje:** pieza instanciable anclada al casco con **medida de rosca** comercial (`1/2"` a `2"`), norma `NPT`/`BSPP`, ángulo alrededor, elevación desde la base y longitud roscada. El cuerpo, la cabeza hexagonal, los trazos de rosca y la línea de centros salen de `scene.drainPlug` y se comparten entre SVG y DXF. En el **alta de componentes** se elige el tipo «Tapón de drenaje» y su rosca junto con número/etiqueta, ángulo y distancia.
- **Plantilla técnica (botón TÉCNICA o preset Plantilla nueva):** hoja blanca con marco y cajetín horizontal abajo a la derecha, inspirada en `imagen-ejemplo/Plantilla-new.png`. La tabla de datos del filtro se retiró: el tanque ya no incluye filtro y los datos viven en **Datos de la hoja**. Las vistas usan el ancho útil sin invadir el cajetín. La tapa superior es plana y su espesor (`flatHeadThickness`, 161.56 mm en el preset) se dibuja como una placa cerrada y rayada; se edita en **Cuerpo del tanque**. Las vistas se rotulan *Vista frontal · corte longitudinal*, *Corte transversal* y *Vista superior · corte transversal*; las cotas usan `Bint`, `Dext`, `tt` y `h` derivados de los parámetros. Centro de trabajo, dirección, fabricante, ubicación, equipo, ingeniero y material se editan en el inspector. Se exporta en SVG/PNG como cualquier otra hoja.
- Botón **Ocultar paneles** (esquina inferior derecha) → lienzo a ancho completo; rueda y `+/-` para acercar.
- Botón **Modo grupo** de la barra (o `Mayús+G`) → cada clic suma o quita piezas de la selección. El inspector permite **Agrupar** (mínimo dos piezas), **Disolver** y recuperar grupos guardados. Al mover un miembro se mueve todo el grupo en esa vista; `Alt` + arrastre/flechas mueve sólo la pieza activa.
- Atajos: `1`/`2`/`3` cambian la vista activa, `G` la cuadrícula, `Mayús+G` el modo grupo, `D` las cotas, `H` los paneles, `Ctrl/Cmd+G` agrupa la selección, `Ctrl/Cmd+Mayús+G` disuelve el grupo activo, `Ctrl/Cmd+D` duplica la pieza seleccionada, `Supr`/`Backspace` elimina la pieza seleccionada, `N` abre un lienzo en blanco, `Ctrl/Cmd+Z` y `Ctrl/Cmd+Shift+Z` undo/redo, `Esc` limpia la selección.
- Botón **Foto / boceto** (esquina superior derecha, o arrastrar una imagen hasta él) → superpone una foto sobre la vista activa. El panel permite elegir vista, rotar, escalar, desplazar, voltear y ajustar opacidad. Es una guía temporal: no se guarda en el JSON ni se exporta.
- **Autoguardado:** la barra muestra `Guardando…` / `Guardado local`. Al recargar, si hay un borrador se ofrece **Recuperar sesión** o **Descartar**; la foto de referencia nunca se recupera. El borrador se valida con el mismo criterio que un JSON importado.
- Inspector del **Cuerpo del tanque** → **Sección del cuerpo** (5 opciones), **Tapa superior** e **Inferior** (7 opciones cada una, independientes) y los parámetros que gobinan cada forma: `domeRatio`, `ellipsoidRatio`, `coneRatio`, `taperRatio`, `cornerRatio` y `polygonSides`. La opción **Abierta** se dibuja con trazo oculto (también en el DXF).
- Cambiar la conexión inferior o la elevación de la boquilla recalcula automáticamente el tramo vertical de tubería.

## Evolución prevista

El planteamiento detallado de las fases 6–24 está en [`PLAN_FASE_2_EDITOR_LIBRE.md`](./PLAN_FASE_2_EDITOR_LIBRE.md). La **fase 23** añade copias con parámetros propios mediante overrides dispersos; la **fase 24** añade la plantilla técnica de hoja clara inspirada en `imagen-ejemplo/Plantilla-new.png`. Quedan como mejoras opcionales: *croquis libre* (entidades propias, no piezas falsas), *modo técnico* que vuelva a acoplar las tres vistas, *cotas por copia* y *vínculos explícitos* entre un tanque y sus accesorios.
