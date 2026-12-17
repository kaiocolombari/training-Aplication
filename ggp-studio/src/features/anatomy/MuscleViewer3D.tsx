import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Bounds, Environment, Html, OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Color, Mesh, MeshStandardMaterial, Vector3, type Material } from "three";
import { muscleGroupFromMeshName } from "./muscleMeshGroups";

export type Mode = "selection" | "exercise-volume" | "set-volume" | "coverage";
export type AnatomyType = "muscles" | "tendons";
type MuscleDepth = "superficial" | "deep" | "all";
type BodySide = "both" | "left" | "right";
type Props = { selectedMuscleId: string | null; onMuscleSelected: (id: string | null) => void; coveredMuscleIds: string[]; volumeByMuscle: Record<string, number>; mode: Mode; anatomyType?: AnatomyType; showSynergists?: boolean; onToggleSynergists?: () => void };
const MODEL_URL = `${import.meta.env.BASE_URL}ecorche/ecorche.meshopt.glb`;
const BACKGROUND = "#26352F";

function structureName(mesh: Mesh) { return String(mesh.userData.name ?? mesh.name ?? "Estrutura anatômica"); }
function structureLayer(mesh: Mesh) { return String(mesh.userData.layer ?? ""); }
function isTendon(mesh: Mesh) { return structureName(mesh).toLowerCase().includes("tendon"); }
function isFascia(mesh: Mesh) { const name = structureName(mesh).toLowerCase(); return name.includes("thoracolumbar fascia") || name.includes("iliotibial tract") || name.includes("linea alba") || (name.includes("fascia") && !name.includes("tensor fasciae latae")); }
function isMuscle(mesh: Mesh) { return ["deep muscles", "superficial muscles"].includes(structureLayer(mesh)) && !isTendon(mesh) && !isFascia(mesh) && !structureName(mesh).toLowerCase().includes("retinaculum"); }
function groupFor(mesh: Mesh) { return muscleGroupFromMeshName(structureName(mesh), String(mesh.userData.group ?? "")); }

function makeTendonMaterial(source: Material, hasVertexColors: boolean) {
  const material = source.clone() as MeshStandardMaterial;
  material.color.set("#F1D6A7");
  material.vertexColors = hasVertexColors;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      #ifdef USE_COLOR
        float tendonSignal = vColor.g / max(vColor.r, 0.001);
        if (tendonSignal < 0.55 || vColor.g < 0.04) discard;
      #else
        discard;
      #endif`);
  };
  material.customProgramCacheKey = () => "ecorche-tendinous-vertex-mask-v1";
  return material;
}

function Model({ selectedMuscleId, onMuscleSelected, coveredMuscleIds, volumeByMuscle, mode, anatomyType = "muscles", depth, side, onStructureSelected }: Props & { depth: MuscleDepth; side: BodySide; onStructureSelected: (name: string) => void }) {
  const { scene } = useGLTF(MODEL_URL, true, true);
  const [hovered, setHovered] = useState<string | null>(null);
  const covered = useMemo(() => new Set(coveredMuscleIds), [coveredMuscleIds]);
  const max = useMemo(() => Math.max(0, ...Object.values(volumeByMuscle)), [volumeByMuscle]);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const layer = String(object.userData.layer ?? "");
      object.visible = isMuscle(object) && layer === "superficial muscles";
      const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
      const hasVertexColors = Boolean(object.geometry.getAttribute("color"));
      const muscleMaterials = sourceMaterials.map(source => {
        const material = source.clone() as MeshStandardMaterial;
        material.color.set("#ffffff");
        material.vertexColors = hasVertexColors;
        material.emissive.set("#000000");
        material.emissiveIntensity = 0;
        return material;
      });
      const tendonMaterials = sourceMaterials.map(source => makeTendonMaterial(source, hasVertexColors));
      object.userData.__ecorcheMuscleMaterials = muscleMaterials;
      object.userData.__ecorcheTendonMaterials = tendonMaterials;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    const bounds = new Box3().setFromObject(clone);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    clone.position.sub(center);
    clone.scale.setScalar(2.05 / (Math.max(size.x, size.y, size.z) || 1));
    return clone;
  }, [scene]);
  useEffect(() => {
    model.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const layer = structureLayer(object);
      const tendon = isTendon(object);
      const fascia = isFascia(object);
      const muscle = isMuscle(object);
      const structureSide = String(object.userData.side ?? "midline");
      const sideVisible = side === "both" || structureSide === "midline" || structureSide === side;
      const depthVisible = depth === "all" || layer === `${depth} muscles`;
      const group = groupFor(object);
      const muscleMaterials = object.userData.__ecorcheMuscleMaterials as MeshStandardMaterial[];
      const tendonMaterials = object.userData.__ecorcheTendonMaterials as MeshStandardMaterial[];
      const useTendonView = anatomyType === "tendons";
      object.visible = sideVisible && (useTendonView ? tendon || fascia || (muscle && depthVisible) : muscle && depthVisible);
      const activeMaterials = useTendonView && !tendon && !fascia ? tendonMaterials : muscleMaterials;
      object.material = Array.isArray(object.material) ? activeMaterials : activeMaterials[0];
      if (useTendonView) {
        activeMaterials.forEach(material => {
          material.emissive.set(tendon ? "#9A6A25" : "#000000");
          material.emissiveIntensity = tendon ? .12 : 0;
          material.transparent = false;
          material.opacity = 1;
          material.depthWrite = true;
        });
        return;
      }

      const value = group ? volumeByMuscle[group] ?? 0 : 0;
      const selected = group === selectedMuscleId;
      const isCovered = Boolean(group && covered.has(group));
      let emissive = "#000000";
      let intensity = 0;
      if (object.name === hovered) { emissive = "#93C5FD"; intensity = .24; }
      else if (mode === "selection" && selected) { emissive = "#2563EB"; intensity = .2; }
      else if (mode === "coverage" && isCovered) { emissive = "#BBF7D0"; intensity = .22; }
      else if (mode === "selection" && isCovered) { emissive = "#BBF7D0"; intensity = .08; }
      else if ((mode === "exercise-volume" || mode === "set-volume") && value > 0 && max > 0) {
        emissive = new Color("#FECACA").lerp(new Color("#991B1B"), .18 + value / max * .82).getStyle(); intensity = .34;
      }
      const fadeOuterLayer = depth === "all" && layer === "superficial muscles";
      activeMaterials.forEach(material => {
        material.emissive.set(emissive);
        material.emissiveIntensity = intensity;
        material.transparent = fadeOuterLayer;
        material.opacity = fadeOuterLayer ? .24 : 1;
        material.depthWrite = !fadeOuterLayer;
      });
    });
  }, [model, hovered, selectedMuscleId, covered, volumeByMuscle, max, mode, anatomyType, depth, side]);
  useEffect(() => () => { document.body.style.cursor = ""; }, []);
  const pointerOver = (event: ThreeEvent<PointerEvent>) => {
    if (!(event.object instanceof Mesh) || (!isMuscle(event.object) && !isTendon(event.object) && !isFascia(event.object))) return;
    event.stopPropagation(); setHovered(event.object.name); document.body.style.cursor = "pointer";
  };
  const pointerOut = (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); setHovered(null); document.body.style.cursor = ""; };
  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (!(event.object instanceof Mesh)) return;
    onStructureSelected(structureName(event.object));
    const id = groupFor(event.object);
    if (id) onMuscleSelected(selectedMuscleId === id ? null : id);
  };
  return <primitive object={model} onPointerOver={pointerOver} onPointerOut={pointerOut} onClick={click} />;
}

export default function MuscleViewer3D(props: Props) {
  const [depth, setDepth] = useState<MuscleDepth>("superficial");
  const [side, setSide] = useState<BodySide>("both");
  const [selectedStructure, setSelectedStructure] = useState("");
  useEffect(() => setSelectedStructure(""), [props.anatomyType]);
  return <div className="muscle-viewer-3d">
    <div className="anatomy-filter-row">
      <label>Camada <select value={depth} onChange={event => setDepth(event.target.value as MuscleDepth)}><option value="superficial">Superficial</option><option value="deep">Profunda</option><option value="all">Ambas</option></select></label>
      <label>Lado <select value={side} onChange={event => setSide(event.target.value as BodySide)}><option value="both">Ambos</option><option value="left">Esquerdo</option><option value="right">Direito</option></select></label>
    </div>
    {props.anatomyType !== "tendons" && props.onToggleSynergists && <button type="button" className={`anatomy-synergy-toggle ${props.showSynergists ? "active" : ""}`} aria-pressed={Boolean(props.showSynergists)} onClick={props.onToggleSynergists}>Sinergistas {props.showSynergists ? "ativos" : "desativados"}</button>}
    <Canvas camera={{ position: [0, .25, 3.5], fov: 36 }} dpr={[1, 1.8]} gl={{ antialias: true, alpha: false }} onCreated={({ gl }) => gl.setClearColor(BACKGROUND)} style={{ touchAction: "none" }}>
      <ambientLight intensity={1.25} /><directionalLight position={[3, 5, 4]} intensity={2.1} /><directionalLight position={[-4, 2, -3]} intensity={1.15} />
      <Suspense fallback={<Html center><span style={{ color: "#ffffffb3", fontSize: 12, whiteSpace: "nowrap" }}>Carregando anatomia Écorché...</span></Html>}><Environment preset="studio" /><Bounds fit clip margin={1.15}><Model {...props} depth={depth} side={side} onStructureSelected={setSelectedStructure} /></Bounds></Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={.08} enablePan={false} minDistance={1.5} maxDistance={5.5} minPolarAngle={.12} maxPolarAngle={Math.PI - .12} rotateSpeed={.7} zoomSpeed={.55} />
    </Canvas>
    {selectedStructure && <div className="muscle-viewer-selected-structure">{selectedStructure}</div>}
    <div className="muscle-viewer-hint">Arraste para girar · {props.anatomyType === "tendons" ? "tendão calcâneo e regiões aponeuróticas" : "selecione uma estrutura muscular"}</div>
  </div>;
}

useGLTF.preload(MODEL_URL);
