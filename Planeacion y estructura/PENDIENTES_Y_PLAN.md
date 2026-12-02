# Pendientes y plan de desarrollo

> Documento único de planeación del proyecto **CAD 2D paramétrico de tanques**.
> Reúne los pendientes detectados en la auditoría, las decisiones que deben cerrarse antes de programar y el plan detallado de cada punto.
>
> **Estado:** borrador para aprobación.
> **Fecha de corte:** 2026-11-30.
> **Regla de entrada:** no iniciar el desarrollo de una fase hasta que sus decisiones bloqueantes estén cerradas y sus criterios de aceptación estén acordados.

---

## 0. Cómo usar este documento

1. Revisar y cerrar las decisiones de la sección 4.
2. Aprobar el orden de la sección 6.
3. Ejecutar cada pendiente con su plan, sus criterios de aceptación y sus pruebas.
4. Actualizar la tabla de avance de la sección 9 al terminar cada punto.

Este documento **no implementa cambios**. Es la puerta de entrada al desarrollo.

---

## 1. Punto de partida

La auditoría concluyó que el proyecto es sólido como configurador especializado de tanques, pero todavía no cumple los cinco criterios si se interpretan como CAD general, herramienta de producción masiva o aplicación offline de uso profesional.

| Criterio | Veredicto | Brecha principal |
|---|---|---|
| Modelos diversos y peculiares | Cumple parcialmente | Variedad alta dentro de tanques; arquitectura cerrada para modelos arbitrarios. |
| Adaptación a casos no comunes | Cumple parcialmente | Anclajes fijos, una boquilla, cotas de plantilla inconsistentes y falta de validación. |
| Accesorios disponibles | Cumple parcialmente / medio | Orejas de izaje y tapón roscado ya son piezas del registro; faltan registro de hombre, boquilla lateral e instrumentos, y el vínculo automático con copias. |
| Fluidez para uso masivo | Rendimiento sí; flujo no | Un solo plano, exportaciones manuales, nombres fijos y ausencia de lotes. |
| Guardado y ayuda con/sin internet | No cumple como herramienta robusta | Sin autoguardado, sin PWA y sin ayuda integrada. |

### Hallazgo crítico que origina el primer pendiente

`DimensionLine` mide la distancia entre sus puntos y solo sustituye el texto cuando recibe `label` (`src/components/canvas/DimensionLine.tsx:16-35`). En la plantilla técnica, varias líneas no coinciden con el valor rotulado:

- `Bint` y `Ti` se trazan sobre el diámetro exterior, pero rotulan el diámetro interior.
- `tt` se traza sobre el diámetro o la profundidad, pero rotula el espesor de pared.
- `h` se traza de piso a la parte superior, pero rotula la altura de la tapa.
- Solo `Dext` coincide con su línea en el caso vertical.

Con el preset **Plantilla nueva** (Ø654.89, pared 4.32, tapa plana 161.56), la línea de `h` mide aproximadamente 1703 mm y el texto dice 161.56 mm. Esto debe corregirse antes de considerar el plano técnicamente confiable.

---

## 2. Reglas permanentes del proyecto

Toda implementación debe respetar estas reglas, ya establecidas:

1. **Un solo motor:** toda vista, copia, exportación y cálculo pasa por `buildScene()`.
2. **Placement = anclaje derivado + offset.** No se guardan coordenadas absolutas.
3. **`visibility` es la única fuente de presencia.** No se usan flags paralelos.
4. **La foto/boceto de referencia queda fuera del undo, del JSON y de las exportaciones.**
5. **La metadata de hoja es global.** No se duplica por copia.
6. **Los accesorios no se vinculan automáticamente** salvo que se apruebe el pendiente P1-01 y el usuario lo active.
7. **SVG y DXF consumen la misma geometría.** Ningún exportador dibuja una segunda versión.
8. **Compatibilidad hacia atrás:** un JSON antiguo debe seguir importándose.
9. **Sin red en tiempo de ejecución** para geometría, guardado o exportación. La única dependencia externa actual es la tipografía.
10. **Ningún cambio se considera terminado** sin `npm run build`, `npm run lint` y las pruebas del pendiente.

> **Cambio de alcance (2026-11-30):** se retiraron las piezas `filter`, `controlBox` y `sideCabinet` del catálogo. El plano muestra sólo lo conectado: tanque, boquilla, actuador, tres tramos de tubería y rieles de soporte. La bajada vertical termina en la conexión inferior (`lowerElevation`) y el tramo bajo llega a la boquilla del tanque. Los JSON antiguos que mencionan esas piezas, `filterHeight`, `filterDiameter` o `switchBoxElevation` se importan ignorando esos datos. También se agregó identificación editable: `config.labels` guarda la etiqueta de cada pieza y `effectiveLabels()` completa las faltantes con el número de orden de las visibles; el globo se dibuja en SVG y DXF.

---

## 3. Backlog priorizado

| ID | Prioridad | Pendiente | Resultado esperado | Esfuerzo | Depende de | Estado |
|---|---|---|---|---|---|---|
| P0-01 | Crítica | Cotas de plantilla coherentes | La línea y el rótulo miden la misma magnitud en vertical y horizontal. | M | — | Terminado |
| P0-02 | Crítica | Autoguardado y recuperación | El trabajo sobrevive a recarga o cierre accidental. | M | P0-03 | Terminado |
| P0-03 | Crítica | Validación y migración de importación | JSON inválidos no rompen la geometría; los antiguos siguen funcionando. | M | — | Terminado |
| P1-01 | Alta | Vínculo tanque–accesorios | Duplicar o mover un tanque arrastra sus accesorios de forma optativa. | L | P1-02a | Pendiente |
| P1-02 | Alta | Catálogo y registro de accesorios | Agregar piezas sin tocar listas y switches dispersos; catálogo mínimo ampliado. | L | D1, D6 | Parcial (P1-02a) |
| P1-03 | Alta | Validación geométrica y escala | Avisos claros ante boquillas fuera del cuerpo o dibujo fuera de hoja. | M | P0-01, D2 | Pendiente |
| P1-04 | Alta | Identificación de piezas con globos | Etiqueta editable, globo arrastrable y ocultable por pieza; visible en SVG y DXF. | M | P1-02a | Terminado |
| P1-05 | Alta | Pruebas de modos y orientación de hoja | ISO, simple y técnica en vertical y horizontal: vistas, cotas, globos y rótulos sin obstruirse ni salirse al cambiar de modo u orientación. | M | P1-04 | Terminado |
| P1-06 | Alta | Modo cilindro paramétrico por medidas y ángulos | Opción aparte del modo libre: cilindro creado con Ø, espesor, altura y ángulos en grados (cónica, boquilla, cuerpo), con derivados para plantilla profesional. | L | P1-02a | En desarrollo |
| P1-07 | Alta | Orejas de izaje como componente independiente | Pieza instanciable (lifting lug/padeye) con ojo pasante y formas circular, triangular, cuadrada, media luna, etc., colocable por ángulo y distancia. | M–L | P1-02a, P1-06 | Terminado |
| P1-08 | Alta | Tapón de drenaje con medida de rosca | Pieza instanciable anclada a la base del casco, con medida comercial de rosca (1/2–2" NPT/BSPP), ángulo, elevación y longitud roscada; atributos en inspector, alta de componentes, vistas y DXF. | M | P1-02a, P1-06 | Terminado |
| P1-09 | Alta | Manipulación directa en el lienzo | Girar y transformar con el mouse sin abrir el inspector: tiradores al pasar el mouse, `Shift` + arrastre, HUD en vivo y barra flotante de acciones rápidas. | M | P1-06 | Terminado |
| P1-10 | Alta | Vistas ligadas por proyección | Mover una pieza en una vista actualiza su posición en las otras dos con el signo correcto; interruptor para separar las vistas y reset conjunto. | M | P1-09 | Terminado |
| P1-11 | Alta | Inicio con o sin plantilla | Pantalla de arranque que ofrece las plantillas existentes o un lienzo en blanco, reabrible desde la barra; sin duplicar el motor de presets. | S | — | Terminado |
| P2-01 | Media | Flujo por lote y biblioteca de planos | Varios planos, nombres únicos y exportación por lote. | L | P0-02, P1-01 | Pendiente |
| P2-02 | Media | Ayuda integrada y offline/PWA | La app se instala, funciona sin red y explica su uso dentro de sí misma. | M | D5 | Pendiente |
| P2-03 | Media | Pruebas automatizadas | Red de seguridad para geometría, cotas, importación y persistencia. | M | — | En desarrollo |

**Esfuerzo orientativo:** S < 1 día; M = 2–4 días; L = 1–2 semanas. No son compromisos de fecha.

---

## 4. Decisiones que bloquean el desarrollo

> **Estado:** D1–D7 aprobadas por el usuario el 2026-11-30. Se aplican las recomendaciones de la tabla.

| ID | Decisión | Opciones | Recomendación | Bloquea |
|---|---|---|---|---|
| D1 | Alcance del producto | A) Configurador especializado de tanques. B) CAD paramétrico general. | **A** para las próximas fases. B exige un cambio de arquitectura, no una fase incremental. | P1-02 y todo lo posterior |
| D2 | Escala de hoja | A) Escala fija 1:4 + avisos. B) Auto-ajuste por extensión del modelo. | **A** ahora; B solo si el uso real lo exige. B toca `viewPoint`, placements, DXF y cotas. | P1-03 |
| D3 | Validador de importación | A) Validador propio derivado de `PARAM_GROUPS`. B) Añadir Zod u otra dependencia. | **A** para no duplicar rangos ni sumar peso. | P0-03 |
| D4 | Vínculo de accesorios | A) Duplicar conjunto y agrupar. B) Vínculo vivo padre–hijo. | **A primero**, B después si se necesita que el accesorio siga cambios de tamaño del tanque. | P1-01 |
| D5 | Offline | A) `vite-plugin-pwa`. B) Service worker manual. | **A** si se acepta una dependencia de desarrollo; B si se quiere control total. | P2-02 |
| D6 | Alcance del catálogo | A) 3–4 accesorios de alto valor. B) Catálogo industrial completo. | **A** en la primera entrega; ampliar por demanda. | P1-02 |
| D7 | Exportación por lote | A) Descargas secuenciales con nombres únicos. B) ZIP con dependencia adicional. | **A** primero; B si el volumen lo justifica. | P2-01 |

---

## 5. Plan detallado por pendiente

### P0-01 · Cotas de plantilla coherentes

**Problema**

Las cotas de la plantilla técnica se dibujan con extremos que no corresponden al valor rotulado. En un plano, la línea de cota es la que mide; el texto no puede contradecirla.

**Objetivo**

Definir todas las cotas de plantilla en una función pura, en milímetros canónicos, y hacer que la línea y el rótulo midan exactamente lo mismo, tanto en vertical como en horizontal.

**Alcance**

- Incluye: `Bint`, `Dext`, `Ti`, `tt`, `h` y una cota de longitud `L` para el tanque horizontal.
- Incluye: plantilla vertical y horizontal.
- Incluye: SVG y PNG exportados.
- No incluye: cotas de accesorios ni cotas por copia.

**Enfoque**

1. Crear `src/utils/dimensions.ts` con una función pura:

   ```ts
   interface TemplateDimension {
     id: 'Bint' | 'Dext' | 'Ti' | 'tt' | 'h' | 'L';
     view: ViewKind;
     a: Pt;          // mm canónicos
     b: Pt;          // mm canónicos
     label: string;
     offset: number;
   }

   buildTemplateDimensions(config, scene): TemplateDimension[]
   ```

2. Corregir los extremos:
   - `Bint`: de `-(radius - wall)` a `+(radius - wall)` a media altura del cuerpo; en horizontal, la dimensión vertical de la sección.
   - `Ti`: igual que `Bint`, pero en la vista lateral.
   - `tt`: segmento radial corto de pared interior a exterior, en una zona visible; no el diámetro completo.
   - `h`: si la tapa es plana, medir el espesor de la placa; si no, medir la profundidad de la tapa (`bodyTop` a `domeTop`).
   - `Dext`: diámetro exterior en la vista donde se vea la sección; en horizontal, no usar la planta para rotular diámetro.
   - `L`: longitud total del tanque horizontal, solo en horizontal.
3. Sustituir los bloques hardcodeados de `ViewAssemblage` por un `map` sobre las dimensiones.
4. Añadir atributos de depuración al SVG (`data-dimension-id`, `data-measured-mm`) para pruebas y revisión.
5. Ajustar offsets para que ninguna cota se salga del marco ni pise el cajetín.

**Archivos candidatos**

- `src/utils/dimensions.ts` (nuevo)
- `src/components/views/ViewAssemblage.tsx`
- `src/components/canvas/DimensionLine.tsx`
- `src/utils/geometry.ts` (solo si hace falta exponer radios interiores)
- `src/utils/exportBlueprint.ts` (verificar serialización)

**Criterios de aceptación**

- [ ] En el preset **Plantilla nueva** vertical: `Bint = 646.25`, `Dext = 654.89`, `tt = 4.32`, `h = 161.56`, y cada línea mide ese valor.
- [ ] En horizontal: `L` mide la longitud total, `Dext` el diámetro, `Bint`/`Ti` el interior, `tt` el espesor y `h` la profundidad de tapa.
- [ ] Ninguna cota queda fuera del marco ni del área de dibujo.
- [ ] La exportación SVG/PNG conserva líneas, flechas y textos.
- [ ] Las cotas siguen ocultándose con `showDimensions = false`.

**Verificación**

- Pruebas unitarias de `buildTemplateDimensions` para los presets `template-new`, `standard`, `horizontal` y `horizontal-poly`.
- Comparar longitud medida contra el número del rótulo con tolerancia de 0.1 mm.
- Revisión visual en navegador y PNG exportado.

**Riesgos y mitigación**

- Las cotas pueden solaparse al cambiar de orientación: offsets por vista y prueba visual.
- El cambio altera la apariencia de la plantilla: guardar captura antes/después.
- La tapa plana tiene una semántica especial: documentar que `h` mide el espesor de placa, no la altura total.

**Esfuerzo:** M · **Dependencias:** ninguna.

---

### P0-02 · Autoguardado y recuperación

**Problema**

No existe persistencia local. Si se cierra la pestaña o falla el navegador, se pierde todo lo no exportado. El undo vive solo en memoria y se limita a 100 pasos.

**Objetivo**

Guardar automáticamente la configuración en el navegador y ofrecer recuperación tras una recarga, sin persistir la foto de referencia ni el estado de UI.

**Alcance**

- Incluye: un único borrador actual (no biblioteca de proyectos; eso es P2-01).
- Incluye: configuración completa, copias, overrides, grupos, visibilidad, placements y metadata.
- No incluye: imagen de referencia, selección, hover, zoom ni historial de undo.

**Enfoque**

1. Crear `src/utils/autosave.ts`:
   - `AUTOSAVE_KEY = 'tank-blueprint-cad:autosave:v1'`
   - `saveAutosave(config, meta)`
   - `loadAutosave()`
   - `clearAutosave()`
   - Manejo de `QuotaExceededError` y JSON corrupto.
2. Guardar solo `BlueprintConfig` + `{ savedAt, drawingNumber, title, version }`.
3. Debounce de 600–800 ms sobre cambios del store; flush en `pagehide` y `visibilitychange` cuando la pestaña se oculta.
4. En el arranque, cargar y validar con P0-03. Si hay un borrador válido, mostrar un aviso no invasivo:
   - **Recuperar sesión del {fecha}**
   - **Descartar**
5. Añadir indicador en la barra: `Guardado local` / `Guardando…` / `Sin guardar`.
6. No auto-aplicar el borrador sin confirmación si la sesión actual ya tiene cambios; evitar sobrescrituras.
7. Mantener la exportación JSON como respaldo explícito y manual.

**Archivos candidatos**

- `src/utils/autosave.ts` (nuevo)
- `src/store/useBlueprintStore.ts`
- `src/App.tsx`
- `src/components/ui/TopToolbar.tsx`
- `src/components/ui/RecoveryBanner.tsx` (nuevo)
- `README.md`

**Criterios de aceptación**

- [ ] Recargar la página restaura tanque, copias, overrides, grupos, visibilidad, placements y metadata.
- [ ] La foto de referencia no se restaura (por diseño).
- [ ] La selección, el hover y el zoom no se persisten.
- [ ] Arrastrar un slider no genera una escritura por evento.
- [ ] Un autosave corrupto se ignora con aviso y no bloquea la app.
- [ ] Si se supera la cuota, se avisa y se sugiere exportar JSON.
- [ ] `Nuevo lienzo` y `Restablecer` actualizan el borrador de forma coherente.

**Verificación**

- Prueba unitaria de serialización/deserialización.
- Prueba con cuota simulada.
- Prueba manual: cambiar valores → recargar → recuperar → comprobar SVG y DXF.

**Riesgos y mitigación**

- Bucles entre hidratación y autosave: usar flag `hydrating` y no guardar durante la carga.
- Conflictos entre pestañas: incluir `savedAt` y avisar si el borrador es más reciente.
- Crecimiento del almacenamiento: la configuración es pequeña; la imagen queda fuera.

**Esfuerzo:** M · **Dependencias:** P0-03.

---

### P0-03 · Validación y migración de importación

**Problema**

La importación es tolerante, pero aplica las secciones con `Object.assign` y solo sanea overrides. Un JSON con tipos o rangos incorrectos puede producir `NaN`, geometría inválida o una app rota. Tampoco se exige `format` ni se interpreta `version`.

**Objetivo**

Validar, reparar lo recuperable y rechazar lo estructuralmente inválido, manteniendo compatibilidad con JSON antiguos.

**Alcance**

- Incluye: validación de estructura, tipos, rangos y enums.
- Incluye: migraciones por versión.
- Incluye: informe de advertencias al usuario.
- No incluye: validación de significado geométrico (eso es P1-03).

**Enfoque**

1. Crear `src/model/configValidation.ts` con:

   ```ts
   validateConfig(raw: unknown): {
     config: BlueprintConfig;
     warnings: string[];
     errors: string[];
   }
   ```

2. Derivar rangos y opciones de `PARAM_GROUPS` y `VARIANT_FIELDS` para no duplicar la tabla.
3. Reglas:
   - Secciones desconocidas: ignorar.
   - Números no finitos o fuera de rango: usar default o clampear, con advertencia.
   - Enums inválidos: usar default, con advertencia.
   - Placements/visibilidad de piezas inexistentes: descartar.
   - Overrides: pasar por `sanitizeOverrides`.
   - `extraParts`: validar patrón de instancia y unicidad.
   - `groups`: validar que tengan al menos dos piezas existentes.
4. Registrar migraciones:

   ```ts
   const migrations: Record<number, (raw: unknown) => unknown> = {
     1: identity,
     // 2: ...
   };
   ```

5. Mantener la migración de `extraPipes` de la fase 21.
6. Actualizar `importJson` para usar el validador y devolver advertencias.
7. Reemplazar el `alert` único por un resumen legible: errores bloqueantes y advertencias reparadas.

**Archivos candidatos**

- `src/model/configValidation.ts` (nuevo)
- `src/utils/exportBlueprint.ts`
- `src/components/ui/TopToolbar.tsx`
- `src/model/defaults.ts`
- `src/model/paramSchema.ts`
- `src/model/overrides.ts`

**Criterios de aceptación**

- [ ] Un JSON actual válido se importa sin cambios.
- [ ] Un JSON de la fase 21 con `extraPipes` se migra a los tres tramos.
- [ ] Un JSON sin `flatHeadThickness` recibe el default.
- [ ] Tipos incorrectos no generan `NaN` ni rompen el render.
- [ ] Valores fuera de rango se corrigen con advertencia.
- [ ] Overrides y placements huérfanos se descartan.
- [ ] JSON malformado se rechaza con mensaje claro.
- [ ] El informe de advertencias es visible y no bloquea la app.

**Verificación**

- Fixtures: JSON actual, JSON antiguo, JSON incompleto, JSON con tipos erróneos, JSON con rangos extremos, JSON malformado.
- Pruebas unitarias de `validateConfig`.
- Prueba manual de importación y exportación posterior.

**Riesgos y mitigación**

- Un validador demasiado estricto rechaza archivos válidos: probar con fixtures reales del proyecto.
- Duplicación de rangos: derivar de `PARAM_GROUPS`.
- Migraciones futuras: dejar el registro preparado y documentar cada versión.

**Esfuerzo:** M · **Dependencias:** ninguna.

---

### P1-01 · Vínculo tanque–accesorios

**Problema**

Los accesorios no se vinculan a las copias del tanque. Al duplicar un tanque, la boquilla, tubería y actuador quedan en el original. Si el tanque copia cambia de diámetro, los accesorios no se adaptan. Para producir variantes masivas hay que mover todo a mano.

**Objetivo**

Permitir que un conjunto tanque–accesorios se duplique y se mueva como una unidad, y opcionalmente que los accesorios sigan los cambios de geometría del tanque padre.

**Alcance**

- Etapa A: duplicar conjunto y agrupar automáticamente.
- Etapa B: vínculo vivo padre–hijo, opt-in.
- No incluye: vínculo automático por defecto ni herencia de metadata.

**Modelo de datos propuesto**

```ts
interface BlueprintConfig {
  // ...
  links?: Record<PartId, PartId>; // hijo -> padre
}
```

- `links` se guarda en el JSON, entra en undo y se valida.
- Solo un tanque puede ser padre de accesorios.
- No se permiten ciclos.
- Borrar el padre desvincula a los hijos, no los borra en silencio.

**Enfoque etapa A · Duplicar conjunto**

1. Añadir acción `duplicateAssembly(part, includeLinked)`.
2. Al duplicar un tanque, ofrecer:
   - **Duplicar solo**
   - **Duplicar con accesorios**
3. Crear las copias con el offset por tipo ya existente.
4. Crear un grupo automático con todas las copias para que se muevan juntas; `Alt` sigue permitiendo mover una sola.
5. No hay dependencia viva: cambiar el diámetro del tanque copia no redimensiona los accesorios.

**Enfoque etapa B · Vínculo vivo**

1. Resolver la escena del padre y usarla como base para el hijo.
2. Componer el transform del padre con el del hijo en cada vista.
3. Cachear por firma de padre + hijo.
4. Añadir selector **Vincular a** en el inspector.
5. Mostrar jerarquía en el árbol de componentes.
6. Validar ciclos y padres inexistentes.

**Archivos candidatos**

- `src/types/blueprint.types.ts`
- `src/model/defaults.ts`
- `src/model/partIds.ts`
- `src/model/overrides.ts`
- `src/store/useBlueprintStore.ts`
- `src/utils/partScene.ts`
- `src/utils/geometry.ts`
- `src/components/views/ViewAssemblage.tsx`
- `src/components/canvas/MovablePart.tsx`
- `src/components/ui/SidebarInspector.tsx`
- `src/components/ui/ComponentTree.tsx`
- `src/utils/exportBlueprint.ts`
- `src/utils/dxf.ts`

**Criterios de aceptación**

- [ ] Duplicar un tanque con accesorios crea copias desplazadas en las tres vistas.
- [ ] El conjunto se mueve junto; `Alt` permite mover una pieza.
- [ ] En etapa B, mover o redimensionar el tanque padre actualiza los accesorios vinculados.
- [ ] Desvincular restaura el comportamiento independiente.
- [ ] Los ciclos se rechazan con un mensaje claro.
- [ ] El JSON conserva y restaura los vínculos.
- [ ] El DXF usa la misma resolución de vínculos que el SVG.

**Verificación**

- Pruebas de duplicación y conteo de copias.
- Prueba de movimiento del padre con hijo vinculado.
- Prueba de cambio de diámetro del padre.
- Prueba de ciclo A→B→A.
- Prueba de ida y vuelta JSON.

**Riesgos y mitigación**

- Composición de transforms compleja: empezar por etapa A, que no toca el render.
- Acoplamiento excesivo: vínculo opt-in y posibilidad de desvincular.
- Borrado accidental: confirmar y desvincular, no borrar en cascada.

**Esfuerzo:** L · **Dependencias:** P1-02a (registro de piezas) para que el vínculo no dependa de listas dispersas.

---

### P1-02 · Catálogo y registro de accesorios

**Problema**

El catálogo es corto y agregar una pieza obliga a tocar muchas listas y switches: `BasePartId`, `ALL_PART_IDS`, `INSTANCE_OFFSET_MM`, `PART_LABELS`, `PARAM_GROUPS`, `VARIANT_FIELDS`, la paleta, los iconos, `ViewAssemblage` y `dxf.ts`. Eso desincentiva la ampliación y aumenta el riesgo de inconsistencias.

**Objetivo**

Centralizar la definición de cada pieza en un registro y añadir un primer grupo de accesorios de alto valor sin duplicar lógica.

**Alcance**

- P1-02a: refactor de registro sin cambio visual.
- P1-02b: 3–4 accesorios nuevos.
- No incluye: CAD genérico ni entidades libres.
- No incluye: catálogo industrial completo en la primera entrega.

**Enfoque P1-02a · Registro**

1. Crear `src/model/partRegistry.ts` con:

   ```ts
   interface PartDefinition {
     id: BasePartId;
     label: string;
     instanceable: boolean;
     offset: number;
     defaults: unknown;
     fields: FieldDef[];
     variants: VariantFieldDef[];
     icon: string;
     renderer: PartRendererId;
     dxf: (ctx: DxfPartContext) => void;
   }
   ```

2. Derivar de ahí `ALL_PART_IDS`, `PART_LABELS`, `PART_ORDER`, `INSTANCE_OFFSET_MM`, `PARAM_GROUPS` y `VARIANT_FIELDS`, manteniendo los exports actuales por compatibilidad.
3. Reemplazar el `switch` de `ViewAssemblage` por un mapa de renderizadores.
4. Reemplazar los bloques repetidos de `dxf.ts` por el `dxf` de cada definición.
5. Verificar que SVG y DXF no cambian antes/después del refactor.

**Enfoque P1-02b · Accesorios nuevos**

Prioridad recomendada, sujeta a D6:

1. **Registro de hombre (`manway`)**: cuello y brida en frontal/lateral; círculo en planta; parámetros de diámetro y elevación.
2. **Boquilla lateral (`sideNozzle`)**: elevación, azimuth, cuello y brida; posición en planta y alzado.
3. **Instrumento (`instrument`)**: manómetro con vástago y dial; símbolo simple y legible.
4. **Oreja de izaje (`liftingLug`)**: terminada en P1-07 con formas, copias y DXF.
5. **Tapón de drenaje (`drainPlug`)**: terminado en P1-08 con medida comercial de rosca; el venteo sigue opcional.

Cada accesorio debe tener defaults, campos, variantes si aplica, icono, render SVG, render DXF y pruebas.

**Archivos candidatos**

- `src/model/partRegistry.ts` (nuevo)
- `src/components/parts/partRenderers.tsx` (nuevo)
- `src/model/paramSchema.ts`
- `src/model/defaults.ts`
- `src/model/partIds.ts`
- `src/model/partIcons.ts`
- `src/components/parts/*`
- `src/components/views/ViewAssemblage.tsx`
- `src/utils/dxf.ts`
- `README.md`

**Criterios de aceptación**

- [ ] Agregar una pieza nueva requiere solo su definición, su componente y su DXF, sin editar switches.
- [ ] La paleta, el árbol, el inspector, la visibilidad, las copias y los overrides se generan desde el registro.
- [ ] Las piezas nuevas se exportan a SVG, PNG y DXF.
- [x] Las orejas de izaje dejan de ser un detalle hardcodeado y son seleccionables/exportables.
- [ ] El refactor no cambia el SVG ni el DXF de los presets existentes.

**Verificación**

- Snapshot SVG/DXF antes y después del refactor.
- Prueba de alta de una pieza ficticia en el registro.
- Prueba de copia, override y ocultamiento de cada accesorio nuevo.

**Riesgos y mitigación**

- Refactor amplio: hacerlo en una fase sin cambio visual y con snapshots.
- Crecimiento del catálogo: priorizar 3–4 piezas y ampliar por demanda.
- Complejidad de símbolos: empezar con representaciones esquemáticas coherentes con el estilo actual.

**Esfuerzo:** L · **Dependencias:** D1, D6.

---

### P1-03 · Validación geométrica y escala

**Problema**

No hay validación de que la geometría sea posible o entre en la hoja. La boquilla horizontal puede quedar fuera del cuerpo; un tanque grande puede salirse del marco; no hay avisos. La escala es fija y `scaleLabel` es texto libre.

**Objetivo**

Detectar geometrías inválidas o fuera de hoja, avisar con claridad y evitar que el usuario exporte un plano engañoso.

**Alcance**

- Incluye: auditoría de escena y avisos no bloqueantes.
- Incluye: límites dinámicos para la boquilla horizontal.
- Incluye: decisión D2 sobre escala fija vs auto-ajuste.
- No incluye: detección de colisiones entre todas las piezas en una primera versión.

**Enfoque**

1. Crear `src/utils/sceneAudit.ts`:

   ```ts
   interface SceneIssue {
     severity: 'warning' | 'error';
     code: string;
     message: string;
     part?: PartId;
   }

   auditScene(config, scene, sheet): SceneIssue[]
   ```

2. Validaciones iniciales:
   - Boquilla horizontal dentro del rango axial del cuerpo/tapas.
   - Elevación vertical dentro del cuerpo.
   - Tubería entre piso y parte superior.
   - Extensión total del dibujo contra el marco interior de la hoja.
   - Placements que saquen una pieza del área útil (aproximación por anclaje).
   - Escala/rotación fuera de rango.
3. Mostrar los avisos en el inspector y en un panel de problemas.
4. Para la boquilla horizontal, calcular el rango válido y usarlo como `min`/`max` del slider, o clampear con aviso.
5. Si D2 elige auto-ajuste, introducir una escala de hoja derivada y pasarla por `viewPoint`, placements y DXF en una fase separada. Si no, mantener 1:4 y avisar.

**Archivos candidatos**

- `src/utils/sceneAudit.ts` (nuevo)
- `src/components/ui/SidebarInspector.tsx`
- `src/components/ui/TopToolbar.tsx`
- `src/components/views/ViewAssemblage.tsx`
- `src/store/useBlueprintStore.ts`
- `src/utils/geometry.ts`
- `src/utils/dxf.ts`

**Criterios de aceptación**

- [ ] El preset de plantilla no genera avisos.
- [ ] Un tanque horizontal con boquilla en el extremo máximo avisa o se limita.
- [ ] Un modelo que excede el marco muestra un aviso claro.
- [ ] Los avisos no bloquean la edición ni la exportación, salvo errores graves.
- [ ] El DXF y el SVG reflejan la misma geometría validada.

**Verificación**

- Pruebas unitarias de `auditScene` con casos válidos y límite.
- Prueba manual de sliders extremos.
- Prueba de exportación con aviso activo.

**Riesgos y mitigación**

- Falsos positivos: usar severidades y mensajes específicos.
- Auto-ajuste costoso: no incluirlo en la primera entrega sin D2.
- Bounds aproximados: empezar por anclajes y extensiones conocidas, no por intersección exacta.

**Esfuerzo:** M · **Dependencias:** P0-01, D2.

---

### P1-05 · Pruebas de modos y orientación de hoja

**Problema**

La hoja tiene tres estilos (`iso`, `simple`, `template`) y dos orientaciones (vertical y apaisada). Las vistas, cotas, globos, leyendas y bloque de títulos se recolocan con `sheetLayout`, pero no existe una matriz de pruebas que confirme que al cambiar de estilo u orientación nada se obstruye ni queda fuera del marco.

**Objetivo**

Cubrir las combinaciones de estilo × orientación × orientación del tanque (parado/acostado) con revisión visual y comprobaciones automáticas, y corregir desbordes o solapamientos.

**Alcance**

- Incluye: los tres estilos de hoja en vertical y apaisada, con el tanque parado y acostado.
- Incluye: vistas frontal, lateral y superior; cotas, globos, rótulos de vista y bloque de títulos.
- Incluye: cambio en vivo de estilo y orientación sin recargar ni perder el estado.
- No incluye: auto-ajuste de escala (eso es P1-03 y D2).

**Enfoque**

1. **Matriz de prueba:** `iso`, `simple` y `template` × `portrait` y `landscape` × tanque `vertical` y `horizontal` (12 combinaciones).
2. **Comprobaciones automáticas:** ningún globo fuera del marco interior; cajas de las tres vistas sin solaparse; rótulos y bloque de títulos completos; sin errores de consola.
3. **Revisión visual:** captura de cada combinación y ajuste de márgenes, offsets de plantilla y posición de globos cuando haga falta.
4. **Cambio en vivo:** alternar estilo y orientación sin recargar y verificar que no quedan restos de la hoja anterior.

**Criterios de aceptación**

- Las tres vistas caben dentro del marco interior en las 12 combinaciones.
- Ningún globo se dibuja fuera de la hoja ni sobre el cuerpo del tanque.
- Los rótulos de vista y el bloque de títulos no se recortan.
- El cambio de modo u orientación no requiere recargar ni deja geometría obsoleta.

**Esfuerzo:** M · **Dependencias:** P1-04.

**Pasada de validación · 2026-12-01**

Se ejecutó la matriz completa (12 combinaciones) en el navegador y se corrigieron los desbordes y las obstrucciones detectadas.

Corregido:

- `ViewAssemblage` deriva el desplazamiento de la plantilla desde `sheetLayout(...)` en lugar de una tabla duplicada. Contenido, rótulo y zona de soltado usan el mismo anclaje, también con el tanque acostado.
- Se retiró la tabla de datos del filtro de la plantilla técnica: el filtro salió del alcance y esos datos ya viven en **Datos de la hoja**. Las vistas usan el ancho liberado (vertical: `380/680/400`; apaisada: `450/870/580`) sin invadir el cajetín.
- Plantilla técnica apaisada: la vista superior quedó abajo a la izquierda (anclaje `580, 820`, rótulo en `672`). No toca el bloque de títulos.
- ISO y simple apaisada: frontal y lateral suben a `baseY 640`; la vista superior baja a `baseY 845` con rótulo en `700`. La cota superior deja de salir del marco inferior.
- `layoutBalloons()` acepta `keepOut` y evita el cuerpo del tanque en SVG y DXF. Los globos de boquillas y tuberías en la vista superior ya no caen sobre el cuerpo.
- El título heredado `TANQUE DE FILTRACIÓN NEUMÁTICA` se migra a `TANQUE DE PROCESO` al cargar configuraciones antiguas; los presets dejaron de mencionar filtración.

Verificado:

- Cuerpos de las tres vistas dentro del marco interior en las 12 combinaciones, sin solape cuerpo-cuerpo.
- Globos, rótulos y cajetín sin obstrucciones; sin errores de consola.
- El globo del propio tanque queda fuera de su cuerpo (esquina exterior) en las 12 combinaciones.
- `npm run build`, `npm run lint` y `npm run test` (59 pruebas) pasan.

Nota de mantenimiento: el chequeo por cajas contenedoras marca solapes `front/top` y `front/side` porque incluye rótulos y globos de la misma vista; el criterio válido es cuerpo contra cuerpo, que no presenta solapes.

**Corrección del arrastre del fondo · 2026-12-01**

- Se corrigió el arrastre del fondo en hoja **simple**: el fondo completo de la hoja se anidaba en un `<g className="bp-part">`, que el viewport excluye del pan (`panning.excluded`). Ahora usa la clase propia `bp-sheet-meta`, así el arrastre del fondo desplaza la vista en el modo simple. En `iso` y `template` el fondo no está en `bp-part`, por lo que ya se podían desplazar.

**Corrección del arrastre del fondo · 2026-12-01 (segunda pasada)**

- Se corrigió el mismo problema en la hoja **TÉCNICA**: el fondo completo (`bp-tpl-bg`) seguía anidado en `<g className="bp-part">` dentro de `TemplateSheet`. Ahora usa `bp-sheet-meta` también. Con esto, en las tres hojas (`iso`, `simple`, `template`) el arrastre del fondo desplaza la vista correctamente; en ISO ya estaba limpio.

**Mejora pendiente de UI (reportada por el usuario)**

- Las opciones o texto se ocultan/choquean con otros elementos en algunos modos (posible superposición de bloques de paneles o labels al cambiar modo); registrada como mejora de usabilidad para revisar con el usuario.

---

### P1-06 · Modo cilindro paramétrico por medidas y ángulos

**Problema**

El editor es principalmente de modo libre: se arrastran piezas y se colocan con offsets. Para un plano profesional no basta: se necesita un flujo donde el cilindro se cree con **puras medidas y ángulos en grados** (diámetro, espesor, altura, ángulos de cónica/tapa/boquilla/cuerpo, desarrollos como 360° y 90°), sin tocar la geometría por arrastre.

**Objetivo**

Ofrecer una opción aparte del modo libre, **"Cilindro"**, que genera el mismo plano a partir de parámetros numéricos con ángulos en grados y muestre los derivados para plantilla profesional.

**Alcance**

- Incluye: cuerpo (Ø exterior, espesor, altura de cilindro, estilo de cuerpo, ángulo/conicidad), tapas (estilos, relación de abombado, ángulo de tapa cónica, espesor de tapa plana), boquilla (ángulo, elevación, cuello, brida, pernos), bajada inferior (elevación, tubo, separación), rieles y visibilidad de accesorios.
- Incluye: derivados profesionales (`Bint`, `Dext`, `tt`, `h`, altura total, desarrollo de cilindro = π·Ø, línea neutra = π·(Ø−espesor), sector de 360°/90° → longitud de arco).
- Incluye: salida directa a los mismos parámetros del modelo (`tank`, `upperNozzle`, `lowerLoop`, `structure`) y a `metadata.sheetMode`.
- No incluye: CAD libre por entidades, plegado con tolerancias reales de bend, pesos con materiales concretos, aceros ni grados de soldadura.

**Enfoque evaluado**

1. **Matemática pura:** `src/utils/cylinderTemplate.ts` — ángulos ↔ relaciones (`coneRatio = cot(θ/2)`, conicidad del cuerpo por ángulo y altura/radio), métricas derivadas del `Scene`.
2. **UI:** `src/components/ui/CylinderWizard.tsx` — panel con inputs de medidas/ángulos, derivados y toggles de accesorios; escribe vía `setField`/`setVariant`.
3. **Modo:** estado de UI `editorMode: 'free' | 'cylinder'` en el store, sin tocar `BlueprintConfig`.
4. **Acceso:** botones LIBRE/CILINDRO en el `TopToolbar`; el panel del cilindro sustituye a la paleta en el panel izquierdo del `BlueprintViewport`.

**Criterios de aceptación**

- El cilindro se genera por medidas y ángulos sin arrastre.
- Los derivados (incluido el desarrollo 360° y su sector) son correctos y están en pruebas.
- El mismo motor (`buildScene`) alimenta la vista; no hay segundo motor.
- `npm run build`, `npm run lint` y `npm run test` pasan; `PENDIENTES_Y_PLAN.md` y `README.md` se actualizan.

**Alcance ampliado · respuesta del usuario (2026-12-01)**

- El modo cilindro debe permitir **agregar componentes como atributos**: etiqueta con número, ángulo en grados y distancia medida (p. ej. para la tapa inferior o superior), con posibilidad de distancia entre componentes o de distancia del componente a la base/tapa.
- El alcance previsto se amplía a **todo el subconjunto del cilindro** (cuerpo, tapas, boquilla, actuador, bajadas, rieles) mediante estos atributos.
- Los componentes agregados se guardarán en un **subconjunto local del modo cilindro** (`editorMode === 'cylinder'`), sin mezclar con la configuración global del modo libre.

**Diseño propuesto para el alcance ampliado**

1. `cylinderComponents: CylinderComponentSpec[]` como estado de UI del modo cilindro (fuera de `BlueprintConfig` para no romper compatibilidad).
2. `CylinderComponentSpec`: `id` (cuerpo/tapa inferior/tapa superior/boquilla/actuador/baja/rieles), `label`, `angleDeg`, `distanceFromBaseMm`, `distanceToReferenceMm` (p. ej. tanque/tapa base), opcional `betweenMm`.
3. El panel del cilindro expone el alta de componentes: se generan los atributos de distancia/ángulo y se aplican a la escena vía la misma configuración global del motor.

**Esfuerzo:** L · **Dependencias:** P1-02a.

**Avances · 2026-12-01**

- Implementado: `src/utils/cylinderTemplate.ts` (ángulos ↔ relaciones, desarrollo por sector, métricas) y pruebas en `src/utils/cylinderTemplate.test.ts` (4 pruebas nuevas; suite en 63).
- Implementado: `src/components/ui/CylinderWizard.tsx` (panel con cuerpo, tapa, boquilla, bajada, plantilla, accesorios), estado UI `editorMode` en el store y botones **LIBRE/CILINDRO** en el toolbar.
- Verificación en navegador: el panel abre desde el modo libre, muestra derivados correctos (Ø exterior 650, línea neutra 647.5, desarrollo 2042.04, altura total 1632) y actualiza el sector a 90° mostrando desarrollo 510.51 mm.
- Verificación en navegador (2026-12-01): alta de componente OK — se agregó `BOQ-01 · Boquilla · Ángulo 90° · Distancia 1450 mm`; sin errores de consola y al volver a **Libre** se restauró el inspector.

**Pendiente**

- Recorrer manualmente las 12 combinaciones con el modo cilindro abierto y cerrar.
- Aplicar los componentes agregados como piezas/vistas vía la misma configuración global (siguiente paso del diseño ampliado).

---

### P1-07 · Orejas de izaje como componente independiente

**Problema**

El tanque dibuja su cuerpo y sus tapas, pero las **orejas/argollas de izaje** que se sueldan al casco —usadas para colgar, mover o izar el tanque— no existen como pieza. En las fotos de referencia aparecen como placas triangulares con un ojo pasante; el usuario quiere además otras formas de placa (circular, cuadrada, media luna, etc.). Hoy esas formas sólo podrían simularse cambiando el contorno del tanque, lo que no representa una pieza separada ni permite varias orejas.

**Objetivo**

Agregar una pieza **instanciable** «Oreja de izaje» (*lifting lug / padeye*) con forma exterior configurable, ojo pasante, espesor y posición por ángulo/distancia, visible en las tres vistas, coherente en SVG/PNG/DXF y persistente en el JSON.

**Alcance**

- Incluye formas exteriores: **triangular** (default), **circular**, **cuadrada/rectangular**, **media luna** (placa cerrada de dos arcos), **aro abierto (C)**, **elíptica** y **poligonal**.
- Incluye: diámetro de ojo pasante, tamaño exterior, espesor de placa, elevación/distancia desde la base, ángulo alrededor del tanque (0–360°), cara `radial`/`tangencial`, radio de esquina y número de lados.
- Incluye: varias copias (`liftingLug#2`, …) con ángulo y forma propios mediante overrides; visibilidad, placements, globos, etiquetas, undo y JSON.
- Incluye: proyección en planta, frontal y lateral con líneas ocultas del ojo según la vista; dibujante DXF.
- Incluye: alta desde el panel Cilindro con número/etiqueta/ángulo/distancia, reutilizando el flujo de `AddComponentForm`.
- No incluye: cálculo resistente, normas de izaje (ASME/EN), ganchos, eslingas, modelado 3D, chaflanes ni símbolos de soldadura.

**Modelo de datos propuesto**

1. Nueva sección `liftingLug: LiftingLugConfig` en `BlueprintConfig`:
   - `size` (mm), `holeDiameter` (mm), `plateThickness` (mm).
   - `elevationFromBase` (mm): altura sobre el eje; en tanque acostado se mide a lo largo del eje.
   - `angleDeg` (0–360): posición alrededor del cuerpo.
   - `face`: `radial` (placa perpendicular al radio) | `tangential`.
   - `cornerRatio`, `polygonSides`, `crescentRatio` para las formas que lo usen.
2. `VariantOptions.liftingLug.shape`: `triangular | circular | square | crescent | openRing | elliptical | polygonal`.
3. `BasePartId += 'liftingLug'`; se hereda en `InstanceablePartId` y `PartInstanceId` admite `liftingLug#n`.
4. `OverridableSection += 'liftingLug'` y `PartOverrides.liftingLug` para que cada copia tenga su propia forma/ángulo/medidas.
5. `defaults.ts` + `configValidation.ts`: default y migración; un JSON viejo sin `liftingLug` se completa sin romper y las piezas retiradas se siguen ignorando.

**Geometría y vistas**

- `buildScene` calcula el anclaje sobre el casco: centro 3D, normal radial, tangente y eje del tanque; la oreja se modela como placa plana de espesor `t` con contorno y ojo.
- **Planta:** con cara radial se ve el canto (rectángulo `t × size`); con cara tangencial se ve la placa y el ojo (círculo/elipse).
- **Frontal/lateral:** la placa se ve de frente en una vista y de canto en la otra según `angleDeg` y la orientación del tanque; el ojo usa línea oculta cuando su eje no mira al observador.
- Reutiliza `viewPoint`, `shapePath` y el patrón de `TankVessel`; **no se crea un segundo motor**.
- `placement = anclaje + offset`; `visibility` sigue siendo la única fuente de presencia.

**UI y registro**

- `partRegistry`: `id: 'liftingLug'`, etiqueta «Oreja de izaje», `instanceable: true`, campos numéricos y variante de forma.
- Renderer `src/components/parts/LiftingLug.tsx` + entrada en `PART_RENDERERS`.
- Inspector: campos numéricos y selector de forma; paleta y árbol funcionan como el resto.
- Panel Cilindro: alta con número, etiqueta, ángulo y distancia; `angleDeg` y `elevationFromBase` alimentan la configuración global/override.

**DXF y etiquetas**

- `dxfPartDrawers`: contorno, ojo y canto con las mismas capas/estilos que el resto.
- Globos con `layoutBalloons()` y `keepOut` existentes; exportaciones pasan por `buildScene()`.

**Fases**

1. **F1 · Modelo:** tipos, defaults, validación/migración, registro, renderer mínimo (triangular) y anclaje. Pruebas unitarias.
2. **F2 · Vistas:** proyección planta/frontal/lateral, ojo y líneas ocultas; visibilidad, placements y globos.
3. **F3 · Formas:** circular, cuadrada, media luna, C, elíptica y poligonal; espesor, ángulo y cara.
4. **F4 · Integración:** panel Cilindro, presets, DXF, README; matriz de 12 combinaciones y cierre.

**Criterios de aceptación**

- Se agregan 2+ orejas con ángulos distintos y se ven correctamente en las tres vistas, sin NaN ni saltos.
- Cambiar forma, tamaño, ojo, espesor o ángulo actualiza la escena y el DXF.
- Undo/redo, round-trip de JSON y JSON viejo sin `liftingLug` funcionan.
- Globos, visibilidad y etiquetas se comportan como en las demás piezas.
- `npm run build`, `npm run lint` y `npm run test` en verde; README y este plan actualizados.

**Decisiones cerradas**

1. Nombre visible: **«Oreja de izaje»**.
2. La oreja se **suelda al casco con cara radial**; la variante `tangential` queda como opción secundaria.
3. **«Media luna»** = placa cerrada de dos arcos; **«aro abierto (C)»** es una variante aparte sin ojo.
4. Las copias se colocan **a mano con ángulo propio** y además existe el comando **«N orejas equidistantes»** (1–8, en una sola entrada de Undo).

**Registro de avance (2026-12-02)**

- Implementado: tipos `LiftingLug*`, `BasePartId`, variante de forma, sección editable y override por copia.
- `utils/liftingLug.ts` construye la placa, el ojo, las caras ±t/2, la línea de soldadura y las 7 formas; `buildScene()` expone `scene.lug` y `partAnchor('liftingLug')` usa el centro del ojo.
- Registro, icono, defaults (dos orejas sembradas a 0° y 180°), renderer SVG, dibujante DXF y comando equidistante conectados.
- Panel Cilindro: sección «Orejas de izaje» con forma, medidas y alta equidistante.
- Verificado en navegador: 2 orejas visibles, bbox 160 mm (40 px a 1:4) y ojo en frontal/lateral; espesor de 10 mm en planta; formas y copias actualizan el SVG; 0 errores de consola.
- Gate: `build` ✔, `lint` ✔, `test` ✔ (90 pruebas / 9 archivos, incluidas las de la oreja y el tapón).

**Esfuerzo:** M–L (1–2 sesiones) · **Dependencias:** P1-02a y P1-06 (alta de componentes).

---

### P1-08 · Tapón de drenaje con medida de rosca

**Problema**

El tanque no tenía una pieza que representara el **tapón roscado de la base** ni un atributo para su medida comercial de rosca. Sin ese dato, el plano no podía identificar si el drenaje es 1/2", 3/4", 1" o mayor, ni distinguir NPT de BSPP.

**Objetivo**

Agregar una pieza **instanciable** «Tapón de drenaje» anclada al casco, con medida de rosca visible en el inspector, el alta de componentes, las tres vistas y el DXF.

**Alcance**

- Medidas comerciales: **1/2", 3/4", 1", 1-1/4", 1-1/2" y 2"**; norma **NPT** (cónica) o **BSPP** (cilíndrica).
- Posición por **ángulo alrededor** (0° = +X, 90° = +Z) y **elevación desde la base**; longitud de la porción roscada.
- Cuerpo roscado, cabeza hexagonal, trazos esquemáticos de rosca y línea de centros en frontal, lateral, superior y DXF.
- Copias con rosca/posición propias mediante overrides; globos, etiquetas, visibilidad y Undo como el resto.
- No incluye: cálculo de rosca según norma, rosca helicoidal real, tapón ciego/venteo ni selección de material.

**Modelo de datos**

1. `drainPlug: DrainPlugConfig` con `threadSize`, `threadStandard`, `angleDeg`, `elevationFromBase` y `bossLength`.
2. `BasePartId += 'drainPlug'`; `OverridableSection` y `PartOverrides.drainPlug` para copias.
3. `utils/drainPlug.ts` deriva el diámetro exterior de la rosca desde una tabla de medidas comerciales; la etiqueta legible es `3/4" NPT`.
4. Default y migración: un JSON viejo sin `drainPlug` se completa con 3/4" NPT a 140 mm y sigue importando.

**UI y salidas**

- Registro con etiqueta **«Tapón de drenaje»**, icono, campos de selección y numéricos.
- Inspector generado desde el registro; el campo **Medida de rosca** aparece en los atributos de la pieza.
- Alta de componentes: tipo **Tapón de drenaje** con selector de rosca, número/etiqueta, ángulo y distancia.
- Panel Cilindro: sección propia con rosca, norma, ángulo, elevación y longitud, más «Agregar otro tapón».
- Renderer `DrainPlug.tsx` y dibujante DXF; el globo usa `partAnchor('drainPlug')`.

**Criterios de aceptación**

- Cambiar la medida de rosca cambia el diámetro del cuerpo y de la cabeza en SVG y DXF.
- Ángulo y elevación colocan el tapón sobre el casco sin NaN, también con el tanque acostado.
- Copia con rosca propia, round-trip de JSON y JSON viejo sin `drainPlug` funcionan.
- `build`, `lint` y `test` en verde; README y plan actualizados.

**Esfuerzo:** M · **Dependencias:** P1-02a y P1-06.

---

### P2-01 · Flujo por lote y biblioteca de planos

**Problema**

El flujo es de un solo plano: se ajusta, se exportan cuatro archivos con nombres fijos y se repite. No hay proyectos, pestañas, importación CSV ni duplicación en arreglo. Para 20 variantes el trabajo es manual y propenso a errores.

**Objetivo**

Permitir varios planos organizados, nombres de archivo únicos y generación de variantes por lote.

**Alcance**

- Incluye: nombres derivados de `drawingNumber`.
- Incluye: biblioteca local de proyectos.
- Incluye: duplicación en arreglo y duplicación de selección.
- Incluye: lote desde JSON; CSV opcional.
- No incluye: servidor, cuentas ni colaboración.

**Enfoque**

1. **Nombres únicos:** `buildExportName(metadata, ext)` con `drawingNumber` o `title`, revisión y sanitización. Usarlo en SVG, PNG, DXF y JSON.
2. **Biblioteca de proyectos:** IndexedDB con `{ id, name, updatedAt, config }`; acciones guardar, abrir, duplicar, renombrar y borrar. Integrar con el autoguardado de P0-02.
3. **Duplicación en arreglo:** seleccionar pieza, indicar cantidad y desplazamiento; crear instancias con placements. Si hay vínculo, usar P1-01.
4. **Duplicación de selección múltiple:** copiar todas las piezas seleccionadas con el mismo offset.
5. **Lote JSON:** aceptar un array de configuraciones parciales, validar cada una, mostrar vista previa y exportar secuencialmente.
6. **CSV opcional:** mapear columnas a campos; validar filas; reportar errores por fila.
7. **ZIP opcional:** solo si D7 lo aprueba; si no, descargas secuenciales con pausa y nombres únicos.

**Archivos candidatos**

- `src/utils/exportBlueprint.ts`
- `src/components/ui/TopToolbar.tsx`
- `src/components/ui/ProjectLibrary.tsx` (nuevo)
- `src/components/ui/BatchPanel.tsx` (nuevo)
- `src/store/useBlueprintStore.ts`
- `src/utils/autosave.ts`
- `src/model/configValidation.ts`

**Criterios de aceptación**

- [ ] Exportar 10 planos genera 10 nombres distintos y no sobrescribe.
- [ ] Guardar, cerrar y abrir un proyecto restaura la configuración completa.
- [ ] Duplicar en arreglo crea la cantidad solicitada con offsets correctos.
- [ ] Un lote con filas inválidas reporta el error y no bloquea las válidas.
- [ ] La UI no se congela durante el lote.

**Verificación**

- Pruebas de sanitización de nombres.
- Prueba de biblioteca: guardar/abrir/duplicar/borrar.
- Prueba de lote con 3 configuraciones.
- Prueba manual de descargas múltiples en Chrome y Safari.

**Riesgos y mitigación**

- Bloqueo de descargas múltiples: descargas secuenciales con gesto de usuario o ZIP.
- Cuota de IndexedDB: manejar errores y ofrecer exportar JSON.
- Ambigüedad de CSV: empezar por JSON y añadir CSV después.

**Esfuerzo:** L · **Dependencias:** P0-02, P1-01.

---

### P2-02 · Ayuda integrada y offline/PWA

**Problema**

No hay ayuda dentro de la app, solo README y tooltips. La tipografía se carga desde Google Fonts y no hay service worker ni manifest. La app funciona sin backend, pero no es una aplicación offline instalable y confiable.

**Objetivo**

Hacer que la app explique su uso por sí misma y funcione sin red después de la primera carga.

**Alcance**

- Incluye: fuente autoalojada.
- Incluye: PWA con cache del build.
- Incluye: panel de ayuda con primeros pasos, atajos, exportación, offline y recuperación.
- No incluye: videotutoriales ni documentación externa obligatoria.

**Enfoque**

1. **Fuente:** descargar Manrope en `public/fonts`, declarar `@font-face` en `src/index.css` y eliminar los enlaces a Google Fonts de `index.html`.
2. **PWA:** usar `vite-plugin-pwa` (D5-A) o service worker manual (D5-B). Cachear app shell, JS, CSS, fuentes y favicon. Estrategia `autoUpdate` y aviso de nueva versión.
3. **Panel de ayuda:** botón `?` en la barra y atajo `F1` o `?`; pestañas:
   - Primeros pasos.
   - Atajos de teclado.
   - Cómo exportar SVG/PNG/DXF/JSON.
   - Qué hacer sin internet.
   - Recuperación de sesión.
4. **Estados vacíos:** mensaje inicial en lienzo en blanco con la primera acción sugerida.
5. **Accesibilidad:** foco atrapado en el modal, cierre con `Esc`, etiquetas `aria`.

**Archivos candidatos**

- `index.html`
- `src/index.css`
- `public/fonts/*` (nuevo)
- `vite.config.ts`
- `src/components/ui/HelpPanel.tsx` (nuevo)
- `src/components/ui/TopToolbar.tsx`
- `src/App.tsx`
- `README.md`

**Criterios de aceptación**

- [ ] La app carga y se ve correctamente sin conexión después de la primera visita.
- [ ] No hay peticiones de fuentes a Google en runtime.
- [ ] El panel de ayuda se abre con `?`/`F1` y con el botón.
- [ ] Los atajos listados coinciden con los implementados.
- [ ] El service worker se actualiza sin dejar una versión vieja atrapada.
- [ ] El panel es usable con teclado.

**Verificación**

- DevTools → Application → Service Workers → Offline; recargar.
- Revisar Network sin peticiones externas.
- Prueba de foco y `Esc`.
- Lighthouse PWA opcional.

**Riesgos y mitigación**

- Cache obsoleta: versionar y usar `autoUpdate`.
- Complejidad del service worker manual: preferir el plugin si D5 lo aprueba.
- Ayuda desactualizada: incluir el panel en la definición de terminado de cada fase.

**Esfuerzo:** M · **Dependencias:** D5.

---

### P2-03 · Pruebas automatizadas

**Problema**

No hay script de test. La geometría, las cotas y la importación son lógica pura y crítica, pero no tienen red de seguridad. El desajuste de cotas es exactamente el tipo de regresión que una prueba detectaría.

**Objetivo**

Incorporar pruebas unitarias rápidas y deterministas para geometría, cotas, importación, overrides, autosave y vínculos.

**Alcance**

- Incluye: Vitest para lógica pura.
- Incluye: fixtures de JSON.
- Incluye: pruebas de dimensiones y escenas.
- No incluye: E2E completo en la primera entrega; se puede añadir Playwright después.

**Enfoque**

1. Añadir `vitest` y scripts:
   - `npm run test`
   - `npm run test:run`
2. Estructura de pruebas junto al código (`*.test.ts`) o en `tests/`.
3. Casos mínimos:
   - `buildScene` para todos los presets: sin `NaN`, valores clave estables.
   - `headHeight`/`headCurve`/`bodyOutline` para todas las variantes.
   - `buildTemplateDimensions`: longitud medida contra rótulo en vertical y horizontal.
   - `validateConfig`: JSON actual, antiguo, incompleto, inválido.
   - `sanitizeOverrides`: huérfanos, rangos, orientación.
   - `autosave`: round-trip y cuota simulada.
   - `links`: ciclo, movimiento de padre, desvinculación.
   - Nombres de exportación y sanitización.
4. Fixtures en `tests/fixtures/`.
5. Añadir `npm run test` a la definición de terminado.

**Archivos candidatos**

- `package.json`
- `vite.config.ts` o `vitest.config.ts` (nuevo)
- `src/**/*.test.ts`
- `tests/fixtures/*.json`

**Criterios de aceptación**

- [ ] `npm run test` pasa en local sin red.
- [ ] Las pruebas de cotas fallan si se vuelve a introducir el desajuste actual.
- [ ] Las pruebas de importación cubren al menos cinco fixtures.
- [ ] La suite completa tarda menos de 10 segundos.
- [ ] `npm run build` y `npm run lint` siguen pasando.

**Verificación**

- Ejecutar la suite antes y después de cada P0/P1.
- Comprobar que una modificación deliberada en una cota hace fallar el test.

**Riesgos y mitigación**

- Snapshots frágiles: preferir aserciones numéricas a snapshots completos.
- Pruebas que dependen del DOM: mantener la lógica pura separada de React.
- Cobertura aparente: priorizar casos de borde reales, no solo “renderiza”.

**Esfuerzo:** M, continuo · **Dependencias:** ninguna; debe empezar en la fase 0.

---

## 6. Secuencia de ejecución

| Fase | Contenido | Salida | Puerta |
|---|---|---|---|
| 0 · Preparación | Cerrar D1–D7; instalar Vitest; snapshots base de SVG/DXF; fixtures de importación. | Suite mínima y línea base visual. | D1–D7 aprobadas. |
| 1 · Corrección crítica | P0-01 → P0-03 → P0-02. | Cotas correctas, importación segura y autoguardado. | P0 completo y probado. |
| 2 · Modelo y accesorios | P1-02a → P1-02b → P1-01A → P1-01B → P1-03. | Registro, catálogo mínimo, conjuntos y validación. | Revisión de alcance del catálogo. |
| 3 · Escala y offline | P2-01 → P2-02 → cobertura final P2-03. | Lotes, biblioteca, PWA y ayuda. | Prueba offline y de lote. |

### Orden recomendado dentro de la fase 1

1. **P0-01** primero: es el hallazgo de mayor riesgo técnico y no depende de nada.
2. **P0-03** después: el validador será usado por el autoguardado.
3. **P0-02** al final: se apoya en el validador y necesita pruebas de recarga.

### Orden recomendado dentro de la fase 2

1. **P1-02a** (registro) antes de agregar accesorios o vínculos.
2. **P1-02b** (3–4 accesorios) con el registro ya estable.
3. **P1-01A** (duplicar conjunto) antes del vínculo vivo.
4. **P1-01B** (vínculo vivo) solo si la etapa A no alcanza.
5. **P1-03** al final, porque valida el catálogo y los vínculos ya existentes.

---

## 7. Definición de terminado global

Un pendiente se considera terminado cuando:

- [ ] `npm run build` pasa.
- [ ] `npm run lint` pasa.
- [ ] `npm run test` pasa y cubre el cambio.
- [ ] La geometría sigue saliendo de `buildScene()`; no hay un segundo motor.
- [ ] Los placements siguen siendo offsets respecto al anclaje.
- [ ] `visibility` sigue siendo la única fuente de presencia.
- [ ] La foto de referencia sigue fuera de undo, JSON y exportaciones.
- [ ] Un JSON antiguo se importa correctamente.
- [ ] SVG, PNG y DXF son coherentes.
- [ ] La verificación manual en navegador se hizo a `127.0.0.1`.
- [ ] `README.md` y este documento se actualizaron.
- [ ] No se introdujeron peticiones de red no justificadas.

---

## 8. Riesgos transversales

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Convertir el proyecto en un CAD general sin rediseñarlo | Alto | D1: mantener alcance de configurador de tanques; un CAD general requiere otra arquitectura. |
| Cambiar cotas y romper la plantilla de referencia | Medio | Snapshots antes/después y revisión visual del PNG. |
| Autoguardado que pisa trabajo o entra en bucle | Alto | Flag de hidratación, validación, `savedAt`, confirmación de recuperación. |
| Refactor de registro con regresiones | Alto | Fase sin cambio visual, snapshots SVG/DXF, pruebas por pieza. |
| Vínculos con ciclos o transforms duplicados | Alto | Validación de ciclos, etapa A primero, pruebas de movimiento. |
| Service worker con cache obsoleto | Medio | `autoUpdate`, versión y prueba de actualización. |
| Descargas múltiples bloqueadas | Medio | Nombres únicos, descargas secuenciales con gesto o ZIP si D7 lo aprueba. |
| Pruebas frágiles o lentas | Bajo | Aserciones numéricas, lógica pura, suite < 10 s. |

---

## 9. Registro de avance

| ID | Estado | Fecha | Notas |
|---|---|---|---|
| P0-01 | Terminado | 2026-11-30 | `buildTemplateDimensions()` + `LeaderNote`; verificado en vivo: Bint/Ti 646.25, Dext 654.89, h 161.56, tt 4.32. |
| P0-02 | Terminado | 2026-11-30 | `autosave.ts`, debounce 700 ms, recuperación confirmada, indicador en barra; la referencia queda fuera. |
| P0-03 | Terminado | 2026-11-30 | `configValidation.ts` con reparación, migración `extraPipes` y advertencias; 5 fixtures cubiertos. |
| P1-01 | Pendiente | — | Depende de P1-02a (completado) y del diseño de vínculos. |
| P1-02 | Parcial (P1-02a) | 2026-11-30 | Registro y mapas de render/DXF listos; se retiraron `filter`, `controlBox` y `sideCabinet`. P1-02b (accesorios nuevos) queda fuera de alcance hasta nueva petición. |
| P1-03 | Pendiente | — | Puede comenzar: P0-01 está cerrado y D2 aprobada. |
| P1-04 | Terminado | 2026-11-30 | Etiqueta editable por pieza, número automático por orden visible y globos en SVG/DXF con `layoutBalloons()`. |
| P1-05 | Terminado | 2026-12-01 | Matriz de 12 combinaciones validada. Plantilla sin tabla de datos, cajetín libre, globos con `keepOut` fuera del cuerpo y títulos sin referencia al filtro. |
| P1-06 | En desarrollo | 2026-12-01 | Nuevo modo paramétrico de cilindro por medidas y ángulos (Ø, espesor, altura, grados). Panel `CylinderWizard` con derivados (Bint/Dext/tt/h, desarrollo 360° y sector). |
| P1-07 | Terminado | 2026-12-02 | Oreja de izaje instanciable con 7 formas, ojo, espesor, cara radial/tangencial, copias con override y comando de N orejas equidistantes. SVG y DXF comparten `scene.lug`; JSON viejo migra sin romper. |
| P1-08 | Terminado | 2026-12-02 | Tapón de drenaje instanciable con rosca comercial 1/2–2" NPT/BSPP, ángulo, elevación y longitud roscada. Atributos en inspector y alta de componentes; `scene.drainPlug` alimenta SVG y DXF. |
| P1-09 | Terminado | 2026-12-02 | Manipulación directa: tiradores al pasar el mouse, `Shift` + arrastre para girar, HUD con ángulo/escala/desplazamiento y barra flotante ±15°/±90°/reset/duplicar/ocultar. Un gesto = un Undo; overlay con AABB transformado; exportaciones sin HUD ni tiradores. |
| P1-10 | Terminado | 2026-12-02 | Vistas ligadas: `viewSync.ts` proyecta el desplazamiento entre frontal, lateral y superior con el signo de cada vista; `linkViews` activo por defecto, interruptor de cadena para separarlas y reset conjunto al anclaje. Verificado en tanque parado y acostado. |
| P1-11 | Terminado | 2026-12-02 | Pantalla de inicio con plantillas existentes o lienzo en blanco, sin presets nuevos: reutiliza `buildPreset()` y `newBlankCanvas()`. Se abre al arrancar si no hay borrador, tras descartar uno y desde el botón **Plantillas**; los atajos globales se pausan mientras está abierta. |
| P2-01 | Pendiente | — | — |
| P2-02 | Pendiente | — | — |
| P2-03 | En desarrollo | 2026-12-01 | Vitest instalado; 59 pruebas de geometría, formas, cotas, importación, autosave, etiquetas y regresión DXF. Faltan casos de vínculos, nombres de exportación y cobertura de escenas por preset. |

Estados posibles: `Pendiente`, `En diseño`, `En desarrollo`, `En verificación`, `Terminado`, `Bloqueado`.

---

## 10. Primer paso recomendado

1. ~~Aprobar o corregir **D1–D7**.~~ Aprobadas el 2026-11-30.
2. ~~Ejecutar la **fase 0**: Vitest, snapshots base y fixtures.~~ Completada.
3. ~~Abordar **P0-01** con pruebas de cotas.~~ Terminada y verificada en navegador.
4. ~~Continuar con **P0-03** y **P0-02**.~~ Terminadas.
5. ~~Continuar con **P1-02b** (accesorios nuevos).~~ Sustituido por **P1-04** (identificación con globos), terminado.
6. Continuar con **P1-03** (validación geométrica).
7. Después, **P1-01** (duplicar conjunto y vínculo vivo).

No conviene agregar accesorios ni vínculos antes de cerrar P0: sería ampliar una base que todavía puede producir planos con cotas incorrectas y sin recuperación de trabajo.
