import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {vehicle,release} from './vehicle.js'
import {validate} from './model.js'
export async function decode(bytes,meta){
 validate(bytes)
 const loader=new GLTFLoader(new T.LoadingManager().setURLModifier(()=>{throw Error('External resources disabled')}))
 const {scene}=await loader.parseAsync(bytes,'')
 const mesh=new T.Group();mesh.add(scene)
 const bounds=new T.Box3().setFromObject(mesh),sz=bounds.getSize(new T.Vector3())
 const span=meta.slot==='wheel'?Math.max(sz.x,sz.y):sz.x
 if(!Number.isFinite(span)||span<=0)throw Error('Invalid dimensions')
 scene.position.sub(bounds.getCenter(new T.Vector3()))
 if(meta.slot==='body')scene.position.y+=sz.y/2
 mesh.userData.span=span
 return {...meta,mesh}
}
export function studio(host,select){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const el=renderer.domElement;host.appendChild(el)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.04,100)
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer),lit=pm.fromScene(env,.04)
 scene.environment=lit.texture;env.dispose();pm.dispose()
 scene.background=new T.Color(0x21242a);scene.fog=new T.FogExp2(0x22262c,.063)
 const key=new T.DirectionalLight(0xfff5ee,3);key.position.set(4,8,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.008;scene.add(key)
 const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x30343a,roughness:.7}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const grid=new T.GridHelper(40,40,0x41454a,0x41454a);grid.position.y=.002;scene.add(grid)
 for(let r of [3.34,3.4]){
 const line=new T.Mesh(new T.RingGeometry(r,r+.012,120),new T.MeshBasicMaterial({color:r===3.34?0xff5a00:0x717880}));line.position.y=.004;line.rotation.x=-Math.PI/2;scene.add(line)}
 const controls=new OrbitControls(cam,el);controls.maxPolarAngle=Math.PI*.494;controls.minDistance=1.1;controls.maxDistance=25
 let car,last,lastAsset,down,frame,view='Studio',quality=1.45,highlight
 function draw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>renderer.render(scene,cam))}
 function camera(name){
 view=name
 const d=(last?.kind==='Pickup'?6.6:5.4)*Math.max(1,1.67/cam.aspect)
 cam.position.fromArray(({Front:[1,.18,0],Rear:[-1,.18,0],Side:[0,.16,1],Studio:[.68,.32,1]})[name]).normalize().multiplyScalar(d)
 controls.target.set(0,last?.kind==='Pickup'?.91:.66,0);cam.position.add(controls.target);controls.update();draw()
 }
 function resize(){const {clientWidth:w,clientHeight:h}=host;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio,quality));renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();camera(view)}
 const observer=new ResizeObserver(resize);observer.observe(host)
 controls.addEventListener('change',draw)
 el.onpointerdown=e=>{down=[e.clientX,e.clientY]}
 el.onpointerup=e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6||!car)return
 const b=el.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),cam)
 let m=ray.intersectObject(car,true)[0]?.object;if(!m)return
 while(m.parent!==car)m=m.parent
 select(m.name)
 }
 resize()
 return {camera,quality(q){quality=q;resize()},update(v,asset,slot){
 const reset=last?.kind!==v.kind
 const rebuild=reset||lastAsset!==asset||last?.front!==v.front||last?.rear!==v.rear||last?.bodyAsset!==v.bodyAsset
 if(rebuild){
 if(car){scene.remove(car);release(car)}
 car=vehicle(v,asset);scene.add(car)
 }else if(!v.bodyAsset){
 const paint=car.getObjectByName('paint').children[0].material
 paint.color.set(v.paint);paint.roughness=v.roughness
 }
 last=v;lastAsset=asset
 if(highlight){scene.remove(highlight);release(highlight);highlight=null}
 if(['front','rear'].includes(slot)){
 const wheel=car.children.find(m=>m.name===slot&&m.position.z>0)
 highlight=new T.Mesh(new T.TorusGeometry(wheel.position.y+.02,.006,6,72),new T.MeshBasicMaterial({color:0xff6b18}))
 highlight.position.copy(wheel.position);highlight.position.z+=.21;scene.add(highlight)
 }
 if(reset)camera('Studio');draw()
 },shot(){renderer.render(scene,cam);const a=document.createElement('a');a.download='MODSPEC.png';a.href=el.toDataURL();a.click()},dispose(){observer.disconnect();cancelAnimationFrame(frame);controls.dispose();release(scene);lit.dispose();key.shadow.dispose();renderer.dispose();el.remove()}}
}

