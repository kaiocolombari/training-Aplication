import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Bounds, Environment, Html, OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Color, Mesh, MeshStandardMaterial, Vector3, type Material } from "three";
import { muscleGroupsFromMeshName } from "../service/muscleMeshGroups";

const MODEL_URL = `${import.meta.env.BASE_URL}ecorche/ecorche.meshopt.glb`;
const SELECTED_COLOR = "#2563EB";
const COVERED_COLOR = "#B9DCC5";
const VIEWER_BACKGROUND = "#202C27";

export type MuscleViewerMode = "selection" | "exercise-volume" | "set-volume" | "coverage";
export type AnatomyType = "muscles" | "tendons";
type MuscleDepth = "superficial" | "deep" | "all";
type BodySide = "both" | "left" | "right";

type MuscleViewer3DProps = {
  selectedMuscleId: string | null;
  onMuscleSelected: (muscleId: string | null) => void;
  selectedMeshName?: string | null;
  onMeshSelected?: (name: string | null) => void;
  coveredMuscleIds?: string[];
  volumeByMuscle?: Record<string, number>;
  mode?: MuscleViewerMode;
  showSynergists?: boolean;
  onToggleSynergists?: () => void;
  anatomyType?: AnatomyType;
  selectedTendonName?: string | null;
  onTendonSelected?: (name: string | null) => void;
  volumeByTendon?: Record<string, number>;
  className?: string;
  heightClassName?: string;
};
type ViewerFilters = { depth: MuscleDepth; side: BodySide; onStructureSelected: (name: string) => void };

function structureName(mesh: Mesh) {
  return String(mesh.userData.name ?? mesh.name ?? "Estrutura anatômica");
}

function structureLayer(mesh: Mesh) {
  return String(mesh.userData.layer ?? "");
}

function isNamedTendon(mesh: Mesh) {
  return structureName(mesh).toLowerCase().includes("tendon");
}

function isFascia(mesh: Mesh) {
  const name = structureName(mesh).toLowerCase();
  return name.includes("thoracolumbar fascia") || name.includes("iliotibial tract") || name.includes("linea alba") || (name.includes("fascia") && !name.includes("tensor fasciae latae"));
}

function isMuscle(mesh: Mesh) {
  return ["deep muscles", "superficial muscles"].includes(structureLayer(mesh)) && !isNamedTendon(mesh) && !isFascia(mesh) && !structureName(mesh).toLowerCase().includes("retinaculum");
}

function meshGroupIds(mesh: Mesh) {
  return muscleGroupsFromMeshName(structureName(mesh), String(mesh.userData.group ?? ""));
}

function makeTendonMaterial(source: Material) {
  const material = source.clone() as MeshStandardMaterial;
  material.color.set("#F1D6A7");
  material.map = null;
  material.vertexColors = false;
  return material;
}

function MuscleModel({
  selectedMuscleId,
  onMuscleSelected,
  selectedMeshName,
  onMeshSelected,
  coveredMuscleIds,
  volumeByMuscle,
  mode = "selection",
  anatomyType = "muscles",
  selectedTendonName = null,
  onTendonSelected,
  volumeByTendon = {},
  depth,
  side,
  onStructureSelected,
}: Pick<MuscleViewer3DProps, "selectedMuscleId" | "onMuscleSelected" | "selectedMeshName" | "onMeshSelected" | "coveredMuscleIds" | "volumeByMuscle" | "mode" | "anatomyType" | "selectedTendonName" | "onTendonSelected" | "volumeByTendon"> & ViewerFilters) {
  const { scene } = useGLTF(MODEL_URL, true, true);
  const [hoveredMesh, setHoveredMesh] = useState<string | null>(null);
  const covered = useMemo(() => new Set(coveredMuscleIds ?? []), [coveredMuscleIds]);
  const maxVolume = mode === "set-volume" ? 40 : 12;
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const layer = String(object.userData.layer ?? "");
      object.visible = isMuscle(object) && layer === "superficial muscles";
      const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
      const muscleMaterials = sourceMaterials.map((source) => {
        const material = source.clone() as MeshStandardMaterial;
        material.color.set("#D9DEE6");
        // The map owns its white/red/blue palette; source vertex paint is intentionally ignored.
        material.vertexColors = false;
        material.map = null;
        material.emissive.set("#000000");
        material.emissiveIntensity = 0;
        return material;
      });
      const tendonMaterials = sourceMaterials.map((source) => makeTendonMaterial(source));
      object.userData.__ecorcheMuscleMaterials = muscleMaterials;
      object.userData.__ecorcheTendonMaterials = tendonMaterials;
      object.castShadow = true;
      object.receiveShadow = true;
    });

    const bounds = new Box3().setFromObject(clone);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    clone.position.sub(center);
    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar(2.05 / maxDimension);
    return clone;
  }, [scene]);

  useEffect(() => {
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const layer = structureLayer(object);
      const namedTendon = isNamedTendon(object);
      const fascia = isFascia(object);
      const muscle = isMuscle(object);
      const structureSide = String(object.userData.side ?? "midline");
      const sideVisible = side === "both" || structureSide === "midline" || structureSide === side;
      const depthVisible = depth === "all" || layer === `${depth} muscles`;
      const groupIds = meshGroupIds(object);
      const muscleMaterials = object.userData.__ecorcheMuscleMaterials as MeshStandardMaterial[];
      const tendonMaterials = object.userData.__ecorcheTendonMaterials as MeshStandardMaterial[];
      const useTendonView = anatomyType === "tendons";

      object.visible = sideVisible && (useTendonView
        ? namedTendon || fascia || (muscle && depthVisible)
        : muscle && depthVisible);
      const activeMaterials = useTendonView && (namedTendon || fascia) ? tendonMaterials : muscleMaterials;
      object.material = Array.isArray(object.material) ? activeMaterials : activeMaterials[0];
      if (useTendonView) {
        const name = structureName(object);
        const value = volumeByTendon?.[name] ?? 0;
        const maxTendon = 360;
        const ratio = maxTendon > 0 ? Math.min(1, value / maxTendon) : 0;
        const surface = new Color("#D9DEE6").lerp(new Color("#EFA9A1"), Math.min(1, ratio * 1.4));
        if (ratio > .55) surface.lerp(new Color("#B51224"), (ratio - .55) / .45);
        const selectedTendon = name === selectedTendonName;
        activeMaterials.forEach((item) => {
          item.color.copy(selectedTendon ? new Color("#2563EB") : namedTendon || fascia ? surface : new Color("#C9CFD5"));
          item.emissive.set(selectedTendon ? "#1746A5" : namedTendon || fascia ? "#650A16" : "#000000");
          item.emissiveIntensity = selectedTendon ? 0.16 : namedTendon || fascia ? 0.04 + ratio * 0.12 : 0;
          item.transparent = false;
          item.opacity = 1;
          item.depthWrite = true;
        });
        return;
      }

      const value = Math.max(0, ...groupIds.map(groupId => volumeByMuscle?.[groupId] ?? 0));
      const selected = selectedMeshName ? structureName(object) === selectedMeshName : groupIds.includes(selectedMuscleId ?? "");
      const isCovered = groupIds.some(groupId => covered.has(groupId));
      let surface = new Color("#D9DEE6");
      let emissive = new Color("#000000");
      let intensity = 0;
      if (object.name === hoveredMesh) {
        surface.set("#A9D2FF"); emissive.set("#2563EB"); intensity = 0.12;
      } else if (selected) {
        surface.set(SELECTED_COLOR); emissive.set("#1746A5"); intensity = 0.16;
      } else if (mode === "coverage" && isCovered) {
        surface.set(COVERED_COLOR); emissive.set("#39845A"); intensity = 0.08;
      } else if (mode === "selection" && isCovered) {
        surface.set("#E2F3E8");
      } else if ((mode === "exercise-volume" || mode === "set-volume") && value > 0 && maxVolume > 0) {
        const ratio = Math.min(1, value / maxVolume);
        surface.lerp(new Color("#EFA9A1"), Math.min(1, ratio * 1.4));
        if (ratio > .55) surface.lerp(new Color("#B51224"), (ratio - .55) / .45);
        emissive.set("#650A16"); intensity = 0.08 + (value / maxVolume) * 0.12;
      }
      const fadeOuterLayer = depth === "all" && layer === "superficial muscles";
      activeMaterials.forEach((item) => {
        item.color.copy(surface);
        item.emissive.set(emissive);
        item.emissiveIntensity = intensity;
        item.transparent = fadeOuterLayer;
        item.opacity = fadeOuterLayer ? 0.24 : 1;
        item.depthWrite = !fadeOuterLayer;
      });
    });
  }, [model, hoveredMesh, selectedMuscleId, selectedMeshName, covered, volumeByMuscle, volumeByTendon, selectedTendonName, maxVolume, mode, anatomyType, depth, side]);

  useEffect(() => () => { document.body.style.cursor = ""; }, []);

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    const object = event.object;
    if (!(object instanceof Mesh) || (!isMuscle(object) && !isNamedTendon(object) && !isFascia(object))) return;
    event.stopPropagation();
    setHoveredMesh(object.name);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHoveredMesh(null);
    document.body.style.cursor = "";
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const object = event.object;
    if (!(object instanceof Mesh)) return;
    const name = structureName(object);
    onStructureSelected(name);
    if (isNamedTendon(object) || isFascia(object)) {
      onMeshSelected?.(null);
      onMuscleSelected(null);
      onTendonSelected?.(selectedTendonName === name ? null : name);
      return;
    }
    onTendonSelected?.(null);
    const muscleId = meshGroupIds(object)[0];
    if (muscleId) {
      const sameMesh = selectedMeshName === name;
      onMeshSelected?.(sameMesh ? null : name);
      onMuscleSelected(sameMesh ? null : muscleId);
    }
  };

  return (
    <primitive
      object={model}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
}

export default function MuscleViewer3D({
  selectedMuscleId,
  onMuscleSelected,
  selectedMeshName = null,
  onMeshSelected,
  coveredMuscleIds = [],
  volumeByMuscle = {},
  mode = "selection",
  showSynergists = false,
  onToggleSynergists,
  anatomyType = "muscles",
  selectedTendonName = null,
  onTendonSelected,
  volumeByTendon = {},
  className = "",
  heightClassName = "h-[350px] sm:h-[440px]",
}: MuscleViewer3DProps) {
  const [depth, setDepth] = useState<MuscleDepth>("superficial");
  const [side, setSide] = useState<BodySide>("both");
  const [selectedStructure, setSelectedStructure] = useState("");
  useEffect(() => setSelectedStructure(""), [anatomyType]);
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_center,_#48564d_0%,_#202c27_76%)] ${heightClassName} ${className}`}>
      <div className="absolute left-3 top-3 z-10 flex max-w-[65%] flex-wrap gap-1.5">
        <label className="rounded-lg border border-white/20 bg-black/40 px-2 py-1.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">
          Camada <select aria-label="Camada muscular" value={depth} onChange={event => setDepth(event.target.value as MuscleDepth)} className="ml-1 bg-transparent outline-none">
            <option className="text-slate-900" value="superficial">Superficial</option>
            <option className="text-slate-900" value="deep">Profunda</option>
            <option className="text-slate-900" value="all">Ambas</option>
          </select>
        </label>
        <label className="rounded-lg border border-white/20 bg-black/40 px-2 py-1.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">
          Lado <select aria-label="Lado do corpo" value={side} onChange={event => setSide(event.target.value as BodySide)} className="ml-1 bg-transparent outline-none">
            <option className="text-slate-900" value="both">Ambos</option>
            <option className="text-slate-900" value="left">Esquerdo</option>
            <option className="text-slate-900" value="right">Direito</option>
          </select>
        </label>
      </div>
      {anatomyType === "muscles" && onToggleSynergists && <button
        type="button"
        aria-pressed={showSynergists}
        onClick={onToggleSynergists}
        className={`absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[10px] font-semibold shadow-lg backdrop-blur-md transition ${showSynergists ? "border-orange-200/60 bg-orange-500/90 text-white" : "border-white/20 bg-black/35 text-white/85 hover:bg-black/55"}`}
      >
        <span className={`relative h-3.5 w-6 rounded-full transition ${showSynergists ? "bg-white/90" : "bg-white/35"}`}>
          <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full transition-all ${showSynergists ? "left-3 bg-orange-600" : "left-0.5 bg-white"}`} />
        </span>
        Sinergistas {showSynergists ? "ativos" : "desativados"}
      </button>}
      <Canvas
        camera={{ position: [0, 0.25, 3.5], fov: 36 }}
        dpr={[1, 1.8]}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => {
          gl.setClearColor(VIEWER_BACKGROUND);
        }}
        style={{ touchAction: "none" }}
      >
        <ambientLight intensity={1.25} />
        <directionalLight position={[3, 5, 4]} intensity={2.1} />
        <directionalLight position={[-4, 2, -3]} intensity={1.15} />
        <Suspense fallback={<Html center className="whitespace-nowrap text-xs font-medium text-slate-500">Carregando modelo muscular...</Html>}>
          <Environment preset="studio" />
          <Bounds fit clip margin={1.15}>
            <MuscleModel
              selectedMuscleId={selectedMuscleId}
              onMuscleSelected={onMuscleSelected}
              selectedMeshName={selectedMeshName}
              onMeshSelected={onMeshSelected}
              coveredMuscleIds={coveredMuscleIds}
              volumeByMuscle={volumeByMuscle}
              mode={mode}
              anatomyType={anatomyType}
              selectedTendonName={selectedTendonName}
              onTendonSelected={onTendonSelected}
              volumeByTendon={volumeByTendon}
              depth={depth}
              side={side}
              onStructureSelected={setSelectedStructure}
            />
          </Bounds>
        </Suspense>
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          enablePan={false}
          minDistance={1.5}
          maxDistance={5.5}
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI - 0.12}
          rotateSpeed={0.7}
          zoomSpeed={0.55}
        />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[10px] font-medium text-white/65">
        Arraste para girar · {anatomyType === "muscles" ? "selecione uma estrutura muscular" : "modelo em cinza · Aquiles e fáscias nomeadas em dourado"}
      </div>
      {selectedStructure && <div className="pointer-events-none absolute bottom-9 left-3 max-w-[70%] truncate rounded-lg bg-black/55 px-2.5 py-1.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">{selectedStructure}</div>}
    </div>
  );
}

useGLTF.preload(MODEL_URL);
