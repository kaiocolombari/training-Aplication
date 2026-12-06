import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Activity, ChevronRight, Layers3, RotateCcw } from "lucide-react";
import type { MuscleGroup } from "./types";

export default function AnatomyStudio({ muscles }: { muscles: MuscleGroup[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("Peitoral");
  const [view, setView] = useState<"front" | "back">("front");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const element = host.current;
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#f4f6f0");
    const camera = new THREE.PerspectiveCamera(35, element.clientWidth / element.clientHeight, .1, 100);
    camera.position.set(0, 1.1, 7.6);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(element.clientWidth, element.clientHeight); renderer.shadowMap.enabled = true;
    element.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x829080, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4, 6, 8); key.castShadow = true; scene.add(key);
    const model = new THREE.Group(); scene.add(model);
    const material = new THREE.MeshStandardMaterial({ color: "#c5c9bd", roughness: .72, metalness: .02 });
    const highlighted = new THREE.MeshStandardMaterial({ color: "#a7ce5b", roughness: .58, emissive: "#253718", emissiveIntensity: .13 });
    const add = (geometry: THREE.BufferGeometry, x:number,y:number,z:number, sx:number,sy:number,sz:number, group:string) => {
      const mesh = new THREE.Mesh(geometry, group === selected ? highlighted : material); mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.group = group; model.add(mesh);
    };
    const sphere = new THREE.SphereGeometry(1,24,18); const capsule = new THREE.CapsuleGeometry(.22,.75,5,12);
    add(sphere,0,1.82,0,.48,.57,.31,"Cabeça");
    add(capsule,0,.88,0,1.15,1.2,.9,"Tronco");
    add(sphere,0,1.35,.01,.66,.45,.34,"Peitoral");
    add(sphere,0,.83,.02,.54,.37,.31,"Abdômen");
    add(sphere,0,.25,0,.55,.38,.33,"Glúteos");
    for(const side of [-1,1]) {
      add(capsule,side*.78,1.15,0,.72,.7,.78,"Ombros");
      add(capsule,side*1.08,.36,0,.45,.85,.55,"Bíceps");
      add(capsule,side*1.12,-.38,0,.38,.82,.48,"Antebraços");
      add(capsule,side*.31,-.72,0,.66,1.05,.7,"Quadríceps");
      add(capsule,side*.33,-1.55,0,.43,1.08,.55,"Panturrilhas");
      if(view === "back") {
        add(sphere,side*.38,1.22,-.04,.44,.62,.25,"Costas");
        add(sphere,side*.32,.23,-.04,.38,.34,.28,"Glúteos");
        add(capsule,side*.31,-1.15,-.04,.53,.9,.5,"Posterior de coxa");
      } else add(capsule,side*.31,-1.15,.05,.53,.9,.5,"Quadríceps");
    }
    model.rotation.y = view === "back" ? Math.PI : 0;
    scene.add(new THREE.GridHelper(5,18,"#dce2d6","#e8ece4").translateY(-2.65));
    let dragging=false, previousX=0;
    const down=(event:PointerEvent)=>{dragging=true;previousX=event.clientX;renderer.domElement.setPointerCapture(event.pointerId);};
    const move=(event:PointerEvent)=>{if(!dragging)return;model.rotation.y += (event.clientX-previousX)*.008;previousX=event.clientX;};
    const up=()=>{dragging=false;};
    renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);
    let frame=0; const render=()=>{frame=requestAnimationFrame(render);renderer.render(scene,camera);}; render(); setReady(true);
    const resize=()=>{if(!element.clientWidth||!element.clientHeight)return;camera.aspect=element.clientWidth/element.clientHeight;camera.updateProjectionMatrix();renderer.setSize(element.clientWidth,element.clientHeight);};
    const observer=new ResizeObserver(resize);observer.observe(element);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);model.traverse((object)=>{if(object instanceof THREE.Mesh){object.geometry.dispose();if(Array.isArray(object.material))object.material.forEach((m)=>m.dispose());else object.material.dispose();}});renderer.dispose();element.removeChild(renderer.domElement);};
  }, [view, selected]);
  const options = [...new Set(["Peitoral","Costas","Ombros","Bíceps","Tríceps","Abdômen","Glúteos","Quadríceps","Posterior de coxa","Panturrilhas",...muscles.map((m)=>m.nome)])];
  return <section className="anatomy-studio panel"><div className="panel-heading"><div><span className="eyebrow">LOCAL 3D ANATOMY</span><h3>Mapa anatômico interativo</h3><p>Modelo procedural local para navegação por grupos musculares. Não é instrumento diagnóstico.</p></div><span className="read-only-chip"><Layers3 size={13}/> WebGL {ready ? "ativo" : "inicializando"}</span></div><div className="anatomy-workspace"><div className="anatomy-viewport" ref={host}><div className="anatomy-hint"><RotateCcw size={13}/> Arraste para girar</div></div><aside className="anatomy-controls"><div className="segmented-view"><button className={view==="front"?"active":""} onClick={()=>setView("front")}>Anterior</button><button className={view==="back"?"active":""} onClick={()=>setView("back")}>Posterior</button></div><span className="eyebrow">SELECIONE UM GRUPO</span><div className="anatomy-muscle-list">{options.map((name)=> <button key={name} className={selected===name?"active":""} onClick={()=>setSelected(name)}><span/>{name}<ChevronRight size={13}/></button>)}</div><div className="anatomy-selected"><Activity size={16}/><div><small>FOCO ATUAL</small><strong>{selected}</strong></div></div></aside></div><p className="muted-copy">Representação 3D esquemática construída em tempo de execução com geometria Three.js. As regiões são marcadores visuais, não músculos individualizados anatomicamente.</p></section>;
}
