import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {radius,stock} from './model.js'
const tau=Math.PI*2
const mat=(color,metalness=.3,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
function put(parent,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m
}
function box(p,m,x,y,z,w,h,d,r=.015){return put(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)}
export function wheel(a,custom){
 const g=new T.Group(),rubber=mat(0x17191d,0,.85),alloy=mat(a.finish,.86,.23),dark=mat(0x22242b),disc=mat(0x73757c,.72),r=radius(a)/1000,h=a.diameter*.0127,w=a.width*.0254,t=a.tire/1000
 const lathe=(points,m)=>{const mesh=put(g,new T.LatheGeometry(points.map(([u,v])=>new T.Vector2(u,v)),64),m);mesh.rotation.x=Math.PI/2}
 lathe([[h,-w/2],[r-.025,-t/2],[r,-t*.42],[r,t*.42],[r-.025,t/2],[h,w/2],[h,-w/2]],rubber)
 for(let i=-1;i<=1;i++)lathe([[r+.001,i*t*.2-.003],[r+.001,i*t*.2+.003]],dark)
 const disk=(rad,depth,z,m)=>{let mesh=put(g,new T.CylinderGeometry(rad,rad,depth,64),m,0,0,z);mesh.rotation.x=Math.PI/2}
 disk(h,.01,-w/2,dark);disk(.15,.018,w/2-.065,disc);box(g,mat(a.brake),-.126,0,w/2-.044,.054,.146,.043)
 if(custom){let c=custom.clone();c.scale.setScalar(h*2/custom.userData.span);c.position.z=w/2;g.add(c)}
 else{
 lathe([[h,-w/2],[h,w/2],[h-.016,w/2+.004],[h-.016,-w/2]],alloy)
 const n=[5,8,16][a.design]
 for(let i=0;i<n;i++)for(const split of a.design===1?[-1,1]:[0]){
 const arm=new T.Group();g.add(arm);arm.rotation.z=i*tau/n
 const spoke=box(arm,alloy,split*h*.12,h*.52,w/2-.024,[.057,.018,.021][a.design],h*.95,.033,.006);spoke.rotation.x=.14;spoke.rotation.z=-split*.31
 }
 disk(.053,.05,w/2-.035,alloy);disk(.024,.008,w/2-.007,dark)
 for(let i=0;i<5;i++)put(g,new T.SphereGeometry(.006,8,5),disc,.037*Math.cos(i*tau/5),.037*Math.sin(i*tau/5),w/2-.009)
 }
 return g
}
export function vehicle(v,custom){
 const truck=v.kind==='Pickup',L=truck?2.88:2.26,B=truck?1.77:1.36,W=truck?1.01:.94,H=truck?1.29:.91,R=radius(stock(v.kind).front)/1000,A=R+.054
 const root=new T.Group(),body=new T.Group();root.add(body);body.name='paint'
 const paint=mat(v.paint,.53,v.roughness),glass=mat(0x172230,.65,.13),black=mat(0x101217,.36),lamp=new T.MeshBasicMaterial({color:0xe6f5ff}),red=new T.MeshBasicMaterial({color:0xff2420})
 const heights=[]
 for(const key of ['front','rear']){
 const sign=key==='front'?1:-1
 const a=v[key],r=radius(a)/1000
 heights.push(r-R+a.lift/1000)
 for(const side of [-1,1]){
 const part=wheel(a,custom?.slot==='wheel'&&v[key].asset===custom.id?custom.mesh:null);part.name=key
 part.position.set(B*sign,r,side*(W-.15+(.001*(30-a.offset+a.spacer))))
 part.rotation.order='XYZ';part.rotation.x=side*a.camber*Math.PI/180;part.rotation.y=side<0?Math.PI:0
 root.add(part)
 }}
 body.position.y=(heights[0]+heights[1])/2;body.rotation.z=Math.atan2(heights[0]-heights[1],2*B)
 if(custom?.slot==='body'&&v.bodyAsset===custom.id){let m=custom.mesh.clone();m.scale.setScalar(2*L/custom.mesh.userData.span);m.position.y=custom.raise;m.rotation.y=custom.yaw*Math.PI/180;body.add(m);return root}
 const base=truck?.34:.17
 const outline=new T.Shape();outline.moveTo(-L,base)
 for(const x of [-B,B]){outline.lineTo(x-A,base);outline.lineTo(x-A,R);outline.absarc(x,R,A,Math.PI,0,true);outline.lineTo(x+A,base)}
 outline.lineTo(L,base);outline.lineTo(L,H-.17);outline.lineTo(B,H-.04);outline.lineTo(.7,H);outline.lineTo(-B,H);outline.lineTo(-L,H-.045);outline.closePath()
 put(body,new T.ExtrudeGeometry(outline,{depth:W*2-.08,bevelSegments:4,bevelSize:.035,bevelThickness:.04,curveSegments:28}),paint,0,0,-W+.04)
 const roof=truck?1.93:1.365,back=truck?-.94:-1.66,topBack=truck?-.91:-.85,topFront=truck?.56:.21,front=truck?1.08:.99
 const rings=[[back,H-.06,W-.065],[topBack,roof-.048,W-.205],[topBack+.17,roof,W-.215],[topFront-.12,roof,W-.215],[topFront,roof-.04,W-.205],[front,H-.015,W-.07]]
 for(let i=0;i<5;i++){
 const [x,y,z]=rings[i],[X,Y,Z]=rings[i+1],len=Math.hypot(X-x,Y-y)
 const m=box(body,i===0||i===4?glass:paint,(x+X)/2,(y+Y)/2,0,len+.024,.044,z+Z,.02);m.rotation.z=Math.atan2(Y-y,X-x)
 }
 for(let s of [-1,1]){
 const verts=[back,H-.05,s*(W-.066),topBack,roof-.06,s*(W-.19),topFront,roof-.056,s*(W-.19),front,H-.018,s*(W-.066)]
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();put(body,geo,glass)
 for(let [i,j] of [[0,1],[1,2],[2,3],[3,0]]){
 const a=new T.Vector3().fromArray(verts,3*i),b=new T.Vector3().fromArray(verts,3*j)
 put(body,new T.TubeGeometry(new T.LineCurve3(a,b),2,i===0?.055:.025,8),paint)}
 box(body,black,-.45,(roof+H)/2,s*(W-.13),.06,roof-H,.032).rotation.x=-s*.24
 box(body,paint,.62,H+.06,s*(W+.035),.18,.09,.21,.043)
 box(body,black,-.45,H-.14,s*W,.16,.027,.02)
 box(body,black,0,base,s*W,2*(B-A)-.05,.07,.06)
 box(body,black,L+.033,H-.244,s*W*.72,.048,.135,.46)
 box(body,lamp,L+.061,H-.225,s*W*.72,.012,.032,.412)
 box(body,red,-L-.043,H-.2,s*W*.66,.025,.09,.53)
 if(truck)box(body,paint,-1.94,H+.032,s*(W-.08),1.87,.09,.14)
 }
 if(truck)box(body,black,-1.94,H,0,1.82,.05,1.72)
 else box(body,black,-L+.08,H+.014,0,.18,.06,W*1.93)
 box(body,black,L+.035,H-.38,0,.06,truck?.51:.32,W*.97)
 for(let i=-2;i<=2;i++)box(body,mat(0x333740),L+.07,H-.38+i*.05,0,.02,.015,W*.92)
 box(body,black,L-.03,base-.018,0,.24,.062,2*W)
 box(body,black,-L,base+.04,0,.13,.16,2*W)
 return root
}
export function release(obj){const items=new Set();obj.traverse(m=>{if(m.geometry)items.add(m.geometry);if(m.material)for(const a of [].concat(m.material))items.add(a)});items.forEach(m=>m.dispose())}

