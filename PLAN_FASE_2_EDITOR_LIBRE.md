# Plan de evolución · Editor libre de componentes

> Continuación de `README.md`. Objetivo: que el usuario pueda **soltar componentes desde una paleta** sobre cualquier vista, **elegir su forma** (cuerpo y tapas) y **modificar posición, tamaño y ángulo** sin duplicar parámetros en el modelo.

## Estado: **implementado (fases 6–24)**

Las fases 6 a 24 quedaron ejecutadas y verificadas en navegador. Este documento conserva el planteamiento original, pero el modelo final amplió el catálogo: ya no hay sólo 3 tapas y 2 cuerpos, sino 7 tapas y 5 cuerpos gobernados por `utils/shapes.ts`. El *Modo técnico* (acoplar rígidamente las tres vistas) sigue pendiente; la **plantilla técnica** de la fase 24 ya está disponible como tercer estilo de hoja.

**Mejora posterior de manejo:** `MovablePart.tsx` añade arrastre libre dentro de cada vista, tiradores de escala/rotación, rectángulo de agarre amplio, nudge con flechas y `beginGesture`/`endGesture` para un solo Undo por gesto. El zoom inicial pasó de `0.58` a `1`, el wrapper del visor se fuerza a `100%` y se añadió el botón *Ocultar paneles*.

**Mejora de manipulación directa:** los tiradores aparecen al pasar el mouse (no hace falta seleccionar antes), `Shift` + arrastre sobre la pieza gira alrededor de su anclaje y `Alt` durante el giro ajusta a pasos de 15°. Un HUD junto al tirador muestra rotación, escala o desplazamiento en vivo y `TransformQuickBar` ofrece ±15°/±90°, rotación a 0°, volver al anclaje, duplicar y ocultar sin abrir el inspector. `placementRotation.ts` centraliza la normalización a (−180, 180] y el desenvolvimiento del delta; el overlay se calcula con el AABB transformado para que los tiradores no giren con la pieza. La exportación elimina `.bp-transform-hud` y `.bp-handle-hit` junto con los tiradores existentes.

**Vistas ligadas:** `viewSync.ts` invierte `projectToView()` para que mover una pieza en una vista aplique el mismo desplazamiento canónico a las otras dos, con el signo correcto en cada proyección (por eso frontal y lateral se ven “en espejo”). El eje invisible para la vista de origen se conserva. `linkViews` está activo por defecto y se puede desactivar desde el icono de cadena de `TransformQuickBar`; con el vínculo activo, **Anclaje** devuelve la pieza en las tres vistas. Rotación y escala siguen siendo por vista.

**Mejora posterior de forma:** `shapes.ts` centraliza `headCurve()` (plana, toriesférica, semiesférica, elipsoidal, parabólica, cónica y abierta) y `bodyOutline()` (cilíndrica, prismática, elíptica, cónica y poligonal). `buildScene()` deriva todos los perfiles en milímetros y `TankVessel`/`dxf.ts` sólo los consumen: no existe un segundo dibujo de variantes.

**Mejora posterior de plantilla y orientación:** `SHEET_LAYOUTS` es la única tabla de hojas ISO A (vertical y apaisada). `tank.orientation` (`upright`/`horizontal`) es el único campo físico: `projectToView()` deriva frontal = longitud × diámetro, lateral = sección transversal y superior = longitud × profundidad cuando el tanque está acostado. El piso de las patas, los rieles, las cotas, el cajetín y el DXF se derivan de `Scene`; no hay coordenadas paralelas ni transforms duplicados. Los `placements` se aplican en coordenadas ya proyectadas, así que el SVG y el DXF coinciden en cualquier orientación.

---

## 1. Decisiones confirmadas

| Decisión | Elección | Consecuencia arquitectónica |
| --- | --- | --- |
| Variantes | Cuerpo **y** tapas | El cuerpo tiene `bodyStyle`; cada tapa tiene su propio `headStyle`. |
| Arrastre | Desde una **paleta al plano** | La paleta crea/coloca el componente; no se requiere arrastre libre dentro del SVG en una primera iteración. |
| Sincronía | **Independiente por vista** | Cada vista guarda su propia posición. Se abandona la coherencia ortogonal estricta en favor de libertad de composición. |

> Nota técnica: al ser independiente por vista, el plano pasa a ser un **montaje ilustrativo** y no un dibujo de fabricación acoplado. Se puede ofrecer más adelante un interruptor *"Modo técnico"* que vuelva a enlazar las vistas; no se implementa ahora.

---

## 2. Los tres ejes del componente (sin redundancia)

| Eje | Controla | Ejemplo | Estado |
|---|---|---|---|
| **Variante** | Topología del trazado | 7 tapas × 5 secciones de cuerpo | `variants` (nuevo, disperso) |
| **Dimensiones** | Medidas del parámetro | Ø 650, altura 1450 | `config` actual (intacto) |
| **Transform** | Posición, giro y escala **en esa vista** | +120 mm, 15°, ×1.2 | `placements` (nuevo, disperso) |

**Regla de oro:** ni la variante ni el transform guardan valores que ya se puedan derivar.

- `placements` guarda **desplazamientos respecto al anclaje calculado**, nunca coordenadas absolutas.
- Los mapas son **dispersos**: si una entrada no existe, se usa el anclaje derivado de `Scene`. No se copian ceros para las 9 piezas × 3 vistas.

---

## 3. Modelo propuesto

```ts
type HeadStyle =
  | 'flat' | 'torispherical' | 'semiRound' | 'ellipsoidal'
  | 'parabolic' | 'conical' | 'open';
type BodyStyle = 'cylindrical' | 'prismatic' | 'elliptical' | 'conical' | 'polygonal';

interface ViewPlacement {
  dx?: number;       // mm, desplazamiento horizontal en ESA vista
  dy?: number;       // mm, desplazamiento vertical (o de profundidad en planta)
  rotation?: number; // °, se SUMA al ángulo derivado
  scale?: number;    // 1 = tamaño según parámetros
}

// Disperso: ausencia = anclaje derivado.
type Placements = Partial<Record<ViewKind, Partial<Record<PartId, ViewPlacement>>>>;

interface VariantOptions {
  tank: { body: BodyStyle; topHead: HeadStyle; bottomHead: HeadStyle };
  // El resto se añade igual, sin campos sueltos por pieza.
  upperNozzle: { connection: 'flanged' | 'threaded' };
  filter: { cage: 'solid' | 'perforated' };
  actuator: { drive: 'pneumatic' | 'manual' };
}
type Variants = { [K in PartId]?: Partial<VariantOptions[K]> };
```

### Derivación de la altura de tapa (sin alturas guardadas)

```ts
headHeight(style, halfWidth, params) =
  flat | open        ? 0
  semiRound          ? halfWidth
  ellipsoidal        ? halfWidth * params.ellipsoidRatio
  conical            ? halfWidth * params.coneRatio
  torispherical      ? halfWidth * params.domeRatio
  parabolic          ? halfWidth * params.domeRatio
```

La elevación se calcula con el **semiancho menor** de la sección, para que frontal y lateral compartan ápice aunque la sección sea rectangular, elíptica o poligonal. Para el cuerpo no circular, la profundidad tampoco es un número nuevo: `depth = diameter * prismaticDepthRatio`. La conicidad del cuerpo usa `taperRatio`, el redondeo de esquinas `cornerRatio` y el número de lados `polygonSides`; todos son parámetros de forma, nunca copias de la geometría resultante.

---

## 4. Transform en una sola línea

`geometry.ts` añade:

```ts
partAnchor(part, view, scene): Pt        // punto natural de cada pieza en cada vista
placementTransform(anchor, placement): string | undefined
```

```ts
translate(anchor + offset) rotate(ángulo) scale(escala) translate(-anchor)
```

`ViewAssemblage` envuelve cada pieza en un `<g transform={...}>`. **Los componentes no cambian**: siguen dibujando en coordenadas derivadas. Una sola transformación para todas las piezas y vistas.

---

## 5. Paleta → plano

1. La paleta (panel izquierdo) muestra un *chip* por `PartId` con su icono.
2. `dragstart` guarda el tipo de pieza; el SVG es zona de destino.
3. Al soltar se convierte el punto de pantalla a coordenada de hoja con `getScreenCTM().inverse()`, y de ahí a mm.
4. Se calcula el offset necesario para que el anclaje de la pieza caiga donde se soltó:

```ts
dx = (dropPx.x - anchorPx.x) / SCALE_FACTOR
dy = -(dropPx.y - anchorPx.y) / SCALE_FACTOR   // Y de SVG va hacia abajo
```

5. Se escribe `placements[view][part]` y se marca la pieza visible en esa vista.

**Alcance:** una instancia por tipo (se recoloca la pieza existente). Si más adelante se necesitan dos filtros o dos actuadores, el modelo evoluciona a instancias con `id` único; el tipo `PartRef` ya queda preparado para ese salto.

**Undo/Redo:** una entrada por gesto de soltado. Los cambios del inspector son entradas independientes.

---

## 6. Inspector ampliado

Generado desde `paramSchema.ts`, con tres bloques claramente separados:

- **Geometría** → parámetros actuales (diámetro, alturas, etc.).
- **Variante** → selector de `bodyStyle`, `topHead`, `bottomHead` (y los que se añadan).
- **Transform (vista activa)** → `dx`, `dy`, `rotation`, `scale` + botón *"Volver al anclaje"* que borra la entrada dispersa.

Cada vista tiene su propia pestaña para que quede explícito que la posición no se comparte.

---

## 7. Fases de implementación

| Fase | Entregable | Estado |
| --- | --- | --- |
| **6 · Modelo** | `variants` y `placements` dispersos, acciones `dropPart`, `setPlacement`, `setVariant`, `resetPlacement`, esquema ampliado | ✅ |
| **7 · Forma** | `headHeight()`, `partAnchor()`, `placementTransform()`, `transformPointMm()`; `buildScene` respeta las variantes; vista lateral usa `sideRadius` | ✅ |
| **8 · Paleta** | `ComponentPalette.tsx` con HTML5 DnD, conversión pantalla→hoja→mm y feedback de destino | ✅ |
| **9 · Inspector** | Bloques Geometría, Variante y Transform por vista; reset de anclaje | ✅ |
| **10 · Persistencia** | JSON, DXF y SVG/PNG reflejando variantes y placements por vista | ✅ |
| **11 · Manejo** | Arrastre libre, tiradores de escala/rotación, nudge y un Undo por gesto en `MovablePart.tsx` | ✅ |
| **12 · Perfiles** | 7 tapas y 5 cuerpos en tres vistas y DXF desde una sola fábrica de formas | ✅ |
| **13 · Plantilla** | Hoja vertical/apaisada con anclajes, zonas de soltado y cajetín derivados | ✅ |
| **14 · Orientación** | Tanque parado/acostado con proyecciones, piso, rieles, cotas y DXF derivados de un único campo | ✅ |
| **15 · Muestreo rápido** | Hoja simple + preset, referencia fotográfica por vista, atajos y separación geometría/interacción | ✅ |
| **16 · Borrado y lienzo** | Eliminar piezas desde árbol/inspector/teclado y crear un lienzo en blanco desde botón/preset/teclado | ✅ |
| **17 · Tuberías separadas** | `lowerLoop` se divide en tres `PartId` derivados de `scene.loop`, con anclaje, transform y exportación propios | ✅ |
| **18 · Base variable** | Falda, placas, plancha rectangular/cuadrada y patitas como variante; apoyo derivado para SVG y DXF | ✅ |
| **19 · Separación acostado** | Anclajes y zonas de frontal/lateral se abren cuando el tanque está acostado, en hoja vertical y apaisada | ✅ |
| **20 · Modo grupo** | Selección múltiple, grupos guardados en JSON y desplazamiento sincronizado por vista con excepción `Alt` | ✅ |
| **21 · Tubos múltiples** | Copias de los tramos horizontales con `PartId` derivado, posición propia por vista y exportación en SVG/DXF/JSON | ✅ |
| **22 · Instancias de todo** | Copias de cualquier pieza, desfase inicial por tipo, borrado real, duplicado con `Ctrl/Cmd+D` e importación tolerante | ✅ |
| **23 · Parámetros por instancia** | Overrides dispersos por copia, escena efectiva sólo cuando hay cambios, inspector con valores propios y exportación DXF/JSON | ✅ |

**Verificación realizada:** tapa plana → 1541 mm de altura total (vs. 1632 mm); cuerpo prismático con profundidad ×1.4 → lateral de 227.5 px frente a 162.5 px de la frontal; soltar el filtro en la planta crea `placements.top.filter` y su `<g transform>`; mover `dx` en frontal no altera lateral ni superior; Undo revierte el gesto; JSON exportado contiene `variants` y `placements`; build y lint sin errores.

**Verificación de perfiles:** las 7 tapas y los 5 cuerpos se recorrieron en navegador sin errores de consola. Semi/esférica elevó el bulto frontal de 502 a 560 px; cónica lo dejó en 528 px y abierta en 479 px. Con `taperRatio=0.45` el cuerpo cónico bajó de 536 a 515 px; un cuerpo poligonal de 3 lados mostró un contorno de planta de 83 caracteres de path frente a 454 del circular; prismático con profundidad ×1.4 pasó el bulto lateral de 179 a 244 px. SVG, DXF y JSON exportados conservan la variante elegida y no incluyen tiradores de edición.

**Verificación de flujo completo (6 pruebas):** tres corridas con hoja apaisada y tanque acostado y tres con hoja vertical y tanque parado. Cada una combinó presets, variantes de cuerpo/tapas/boquilla/filtro/actuador, soltado desde la paleta, arrastre y transformación por vista, Undo/Redo y exportación SVG + DXF + JSON + PNG. Los seis terminaron sin errores de consola; los SVG conservan `data-sheet-orientation` y `data-tank-orientation`, los JSON guardan los `placements` de una a tres vistas, y los DXF tienen unidades mm, entidades derivadas de la escena y cierre `EOF`. Las bboxes del tanque acostado quedaron dentro de la hoja apaisada (frontal ≈ 480 × 230, lateral ≈ 274 × 241, superior ≈ 468 × 223 px en el flujo base), mientras que el parado ocupó las tres zonas previstas en la hoja vertical.

**Análisis de proceso (fase 15):** el cuello de botella no era `buildScene()`, sino recalcularlo en cada `pointermove` y redibujar 24 piezas porque `App` reconstruía un `config` nuevo con los placements. `ViewAssemblage` ahora es `memo` y compara sólo el placement de su vista; `SidebarInspector` usa un selector superficial del modelo y no reacciona a hover/selección/foto; los sliders agrupan su barrido en un solo Undo. El preset de muestreo y los atajos eliminan viajes al inspector para las operaciones más frecuentes.

**Verificación de muestreo rápido:** el preset *Muestreo rápido* produce `data-sheet-mode="simple"`, fondo papel `#f7f3ea`, tres zonas de referencia y sin cajetín; `G` activa una cuadrícula clara también en la hoja simple; el SVG exportado conserva el modo simple y no incluye la capa de foto. Se cargó la imagen de ejemplo como referencia, se comprobó su `<image>`, se rotó 35°, se volteó en X y se restauró con *Ajustar a vista*; sin errores de consola. La referencia vive fuera de zundo y del JSON para que el historial y el archivo no crezcan con blobs inútiles.

**Decisión de propiedad de la verdad:** la foto no es una medida. Los parámetros del tanque siguen siendo la única fuente de cotas y el croquis semántico se deja para una fase posterior con entidades propias. La foto sólo se usa como guía visual temporal, con una sola transformación de presentación por vista; no se guarda una calibración paralela que pueda divergir del modelo.

**Verificación de borrado y lienzo (fase 16):** *Nuevo lienzo en blanco* dejó `data-sheet-mode="simple"`, 0 piezas, 0 rótulos de vista y 0 capas de foto, conservando las 3 zonas de soltado. El preset *Lienzo en blanco* y `N` producen el mismo estado. Tras restaurar el estándar había 3 instancias del tanque; `Supr` con el tanque seleccionado las llevó a 0 y `Ctrl+Z` las devolvió a 3. La papelera del árbol eliminó la boquilla (3 → 0) y el botón **Eliminar** del inspector eliminó el filtro (3 → 0), sin errores de consola. No se añadió un mapa de "eliminados": `visibility` sigue siendo la única fuente de presencia y `deletePart` también limpia los `placements` de esa pieza para que una reinserción empiece limpia.

**Verificación de tuberías separadas (fase 17):** en el preset estándar aparecen 3 instancias de cada nuevo tramo (`upperPipe`, `verticalPipe`, `lowerPipe`) y 3 del filtro, sin restos de `lowerLoop`. Seleccionar el tubo alto y pulsar una flecha cambia sólo su `<g transform>`; el de la bajada permanece intacto. `Supr` eliminó los 3 tramos altos y Undo los restauró. Un JSON antiguo con `visibility.lowerLoop: false` ocultó los tres tramos; otro con `placements.front.lowerLoop = { dx: 80, dy: 20, rotation: 12, scale: 1.1 }` replicó esa transform en los tres al importar. La planta muestra dos tramos y un círculo para la bajada; el DXF usa los tres `PartId` en frontal y superior. Build, lint y consola sin errores.

**Verificación de base variable (fase 18):** el selector **Tipo de base** aparece en *Variante* y parte de `plates`. Al recorrer `cylindrical`, `plates`, `rectangular` y `feet` cambió la geometría del tanque sin tocar parámetros: falda = 1 círculo en planta y 4 líneas en frontal/lateral; placas = 1 rectángulo frontal/lateral y 2 placas en planta; plancha = 1 rectángulo por vista; patitas = 2 placas frontales/laterales y 4 en planta. El campo **Profundidad de la base / ancho** queda disponible para los casos rectangular y con patitas. Build, lint y consola sin errores.

**Verificación de separación acostado (fase 19):** con el preset *Acostado* en hoja apaisada, las cajas de las vistas frontal y lateral pasaron de solaparse 28 px a dejar 222 px de hueco (`front 90–570`, `side 792–1049`). En hoja vertical acostada el hueco quedó en 52 px (`front 60–540`, `side 592–849`). Las zonas de soltado y los rótulos siguen a los mismos anclajes, y la geometría en milímetros no se modificó.

**Verificación de modo grupo (fase 20):** al activar el modo y seleccionar tanque + tubo alto, **Agrupar** creó un grupo. Una flecha derecha movió ambos exactamente 5 mm en la frontal (`tank` y `upperPipe` +1.25 px); `Alt` + flecha movió sólo la pieza activa. Al disolver el grupo desapareció el botón del grupo y el movimiento volvió a ser individual. `config.groups` se incluye en el JSON exportado y se depura al borrar una pieza o crear un lienzo en blanco. Build, lint y consola sin errores.

**Verificación de tubos múltiples (fase 21):** el botón **+** de la paleta creó `upperPipe#2` y `lowerPipe#2`, y soltar el tramo desde la paleta creó `upperPipe#3`. Cada copia apareció en las tres vistas con un `transform` distinto (desfase de 40 mm por copia en frontal, lateral y planta); una flecha movió sólo la copia activa y un grupo de dos copias preservó su desfase relativo. Ocultar una copia la quitó del SVG y redujo el DXF en 2 líneas; al mostrarla volvieron las 2. El JSON exportó el registro de copias y los `placements` de cada una. Build, lint y consola sin errores.

**Verificación de instancias de todo (fase 22):** el patrón se extendió a tanque, boquilla, actuador, bajada, filtro, rieles, caja y gabinete. El **+** de la paleta creó una copia de cada tipo; las nueve aparecieron en las tres vistas con transforms distintos y separación inicial proporcional (tanque 180 mm, gabinete 110 mm, tubo 50 mm). **Duplicar** y `Ctrl/Cmd+D` crearon `tank#3` sin parámetros nuevos. La papelera del árbol retiró `filter#2` de `extraParts` y del SVG, mientras que ocultar `controlBox#2` sólo la quitó de las vistas. Un JSON con `extraPipes` se migró a `extraParts`, descartó `bad#1`, mantuvo la copia oculta y conservó el grupo. Otra importación declaró copias sin `placement`: se sembraron en frontal, lateral y planta sin quedar encima de la base. Undo de una creación dejó el inspector en **Sin selección**, sin piezas fantasma. Ocultar `tank#2` redujo el DXF de 327 a 176 líneas. Build, lint y consola sin errores.

---

## 8. Riesgos a vigilar

- **No duplicar alturas de tapa**: la variante decide la fórmula, nunca guarda el resultado.
- **No revivir `lowerLoop` como pieza**: es sólo la sección de parámetros. Los puntos viven en `scene.loop`; los tramos son piezas nuevas y un JSON antiguo se migra al importar, no se representa como un componente oculto.
- **No duplicar el apoyo**: la base es una variante y sus trazos se derivan en `scene.tank.base`; ni el componente ni el DXF deben elegir forma por su cuenta.
- **No duplicar plantillas**: para acostar el tanque se ajustan anclajes de la misma hoja; no se crea una segunda tabla de hoja ni se cambia la geometría en mm.
- **No duplicar transforms en grupos**: `groups` sólo guarda membresías. Si aparece un transform de grupo, debe sustituir a los `placements` individuales, no sumarse a ellos.
- **No duplicar parámetros por copia**: una copia de cualquier pieza comparte la geometría de su tipo base; sólo guarda su membresía en `extraParts`, presencia en `visibility` y posición en `placements[view][id]`. Si en el futuro una copia necesita parámetros propios, debe añadirse un mapa explícito por instancia, no duplicar la sección base.
- **No duplicar posiciones**: `placements` es disperso y relativo al anclaje.
- **No duplicar borrado con visibilidad**: eliminar una pieza base apaga `visibility` y limpia su `placement`; eliminar una copia la retira de `extraParts`. No se crea un `deletedParts`. Si aparece un flag nuevo de presencia, debe sustituir a `visibility`, no sumarse.
- **No duplicar transformaciones**: un solo `<g transform>` por pieza, calculado en `geometry.ts`.
- **DXF**: aplica los placements de frontal, lateral y superior sobre coordenadas ya proyectadas; no debe volver a mezclar ejes canónicos con ejes de vista, especialmente en el tanque acostado.
- **Modo libre vs técnico**: dejar claro en la UI que mover en una vista no afecta a las demás, para evitar sorpresas al usuario.
- **Cotas**: se generan desde la geometría base de `Scene`, no desde los placements. Cambian con `tank.orientation` pero no con el arrastre libre; esto es coherente con el plano ilustrativo, pero cambiaría en un futuro *Modo técnico*.
- **Orientación**: no guardar una segunda configuración por modo. Si aparece una nueva pieza, su punto natural debe derivarse en `buildScene()` y proyectarse con `projectToView()`.

---

## 9. Fase 23 — Parámetros propios por instancia

### 9.1 Objetivo

Permitir que una copia (`tank#2`, `filter#2`, `upperNozzle#3`…) tenga **geometría propia** sin duplicar la configuración completa ni crear un segundo motor de dibujo. La pieza base sigue usando los parámetros globales; cada copia guarda sólo los campos que el usuario cambió.

### 9.2 Decisión de modelo: overrides dispersos

Se añade un único mapa al `BlueprintConfig`:

```ts
export type OverridableSection = 'tank' | 'upperNozzle' | 'lowerLoop' | 'structure';

export interface PartOverrides {
  tank?: Partial<Omit<TankConfig, 'orientation'>>;
  upperNozzle?: Partial<UpperNozzleConfig>;
  lowerLoop?: Partial<LowerLoopConfig>;
  structure?: Partial<StructureConfig>;
  /** Sólo las variantes del tipo base de esa copia. */
  variants?: Variants;
}

export type PartOverridesMap = Partial<Record<PartInstanceId, PartOverrides>>;

// dentro de BlueprintConfig
overrides: PartOverridesMap;
```

Reglas:

- `overrides[part]` sólo existe para copias, nunca para la pieza base.
- Un campo ausente significa **heredado** del valor global; no se guarda una copia del valor base.
- `applyOverrides(config, part)` devuelve la misma `config` si no hay overrides; si hay, devuelve una config efectiva con las secciones y variantes fusionadas.
- `sceneForPart(config, part, baseScene)` devuelve `baseScene` si no hay overrides; si hay, construye una escena con `buildScene(configEfectiva)`.
- La escena efectiva es **derivada**: nunca se serializa ni se guarda en el store.

### 9.3 Qué puede sobrescribir cada copia

| Pieza | Secciones/variantes que puede heredar o sobrescribir |
| --- | --- |
| `tank` | `tank` (excepto `orientation`) y `variants.tank` |
| `upperNozzle` | `upperNozzle` y `variants.upperNozzle` |
| `actuator` | `variants.actuator`; su geometría sigue derivando de la boquilla base |
| `upperPipe` | `lowerLoop.pipeDiameter`, `lowerLoop.horizontalOffset` |
| `verticalPipe` | `lowerLoop.pipeDiameter`, `lowerLoop.lowerElevation`, `lowerLoop.filterHeight` |
| `lowerPipe` | `lowerLoop.pipeDiameter`, `lowerLoop.lowerElevation` |
| `filter` | `lowerLoop.filterHeight`, `lowerLoop.filterDiameter` y `variants.filter` |
| `unistrut` | `structure.railSpacing` y `variants.unistrut` |
| `controlBox` | `structure.switchBoxElevation` y `variants.controlBox` |
| `sideCabinet` | `variants.sideCabinet` |

Decisiones de alcance:

- **`metadata` no se sobrescribe:** la hoja, el cajetín y la orientación de plantilla son globales.
- **`tank.orientation` no se sobrescribe:** cambia proyecciones, layout de hoja, cotas y anclajes de todas las piezas. Permitirlo por copia exigiría una hoja y una proyección por instancia; queda fuera de esta fase.
- **Las piezas no se vinculan automáticamente:** cambiar el diámetro de `tank#2` no mueve `upperNozzle#2` ni `upperPipe#2`. Son componentes independientes, coherente con el editor libre. Un futuro “vincular accesorios” sería una fase aparte.
- **Las cotas siguen siendo globales** y se calculan desde la escena base. Dibujar cotas por copia queda para un futuro modo técnico.

### 9.4 Flujo de datos

```text
config global
  ├── tank / upperNozzle / lowerLoop / structure / variants
  └── overrides[tank#2] = { tank: { diameter: 800 }, variants: { tank: { body: 'conical' } } }

applyOverrides(config, 'tank#2')
  └── config efectiva (global + deltas)
        └── buildScene(config efectiva)
              └── TankVessel + partAnchor + DXF de tank#2
```

La pieza base y las copias sin overrides usan exactamente la escena base: **coste cero** mientras el usuario no cambie un campo.

### 9.5 Cambios por archivo

1. **`src/types/blueprint.types.ts`**
   - `OverridableSection`, `PartOverrides`, `PartOverridesMap`.
   - `BlueprintConfig.overrides`.

2. **`src/model/overrides.ts`** (nuevo)
   - `EMPTY_OVERRIDES`.
   - `applyOverrides(config, part)`.
   - `setOverride(config, part, section, key, value)` y `clearOverride`.
   - `sanitizeOverrides(source, extraParts)`: sólo IDs declarados, sólo secciones/campos del esquema y nunca `tank.orientation` ni `metadata`.
   - `hasOverride(config, part, section?, key?)`.

3. **`src/model/defaults.ts` y `src/model/presets.ts`**
   - `overrides: {}` en `DEFAULT_CONFIG` y `BLANK_PRESET`.
   - `cloneConfig()` clona `overrides` en profundidad.

4. **`src/store/useBlueprintStore.ts`**
   - `setPartField(part, section, key, value)`: base → `setField`; copia → override.
   - `setPartVariant(part, key, value)`: base → `setVariant`; copia → `overrides.variants`.
   - `resetPartField(part, section, key)` y `resetPartOverrides(part)`.
   - `duplicatePart()` copia también los overrides del origen.
   - `deletePart()` elimina `overrides[part]` al borrar una copia.
   - `trackedState` y `equality` incluyen `overrides` para Undo/Redo.
   - `addPartInstance()` no crea overrides: la copia nace heredando.

5. **`src/utils/partScene.ts`** (nuevo)
   - `sceneForPart(config, part, baseScene)`.
   - Cache opcional por `part + firma de overrides` para no repetir `buildScene()` en las tres vistas.

6. **`src/components/views/ViewAssemblage.tsx`**
   - Para cada pieza: `configEfectiva = applyOverrides(config, part)` y `sceneEfectiva = sceneForPart(...)`.
   - Pasar esa escena/config al componente, a `MovablePart` y a `partAnchor`.
   - `measureKey` incluye la firma de overrides de la pieza.

7. **`src/components/ui/SidebarInspector.tsx`**
   - Leer valores desde la config efectiva de la copia.
   - Editar con `setPartField`/`setPartVariant`.
   - Insignia **Propio** en campos sobrescritos y botón **↺** para volver al valor base.
   - Botón **Restablecer copia** para limpiar todos los overrides.
   - `tank.orientation` deshabilitado en copias con nota “global”.
   - El anclaje mostrado usa la escena efectiva.

8. **`src/utils/dxf.ts`**
   - `contextFor(part)` devuelve `{ config, scene }` efectivos.
   - `fp`, `tp`, `partAnchor` y `scaleTop` usan ese contexto.
   - Cada copia se dibuja con su geometría propia y su transform de vista.

9. **`src/utils/exportBlueprint.ts`**
   - `importJson()` sanea `overrides` con `sanitizeOverrides`.
   - JSON sin `overrides` sigue funcionando (`{}`).
   - `exportJson()` lo incluye automáticamente.

10. **`src/App.tsx`, `TopToolbar.tsx`**
    - Incluir `overrides` en los objetos `BlueprintConfig` construidos desde el store.

11. **Documentación**
    - `README.md`: fase 23, atajos/uso y límites.
    - Este plan: marcar subfases al completarlas.

### 9.6 Subfases de implementación

| Subfase | Contenido | Verificación |
| --- | --- | --- |
| **23.1 · Modelo y store** ✅ | Tipos, defaults, clonado, overrides, acciones, Undo, duplicar/borrar | `build` y `lint`; crear copia, editar un campo y comprobar que la base no cambia en el store |
| **23.2 · Geometría y render** ✅ | `applyOverrides`, `sceneForPart`, anclajes y las tres vistas | Dos tanques con diámetros distintos se dibujan distintos en frontal, lateral y superior; las copias sin overrides no reconstruyen escena |
| **23.3 · Inspector** ✅ | Campos propios, variantes, insignias, reset por campo y reset total | Editar diámetro, altura, tapa, filtro y riel en copias; el inspector muestra **Propio** y **↺** restaura |
| **23.4 · DXF, JSON y cierre** ✅ | Contexto por pieza en DXF, import saneado, export completo, documentación | DXF con dos tanques distintos; JSON con overrides; import tolerante; consola limpia |

### 9.7 Criterios de aceptación

- `tank#2` con `diameter: 800` y `cylinderHeight: 1800` se dibuja distinto de `tank` en las tres vistas; `tank` conserva sus valores.
- `tank#2` con `variants.tank.body: 'conical'` cambia sólo esa copia.
- `filter#2` con otra altura/diámetro cambia sólo ese filtro; `upperNozzle#2` con otra brida cambia sólo esa boquilla.
- `unistrut#2` con otra separación de rieles cambia sólo esos rieles.
- Editar un campo de una copia crea un override; **↺** lo elimina y vuelve al valor base; **Restablecer copia** limpia todos.
- Duplicar una copia con overrides produce otra copia con los mismos overrides.
- Borrar una copia elimina sus overrides; Undo restaura copia y overrides.
- `Ctrl/Cmd+Z` revierte la edición de un campo de copia sin afectar a la base.
- El JSON exportado incluye `overrides`; un JSON sin ese campo importa con `{}`; IDs o campos inválidos se descartan.
- El DXF de una copia usa su geometría y su transform; ocultarla la quita del archivo.
- `tank.orientation` y `metadata` no se pueden sobrescribir por copia.
- `npm run build && npm run lint` limpio y consola sin errores.

### 9.8 Riesgos y reglas

- **No guardar configuraciones completas por copia:** sólo deltas en `overrides`.
- **No guardar escenas derivadas:** `sceneForPart` es una función de render/exportación.
- **No duplicar el motor geométrico:** toda copia sigue pasando por `buildScene()`.
- **No mezclar posición y geometría:** `placements` sigue siendo sólo transform; `overrides` sólo parámetros.
- **No romper la base:** editar una copia nunca escribe en `config.tank`, `config.lowerLoop`, etc.
- **No permitir overrides en `metadata` ni en `tank.orientation`:** son globales por diseño.
- **No vincular piezas automáticamente:** si se necesita, será un mapa de vínculos explícito, no una inferencia por proximidad.
- **Importación estricta en claves, tolerante en valores:** se descartan IDs/campos desconocidos; los valores numéricos se validan con el mismo criterio que el resto del import.
- **Rendimiento:** sólo se construye escena para copias con overrides; el resto reutiliza la escena base.

### 9.9 Verificación

La base se dejó en Ø700 y se creó `tank#2`. Al escribir `800` en su diámetro, el perfil de la copia cambió en frontal, lateral y planta mientras la base conservó su trazado exacto; el inspector mostró **Propio ↺**, la flecha de restablecer apareció y el árbol marcó la copia con **P**. El botón **↺** devolvió el valor heredado y, al cambiar después la base a Ø700, la copia siguió a la base sin reconstruir escena propia.

La variante **Sección del cuerpo → cónica** aplicada a `tank#2` modificó sólo esa copia; `Cmd+D` creó `tank#3` con la misma variante y sus propios overrides. El JSON exportó `overrides` para ambas copias y ningún parámetro duplicado en la base. `Cmd+Z` y `Cmd+Shift+Z` revirtieron y reapplyaron un cambio de diámetro en `tank#4` sin tocar la base; **Restablecer copia** limpió todos sus deltas. Borrar `tank#4` retiró su override y Undo lo restauró.

Un JSON con `overrides` sucios se importó: `tank.orientation: 'horizontal'`, un campo inexistente, `metadata` y la variante `metadata.layout` se descartaron; `diameter: 9999` se limitó a 1000; los IDs `ghost#2` y `filter#2` se eliminaron por no estar declarados; `tank#4` conservó su `diameter: 820`. La orientación siguió bloqueada como global en el inspector. El DXF de los tanques cónicos incluyó las esquinas superiores del cuerpo cónico desplazadas por su transform, mientras la base mantuvo sus ±350 mm. Build, lint y consola sin errores.

---

## 10. Fase 24 — Plantilla técnica tipo `Plantilla-new.png`

### 10.1 Objetivo

Aproximar la lámina de referencia `imagen-ejemplo/Plantilla-new.png` **sin sustituir** los estilos ISO y simple. La plantilla debe ser un estilo de hoja más, generado con el mismo motor y los mismos parámetros: marco claro, tabla de especificaciones a la izquierda, cajetín abajo a la derecha, tres vistas con rótulos de corte y cotas derivadas del tanque. La foto/boceto sigue siendo una capa de edición que no se exporta.

### 10.2 Decisión de modelo

- `SheetMode` pasa a `'iso' | 'simple' | 'template'`. No se crea una geometría paralela: `template` sólo cambia fondo, marco, rotulado y etiquetas de cotas.
- `SheetMetadata` incorpora `company`, `address`, `location`, `equipmentId`, `engineer`, `material` y `manufacturer`. Son datos de rotulado, globales; no admiten overrides por copia.
- El preset **`Plantilla nueva · Ø646/655 × 1450`** fija `sheetMode: 'template'`, hoja apaisada, `diameter: 654.89`, `wallThickness: 4.32`, `flatHeadThickness: 161.56`, `cylinderHeight: 1450`, `topHead: 'flat'` y los datos leídos de la referencia.
- `TEMPLATE_LAYOUTS` mueve las zonas de soltado y los rótulos a la composición de la imagen: frontal arriba a la izquierda, corte transversal arriba a la derecha y vista superior abajo. El contenido de cada vista se desplaza en el ensamblado con un `transform`; la geometría sigue calculándose con los anclajes ISO y `buildScene()`.
- `flatHeadThickness` es un parámetro físico en mm. `headHeight()` lo usa cuando la tapa es plana y `headCurve()` genera el perfil de la placa; el mismo dato alimenta la cota `h` y la tabla de la plantilla, sin guardar alturas derivadas.
- Las cotas usan la notación de la plantilla: `Bint`, `Dext`, `tt` y `h`, calculadas desde `config.tank` y `Scene`. No se guarda ninguno de esos números.

### 10.3 Cambios por archivo

| Archivo | Cambio |
| --- | --- |
| `src/types/blueprint.types.ts` | Tercer `SheetMode`, siete campos nuevos de `SheetMetadata` y `tank.flatHeadThickness`. |
| `src/model/defaults.ts` | Valores iniciales del rotulado y de la tapa plana; `cloneConfig()` ya los copia con `...config.metadata`. |
| `src/model/paramSchema.ts` | Opción **Plantilla técnica (hoja clara)**, campo de espesor de tapa plana y rotulado editable. |
| `src/model/presets.ts` | Preset `template-new` con los valores de la referencia y `topHead: 'flat'`. |
| `src/components/ui/TopToolbar.tsx` | Toggle **TÉCNICA** junto a ISO y SIMPLE. |
| `src/utils/shapes.ts` | `headHeight()` deriva el grosor de la tapa plana y `headCurve()` genera su perfil de placa. |
| `src/utils/geometry.ts` | `TEMPLATE_LAYOUTS`, `sheetLayout(..., mode)`, `viewAtSheetPoint(..., mode)` y `shapeParams()` con el espesor plano. |
| `src/App.tsx`, `ReferencePanel.tsx` | Pasan `sheetMode` al calcular zonas y referencia visual. |
| `src/components/parts/TankVessel.tsx` | Cierra y rellena el perfil de la tapa plana con el rayado de la hoja. |
| `src/components/canvas/BlueprintSheet.tsx` | Hoja blanca, marco doble, tabla alta a la izquierda, cajetín horizontal abajo a la derecha y rayado claro. |
| `src/components/views/ViewAssemblage.tsx` | Rótulos de corte, desplazamiento de contenido por vista y cotas `Bint`/`Dext`/`tt`/`h`. |
| `README.md` | Controles de la plantilla y estado del roadmap. |

### 10.4 Criterios de aceptación

- ISO y simple conservan su aspecto, anclajes y cajetín originales al cambiar de modo.
- La plantilla usa la misma escena, los mismos `placements`, las mismas variantes y el mismo `buildScene()`; las copias y los overrides siguen funcionando.
- El SVG raíz expone `data-sheet-mode="template"` y `data-sheet-bg="#ffffff"`.
- El JSON exportado incluye los siete campos nuevos y `flatHeadThickness`; un JSON anterior sin ellos importa con los valores por defecto.
- La referencia visual sigue sin aparecer en SVG, PNG ni JSON.
- `npm run build && npm run lint` limpio y consola sin errores.

### 10.5 Verificación

Al aplicar el preset se obtuvo una hoja `1414 × 1000`, blanca, con `data-sheet-mode="template"`. Los rótulos quedaron en `(830,100)`, `(1240,377)` y `(820,886)`, muy cerca de las posiciones medidas en `Plantilla-new.png`; el contenido de cada vista se desplazó sin recrear su geometría. La tapa superior pasó a plana, con un perfil cerrado y rayado de `161.56 mm` de espesor; en el PNG exportado esa placa mide `164 × 41 px` en la escala de la hoja. Las cotas pasaron a `Bint = 646.25 mm`, `h = 161.56 mm`, `Ti = 646.25 mm`, `tt = 4.32 mm` y `Dext = 654.89 mm`, todas derivadas de `tank`. La tabla izquierda ocupa casi toda la altura, incluye **ESPESOR DE TAPA**, y el cajetín inferior derecho incluye centro de trabajo, dirección, fabricante, ubicación, equipo, ingeniero, material, revisión y escala. El rayado de los cortes usa un patrón SVG claro, también presente en el SVG exportado. Los botones ISO/SIMPLE/TÉCNICA reflejan el modo activo y la consola quedó sin errores.

