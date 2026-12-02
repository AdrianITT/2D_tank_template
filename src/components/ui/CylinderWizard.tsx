import { useState, type ReactNode } from 'react';
import { ArrowLeft, Cylinder as CylinderIcon, Plus, Trash2 } from 'lucide-react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import {
  bodyTaperAngleDeg,
  bodyTaperRatioFromAngle,
  coneAngleDegFromRatio,
  coneRatioForAngle,
  buildCylinderTemplate,
  cylinderAnglesFromScene,
} from '../../utils/cylinderTemplate';
import { HEAD_OPTIONS, BODY_OPTIONS } from '../../utils/shapes';
import { DRAIN_THREAD_OPTIONS } from '../../utils/drainPlug';
import type { Scene } from '../../utils/geometry';
import type {
  DrainThreadSize,
  DrainThreadStandard,
  HeadStyle,
  PartId,
  TankConfig,
} from '../../types/blueprint.types';

/**
 * Modo paramétrico "Cilindro" (P1-06): genera el mismo plano a partir de
 * medidas y ángulos en grados. Escribe sobre la misma config global del motor;
 * el modo libre sigue intacto y es el valor por defecto.
 */
export function CylinderWizard({ scene }: { scene: Scene }) {
  const setField = useBlueprintStore((state) => state.setField);
  const setVariant = useBlueprintStore((state) => state.setVariant);
  const setEditorMode = useBlueprintStore((state) => state.setEditorMode);
  const toggleVisibility = useBlueprintStore((state) => state.toggleVisibility);
  const addLiftingLug = useBlueprintStore((state) => state.addLiftingLug);
  const addEquidistantLiftingLugs = useBlueprintStore((state) => state.addEquidistantLiftingLugs);
  const addDrainPlug = useBlueprintStore((state) => state.addDrainPlug);
  const tank = useBlueprintStore((state) => state.tank);
  const nozzle = useBlueprintStore((state) => state.upperNozzle);
  const lowerLoop = useBlueprintStore((state) => state.lowerLoop);
  const structure = useBlueprintStore((state) => state.structure);
  const liftingLug = useBlueprintStore((state) => state.liftingLug);
  const drainPlug = useBlueprintStore((state) => state.drainPlug);
  const metadata = useBlueprintStore((state) => state.metadata);
  const variants = useBlueprintStore((state) => state.variants);
  const visibility = useBlueprintStore((state) => state.visibility);

  const [sectorAngleDeg, setSectorAngleDeg] = useState(360);
  const [lugCount, setLugCount] = useState(4);
  const [lugStartAngle, setLugStartAngle] = useState(45);
  const [addedComponents, setAddedComponents] = useState<
    Array<{
      id: string;
      kind: string;
      label: string;
      angleDeg: number;
      distanceMm: number;
      threadSize?: DrainThreadSize;
    }>
  >([]);

  const handleAddComponent = (component: {
    kind: string;
    label: string;
    angleDeg: number;
    distanceMm: number;
    threadSize?: DrainThreadSize;
  }) => {
    setAddedComponents((current) => [...current, { ...component, id: `added-${Date.now()}` }]);
    const { kind, angleDeg, distanceMm, threadSize } = component;
    if (kind === 'Boquilla') {
      setField('upperNozzle', 'angleDeg', angleDeg);
      setField('upperNozzle', 'elevationFromBase', distanceMm);
    } else if (kind === 'Tapa superior') {
      if (angleDeg > 0) {
        setVariant('tank', 'topHead', 'conical');
        setField('tank', 'coneRatio', coneRatioForAngle(angleDeg));
      }
    } else if (kind === 'Tapa inferior') {
      if (angleDeg > 0) {
        setVariant('tank', 'bottomHead', 'conical');
        setField('tank', 'coneRatio', coneRatioForAngle(angleDeg));
      }
    } else if (kind === 'Baja') {
      setField('lowerLoop', 'lowerElevation', distanceMm);
    } else if (kind === 'Rieles') {
      setField('structure', 'railSpacing', distanceMm);
    } else if (kind === 'Oreja de izaje') {
      addLiftingLug({
        angleDeg,
        elevationFromBase: distanceMm > 0 ? distanceMm : liftingLug.elevationFromBase,
        label: component.label,
      });
    } else if (kind === 'Tapón de drenaje') {
      addDrainPlug({
        threadSize: threadSize ?? drainPlug.threadSize,
        angleDeg,
        elevationFromBase: distanceMm > 0 ? distanceMm : drainPlug.elevationFromBase,
        label: component.label,
      });
    }
  };
  const setNumber = (
    section: 'tank' | 'upperNozzle' | 'lowerLoop' | 'structure' | 'liftingLug' | 'drainPlug',
    key: string,
    value: number,
  ) => {
    if (!Number.isFinite(value)) return;
    setField(section, key, value);
  };

  const tankVariant = variants.tank ?? {};
  const topHead: HeadStyle = tankVariant.topHead ?? 'torispherical';
  const bottomHead: HeadStyle = tankVariant.bottomHead ?? 'torispherical';
  const tankConfig: TankConfig = { ...tank };

  const metrics = buildCylinderTemplate(scene, tankConfig, sectorAngleDeg);
  const angles = cylinderAnglesFromScene(scene, tankConfig, topHead, bottomHead, sectorAngleDeg);
  const derivedTaperAngle = bodyTaperAngleDeg(tank.cylinderHeight, scene.tank.radius, tank.taperRatio);

  const accessories: Array<{ id: PartId; label: string; visible: boolean }> = [
    { id: 'upperNozzle', label: 'Boquilla superior', visible: visibility.upperNozzle },
    { id: 'actuator', label: 'Actuador neumático', visible: visibility.actuator },
    { id: 'upperPipe', label: 'Tubo horizontal alto', visible: visibility.upperPipe },
    { id: 'verticalPipe', label: 'Bajada vertical', visible: visibility.verticalPipe },
    { id: 'lowerPipe', label: 'Tubo horizontal bajo', visible: visibility.lowerPipe },
    { id: 'unistrut', label: 'Rieles Unistrut', visible: visibility.unistrut },
    { id: 'liftingLug', label: 'Oreja de izaje', visible: visibility.liftingLug },
    { id: 'drainPlug', label: 'Tapón de drenaje', visible: visibility.drainPlug },
  ];

  const section = (title: string, children: ReactNode) => (
    <section className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400/90">{title}</h3>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-700/60 bg-slate-950/80">
      <header className="flex items-center gap-2 border-b border-slate-700/60 px-4 py-3">
        <CylinderIcon size={15} className="shrink-0 text-sky-400" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-400/80">Cilindro</p>
          <h2 className="truncate text-sm font-semibold text-slate-100">Modo paramétrico</h2>
        </div>
        <button
          type="button"
          title="Volver al modo libre"
          onClick={() => setEditorMode('free')}
          className="flex shrink-0 items-center gap-1 rounded-md border border-slate-700/70 px-2 py-1 text-[10px] font-semibold text-slate-300 transition-colors hover:border-sky-400/50 hover:text-sky-300"
        >
          <ArrowLeft size={12} /> Libre
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {section(
          'Cuerpo del cilindro',
          <>
            <label className="flex items-center justify-between text-xs text-slate-300">
              Posición del tanque
              <select
                value={tank.orientation}
                onChange={(event) => setField('tank', 'orientation', event.target.value)}
                className="w-44 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
              >
                <option value="upright">Parado (eje vertical)</option>
                <option value="horizontal">Acostado (eje horizontal)</option>
              </select>
            </label>
            <NumberField label="Diámetro exterior" unit="mm" value={tank.diameter} min={300} max={1000} step={10} onChange={(v) => setNumber('tank', 'diameter', v)} />
            <NumberField label="Altura del cilindro" unit="mm" value={tank.cylinderHeight} min={600} max={2200} step={10} onChange={(v) => setNumber('tank', 'cylinderHeight', v)} />
            <NumberField label="Espesor de pared" unit="mm" value={tank.wallThickness} min={1} max={8} step={0.5} onChange={(v) => setNumber('tank', 'wallThickness', v)} />
            <label className="flex items-center justify-between text-xs text-slate-300">
              Sección del cuerpo
              <select
                value={String(tankVariant.body ?? 'cylindrical')}
                onChange={(event) => setVariant('tank', 'body', event.target.value)}
                className="w-44 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
              >
                {BODY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </>,
        )}

        {section(
          'Tapa',
          <>
            <div className="grid grid-cols-2 gap-2">
              <HeadSelect label="Tapa superior" value={topHead} onChange={(value) => setVariant('tank', 'topHead', value)} />
              <HeadSelect label="Tapa inferior" value={bottomHead} onChange={(value) => setVariant('tank', 'bottomHead', value)} />
            </div>
            {topHead === 'conical' && (
              <NumberField
                label="Ángulo de tapa cónica (incl. radio)"
                unit="°"
                value={coneAngleDegFromRatio(tank.coneRatio)}
                min={60}
                max={150}
                step={1}
                onChange={(angle) => setField('tank', 'coneRatio', coneRatioForAngle(angle))}
              />
            )}
            {topHead !== 'conical' && (
              <NumberField label="Relación de abombado (tapa)" unit="" value={tank.domeRatio} min={0.15} max={0.5} step={0.01} onChange={(v) => setField('tank', 'domeRatio', v)} />
            )}
            {bottomHead !== 'conical' && (
              <NumberField label="Relación de abombado (tapa)" unit="" value={tank.domeRatio} min={0.15} max={0.5} step={0.01} onChange={(v) => setField('tank', 'domeRatio', v)} />
            )}
            <NumberField label="Espesor de tapa plana" unit="mm" value={tank.flatHeadThickness} min={10} max={300} step={0.5} onChange={(v) => setField('tank', 'flatHeadThickness', v)} />
            {String(tankVariant.body) === 'conical' && (
              <NumberField
                label="Ángulo de conicidad (cuerpo, incl. radio)"
                unit="°"
                value={derivedTaperAngle}
                min={5}
                max={40}
                step={0.5}
                onChange={(angle) => setField('tank', 'taperRatio', bodyTaperRatioFromAngle(angle, scene.tank.radius))}
              />
            )}
          </>,
        )}

        {section(
          'Boquilla y bajada',
          <>
            <NumberField label="Elevación desde piso" unit="mm" value={nozzle.elevationFromBase} min={800} max={2000} step={10} onChange={(v) => setNumber('upperNozzle', 'elevationFromBase', v)} />
            <NumberField label="Ángulo de brida" unit="°" value={nozzle.angleDeg} min={0} max={80} step={1} onChange={(v) => setNumber('upperNozzle', 'angleDeg', v)} />
            <NumberField label="Longitud de cuello" unit="mm" value={nozzle.neckLength} min={80} max={320} step={10} onChange={(v) => setNumber('upperNozzle', 'neckLength', v)} />
            <NumberField label="Diámetro de brida" unit="mm" value={nozzle.flangeDiameter} min={120} max={320} step={10} onChange={(v) => setNumber('upperNozzle', 'flangeDiameter', v)} />
            <NumberField label="Conexión inferior (bajada)" unit="mm" value={lowerLoop.lowerElevation} min={150} max={700} step={10} onChange={(v) => setNumber('lowerLoop', 'lowerElevation', v)} />
            <NumberField label="Diámetro de tubería" unit="mm" value={lowerLoop.pipeDiameter} min={30} max={120} step={5} onChange={(v) => setNumber('lowerLoop', 'pipeDiameter', v)} />
            <NumberField label="Separación lateral" unit="mm" value={lowerLoop.horizontalOffset} min={120} max={420} step={10} onChange={(v) => setNumber('lowerLoop', 'horizontalOffset', v)} />
            <NumberField label="Separación de rieles" unit="mm" value={structure.railSpacing} min={100} max={400} step={10} onChange={(v) => setNumber('structure', 'railSpacing', v)} />
          </>,
        )}

        {section(
          'Plantilla profesional',
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between text-xs text-slate-300">
                Hoja ISO
                <select
                  value={metadata.sheetMode}
                  onChange={(event) => setField('metadata', 'sheetMode', event.target.value)}
                  className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                >
                  <option value="iso">ISO</option>
                  <option value="simple">Simple</option>
                  <option value="template">Técnica</option>
                </select>
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300">
                Plantilla de hoja
                <select
                  value={metadata.sheetOrientation}
                  onChange={(event) => setField('metadata', 'sheetOrientation', event.target.value)}
                  className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                >
                  <option value="portrait">Vertical</option>
                  <option value="landscape">Apaisada</option>
                </select>
              </label>
            </div>
            <NumberField
              label="Sector de desarrollo (º)"
              unit="°"
              value={sectorAngleDeg}
              min={0}
              max={360}
              step={5}
              onChange={(v) => setSectorAngleDeg(Math.min(360, Math.max(0, Math.round(v))))}
            />
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400/90">Derivados de plantilla</p>
              <dl className="mt-2 space-y-1 text-[11px] text-slate-300">
                <div className="flex justify-between"><dt>Ø exterior</dt><dd className="font-mono text-sky-300">{metrics.outerDiameter.toFixed(2)} mm</dd></div>
                <div className="flex justify-between"><dt>Ø interior (neutro)</dt><dd className="font-mono text-sky-300">{metrics.innerDiameter.toFixed(2)} mm</dd></div>
                <div className="flex justify-between"><dt>Desarrollo (sector {metrics.sectorAngleDeg}°)</dt><dd className="font-mono text-sky-300">{metrics.sectorLength.toFixed(2)} mm</dd></div>
                <div className="flex justify-between"><dt>Desarrollo línea neutra</dt><dd className="font-mono text-sky-300">{metrics.neutralDevelopedLength.toFixed(2)} mm</dd></div>
                <div className="flex justify-between"><dt>Altura total</dt><dd className="font-mono text-sky-300">{metrics.totalHeight.toFixed(2)} mm</dd></div>
                <div className="flex justify-between"><dt>Ángulo tapa / cuerpo</dt><dd className="font-mono text-sky-300">{angles.topHeadAngleDeg.toFixed(1)}° · {angles.bodyTaperAngleDeg.toFixed(1)}°</dd></div>
              </dl>
            </div>
          </>,
        )}

        {section(
          'Componentes agregados',
          <>
            {addedComponents.length === 0 && (
              <p className="text-[11px] leading-snug text-slate-500">
                Aún no se agregaron componentes con medidas. Usá «Agregar componente» para colocar una boquilla,
                cabeza o bajada con número, ángulo y distancia.
              </p>
            )}
            <div className="space-y-2">
              {addedComponents.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-slate-900/60 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-200">{item.label} · {item.kind}</p>
                    <p className="text-[10px] text-slate-500">
                      Ángulo {item.angleDeg}° · Distancia {item.distanceMm} mm
                      {item.threadSize ? ` · Rosca ${item.threadSize}"` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    title="Quitar componente"
                    onClick={() => setAddedComponents((current) => current.filter((entry) => entry.id !== item.id))}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-slate-700/70 text-slate-400 transition-colors hover:border-rose-400/50 hover:text-rose-300"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
            <AddComponentForm onAdd={handleAddComponent} />
          </>,
        )}

        {section(
          'Orejas de izaje',
          <>
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Tamaño exterior" unit="mm" value={liftingLug.size} min={60} max={400} step={5} onChange={(v) => setNumber('liftingLug', 'size', v)} />
              <NumberField label="Diámetro del ojo" unit="mm" value={liftingLug.holeDiameter} min={10} max={140} step={2} onChange={(v) => setNumber('liftingLug', 'holeDiameter', v)} />
            </div>
            <NumberField label="Espesor de placa" unit="mm" value={liftingLug.plateThickness} min={3} max={40} step={1} onChange={(v) => setNumber('liftingLug', 'plateThickness', v)} />
            <label className="flex items-center justify-between text-xs text-slate-300">
              Forma exterior
              <select
                value={String(variants.liftingLug?.shape ?? 'triangular')}
                onChange={(event) => setVariant('liftingLug', 'shape', event.target.value)}
                className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
              >
                <option value="triangular">Triangular</option>
                <option value="circular">Circular</option>
                <option value="square">Cuadrada / rectangular</option>
                <option value="crescent">Media luna</option>
                <option value="openRing">Aro abierto (C)</option>
                <option value="elliptical">Elíptica</option>
                <option value="polygonal">Poligonal</option>
              </select>
            </label>
            <div className="rounded-lg border border-dashed border-slate-600/70 bg-slate-900/40 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Orejas equidistantes</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <NumberField label="Cantidad" unit="" value={lugCount} min={1} max={8} step={1} onChange={(v) => setLugCount(Math.round(v))} />
                <NumberField label="Ángulo inicial" unit="°" value={lugStartAngle} min={0} max={360} step={5} onChange={setLugStartAngle} />
              </div>
              <NumberField label="Elevación de las copias" unit="mm" value={liftingLug.elevationFromBase} min={100} max={2400} step={10} onChange={(v) => setNumber('liftingLug', 'elevationFromBase', v)} />
              <button
                type="button"
                onClick={() => addEquidistantLiftingLugs(lugCount, lugStartAngle, liftingLug.elevationFromBase)}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-500/20"
              >
                <Plus size={13} /> Agregar {lugCount} orejas
              </button>
            </div>
          </>,
        )}

        {section(
          'Tapón de drenaje',
          <>
            <label className="flex items-center justify-between text-xs text-slate-300">
              Medida de rosca
              <select
                value={drainPlug.threadSize}
                onChange={(event) => setField('drainPlug', 'threadSize', event.target.value)}
                className="w-32 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
              >
                {DRAIN_THREAD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between text-xs text-slate-300">
              Norma de rosca
              <select
                value={drainPlug.threadStandard}
                onChange={(event) => setField('drainPlug', 'threadStandard', event.target.value as DrainThreadStandard)}
                className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
              >
                <option value="NPT">NPT (cónica)</option>
                <option value="BSPP">BSPP (cilíndrica)</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Ángulo alrededor" unit="°" value={drainPlug.angleDeg} min={0} max={360} step={5} onChange={(v) => setNumber('drainPlug', 'angleDeg', v)} />
              <NumberField label="Elevación de la base" unit="mm" value={drainPlug.elevationFromBase} min={20} max={2400} step={10} onChange={(v) => setNumber('drainPlug', 'elevationFromBase', v)} />
            </div>
            <NumberField label="Longitud roscada" unit="mm" value={drainPlug.bossLength} min={10} max={120} step={2} onChange={(v) => setNumber('drainPlug', 'bossLength', v)} />
            <button
              type="button"
              onClick={() => addDrainPlug({})}
              className="flex w-full items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-500/20"
            >
              <Plus size={13} /> Agregar otro tapón
            </button>
          </>,
        )}

        {section(
          'Accesorios a incluir',
          accessories.map((item) => (
            <label key={item.id} className="flex items-center justify-between text-xs text-slate-300">
              {item.label}
              <input
                type="checkbox"
                checked={item.visible}
                onChange={() => toggleVisibility(item.id)}
                className="h-4 w-4 accent-sky-500"
              />
            </label>
          )),
        )}
      </div>
    </aside>
  );
}

function HeadSelect({ label, value, onChange }: { label: string; value: HeadStyle; onChange: (value: HeadStyle) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value as HeadStyle)} className="min-w-0 max-w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500">
        {HEAD_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function NumberField({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label className="min-w-0 break-words text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</label>
        <span className="shrink-0 font-mono text-xs text-sky-300">{Number.isFinite(value) ? value.toFixed(2) : 0} {unit}</span>
      </div>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : min}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          onChange(Math.min(max, Math.max(min, next)));
        }}
        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  );
}

interface AddedComponent {
  id: string;
  kind: string;
  label: string;
  angleDeg: number;
  distanceMm: number;
  threadSize?: DrainThreadSize;
}

const COMPONENT_KINDS = [
  'Cuerpo',
  'Tapa inferior',
  'Tapa superior',
  'Boquilla',
  'Actuador',
  'Baja',
  'Rieles',
  'Oreja de izaje',
  'Tapón de drenaje',
];

function AddComponentForm({ onAdd }: { onAdd: (component: AddedComponent) => void }) {
  const [kind, setKind] = useState(COMPONENT_KINDS[0]);
  const [label, setLabel] = useState('');
  const [angleDeg, setAngleDeg] = useState(0);
  const [distanceMm, setDistanceMm] = useState(0);
  const [threadSize, setThreadSize] = useState<DrainThreadSize>('3/4');

  const handleAdd = () => {
    onAdd({
      id: `added-${Date.now()}`,
      kind,
      label: label.trim() || kind,
      angleDeg,
      distanceMm,
      threadSize: kind === 'Tapón de drenaje' ? threadSize : undefined,
    });
    setLabel('');
    setAngleDeg(0);
    setDistanceMm(0);
  };

  return (
    <div className="rounded-lg border border-dashed border-slate-600/70 bg-slate-900/40 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Agregar componente</p>
      <div className="mt-3 grid grid-cols-1 gap-2">
        <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
          Tipo de componente
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
            className="min-w-0 max-w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          >
            {COMPONENT_KINDS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
          Numero / etiqueta
          <input
            type="text"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="p. ej. 1"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        {kind === 'Tapón de drenaje' && (
          <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
            Medida de rosca
            <select
              value={threadSize}
              onChange={(event) => setThreadSize(event.target.value as DrainThreadSize)}
              className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
            >
              {DRAIN_THREAD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
            Angulo (deg)
            <input
              type="number"
              min={0}
              max={360}
              step={1}
              value={angleDeg}
              onChange={(event) => setAngleDeg(Number(event.target.value) || 0)}
              className="min-w-0 w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
            Distancia (mm)
            <input
              type="number"
              min={0}
              max={5000}
              step={10}
              value={distanceMm}
              onChange={(event) => setDistanceMm(Number(event.target.value) || 0)}
              className="min-w-0 w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-500/20"
        >
          <Plus size={13} /> Agregar componente
        </button>
      </div>
    </div>
  );
}
