import * as T from 'three/webgpu'
import {V,C,mesh,pbr,glow,ground,height,PI,sin,cos,abs,min,max,clamp,step} from './land'
import {game,sites,elements,tints,sound,notify} from './battle'
export const $=(s:string)=>document.getElementById(s)!
const titles=['Shrine of Embers','Shrine of Tides','Shrine of Resonance','The Hollow Crown','Whispering Pass']
const chapters=[
 'The first seal breaks. Sera recognises her mentor’s marks on the stone. “I sent the rivers skyward to starve the storm.”',
 'The second seal breaks. “The guardian has held back the flood for three hundred years. It cannot stop of its own accord.”',
 'The last seal breaks. “Give the valley its rain again. Release the guardian beneath the broken crown.”'
]
const key='aetherveil.basin.v1'
export const options={quality:matchMedia('(pointer:coarse)').matches?'Low':navigator.hardwareConcurrency>=8?'High':'Medium',volume:.5,sensitivity:1,bindings:{} as Record<string,string>}
const read=(k:string)=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
Object.assign(options,read(key+'.options'))
export function saveOptions(){try{localStorage.setItem(key+'.options',JSON.stringify(options))}catch{notify('Browser storage is unavailable')}}
export function adventure(scene:T.Scene,player:T.Group,ring:T.Group,keys:Set<string>,resetCamera:()=>void){
 const pos=player.position
 const points=[...sites,[0,166]].map(([x,z])=>new V(x,ground(x,z),z))
 let waypoint=0,checkpoint=4,lastSave=-10,previousCast=0,ending=false,menu='',action='',custom:T.Vector3|undefined
 const progress=[0,0,0]
 const stone=pbr('#c9b694'),gold=pbr('#c5904a',.35,.44),slate=pbr('#405260')
 const nodes:{obj:T.Group,gem:T.Mesh<T.OctahedronGeometry,T.MeshBasicMaterial>,i:number,j:number}[]=[]
 const bases=points.slice(0,4).map((point,i)=>{
 const site=new T.Group();site.position.copy(point);scene.add(site)
 const r=i===3?20:9
 const aura=glow(tints[i]??'#ffdc87',2)
 const beacon=mesh(site,new T.CylinderGeometry(.12,.67,85,8),new T.MeshBasicMaterial({color:tints[i]??'#ffdd85',transparent:true,opacity:.42,depthWrite:false}),0,42,0)
 const arc=mesh(site,new T.TorusGeometry(i===3?8:3,.22,8,48,5.6),gold,0,i===3?7:3,-r*.83);arc.rotation.z=-1.18
 mesh(site,new T.TorusGeometry(r,.14,7,64),aura,0,.17).rotation.x=PI/2
 for(let j=0;j<12;j++){
 if(j%6===0||j===3)continue
 const a=j*PI/6,x=sin(a)*r,z=cos(a)*r,h=(j%4===1?7:3.6)*(i===3?1.75:1)
 const y=ground(point.x+x,point.z+z)-point.y
 mesh(site,new T.CylinderGeometry(.46,.69,h,8),stone,x,y+h*.5-.2,z)
 for(const off of [0,h-.35])mesh(site,new T.CylinderGeometry(.86,.84,.32,8),gold,x,y+off,z)
 mesh(site,new T.OctahedronGeometry(.42),aura,x,y+h+.29,z)
 }
 if(i<3)for(let j=0;j<3;j++){
 const obj=new T.Group();site.add(obj)
 const x=(j-1)*5,z=j===1?-4:2
 obj.position.set(x,ground(point.x+x,point.z+z)-point.y,z)
 mesh(obj,new T.CylinderGeometry(.54,.82,1.1,7),slate,0,.51)
 mesh(obj,new T.CylinderGeometry(.69,.66,.16,7),gold,0,1.1)
 const gem=mesh(obj,new T.OctahedronGeometry(.48),glow('#fff5cf',1.75),0,1.96)
 for(let k=0;k<=j;k++)mesh(obj,new T.TorusGeometry(.64,.045,5,20),aura,0,1.29+k*.12).rotation.x=PI/2
 nodes.push({obj,gem,i,j})
 }
 return {site,beacon,arc}
 })
 const rewards=[[6,165],[-28,115],[116,71],[160,166],[253,178],[-181,66],[-207,-89],[-267,-123],[48,-120],[175,-210],[214,-229],[58,255],[-117,-234],[310,-53],[0,-195],[-78,78],[162,42],[15,140]].map(([x,z],i)=>{
 const o=new T.Group();scene.add(o);o.position.set(x,ground(x,z),z)
 if(i%3===0){
 mesh(o,new T.BoxGeometry(1,.59,.68),pbr('#794131'),0,.35)
 mesh(o,new T.CylinderGeometry(.35,.35,1.02,12,1,false,0,PI),gold,0,.65).rotation.z=PI/2
 for(const s of [-1,1])mesh(o,new T.BoxGeometry(.086,.68,.73),gold,s*.37,.36)
 mesh(o,new T.OctahedronGeometry(.13),glow('#8cffff',3),0,.54,.38)
 }else mesh(o,new T.OctahedronGeometry(.25),glow('#6af9ff',2.6),0,1).scale.y=1.65
 return o
 })
 const seals=sites.slice(0,3).map((_,i)=>{const s=mesh(ring,new T.TorusGeometry(34,.76,6,42,2.01),glow(tints[i],3));s.rotation.z=i*2*PI/3;s.visible=false;return s})
 function save(){
 if(!game.started)return
 const {shards,power,hp,maxHp,won,claimed,slain,shrines}=game
 try{localStorage.setItem(key,JSON.stringify({shards,power,hp,maxHp,won,claimed,slain,shrines,progress,checkpoint,waypoint,x:pos.x,z:pos.z}))}catch{notify('Autosave unavailable in this browser')}
 }
 window.addEventListener('pagehide',save)
 function travel(v:T.Vector3){pos.copy(v);pos.y=ground(v.x,v.z);resetCamera();keys.clear()}
 function start(resume:boolean){
 const s=resume&&read(key)
 if(s){
 const {shards,power,hp,maxHp,won,claimed,slain,shrines}=s
 Object.assign(game,{shards,power,hp,maxHp,won,claimed,slain,shrines})
 checkpoint=s.checkpoint;waypoint=s.waypoint;ending=game.won
 progress.splice(0,3,...s.progress);travel(new V(s.x,0,s.z))
 }else notify('Follow the compass. Restore three shrines to bring back the rain.',7)
 game.started=true;close();sound('start');save()
 }
 function close(){menu='';game.paused=false;$('sheet').hidden=true;$('title').hidden=game.started;$('hud').hidden=!game.started;keys.clear()}
 function panel(label:string,html:string){
 menu=label;keys.clear();game.paused=true;$('hud').hidden=true;$('sheet').hidden=false
 $('sheet').innerHTML='<article><small>VAELORA　 /　 '+label.toUpperCase()+'</small>'+html+'<button id="back">Return</button></article>'
 $('back').onclick=close
 }
 function pause(){
 panel('Journey','<h2>The Last Rainkeeper</h2><p>'+game.shrines.filter(Boolean).length+' of 3 seals restored　 ·　 '+game.shards+' shards</p><button id="atlas">Valley map</button><button id="forge">Temper blade · 3 shards</button><button id="prefs">Settings & controls</button><button id="home">Return to last sanctuary</button>')
 $('atlas').onclick=map;$('prefs').onclick=settings
 $('home').onclick=()=>{travel(points[checkpoint]);close()}
 $('forge').onclick=()=>{
 close()
 if(game.shards<3)return notify('Collect three sky shards to temper the blade')
 game.shards-=3;game.power+=.18;game.hp=game.maxHp+=8;save();sound('chime');notify('Blade tempered  ·  +18% base damage  ·  +8 health')
 }
 }
 function settings(){
 panel('Settings','<h2>Field notes</h2><label>Graphics <select id="quality">'+['Low','Medium','High','Ultra'].map(q=>'<option>'+q+'</option>').join('')+'</select></label><label>Volume <input id="volume" type="range" min="0" max="1" step=".05"></label><label>Look sensitivity <input id="sensitivity" type="range" min=".2" max="3" step=".1"></label><p>Drag to turn. Walk into a slope to climb. Hold jump while falling to glide. Hold then release a strike to charge it. Choose an element before casting. Switch elements to trigger reactions.</p><div id="binds"></div>')
 for(const k of ['quality','volume','sensitivity'] as const){
 const input=$(k) as HTMLInputElement;input.value=String(options[k])
 input.oninput=()=>{if(k==='quality')options.quality=input.value;else options[k]=+input.value;saveOptions()}
 }
 for(const [code,name] of Object.entries({KeyW:'Forward',KeyA:'Left',KeyS:'Back',KeyD:'Right',Space:'Jump',ShiftLeft:'Sprint',KeyQ:'Dodge',KeyJ:'Strike',KeyF:'Cast',KeyR:'Lock',KeyE:'Use',KeyM:'Map',Digit1:'Ember',Digit2:'Tide',Digit3:'Storm'})){
 const btn=document.createElement('button');btn.textContent=name+' · '+(options.bindings[code]??code).replace('Key','')
 btn.onclick=()=>{btn.textContent='Press a key'
 const capture=(e:KeyboardEvent)=>{e.stopImmediatePropagation();e.preventDefault()
 if(e.code!=='Escape'){
 const prev=options.bindings[code]??code
 const other=Object.keys(options.bindings).find(k=>options.bindings[k]===e.code)??e.code
 if(other!==code)options.bindings[other]=prev
 options.bindings[code]=e.code;saveOptions()
 }
 settings()}
 window.addEventListener('keydown',capture,{once:true,capture:true})}
 $('binds').append(btn)
 }
 }
 function map(){
 panel('Atlas','<h2>Vaelora Basin</h2><div id="chart"><canvas width="300" height="300" id="map"></canvas></div><p>Choose a destination to track it. Restored seals allow fast travel. Select the terrain to pin a waypoint.</p><div id="places"></div>')
 const c=$('map') as HTMLCanvasElement,ctx=c.getContext('2d')!
 for(let i=0;i<300;i++)for(let j=0;j<300;j++){
 const h=height((i-150)/.3,(j-150)/.3)
 ctx.fillStyle=h<0?'#36677c':h%13<1?'#817d59':h<28?'#778554':h<77?'#a39b66':h<140?'#b9ab87':'#e0daba';ctx.fillRect(i,j,1,1)
 }
 function mark(p:T.Vector3,s:string,color:string){ctx.fillStyle=color;ctx.font='bold 21px Georgia';ctx.shadowBlur=4;ctx.shadowColor='#142538';ctx.textAlign='center';ctx.fillText(s,150+p.x*.3,154+p.z*.3)}
 points.forEach((p,i)=>mark(p,String(i+1),'#fff3ab'));mark(pos,'◆','#fb5240');if(custom)mark(custom,'✦','#fff')
 c.onclick=e=>{const r=c.getBoundingClientRect();custom=new V(((e.clientX-r.left)/r.width-.5)*1000,0,((e.clientY-r.top)/r.height-.5)*1000);close()}
 points.forEach((p,i)=>{
 const btn=document.createElement('button'),open=i===4||game.shrines[i]||i===3&&game.won
 btn.textContent=(i+1)+'　'+titles[i]+(open?'　↗ Travel':'　◇ Track')
 btn.onclick=()=>{custom=undefined;if(open){travel(p);checkpoint=i}else waypoint=i;close();save()}
 $('places').append(btn)
 })
 }
 $('begin').textContent=read(key)?'Continue journey':'Begin journey'
 $('begin').onclick=()=>start(true);$('preferences').onclick=settings;$('pause').onclick=pause;$('openmap').onclick=map
 $('hud').hidden=true
 if(location.search.includes('test'))start(location.search.includes('resume'))
 function input(k:string){
 if(!game.started){if(k==='Enter'&&!game.paused)start(true);if(k==='Escape')close();return}
 if(k==='Escape'){if(game.paused)close();else pause()}
 if(k==='KeyM'){if(menu==='Atlas')close();else map()}
 }
 const phrases=['Light the braziers by their bands　 I → III → II','Fill all channels. Each valve flips itself and its neighbours.','Conduct the charge　 II → I → III → II']
 function puzzle(i:number,j:number){
 if(game.element!==i){notify('Select '+elements[i]+' to attune this seal');return}
 if(i===1)progress[i]^=[3,7,6][j]
 else{
 const order=i===0?[0,2,1]:[1,0,2,1]
 if(order[progress[i]]===j)progress[i]++
 else{progress[i]=0;notify('The circuit breaks. Start the sequence again.')}
 }
 sound('chime')
 if(progress[i]===[3,7,4][i]){
 game.shrines[i]=true;checkpoint=i;game.shards+=3;game.hp=game.maxHp
 const count=game.shrines.filter(Boolean).length
 waypoint=game.shrines.indexOf(false);if(waypoint<0)waypoint=3
 custom=undefined
 panel('Seal '+count,'<h2>'+titles[i]+'</h2><p>'+chapters[count-1]+'</p><p>+3 sky shards　 ·　 Fast travel unlocked</p>')
 }
 save()
 }
 return {input,save,settings,tick(t:number,yaw:number){
 if(!game.started)return
 if(t-lastSave>6){lastSave=t;save()}
 if(game.won&&!ending){
 ending=true;save();sound('start')
 panel('Epilogue','<h2>The first rain</h2><p>The Colossus lowers its head. For the first time in three centuries, a drop of water falls from the Skywell. Then another.</p><p>Sera opens her hand. On the far shore someone has lit a lantern. The valley has a future again.</p><p>Journey complete　 ·　 Continue exploring Vaelora.</p>')
 }
 const target=custom??points[waypoint],dx=target.x-pos.x,dz=target.z-pos.z,dist=Math.hypot(dx,dz)
 $('goal').textContent=game.won&&!custom?'Rain restored':(custom?'Waypoint':titles[waypoint])+'　'+Math.round(dist)+' m'
 $('needle').style.transform='rotate('+(Math.atan2(dx,-dz)-yaw)+'rad)'
 if(custom&&dist<4)custom=undefined
 const nearest=points.findIndex(p=>p.distanceTo(pos)<27)
 $('area').textContent=(titles[nearest]??(pos.y<1?'Lake Elaris':pos.x< -120?'Morrowwood':pos.z< -135?'Stormreach Heights':'Aurelian Fields')).toUpperCase()
 let prompt='',near=false
 bases.forEach(({site,beacon,arc},i)=>{
 const d=points[i].distanceTo(pos);site.visible=d<490;beacon.visible=i===waypoint&&d>20&&!game.won;arc.rotation.y=sin(t*.35)*.12
 if(i>=3)return
 seals[i].visible=game.shrines[i]
 if(d<19&&!game.shrines[i]){
 near=true;prompt=phrases[i]+'  ·  '+(i===1?progress[i].toString(2).padStart(3,'0').split('').reverse().join(' '):progress[i]+'/'+(i===2?4:3))
 }
 })
 const use=keys.delete('KeyE')
 for(const {obj,gem,i,j} of nodes){
 const lit=game.shrines[i]||(i===1?!!(progress[i]&(1<<j)):(i===0?[0,2,1]:[1,0,2,1]).slice(0,progress[i]).includes(j))
 gem.rotation.y=t;gem.material.color.set(lit?tints[i]:'#988976').multiplyScalar(lit?3:.68)
 if(!game.shrines[i]&&obj.getWorldPosition(new V()).distanceTo(pos)<2.8){
 prompt+='　 E · '+elements[i]+' '+['I','II','III'][j]
 if(use||previousCast!==game.cast)puzzle(i,j)
 }
 }
 previousCast=game.cast
 rewards.forEach((o,i)=>{
 o.visible=!game.claimed.includes(i)&&pos.distanceTo(o.position)<95
 if(!o.visible)return
 if(i%3)o.rotation.y=t
 if(o.position.distanceTo(pos)<2.6){
 prompt=i%3?'E　Gather sky shard':'E　Open reliquary'
 if(use){game.claimed.push(i);const n=i%3?1:3;game.shards+=n;sound('chime');notify('+'+n+' sky shards');save()}
 }
 })
 if(nearest===3&&!game.shrines.every(Boolean))prompt='Restore the three shrines to awaken the guardian'
 $('context').textContent=prompt
 $('hint').hidden=!!prompt||t>16
 $('hud').style.opacity=game.battle||prompt||game.notice>0||keys.size||t<16?'1':'.63'
 }}
}
