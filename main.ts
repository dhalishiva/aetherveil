import {adventure,options} from './quest'
import {battle,game,notify,elements,tints} from './battle'
import {sculpt} from './sera'
import {decorate,obstacles} from './valley'
import './style.css'
import * as T from 'three/webgpu'
import {SkyMesh} from 'three/addons/objects/SkyMesh.js'
import {V,C,mesh,glow,landscape,height,ground,cos,sin,PI,abs,min,max,clamp,step} from './land'
const $=(s:string)=>document.getElementById(s)!
const query=new URLSearchParams(location.search)
const bar=$('progress') as HTMLProgressElement;bar.value=1
const renderer=new T.WebGPURenderer({antialias:!query.has('gl'),forceWebGL:query.has('gl')||!navigator.gpu})
document.body.append(renderer.domElement)
try{await renderer.init()}catch{$('loading').textContent='Aetherveil needs WebGPU or WebGL 2. Enable graphics acceleration and reload.';await new Promise(()=>{})}
bar.value=2
renderer.toneMapping=T.ACESFilmicToneMapping
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.09,2600)
function resize(){renderer.setPixelRatio(options.quality==="Low"?.72:options.quality==="Medium"?.88:options.quality==="Ultra"?min(1.5,devicePixelRatio):1);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
window.addEventListener("input",resize);window.onresize=resize;resize()
const world=landscape(scene)
bar.value=3
const sky=new SkyMesh();sky.scale.setScalar(2000);scene.add(sky)
sky.turbidity.value=2;sky.rayleigh.value=2.45
const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xe2f3ff,0xffdcc2,1.4)
scene.add(sun,ambient,sun.target)
renderer.toneMappingExposure=.84
const fog=new T.FogExp2('#c9e3f2',.0021);scene.fog=fog
const player=new T.Group();scene.add(player)
const hero=sculpt(player)
const rim=new T.PointLight('#ffe8c7',6,4,1.7);scene.add(rim)
let mode='walk',exhausted=false,dodge=0,jumpReady=true
const contact=mesh(scene,new T.CircleGeometry(.48,24).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x081726,transparent:true,opacity:.34,depthWrite:false}))
const pos=player.position;pos.set(0,ground(0,166),166)
const weather=decorate(scene,world,pos)
bar.value=4
const combat=battle(scene,player)
const keys=new Set<string>()
let vy=0,yaw=-.23,pitch=.075,stamina=100,elapsed=0,last=performance.now(),hour=Number(query.get('hour')??8.5),rain=query.has('rain')
if(query.has("test"))Object.assign(window,{inspectGame:{pos,game,foes:combat.foes,warp:(x:number,z:number)=>{pos.set(x,ground(x,z),z);focus.copy(pos).y+=1.4;yaw=0},set:(h:number,r:boolean)=>{hour=h;rain=r}}})
const mapped=(code:string)=>Object.keys(options.bindings).find(k=>options.bindings[k]===code)??code
function press(code:string){
 if(code==='Enter'&&!game.started){yaw=-.23;pitch=.075}
 quest.input(code)
 if(!game.started||game.paused)return
 keys.add(code)
 if(code==='KeyR')combat.lock()
 if(['Digit1','Digit2','Digit3'].includes(code))game.element=Number(code.at(-1))-1
}
window.onkeydown=e=>{if(!e.repeat)press(mapped(e.code))}
window.onpointerdown=e=>{if(e.target===renderer.domElement&&e.button===0&&e.pointerType==='mouse')press('KeyJ')}
window.onpointerup=()=>keys.delete('KeyJ')
window.onkeyup=e=>{if(mapped(e.code)!=='KeyE')keys.delete(mapped(e.code))}
window.onblur=()=>keys.clear()
window.onpointermove=e=>{if(e.buttons&&game.started&&!game.paused&&e.pointerType==="mouse"){yaw+=e.movementX*.004*options.sensitivity;pitch=clamp(pitch+e.movementY*.004*options.sensitivity,-.85,1.28)}}
const focus=pos.clone().add(new V(0,1.4,0)),dir=new V()
$('begin').addEventListener('click',()=>{yaw=-.23;pitch=.075;elapsed=0})
const quest=adventure(scene,player,world.ring,keys,()=>{vy=0;focus.copy(pos).y+=1.4})
function frame(now:number){
 if(game.paused){last=now;requestAnimationFrame(frame);return}
 const dt=query.has('simulate')?.05:min(.05,(now-last)/1000);last=now;elapsed+=dt
 hour=(hour+dt/45)%24
 if(!query.has('test'))rain=game.won||elapsed%320>215&&elapsed%320<291
 const storm=rain&&elapsed%320>245
 const angle=(hour-6)*PI/12,day=step(-.13,.52,sin(angle))
 sky.sunPosition.value.set(-.52*cos(angle),sin(angle),-.86*abs(cos(angle))).normalize()
 sky.position.copy(camera.position)
 sun.position.copy(pos).addScaledVector(sky.sunPosition.value,112);sun.target.position.copy(pos)
 sun.color.set('#ff9a51').lerp(new C('#fff2d8'),day)
 sun.intensity=day*(rain?.35:3.2)+(storm&&elapsed%9<.15?5:0)
 ambient.intensity=.51+day*(rain?.63:1.15)
 fog.color.set('#293859').lerp(new C(rain?'#95a7af':'#b9daef'),day)
 fog.density=rain?.0038:elapsed%320>291?.005:.0015
 sky.cloudCoverage.value=rain?.92:.41
 sky.cloudScale.value=.00065
 renderer.toneMappingExposure=.62+(.2*(1-day))
 ambient.color.set('#95b6ff').lerp(new C('#f5fbff'),day)
 if(!game.started){yaw=-.42+.06*sin(elapsed*.16);pitch=.08}
 quest.tick(elapsed,yaw)
 const state=combat.tick(dt,elapsed,keys,dodge,rain)
 if(combat.lockTarget){
 const target=combat.lockTarget,angle=Math.atan2(target.x-pos.x,pos.z-target.z)
 pitch+=(.28-pitch)*min(1,dt*6);yaw+=Math.atan2(sin(angle-yaw),cos(angle-yaw))*min(1,dt*12)
 }
 $('life').textContent='✦  '+Math.ceil(game.hp)+'     /     '+game.maxHp+'　 '+elements[game.element]+'　◇ '+game.shards
 $('life').style.borderColor=tints[game.element]
 $('message').textContent=game.notice>0?game.signal:state.target?(state.locked?'◎  ':'')+['Briarhound','Hollow Sentinel','Stormwisp','Rainbound Colossus'][state.target.type]+'  ·  '+Math.ceil(state.target.hp):''
 const key=(s:string)=>Number(keys.has(s))
 dir.set(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW')).normalize().applyAxisAngle(new V(0,1,0),-yaw)
 if(stamina<=0)exhausted=true
 if(stamina>22)exhausted=false
 const moving=dir.lengthSq()>0
 if(moving)player.rotation.y+=Math.atan2(sin(Math.atan2(-dir.x,-dir.z)-player.rotation.y),cos(Math.atan2(-dir.x,-dir.z)-player.rotation.y))*(1-Math.exp(-16*dt))
 const y=height(pos.x,pos.z),swim=y<-.65&&pos.y<.15
 const slope=height(pos.x+dir.x*.5,pos.z+dir.z*.5)-y
 const climb=moving&&slope>.46&&pos.y<y+.65&&!exhausted&&!swim
 const fly=!swim&&!climb&&vy<0&&key('Space')&&pos.y>y+.45&&!exhausted
 const running=!!key('ShiftLeft')&&moving&&!exhausted
 if(key('KeyQ')&&stamina>=18&&dodge<=0){dodge=.67;stamina-=18}
 dodge-=dt
 mode=swim?'swim':climb?'climb':fly?'glide':pos.y>y+.24?'jump':'walk'
 const speed=state.freeze?0:dodge>.41?16:swim?3.8:climb?2.35:fly?11:running?9.6:4.6
 stamina=clamp(stamina+dt*(fly?-4:climb?-3.2:swim&&moving?-1.5:running?-9:15),0,100)
 ;($('energy') as HTMLMeterElement).value=stamina
 if(!moving&&(fly||dodge>.41))dir.set(sin(yaw),0,-cos(yaw))
 if(!climb&&slope>.46&&pos.y<y+.3&&exhausted)dir.setScalar(0)
 const prev=pos.clone()
 pos.addScaledVector(dir,speed*dt)
 pos.x=clamp(pos.x,-490,490);pos.z=clamp(pos.z,-490,490)
 for(const o of obstacles)if(abs(o.x-pos.x)<o.r+.22&&abs(o.z-pos.z)<o.r+.22&&pos.y<ground(o.x,o.z)+5){pos.copy(prev);break}
 const floor=max(-1.04,height(pos.x,pos.z))
 if(!key('Space'))jumpReady=true
 if(jumpReady&&key('Space')&&pos.y<=floor+.09&&!swim){vy=8;jumpReady=false}
 vy=fly?-2.5:vy-21*dt;pos.y+=vy*dt
 if(pos.y<floor){pos.y=floor;vy=0}
 contact.position.set(pos.x,ground(pos.x,pos.z)+.035,pos.z);contact.visible=mode==='walk'
 hero.animate(dt,elapsed,moving?speed:0,mode,state.swing,state.hit)
 focus.lerp(pos.clone().add(new V(0,1.4,0)),1-expSmooth(dt))
 const shoulder=new V(cos(yaw),0,sin(yaw)).multiplyScalar(state.locked?.74:.18)
 const back=new V(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 for(let i=.3;i<(fly?6.5:4.85);i+=.15){
 const test=focus.clone().add(shoulder).addScaledVector(back,i)
 if(test.y<ground(test.x,test.z)+.2||obstacles.some(o=>abs(o.x-test.x)<o.r&&abs(o.z-test.z)<o.r&&abs(test.y-ground(o.x,o.z))<6))break
 camera.position.copy(test)
 }
 if(state.freeze||state.hit>.56)camera.position.x+=.078*sin(elapsed*159)
 camera.lookAt(focus.clone().add(shoulder))
 rim.position.copy(pos).addScaledVector(back,1.45).add(new V(-.72,1.95,0))
 rim.intensity=day*4.5+2
 weather(elapsed,day,rain)
 if(!game.started){
 camera.position.set(3+sin(elapsed*.13),69,164);camera.lookAt(-65,49,-87)
 player.visible=false
 }else player.visible=true
 if(!query.has('simulate'))renderer.render(scene,camera)
 if(bar.value!==5)bar.value=5
 $('loading')?.remove()
 requestAnimationFrame(frame)
}
function expSmooth(dt:number){return Math.exp(-12*dt)}
requestAnimationFrame(frame)
