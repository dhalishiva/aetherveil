import {decorate,obstacles} from './valley'
import './style.css'
import * as T from 'three/webgpu'
import {SkyMesh} from 'three/addons/objects/SkyMesh.js'
import {V,C,mesh,glow,landscape,height,ground,cos,sin,PI,abs,min,max,clamp,step} from './land'
const $=(s:string)=>document.getElementById(s)!
const query=new URLSearchParams(location.search)
const renderer=new T.WebGPURenderer({antialias:!query.has('gl'),forceWebGL:query.has('gl')||!navigator.gpu})
document.body.append(renderer.domElement)
try{await renderer.init()}catch{$('loading').textContent='Aetherveil needs WebGPU or WebGL 2. Enable graphics acceleration and reload.';await new Promise(()=>{})}
renderer.toneMapping=T.ACESFilmicToneMapping
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.09,2600)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
window.onresize=resize;resize()
const world=landscape(scene)
const sky=new SkyMesh();sky.scale.setScalar(2000);scene.add(sky)
sky.turbidity.value=2;sky.rayleigh.value=2.45
const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xe2f3ff,0xffdcc2,1.4)
scene.add(sun,ambient,sun.target)
renderer.toneMappingExposure=.84
const fog=new T.FogExp2('#c9e3f2',.0021);scene.fog=fog
const player=new T.Group();scene.add(player)
const wisp=mesh(player,new T.OctahedronGeometry(.34),glow('#baffff',3),0,1,0)
mesh(wisp,new T.TorusGeometry(.47,.025,6,48),glow('#ffc56a',2))
const pos=player.position;pos.set(0,ground(0,166),166)
const weather=decorate(scene,world,pos)
const keys=new Set<string>()
let vy=0,yaw=0,pitch=.105,stamina=100,elapsed=0,last=performance.now(),hour=Number(query.get('hour')??8.5),rain=query.has('rain')
if(query.has("test"))Object.assign(window,{inspectGame:{pos,set:(h:number,r:boolean)=>{hour=h;rain=r}}})
window.onkeydown=e=>{keys.add(e.code)}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
window.onpointermove=e=>{if(e.buttons){yaw+=e.movementX*.004;pitch=clamp(pitch+e.movementY*.004,-.85,1.28)}}
const focus=pos.clone().add(new V(0,1.4,0)),dir=new V()
function frame(now:number){
 const dt=min(.05,(now-last)/1000);last=now;elapsed+=dt
 hour=(hour+dt/45)%24
 if(!query.has('test'))rain=elapsed%320>215&&elapsed%320<291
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
 const key=(s:string)=>Number(keys.has(s))
 dir.set(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW')).normalize().applyAxisAngle(new V(0,1,0),-yaw)
 const running=key('ShiftLeft')&&dir.lengthSq()&&stamina>0
 stamina=clamp(stamina+dt*(running?-11:16),0,100)
 ;($('energy') as HTMLMeterElement).value=stamina
 if(dir.lengthSq()){player.rotation.y=Math.atan2(-dir.x,-dir.z);pos.addScaledVector(dir,dt*(running?10:5))}
 pos.x=clamp(pos.x,-490,490);pos.z=clamp(pos.z,-490,490)
 const floor=ground(pos.x,pos.z)
 if(key('Space')&&pos.y<=floor+.05)vy=8
 vy-=21*dt;pos.y+=vy*dt;if(pos.y<floor){pos.y=floor;vy=0}
 wisp.rotation.y=elapsed;wisp.position.y=1+.09*sin(elapsed*3)
 focus.lerp(pos.clone().add(new V(0,1.4,0)),1-expSmooth(dt))
 const back=new V(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 for(let i=.3;i<5.5;i+=.15){
 const test=focus.clone().addScaledVector(back,i)
 if(test.y<ground(test.x,test.z)+.2||obstacles.some(o=>abs(o.x-test.x)<o.r&&abs(o.z-test.z)<o.r&&abs(test.y-ground(o.x,o.z))<6))break
 camera.position.copy(test)
 }
 camera.lookAt(focus)
 weather(elapsed,day,rain)
 renderer.render(scene,camera)
 $('loading')?.remove()
 requestAnimationFrame(frame)
}
function expSmooth(dt:number){return Math.exp(-12*dt)}
requestAnimationFrame(frame)
