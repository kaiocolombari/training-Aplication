import { Asset } from "expo-asset";
import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { MUSCLE_MESH_GROUPS } from "@/data/muscleMeshGroups";
import ecorcheModelAsset from "../assets/models/ecorche/ecorche.meshopt.glb";

type WebViewHandle = { injectJavaScript: (script: string) => void };
type AnatomyType = "muscles" | "tendons";
type MuscleDepth = "superficial" | "deep" | "all";
type BodySide = "both" | "left" | "right";
const NativeWebView = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<WebViewHandle> }>;

type Anatomy3DViewerProps = {
  selectedMuscleId: string | null;
  onMuscleSelected: (muscleId: string | null) => void;
  coveredMuscleIds?: string[];
  volumeByMuscle?: Record<string, number>;
  mode?: "selection" | "exercise-volume" | "set-volume" | "coverage";
  anatomyType?: AnatomyType;
  showSynergists?: boolean;
  onToggleSynergists?: () => void;
};

export function Anatomy3DViewer({
  selectedMuscleId,
  onMuscleSelected,
  coveredMuscleIds = [],
  volumeByMuscle = {},
  mode = "selection",
  anatomyType = "muscles",
  showSynergists = false,
  onToggleSynergists,
}: Anatomy3DViewerProps) {
  const webView = useRef<WebViewHandle | null>(null);
  const [modelUri, setModelUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [depth, setDepth] = useState<MuscleDepth>("superficial");
  const [side, setSide] = useState<BodySide>("both");
  const [selectedStructure, setSelectedStructure] = useState("");

  useEffect(() => {
    let active = true;
    Asset.loadAsync(ecorcheModelAsset)
      .then(([asset]) => {
        if (active) setModelUri(asset.localUri ?? asset.uri);
      })
      .catch(() => {
        if (active) {
          setError(true);
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const html = useMemo(() => {
    if (!modelUri) return "";
    const config = JSON.stringify({ model: modelUri, meshGroups: MUSCLE_MESH_GROUPS }).replace(/</g, "\\u003c");
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body,#root{margin:0;width:100%;height:100%;overflow:hidden;background:#26352F;font-family:Arial,sans-serif}canvas{display:block;width:100%;height:100%;touch-action:none}#hint{position:absolute;bottom:10px;left:0;right:0;text-align:center;color:#FFFFFFA8;font-size:10px;pointer-events:none}
    </style></head><body><div id="root"><div id="hint">Arraste para girar · toque em uma estrutura para selecionar</div></div>
    <script>window.ANATOMY_CONFIG=${config};</script>
    <script type="module">
      import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
      import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
      import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js';
      import {MeshoptDecoder} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/meshopt_decoder.module.js';
      const cfg=window.ANATOMY_CONFIG,scene=new THREE.Scene();scene.background=new THREE.Color('#26352F');
      const camera=new THREE.PerspectiveCamera(36,1,.01,100);camera.position.set(0,.25,3.5);
      const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#26352F');renderer.setSize(innerWidth,innerHeight);document.getElementById('root').prepend(renderer.domElement);
      scene.add(new THREE.AmbientLight(0xffffff,1.25));const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(3,5,4);scene.add(key);const fill=new THREE.DirectionalLight(0xffffff,1.15);fill.position.set(-4,2,-3);scene.add(fill);
      const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;controls.enablePan=false;controls.minDistance=1.5;controls.maxDistance=5.5;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI-.12;controls.rotateSpeed=.7;controls.zoomSpeed=.55;controls.target.set(0,0,0);
      const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let model=null,selectedId=null,hoveredMesh=null,covered=new Set(),viewMode='selection',volume={},anatomyType='muscles',depth='superficial',side='both';
      function structureName(obj){return String(obj.userData?.name||obj.name||'Estrutura anatômica')}
      function isTendon(obj){return structureName(obj).toLowerCase().includes('tendon')}
      function isFascia(obj){const name=structureName(obj).toLowerCase();return name.includes('thoracolumbar fascia')||name.includes('iliotibial tract')||name.includes('linea alba')||(name.includes('fascia')&&!name.includes('tensor fasciae latae'))}
      function isMuscle(obj){return ['deep muscles','superficial muscles'].includes(String(obj.userData?.layer||''))&&!isTendon(obj)&&!isFascia(obj)&&!structureName(obj).toLowerCase().includes('retinaculum')}
      function groupFor(obj){const values=[structureName(obj),String(obj.userData?.group||'')].filter(Boolean);for(const value of values){const normalized=value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/\\b(left|right|muscle|of|set)\\b/g,' ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(cfg.meshGroups[normalized])return cfg.meshGroups[normalized];const match=Object.entries(cfg.meshGroups).filter(([key])=>normalized===key||normalized.includes('-'+key)||normalized.startsWith(key+'-')).sort(([a],[b])=>b.length-a.length)[0];if(match)return match[1]}return null}
      function makeTendonMaterial(source,hasColors){const material=source.clone();material.color.set('#F1D6A7');material.vertexColors=hasColors;material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\\n#ifdef USE_COLOR\\nfloat tendonSignal=vColor.g/max(vColor.r,0.001);if(tendonSignal<0.55||vColor.g<0.04)discard;\\n#else\\ndiscard;\\n#endif')};material.customProgramCacheKey=()=> 'ecorche-tendinous-vertex-mask-v1';return material}
      function paint(){if(!model)return;const max=Math.max(0,...Object.values(volume));model.traverse(obj=>{if(!obj.isMesh)return;const layer=String(obj.userData?.layer||''),tendon=isTendon(obj),fascia=isFascia(obj),muscle=isMuscle(obj),structureSide=String(obj.userData?.side||'midline');const sideVisible=side==='both'||structureSide==='midline'||structureSide===side;const depthVisible=depth==='all'||layer===depth+' muscles';obj.visible=sideVisible&&(anatomyType==='tendons'?(tendon||fascia||(muscle&&depthVisible)):(muscle&&depthVisible));const muscleMaterial=obj.userData.__ecorcheMuscleMaterial,tendonMaterial=obj.userData.__ecorcheTendonMaterial;obj.material=anatomyType==='tendons'&&!tendon&&!fascia?tendonMaterial:muscleMaterial;if(anatomyType==='tendons'){obj.material.emissive?.set(tendon?'#9A6A25':'#000000');if(obj.material.emissive)obj.material.emissiveIntensity=tendon?0.12:0;obj.material.transparent=false;obj.material.opacity=1;obj.material.depthWrite=true;return}const group=groupFor(obj),value=group?(volume[group]||0):0;let emissive='#000000',intensity=0;if(obj.name===hoveredMesh){emissive='#93C5FD';intensity=.24}else if(viewMode==='selection'&&group===selectedId){emissive='#2563EB';intensity=.2}else if(viewMode==='coverage'&&group&&covered.has(group)){emissive='#BBF7D0';intensity=.22}else if(viewMode==='selection'&&group&&covered.has(group)){emissive='#BBF7D0';intensity=.08}else if((viewMode==='exercise-volume'||viewMode==='set-volume')&&value>0&&max>0){emissive=new THREE.Color('#FECACA').lerp(new THREE.Color('#991B1B'),.18+value/max*.82);intensity=.34}const fade=depth==='all'&&layer==='superficial muscles';obj.material.emissive?.set(emissive);if(obj.material.emissive)obj.material.emissiveIntensity=intensity;obj.material.transparent=fade;obj.material.opacity=fade?0.24:1;obj.material.depthWrite=!fade})}
      function setSelectedMuscle(id){selectedId=id||null;paint()};window.setSelectedMuscle=setSelectedMuscle;
      function setCoveredMuscles(ids){covered=new Set(Array.isArray(ids)?ids:[]);paint()};window.setCoveredMuscles=setCoveredMuscles;
      function setMuscleViewMode(nextMode,nextVolume){viewMode=nextMode||'selection';volume=nextVolume||{};paint()};window.setMuscleViewMode=setMuscleViewMode;
      function setAnatomyFilters(nextDepth,nextSide,nextType){depth=nextDepth||'superficial';side=nextSide||'both';anatomyType=nextType||'muscles';paint()};window.setAnatomyFilters=setAnatomyFilters;
      function cast(e){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);return model?raycaster.intersectObject(model,true).filter(hit=>hit.object.visible):[]}
      let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});
      renderer.domElement.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const hit=cast(e)[0]?.object;hoveredMesh=hit&&(isMuscle(hit)||isTendon(hit)||isFascia(hit))?hit.name:null;renderer.domElement.style.cursor=hoveredMesh?'pointer':'grab';paint()});
      renderer.domElement.addEventListener('pointerleave',()=>{hoveredMesh=null;renderer.domElement.style.cursor='grab';paint()});
      renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>8){down=null;return}const hit=cast(e)[0]?.object;down=null;if(!hit?.isMesh)return;const id=groupFor(hit),name=structureName(hit);if(id)setSelectedMuscle(selectedId===id?null:id);window.ReactNativeWebView?.postMessage(JSON.stringify({type:'select',muscleId:id?selectedId:null,structureName:name}))});
      loader.load(cfg.model,gltf=>{model=gltf.scene;model.traverse(obj=>{if(!obj.isMesh)return;const original=Array.isArray(obj.material)?obj.material[0]:obj.material,hasColors=Boolean(obj.geometry.getAttribute('color'));const muscleMaterial=original.clone();muscleMaterial.color.set('#ffffff');muscleMaterial.vertexColors=hasColors;muscleMaterial.emissive?.set('#000000');const tendonMaterial=makeTendonMaterial(original,hasColors);obj.userData.__ecorcheMuscleMaterial=muscleMaterial;obj.userData.__ecorcheTendonMaterial=tendonMaterial;obj.castShadow=true;obj.receiveShadow=true});paint();const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());model.position.sub(center);model.scale.setScalar(2.05/Math.max(size.x,size.y,size.z));scene.add(model);camera.position.set(0,.25,3.5);controls.target.set(0,0,0);controls.update();paint();window.ReactNativeWebView?.postMessage(JSON.stringify({type:'ready'}))},undefined,error=>window.ReactNativeWebView?.postMessage(JSON.stringify({type:'error',message:String(error)})));
      function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();
    </script></div></body></html>`;
  }, [modelUri]);

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(`window.setSelectedMuscle && window.setSelectedMuscle(${JSON.stringify(selectedMuscleId)}); true;`);
  }, [selectedMuscleId, ready]);

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(`window.setCoveredMuscles && window.setCoveredMuscles(${JSON.stringify(coveredMuscleIds)}); true;`);
  }, [coveredMuscleIds, ready]);

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(`window.setMuscleViewMode && window.setMuscleViewMode(${JSON.stringify(mode)}, ${JSON.stringify(volumeByMuscle)}); true;`);
  }, [mode, volumeByMuscle, ready]);

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(`window.setAnatomyFilters && window.setAnatomyFilters(${JSON.stringify(depth)}, ${JSON.stringify(side)}, ${JSON.stringify(anatomyType)}); true;`);
  }, [depth, side, anatomyType, ready]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as { type?: string; muscleId?: string | null; structureName?: string };
      if (message.type === "ready") { setReady(true); setLoading(false); }
      if (message.type === "select") {
        setSelectedStructure(message.structureName ?? "");
        onMuscleSelected(message.muscleId ?? null);
      }
      if (message.type === "error") { setError(true); setLoading(false); }
    } catch {
      // Ignore messages that are not viewer events.
    }
  };

  const filterButton = (active: boolean) => `rounded-full border px-3 py-2 ${active ? "border-[#477BC8] bg-[#EAF2FF]" : "border-line bg-[#FAFAF8]"}`;

  return (
    <View>
      <View className="mb-3 flex-row flex-wrap gap-2">
        <Pressable onPress={() => setDepth("superficial")} className={filterButton(depth === "superficial")}><Text className={`text-[10px] font-bold ${depth === "superficial" ? "text-[#2866B5]" : "text-muted"}`}>Superficial</Text></Pressable>
        <Pressable onPress={() => setDepth("deep")} className={filterButton(depth === "deep")}><Text className={`text-[10px] font-bold ${depth === "deep" ? "text-[#2866B5]" : "text-muted"}`}>Profunda</Text></Pressable>
        <Pressable onPress={() => setDepth("all")} className={filterButton(depth === "all")}><Text className={`text-[10px] font-bold ${depth === "all" ? "text-[#2866B5]" : "text-muted"}`}>Ambas</Text></Pressable>
        <View className="w-px bg-line" />
        <Pressable onPress={() => setSide("both")} className={filterButton(side === "both")}><Text className={`text-[10px] font-bold ${side === "both" ? "text-[#2866B5]" : "text-muted"}`}>Ambos lados</Text></Pressable>
        <Pressable onPress={() => setSide("left")} className={filterButton(side === "left")}><Text className={`text-[10px] font-bold ${side === "left" ? "text-[#2866B5]" : "text-muted"}`}>Esquerdo</Text></Pressable>
        <Pressable onPress={() => setSide("right")} className={filterButton(side === "right")}><Text className={`text-[10px] font-bold ${side === "right" ? "text-[#2866B5]" : "text-muted"}`}>Direito</Text></Pressable>
      </View>
      <View className="h-[350px] overflow-hidden rounded-2xl bg-[#26352F] sm:h-[420px]">
        {modelUri ? <NativeWebView
          ref={webView}
          source={{ html, baseUrl: modelUri.slice(0, modelUri.lastIndexOf("/") + 1) }}
          originWhitelist={["*"]}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          bounces={false}
          onMessage={handleMessage}
          mixedContentMode="always"
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          style={{ backgroundColor: "#26352F" }}
        /> : null}
        {loading && !error ? <View pointerEvents="none" className="absolute inset-0 items-center justify-center bg-[#26352F]"><ActivityIndicator color="#D5E7D8" /><Text className="mt-2 text-[11px] text-white/70">Preparando anatomia Écorché…</Text></View> : null}
        {error ? <View pointerEvents="none" className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 p-3"><Text className="text-center text-[10px] text-muted">Não foi possível carregar o modelo anatômico. Feche e abra esta tela novamente.</Text></View> : null}
        {anatomyType === "muscles" && onToggleSynergists ? <Pressable onPress={onToggleSynergists} accessibilityRole="button" accessibilityState={{ selected: showSynergists }} className={`absolute right-3 top-3 rounded-xl border px-3 py-2 ${showSynergists ? "border-[#B8D99B] bg-[#E3F0D5]" : "border-white/25 bg-black/45"}`}><Text className={`text-[9px] font-extrabold ${showSynergists ? "text-[#294126]" : "text-white"}`}>Sinergistas {showSynergists ? "ativos" : "desativados"}</Text></Pressable> : null}
      </View>
      {selectedStructure ? <Text className="mt-2 text-[10px] font-semibold text-muted">Estrutura selecionada: {selectedStructure}</Text> : null}
    </View>
  );
}
