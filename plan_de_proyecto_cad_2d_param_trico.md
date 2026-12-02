# Plan de Arquitectura y Desarrollo: Generador Web de Planos Técnicos 2D (CAD Paramétrico)

> **Propósito del documento:** Servir como especificación técnica, arquitectura de software y guía de ejecución paso a paso para desarrollar una aplicación web interactiva de generación de planos ortogonales 2D (Vista Frontal, Lateral y Superior) de tanques industriales y ensamblajes de tuberías, optimizada para flujos de trabajo asistidos por **OpenCode**.

---

## 1. Visión General del Proyecto

El sistema es un **editor CAD 2D paramétrico en el navegador** que permite modelar, personalizar y exportar planos de ingeniería (estilo *blueprint* / hoja milimétrica) de un tanque vertical con accesorios mecánicos y eléctricos.

### Capacidades Clave
1. **Parametrización en Tiempo Real:** Modificación independiente de dimensiones (diámetro, altura, inclinación de bridas, longitud de filtros, posición de soportes Unistrut y cajas de control).
2. **Sincronización Multi-Vista:** Cualquier cambio en el modelo de datos actualiza simultáneamente la **Vista Frontal**, **Vista Lateral** y **Vista Superior**, además de recalcular las cotas dinámicas.
3. **Selección Directa en Plano:** Capacidad de hacer clic sobre cualquier subcomponente en el plano SVG para inspeccionar o editar sus propiedades.
4. **Exportación de Grado Ingeniería:** Descarga directa en **PNG de alta resolución (300 DPI)**, **SVG vectorial** y **DXF (AutoCAD)**.

---

## 2. Stack Tecnológico

* **Framework Frontend:** React 19 + TypeScript + Vite
* **Estilos UI:** Tailwind CSS (interfaz oscura/técnica para paneles) + estilos SVG dedicados para el plano
* **Motor Gráfico 2D:** SVG Nativo (para renderizado interactivo y cotas) + `makerjs` (opcional para trazados geométricos complejos y exportación DXF)
* **Gestión de Estado:** `zustand` + `zundo` (soporte nativo para *Undo / Redo*)
* **Visor CAD (Zoom/Pan):** `react-zoom-pan-pinch`
* **Iconografía:** `lucide-react`

### Comandos de Inicialización (Para OpenCode)

```bash
npm create vite@latest tank-blueprint-cad -- --template react-ts
cd tank-blueprint-cad
npm install zustand zundo react-zoom-pan-pinch lucide-react
npm install -D tailwindcss @tailwindcss/vite
```

---

## 3. Estructura de Directorios del Proyecto

```text
tank-blueprint-cad/
├── src/
│   ├── types/
│   │   └── blueprint.types.ts       # Interfaces estrictas del modelo paramétrico y unidades
│   ├── store/
│   │   └── useBlueprintStore.ts     # Estado global en Zustand + presets + historial Undo/Redo
│   ├── utils/
│   │   ├── geometry.ts              # Cálculos trigonométricos, escalas (mm -> px) y puntos de anclaje
│   │   └── exportBlueprint.ts       # Serialización SVG -> PNG (300 DPI) / SVG / PDF
│   ├── components/
│   │   ├── canvas/
│   │   │   ├── BlueprintViewport.tsx # Contenedor con Zoom/Pan y controles de cámara
│   │   │   ├── BlueprintSheet.tsx    # Hoja técnica, marco A-D/1-4, cuadrícula y cajetín
│   │   │   └── DimensionLine.tsx     # Componente reutilizable de cotas dinámicas con flechas
│   │   ├── parts/                    # Subcomponentes mecánicos aislados (reutilizables)
│   │   │   ├── TankVessel.tsx        # Cuerpo cilíndrico, tapas toriesféricas, orejas y patas
│   │   │   ├── FlangedNozzle.tsx     # Brida soldada, platos, empaque y tornillería
│   │   │   ├── PipingLoop.tsx        # Tubería inferior, codos 90°, válvulas y filtro cilíndrico
│   │   │   ├── PneumaticActuator.tsx # Actuador neumático superior e intermedio
│   │   │   └── UnistrutAssembly.tsx  # Rieles estructurales frontales y caja eléctrica ON/OFF
│   │   ├── views/
│   │   │   ├── FrontView.tsx         # Ensamblaje ortogonal Frontal
│   │   │   ├── SideView.tsx          # Ensamblaje ortogonal Lateral (90°)
│   │   │   └── TopView.tsx           # Ensamblaje ortogonal Superior (Planta)
│   │   └── ui/
│   │       ├── SidebarInspector.tsx  # Panel derecho para editar propiedades del componente activo
│   │       ├── ComponentTree.tsx     # Panel izquierdo (árbol de piezas y visibilidad)
│   │       └── TopToolbar.tsx        # Barra superior (Undo/Redo, Presets, Escala, Exportar)
│   ├── App.tsx
│   └── main.tsx
└── PLAN_PROYECTO_CAD_2D.md
```

---

## 4. Modelo de Datos Paramétrico (`src/types/blueprint.types.ts`)

Todas las medidas internas deben almacenarse en **milímetros (mm)** y convertirse a unidades SVG mediante un factor de escala (`SCALE_FACTOR = 0.25`, donde `1 mm = 0.25 px`).

```typescript
export type PartId =
  | 'tank'
  | 'upperNozzle'
  | 'lowerLoop'
  | 'filter'
  | 'actuator'
  | 'unistrut'
  | 'controlBox'
  | 'sideCabinet'
  | 'metadata';

export interface TankConfig {
  diameter: number;          // Diámetro exterior del tanque (ej. 650 mm)
  cylinderHeight: number;    // Altura de la sección recta (ej. 1450 mm)
  domeRatio: number;         // Relación de curvatura de tapa (0.2 a 0.35)
  wallThickness: number;     // Espesor visual de línea/pared
  showLiftingLugs: boolean;  // Orejas superiores de izaje
  basePlateWidth: number;    // Ancho de patas de anclaje al piso
}

export interface UpperNozzleConfig {
  elevationFromBase: number; // Altura del centro de conexión (ej. 1350 mm)
  angleDeg: number;          // Ángulo de salida de la brida (ej. 35°)
  neckLength: number;        // Longitud del cuello de tubería
  flangeDiameter: number;    // Diámetro exterior de brida
  boltCount: number;         // Tornillos visibles en corte/perfil
  hasActuator: boolean;      // Actuador neumático superior
}

export interface LowerLoopConfig {
  lowerElevation: number;    // Altura de conexión inferior (ej. 300 mm)
  pipeDiameter: number;      // Diámetro nominal de tubería (ej. 60 mm)
  filterHeight: number;      // Longitud del cartucho/filtro metálico (ej. 450 mm)
  filterDiameter: number;    // Diámetro del filtro (ej. 140 mm)
  horizontalOffset: number;  // Separación lateral respecto al tanque
}

export interface StructureConfig {
  showUnistrut: boolean;     // Rieles verticales frontales
  railSpacing: number;       // Separación entre perfiles Unistrut
  switchBoxElevation: number;// Altura de caja eléctrica ON/OFF
  showSideCabinet: boolean;  // Gabinete negro lateral derecho + manómetros
}

export interface SheetMetadata {
  title: string;
  drawingNumber: string;
  scaleLabel: string;
  designedBy: string;
  date: string;
  revision: string;
  showGrid: boolean;
  showDimensions: boolean;
}

export interface BlueprintState {
  tank: TankConfig;
  upperNozzle: UpperNozzleConfig;
  lowerLoop: LowerLoopConfig;
  structure: StructureConfig;
  metadata: SheetMetadata;
  selectedPart: PartId | null;
}
```

---

## 5. Especificación Geométrica de las 3 Vistas

Para garantizar coherencia técnica entre las vistas:

1. **Sistema de Coordenadas Locales:** Cada vista (`FrontView`, `SideView`, `TopView`) utiliza como origen `(0, 0)` el **centro inferior del tanque en el nivel de piso** (para Frontal y Lateral) y el **centro axial del cilindro** (para Superior).
2. **Alineación Ortogonal Estricta:**
   * `FrontView` y `SideView` comparten exactamente la misma coordenada `Y` base en la hoja (`Y = 720`).
   * `FrontView` y `TopView` comparten exactamente el mismo eje vertical central `X` (`X = 320`), proyectando el diámetro hacia abajo según el sistema americano (ANSI/ASME).
3. **Puntos de Anclaje (Sockets):**
   * La boquilla superior (`FlangedNozzle`) se calcula a partir del borde izquierdo del tanque en `y = -upperNozzle.elevationFromBase` y rota según `angleDeg`.
   * El filtro inferior (`PipingLoop`) cuelga verticalmente alineado con la bajada de la válvula superior, ajustando automáticamente la longitud del tramo recto vertical si el usuario cambia `elevationFromBase` o `filterHeight`.

---

## 6. Roadmap de Implementación (Fases para OpenCode)

Ejecuta estas fases en orden secuencial dentro de OpenCode:

### Fase 1: Base y Hoja Técnica (`BlueprintSheet`)
- [ ] Crear `src/types/blueprint.types.ts` y `src/store/useBlueprintStore.ts` con valores por defecto calibrados.
- [ ] Implementar `BlueprintSheet.tsx` con formato vertical (`viewBox="0 0 1000 1414"` - proporción ISO A / Tabloide):
  - Cuadrícula milimétrica mediante `<pattern>` SVG.
  - Marco exterior con divisiones `1, 2, 3, 4` en horizontal y `A, B, C, D` en vertical con flechas de centrado.
  - Cajetín de ingeniería (Title Block) en la esquina inferior derecha enlazado a `metadata`.

### Fase 2: Geometría del Tanque y Cotas Dinámicas
- [ ] Implementar `DimensionLine.tsx` con marcadores SVG (`<marker id="arrow">`), líneas de extensión con margen (`offset`) y rotación automática de texto para cotas verticales.
- [ ] Implementar `TankVessel.tsx` soportando las tres proyecciones (`view="front" | "side" | "top"`).
- [ ] Renderizar el tanque base en `FrontView`, `SideView` y `TopView` con cotas de altura total y diámetro exterior.

### Fase 3: Subcomponentes Mecánicos Modulares
- [ ] Implementar `FlangedNozzle.tsx` (brida con cuello soldado, doble plato, empaque central y pernos paramétricos).
- [ ] Implementar `PipingLoop.tsx` y `PneumaticActuator.tsx` (codos a 90°, válvulas, manómetros y cilindro de filtro inferior).
- [ ] Implementar `UnistrutAssembly.tsx` (perfiles perforados frontales con caja de interruptor `ON/OFF` y gabinete lateral derecho).

### Fase 4: Interactividad y UI de Edición
- [ ] Conectar eventos `onClick` y `onMouseEnter` en cada grupo `<g>` para resaltar la pieza seleccionada en azul técnico (`#2563eb`).
- [ ] Construir `ComponentTree.tsx` (izquierda) y `SidebarInspector.tsx` (derecha) con inputs numéricos y *sliders* vinculados al store.
- [ ] Integrar `react-zoom-pan-pinch` en `BlueprintViewport.tsx` con botones de *Reset Zoom* y *Fit to Screen*.

### Fase 5: Exportación y Presets
- [ ] Implementar `exportBlueprint.ts`:
  - **Exportar PNG:** Clonar el nodo `<svg>`, inyectar estilos computados, renderizar en un `<canvas>` escalado a `3000 x 4242 px` y descargar como `.png`.
  - **Exportar SVG:** Descarga directa del archivo vectorial limpio.
  - **Guardar/Cargar JSON:** Exportar e importar configuraciones de tanques personalizados.

---

## 7. Prompts Listos para Usar en OpenCode

Puedes copiar y pegar estos prompts directamente en tu sesión de OpenCode para generar cada bloque de código con precisión:

1. **Prompt Inicial (Setup + Store):**
   > *"Lee el archivo `PLAN_PROYECTO_CAD_2D.md`. Crea la estructura de carpetas propuesta, implementa `src/types/blueprint.types.ts` y `src/store/useBlueprintStore.ts` usando Zustand con valores iniciales realistas para un tanque industrial de aire comprimido/filtración."*

2. **Prompt de Hoja y Cotas:**
   > *"Implementa `BlueprintSheet.tsx` y `DimensionLine.tsx` siguiendo la Fase 1 y 2 de `PLAN_PROYECTO_CAD_2D.md`. Asegúrate de que la cuadrícula milimétrica sea nítida, el cajetín muestre los datos dinámicos del store y las cotas tengan flechas técnicas."*

3. **Prompt de Ensamblajes:**
   > *"Implementa `TankVessel.tsx`, `FlangedNozzle.tsx`, `PipingLoop.tsx` y `UnistrutAssembly.tsx` dentro de `src/components/parts/`, y ensámblalos en `FrontView.tsx`, `SideView.tsx` y `TopView.tsx` manteniendo alineación ortogonal perfecta y selección por clic."*

4. **Prompt de Interfaz y Exportación:**
   > *"Crea la interfaz completa en `App.tsx` integrando `ComponentTree`, `BlueprintViewport` (con zoom/pan), `SidebarInspector` para editar cada pieza seleccionada y la utilidad `exportBlueprint.ts` para descargar el plano en PNG de alta resolución y SVG."*