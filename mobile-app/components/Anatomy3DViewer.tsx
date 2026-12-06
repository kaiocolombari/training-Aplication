import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { ATTRIBUTION, structuresFor, modelUrl, type AnatomySex } from "open-anatomy-3d";

type AnatomyStructureItem = { key: string; label: string; muscleId: string | null };
const NativeWebView = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<{ injectJavaScript: (script: string) => void }> }>;

export function Anatomy3DViewer({ sex, selectedMuscleId, onMuscleSelected, resolveMuscleId }: {
  sex: AnatomySex;
  selectedMuscleId: string;
  onMuscleSelected: (muscleId: string) => void;
  resolveMuscleId: (label: string) => string | null;
}) {
  const webView = useRef<{ injectJavaScript: (script: string) => void } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const structures = useMemo<AnatomyStructureItem[]>(() => structuresFor(sex)
    .filter((item) => item.system === "muscles")
    .map((item) => ({ key: item.key, label: item.label, muscleId: resolveMuscleId(item.label) })), [sex, resolveMuscleId]);

  const html = useMemo(() => {
    const payload = JSON.stringify({ model: modelUrl(sex), structures }).replace(/</g, "\\u003c");
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body,#root{margin:0;width:100%;height:100%;overflow:hidden;background:#f1f3f5;font-family:Arial,sans-serif}canvas{display:block;width:100%;height:100%;touch-action:none}#status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#737b86;font-size:12px;background:#f1f3f5}#hint{position:absolute;bottom:10px;left:0;right:0;text-align:center;color:#657080;font-size:10px;pointer-events:none}
    </style></head><body><div id="root"><div id="status">Carregando anatomia 3D…</div><div id="hint">Arraste para girar · toque em um músculo para selecionar</div></div>
    <script>window.ANATOMY_CONFIG=${payload};</script>
    <script type="module">
      import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
      import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
      import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js';
      import {MeshoptDecoder} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/meshopt_decoder.module.js';
      const cfg=window.ANATOMY_CONFIG, byKey=new Map(cfg.structures.map(s=>[s.key,s])), byMuscle=new Map();
      cfg.structures.forEach(s=>{if(s.muscleId){if(!byMuscle.has(s.muscleId))byMuscle.set(s.muscleId,[]);byMuscle.get(s.muscleId).push(s.key)}});
      const scene=new THREE.Scene();scene.background=new THREE.Color('#f1f3f5');
      const camera=new THREE.PerspectiveCamera(34,1,.01,100);camera.position.set(2.1,1.25,3.1);
      const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setSize(innerWidth,innerHeight);document.getElementById('root').prepend(renderer.domElement);
      scene.add(new THREE.HemisphereLight(0xffffff,0x8a8c91,2));const keyLight=new THREE.DirectionalLight(0xffffff,2.1);keyLight.position.set(3,5,4);scene.add(keyLight);const fill=new THREE.DirectionalLight(0xffffff,1.1);fill.position.set(-4,2,-3);scene.add(fill);
      const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=1.3;controls.maxDistance=6;controls.target.set(0,.9,0);
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);let muscleRoot=null,selectedId=null;const meshByKey=new Map(),originalMaterials=new Map();
      function resetMaterials(){for(const [mesh,material] of originalMaterials){mesh.material=material}}
      function selectMuscle(id){selectedId=id;if(!meshByKey.size){window.pendingSelectedId=id;return}resetMaterials();const keys=byMuscle.get(id)||[];keys.forEach(k=>{const node=meshByKey.get(k);if(!node)return;node.traverse(obj=>{if(!obj.isMesh)return;const source=Array.isArray(obj.material)?obj.material: [obj.material];obj.material=source.map(m=>{const copy=m.clone();copy.vertexColors=false;copy.color.set('#347ed8');copy.emissive=new THREE.Color('#164d9b');copy.emissiveIntensity=.34;return copy});});});}
      window.selectMuscle=selectMuscle;
      loader.load(cfg.model,gltf=>{const model=gltf.scene;scene.add(model);model.traverse(obj=>{if(obj.isMesh){obj.frustumCulled=true;const parent=obj;let current=parent;while(current&&current!==model){if(byKey.has(current.name)){meshByKey.set(current.name,current);break}current=current.parent}}});
        muscleRoot=model.getObjectByName('muscles');if(!muscleRoot){document.getElementById('status').textContent='Não foi possível localizar a camada muscular.';return}
        ['skin','skeleton','organs','vessels','nerves'].forEach(name=>{const layer=model.getObjectByName(name);if(layer)layer.visible=false});muscleRoot.visible=true;
        muscleRoot.traverse(obj=>{if(obj.isMesh){const mats=Array.isArray(obj.material)?obj.material:[obj.material];obj.material=mats.map(m=>{const copy=m.clone();copy.vertexColors=false;copy.color.set('#c77f70');copy.roughness=.82;return copy});originalMaterials.set(obj,obj.material)}});if(window.pendingSelectedId)selectMuscle(window.pendingSelectedId);
        const bounds=new THREE.Box3().setFromObject(muscleRoot),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());model.position.x-=center.x;model.position.z-=center.z;controls.target.set(0,size.y*.52,0);camera.position.set(size.x*1.3,size.y*.72,size.z*2.1);camera.lookAt(0,size.y*.52,0);document.getElementById('status').remove();
      },undefined,()=>{document.getElementById('status').textContent='Não foi possível carregar o modelo. Verifique sua conexão.';window.ReactNativeWebView?.postMessage(JSON.stringify({type:'error'}))});
      const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
      renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});
      renderer.domElement.addEventListener('pointerup',e=>{if(!down||!muscleRoot||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObject(muscleRoot,true);if(!hits.length)return;let node=hits[0].object;while(node&&!byKey.has(node.name))node=node.parent;if(!node)return;const item=byKey.get(node.name);if(item?.muscleId){selectMuscle(item.muscleId);window.ReactNativeWebView?.postMessage(JSON.stringify({type:'select',muscleId:item.muscleId,label:item.label}))}});
      function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();
      document.addEventListener('message',event=>{try{const data=JSON.parse(event.data);if(data.type==='select')selectMuscle(data.muscleId)}catch{}});window.addEventListener('message',event=>{try{const data=JSON.parse(event.data);if(data.type==='select')selectMuscle(data.muscleId)}catch{}});
    </script></div></body></html>`;
  }, [sex, structures]);

  useEffect(() => {
    if (!loading) webView.current?.injectJavaScript(`window.selectMuscle && window.selectMuscle(${JSON.stringify(selectedMuscleId)}); true;`);
  }, [selectedMuscleId, loading]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as { type?: string; muscleId?: string };
      if (message.type === "select" && message.muscleId) onMuscleSelected(message.muscleId);
      if (message.type === "error") setError(true);
    } catch { /* Ignore messages that are not viewer events. */ }
  };

  return <View>
    <View className="h-[360px] overflow-hidden rounded-2xl bg-[#F1F3F5]">
    <NativeWebView ref={webView} source={{ html }} originWhitelist={["*"]} javaScriptEnabled domStorageEnabled scrollEnabled={false} bounces={false} onLoadEnd={() => setLoading(false)} onMessage={handleMessage} mixedContentMode="always" allowFileAccess allowUniversalAccessFromFileURLs style={{ backgroundColor: "#F1F3F5" }} />
    {loading ? <View pointerEvents="none" className="absolute inset-0 items-center justify-center bg-[#F1F3F5]"><ActivityIndicator color="#536747" /><Text className="mt-2 text-[11px] text-muted">Preparando modelo anatômico…</Text></View> : null}
    {error ? <View pointerEvents="none" className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 p-2"><Text className="text-center text-[10px] text-muted">O modelo 3D precisa de conexão com a internet para carregar.</Text></View> : null}
    </View>
    <Text className="mt-2 text-[8px] leading-3 text-muted">{ATTRIBUTION}</Text>
  </View>;
}
