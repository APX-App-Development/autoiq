import React,{useState,useEffect,useRef} from 'react'
import {base44} from '@/api/base44Client'
import {stock,fields,restore,radius,mph,poke} from '../modspec/model.js'
import '../modspec/style.css'

export default function Modspec(){
const [user,U]=useState(null),[cars,C]=useState([]),[parts,P]=useState([]),[saves,S]=useState([]),[assets,A]=useState([]),[asset,M]=useState(null)
const [v,V]=useState(()=>stock()),[tab,T]=useState('Wheels'),[side,F]=useState('front'),[both,B]=useState(true),[name,N]=useState('Project 01'),[compare,K]=useState(false),[msg,E]=useState('Loading studio…'),[error,H]=useState(''),[ready,R]=useState(false),[busy,J]=useState(false),[refresh,Q]=useState(0)
const [meta,D]=useState({name:'',license:'',revision:'1',slot:'wheel',raise:0,yaw:0,published:false}),[draft,G]=useState(null)
const past=useRef([]),future=useRef([]),host=useRef(null),engine=useRef(null),root=useRef(null)
const db=base44.entities,a=v[side],initial=stock(v.kind),ref=initial[side]
const admin=user?.role==='admin'
const saveList=async()=>S(await db.ModBuild.list('-created_date',100))
const assetList=async()=>A(await db.ModAsset.list('-created_date',50,['id','name','revision','slot','published']))
useEffect(()=>{
base44.auth.me().then(async u=>{
 U(u)
 const results=await Promise.allSettled([saveList(),assetList(),db.Vehicle.filter({created_by_id:u.id}).then(C),db.Part.list('-created_date',100).then(P)])
 if(results.some(r=>r.status==='rejected'))H('Some garage, build or catalog records could not load.')
}).catch(()=>H('Sign in to AutoIQ to save and access your garage.'))
},[])
useEffect(()=>{
 let alive=true,api
 import('../modspec/studio.js').then(({studio})=>{
 if(!alive)return
 api=studio(host.current,slot=>{if(slot==='paint')T('Paint');else{T('Wheels');F(slot);B(false)}})
 engine.current=api;api.update(v,asset,null)
 const canvas=host.current.firstChild
 canvas.onwebglcontextlost=e=>{e.preventDefault();H('Graphics interrupted. Retry the studio.')}
 canvas.onwebglcontextrestored=()=>Q(n=>n+1)
 R(true);E('')
 }).catch(()=>H('WebGL 2 is unavailable. Enable graphics acceleration or retry.'))
 return ()=>{alive=false;api?.dispose();engine.current=null}
},[refresh])
useEffect(()=>{engine.current?.update(compare?stock(v.kind):v,compare?null:asset,!compare&&tab==='Wheels'&&!both?side:null)},[v,compare,asset,side,both,tab,ready])
useEffect(()=>()=>{asset?.mesh.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.()})},[asset])
function change(diff){
 past.current=[...past.current.slice(-49),v];future.current=[];V({...v,...diff});K(false);E('')
}
function step(from,to){if(from.current.length){to.current.push(v);V(from.current.pop());K(false)}}
function adjust(diff){change(Object.fromEntries((both?['front','rear']:[side]).map(k=>[k,{...v[k],...diff}])))}
async function run(task){if(busy)return;J(true);H('');try{await task()}catch(e){H(e.message||'Action failed')}finally{J(false)}}
async function save(){if(!name.trim())throw Error('Name the build first');await db.ModBuild.create({name:name.trim(),configuration:JSON.stringify(v)});await saveList();E('Snapshot saved')}
async function load(b){
 const next=restore(b.configuration)
 const id=next.bodyAsset||next.front.asset||next.rear.asset
 if(id)await fetchAsset(id)
 else M(null)
 change(next);N(b.name)
}
async function fetchAsset(id){
 const row=await db.ModAsset.get(id)
 if(!row||(!admin&&!row.published))throw Error('Asset unavailable')
 const {decode}=await import('../modspec/studio.js')
 const bytes=Uint8Array.from(atob(row.payload),c=>c.charCodeAt(0))
 M(await decode(bytes.buffer,row))
}
function attach(item){
 const front={...v.front,asset:null},rear={...v.rear,asset:null}
 if(item.slot==='wheel'){if(both||side==='front')front.asset=item.id;if(both||side==='rear')rear.asset=item.id}
 change({bodyAsset:item.slot==='body'?item.id:null,front,rear})
}
async function preview(file){
 if(!file||!file.name.toLowerCase().endsWith('.glb')||file.size>500000)throw Error('Choose a GLB up to 500 KB')
 const bytes=await file.arrayBuffer()
 const {decode}=await import('../modspec/studio.js')
 const obj=await decode(bytes,{...meta,id:'preview'})
 let raw='';for(const b of new Uint8Array(bytes))raw+=String.fromCharCode(b)
 G({...meta,payload:btoa(raw)});M(obj);attach(obj)
}
const custom=v.bodyAsset||v.front.asset||v.rear.asset
const sections=['Wheels','Stance','Paint','Parts','Builds','Assets']
function range(label,key,value,min,max,step,unit,fn){return <label key={key}>{label}<strong>{value} {unit}</strong><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e=>fn({[key]:+e.target.value})}/></label>}
return <div ref={root} className="ms">
<header><a href="/Garage">‹ Garage</a><h1>MOD<span>SPEC</span></h1><button onClick={()=>step(past,future)} disabled={!past.current.length}>Undo</button><button onClick={()=>step(future,past)} disabled={!future.current.length}>Redo</button><button className="hot" disabled={!user||busy||custom==='preview'} onClick={()=>run(save)}>Save</button></header>
<div className="ms-grid"><section>
<div className="ms-stage" ref={host}/>
<div className="ms-top"><small>DEVELOPMENT MODEL　 /　 {compare?'STOCK':'CUSTOM'}</small><h2>{custom&&!compare?'Asset preview': 'Generic '+v.kind}</h2><p>{msg||'Drag to orbit • Pinch to zoom • Tap a wheel'}</p></div>
<div className="ms-tools">{['Studio','Front','Side','Rear'].map(c=><button key={c} onClick={()=>engine.current?.camera(c)}>{c}</button>)}
<button className={compare?'on':''} onClick={()=>K(!compare)}>{compare?'Show build':'Compare'}</button>
<button onClick={()=>engine.current?.shot()}>PNG</button>
{document.fullscreenEnabled&&<button aria-label="Fullscreen" onClick={()=>run(()=>document.fullscreenElement?document.exitFullscreen():root.current.requestFullscreen())}>⛶</button>}</div>
</section>
<aside>
<nav>{sections.map(x=><button className={tab===x?'on':''} key={x} onClick={()=>T(x)}>{x}</button>)}</nav>
{error&&<p role="alert">{error} <button onClick={()=>{H('');if(!ready||error.includes('Graphics'))Q(refresh+1)}}>{ready&&!error.includes('Graphics')?'Dismiss':'Retry'}</button></p>}
<div className="ms-scroll">
{custom&&custom!==asset?.id&&<p role="alert">Asset offline. Showing generic geometry.</p>}
{compare&&<p>Stock preview · Editing returns to your build.</p>}
{['Wheels','Stance'].includes(tab)&&<>
<div className="ms-row">{['Both','Front','Rear'].map(x=><button key={x} className={(both?x==='Both':side===x.toLowerCase())?'on':''} onClick={()=>{B(x==='Both');if(x!=='Both')F(x.toLowerCase())}}>{x}</button>)}</div>
{tab==='Wheels'&&<>
<h3>Development wheels</h3>
<div className="ms-row">{['Blade 05','Split 08','Mesh 16'].map((w,i)=><button key={w} className={a.design===i&&!a.asset?'on':''} onClick={()=>adjust({design:i,asset:null})}><svg viewBox="0 0 60 60" width="48"><circle cx="30" cy="30" r="25" stroke="currentColor" fill="#121418" strokeWidth="3"/>{Array.from({length:[5,8,16][i]},(_,j)=><path key={j} d={i===1?'M24 6L30 30L36 6':'M30 5V30'} strokeWidth={i===0?5:2} stroke="currentColor" transform={'rotate('+j*360/[5,8,16][i]+' 30 30)'}/>)}<circle cx="30" cy="30" r="5" fill="currentColor"/></svg>{w}</button>)}</div>
{!a.asset&&<label>Wheel finish<input aria-label="Wheel finish" type="color" value={a.finish} onChange={e=>adjust({finish:e.target.value})}/></label>}
<label>Brake caliper<input type="color" value={a.brake} onChange={e=>adjust({brake:e.target.value})}/></label></>}
{fields.slice(...(tab==='Wheels'?[0,4]:[4])).map(([k,min,max,step,l,u])=>range(l,k,a[k],min,max,step,u,adjust))}
<p>{side} · Ø {(radius(a)*2).toFixed(1)} mm · outer rim Δ {(poke(a)-poke(ref)).toFixed(1)} mm<br/>At indicated 60 mph ≈ {mph(a,ref).toFixed(1)} mph</p>
{a.lift< -45||poke(a)>145||a.tire/2+30-a.offset+a.spacer>150?<p>Possible visual overlap. Inspect the arches.</p>:null}
</>}
{tab==='Paint'&&<>
<h3>Body finish</h3>
{v.bodyAsset?<p>Imported body retains its own materials.</p>:<>
<div className="ms-row">{['#ff590e','#c60b25','#095ab5','#eaecec','#36383e','#86ae75'].map(c=><button key={c} aria-label={c} style={{background:c,height:42}} onClick={()=>change({paint:c})}/>)}</div>
<label>Custom paint<input aria-label="Custom paint" type="color" value={v.paint} onChange={e=>change({paint:e.target.value})}/></label>
{range('Roughness','roughness',v.roughness,.05,.95,.01,'',change)}</>}
<h3>Rendering</h3><div className="ms-row">{['Eco','Balanced','High'].map((x,i)=><button key={x} onClick={()=>engine.current?.quality([.75,1.45,2][i])}>{x}</button>)}</div></>}
{tab==='Builds'&&<>
<h3>My workshop</h3><input aria-label="Build name" value={name} maxLength={70} onChange={e=>N(e.target.value)}/>
<select aria-label="Garage vehicle" value={v.vehicle} onChange={e=>change({vehicle:e.target.value})}><option value="">No garage link</option>{cars.map(c=><option key={c.id} value={c.id}>{c.year} {c.make} {c.model} {c.trim}</option>)}</select>
<input placeholder="Year / make / model / trim" value={v.identity} onChange={e=>change({identity:e.target.value})}/>
<p>Reference only. No exact model match. Saving never edits Garage.</p>
<textarea placeholder="Build notes" value={v.notes} onChange={e=>change({notes:e.target.value})}/>
<button disabled={!user||busy||custom==='preview'} onClick={()=>run(save)}>Save new snapshot</button>
<h3>Saved versions</h3>{saves.map(b=><button key={b.id} onClick={()=>run(()=>load(b))}>{b.name} · {new Date(b.created_date).toLocaleString()}</button>)}
{!saves.length&&<p>No saved versions.</p>}</>}
{tab==='Parts'&&<>
<h3>AutoIQ parts • {v.products.length} selected</h3><p>Catalog references only. Exact 3D and retailer links unverified.</p>
<label>Budget $<input type="number" min="0" value={v.budget} onChange={e=>change({budget:Math.max(0,+e.target.value)})}/></label>
{v.products.map(p=><button key={p.id} onClick={()=>change({products:v.products.filter(x=>x.id!==p.id)})}>− {p.name}</button>)}
{parts.filter(p=>!v.products.some(x=>x.id===p.id)).map(p=><button key={p.id} onClick={()=>change({products:[...v.products,{id:p.id,name:p.name,number:p.part_number}]})}>+ {p.brand} {p.name}</button>)}
{!parts.length&&<p>No AutoIQ parts available.</p>}
<button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:'application/json'}));a.download='modspec-build.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Export build + parts</button></>}
{tab==='Assets'&&<>
<h3>Generic chassis</h3><div className="ms-row">{['Coupe','Pickup'].map(k=><button className={v.kind===k&&!custom?'on':''} key={k} onClick={()=>{change({...stock(k),bodyAsset:null});M(null)}}>{k}</button>)}</div>
<p>Changing chassis resets the configuration. One external asset at a time. Wheels follow the selected axle.</p>
{assets.map(item=><div key={item.id}><button onClick={()=>run(async()=>{await fetchAsset(item.id);attach(item)})}>{item.name} · {item.slot} v{item.revision}</button>
{admin&&<button onClick={()=>run(async()=>{await db.ModAsset.update(item.id,{published:!item.published});await assetList()})}>{item.published?'Unlist':'Approve & list'}</button>}</div>)}
{admin&&<>
<h3>Admin / GLB studio</h3><p>Self-contained static GLB ≤ 500 KB. Body faces +X, Y up. Wheel face +Z. Configure before selecting file. Confirm rights before listing.</p>
<select value={meta.slot} onChange={e=>{D({...meta,slot:e.target.value});G(null)}}><option value="wheel">Wheel</option><option value="body">Body shell</option></select>
{['name','license','revision',...(meta.slot==='body'?['raise','yaw']:[])].map(k=><label key={k}>{k}<input type={['raise','yaw'].includes(k)?'number':'text'} value={meta[k]} onChange={e=>{D({...meta,[k]:e.target.type==='number'?+e.target.value:e.target.value});G(null)}}/></label>)}
<input type="file" accept=".glb" onChange={e=>{G(null);const f=e.target.files[0];e.target.value='';run(()=>preview(f))}}/>
<button disabled={!draft||busy||!draft.license.trim()||!draft.name.trim()||!draft.revision.trim()} onClick={()=>run(async()=>{const row=await db.ModAsset.create(draft);G(null);await assetList();M({...asset,id:row.id});attach(row);E('Draft stored')})}>Upload as private draft</button></>}</>}
</div>
<footer><span>Fitment unknown · Visual only</span><button onClick={()=>change({...initial,bodyAsset:null,vehicle:v.vehicle,identity:v.identity})}>Reset</button></footer>
</aside></div></div>
}

