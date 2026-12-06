import { useEffect, useMemo, useRef, useState } from "react";
import {
  ATTRIBUTION,
  modelUrl,
  structuresFor,
  type AnatomySex,
} from "open-anatomy-3d";
import { findMuscleGroup } from "../service/muscleGroups";

type StructureItem = { key: string; label: string; muscleId: string | null };

export default function Anatomia3DViewer({
  sex,
  selectedMuscleId,
  onMuscleSelected,
}: {
  sex: AnatomySex;
  selectedMuscleId: string;
  onMuscleSelected: (muscleId: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const structures = useMemo<StructureItem[]>(
    () =>
      structuresFor(sex)
        .filter((item) => item.system === "muscles")
        .map((item) => ({
          key: item.key,
          label: item.label,
          muscleId: findMuscleGroup(item.label)?.id ?? null,
        })),
    [sex],
  );

  const source = useMemo(() => {
    const config = JSON.stringify({ model: modelUrl(sex), structures }).replace(
      /</g,
      "\\u003c",
    );
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
            *{box-sizing:border-box}html,body,#root{margin:0;width:100%;height:100%;overflow:hidden;background:#f1f3f5;font-family:Arial,sans-serif}canvas{display:block;width:100%;height:100%;touch-action:none}#status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#737b86;font-size:13px;background:#f1f3f5}#hint{position:absolute;bottom:12px;left:0;right:0;text-align:center;color:#657080;font-size:11px;pointer-events:none}
            </style></head><body><div id="root"><div id="status">Carregando anatomia 3D…</div><div id="hint">Arraste para girar · use a roda para aproximar · clique em um músculo</div></div>
            <script>window.ANATOMY_CONFIG=${config};</script>
            <script type="module">
                import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
                import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
                import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js';
                import {MeshoptDecoder} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/meshopt_decoder.module.js';
                const cfg=window.ANATOMY_CONFIG,byKey=new Map(cfg.structures.map(s=>[s.key,s])),byMuscle=new Map();
                cfg.structures.forEach(s=>{if(s.muscleId){if(!byMuscle.has(s.muscleId))byMuscle.set(s.muscleId,[]);byMuscle.get(s.muscleId).push(s.key)}});
                const scene=new THREE.Scene();scene.background=new THREE.Color('#f1f3f5');
                const camera=new THREE.PerspectiveCamera(34,1,.01,100);camera.position.set(2.1,1.25,3.1);
                const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setSize(innerWidth,innerHeight);document.getElementById('root').prepend(renderer.domElement);
                scene.add(new THREE.HemisphereLight(0xffffff,0x8a8c91,2));const keyLight=new THREE.DirectionalLight(0xffffff,2.1);keyLight.position.set(3,5,4);scene.add(keyLight);const fill=new THREE.DirectionalLight(0xffffff,1.1);fill.position.set(-4,2,-3);scene.add(fill);
                const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=1.3;controls.maxDistance=6;controls.target.set(0,.9,0);
                const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);let muscleRoot=null;const meshByKey=new Map(),originalMaterials=new Map();
                function resetMaterials(){for(const [mesh,material] of originalMaterials)mesh.material=material}
                function selectMuscle(id){if(!meshByKey.size){window.pendingSelectedId=id;return}resetMaterials();(byMuscle.get(id)||[]).forEach(k=>{const node=meshByKey.get(k);if(!node)return;node.traverse(obj=>{if(!obj.isMesh)return;const source=Array.isArray(obj.material)?obj.material:[obj.material];obj.material=source.map(m=>{const copy=m.clone();copy.vertexColors=false;copy.color.set('#347ed8');copy.emissive=new THREE.Color('#164d9b');copy.emissiveIntensity=.34;return copy})})})}
                window.addEventListener('message',event=>{const data=event.data;if(data?.source==='treino-anatomy'&&data.type==='select')selectMuscle(data.muscleId)});
                loader.load(cfg.model,gltf=>{const model=gltf.scene;scene.add(model);model.traverse(obj=>{if(!obj.isMesh)return;let current=obj;while(current&&current!==model){if(byKey.has(current.name)){meshByKey.set(current.name,current);break}current=current.parent}});
                    muscleRoot=model.getObjectByName('muscles');if(!muscleRoot){document.getElementById('status').textContent='Camada muscular não encontrada.';parent.postMessage({source:'treino-anatomy',type:'error'},'*');return}
                    ['skin','skeleton','organs','vessels','nerves'].forEach(name=>{const layer=model.getObjectByName(name);if(layer)layer.visible=false});muscleRoot.visible=true;
                    muscleRoot.traverse(obj=>{if(obj.isMesh){const mats=Array.isArray(obj.material)?obj.material:[obj.material];obj.material=mats.map(m=>{const copy=m.clone();copy.vertexColors=false;copy.color.set('#c77f70');copy.roughness=.82;return copy});originalMaterials.set(obj,obj.material)}});if(window.pendingSelectedId)selectMuscle(window.pendingSelectedId);
                    const bounds=new THREE.Box3().setFromObject(muscleRoot),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());model.position.x-=center.x;model.position.z-=center.z;controls.target.set(0,size.y*.52,0);camera.position.set(size.x*1.3,size.y*.72,size.z*2.1);camera.lookAt(0,size.y*.52,0);document.getElementById('status').remove();parent.postMessage({source:'treino-anatomy',type:'ready'},'*');
                },undefined,()=>{document.getElementById('status').textContent='Não foi possível carregar o modelo. Verifique sua conexão.';parent.postMessage({source:'treino-anatomy',type:'error'},'*')});
                const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
                renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});
                renderer.domElement.addEventListener('pointerup',e=>{if(!down||!muscleRoot||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObject(muscleRoot,true);if(!hits.length)return;let node=hits[0].object;while(node&&!byKey.has(node.name))node=node.parent;if(!node)return;const item=byKey.get(node.name);if(item?.muscleId){selectMuscle(item.muscleId);parent.postMessage({source:'treino-anatomy',type:'select',muscleId:item.muscleId},'*')}});
                function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();
            </script></body></html>`;
  }, [sex, structures]);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [sex]);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.data?.source !== "treino-anatomy"
      )
        return;
      if (event.data.type === "ready") setLoaded(true);
      if (event.data.type === "error") setFailed(true);
      if (
        event.data.type === "select" &&
        typeof event.data.muscleId === "string"
      )
        onMuscleSelected(event.data.muscleId);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [onMuscleSelected]);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage(
      { source: "treino-anatomy", type: "select", muscleId: selectedMuscleId },
      "*",
    );
  }, [selectedMuscleId, loaded]);

  return (
    <div>
      <div className="relative h-[390px] overflow-hidden rounded-2xl bg-[#f1f3f5] md:h-[500px]">
        <iframe
          key={sex}
          ref={frame}
          title="Modelo anatômico muscular 3D"
          srcDoc={source}
          sandbox="allow-scripts"
          className="h-full w-full border-0"
          onError={() => setFailed(true)}
        />
        {!loaded && !failed && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#f1f3f5] text-sm font-medium text-[#737b86]">
            Preparando modelo anatômico…
          </div>
        )}
        {failed && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl bg-white/95 p-3 text-center text-xs text-[#737b86]">
            O modelo anatômico não carregou. Verifique a conexão com a internet
            e atualize a página.
          </div>
        )}
      </div>
      <p className="mt-2 text-[9px] leading-4 text-[#8b9188]">{ATTRIBUTION}</p>
    </div>
  );
}
