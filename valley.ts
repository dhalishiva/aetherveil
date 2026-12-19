import {burn} from './battle'
import * as T from 'three/webgpu'
import {uniform,positionWorld,positionLocal,positionGeometry,time,sin as wave,vec3,vec2,texture,mix,color,normalView,positionView,uv,attribute,mx_noise_float} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sites} from "./battle"
import {V,C,mesh,pbr,glow,landscape,ground,height,noise,rand,PI,abs,min,max,sin,cos,step,clamp} from './land'

export const obstacles:{x:number,z:number,r:number}[]=[]
export function decorate(scene:T.Scene,world:ReturnType<typeof landscape>,pos:T.Vector3){
 const obj=new T.Object3D(),avatar=uniform(new V()),wet=uniform(0),light=uniform(new C())
 const place=(group:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:string|T.Color,angle=rand()*6.28)=>{
 obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.y=angle;obj.updateMatrix()
 group.setMatrixAt(i,obj.matrix);group.setColorAt(i,typeof tint==='string'?new C(tint):tint)
 }
 function batch(g:T.BufferGeometry,m:T.Material,n:number){
 const b=new T.InstancedMesh(g,m,n);scene.add(b);return b
 }
 const soil=new T.MeshStandardNodeMaterial({vertexColors:true})
 const detail=mx_noise_float(positionWorld.mul(vec3(1.3,3,1.3))).mul(.21).add(.98)
 soil.colorNode=vec3(detail).mul(wet.mul(-.25).add(1))
 soil.roughnessNode=wet.mul(-.52).add(.9)
 ;(world.terrain as T.Mesh).material=soil;world.terrain.receiveShadow=true
 const rocks=new T.DodecahedronGeometry(1,0)
 const a=rocks.attributes.position
 for(let i=0;i<a.count;i++){
 const x=a.getX(i),z=a.getZ(i),y=a.getY(i)
 a.setXYZ(i,x*(1+.24*sin(y*6+z)),y+.16*z,z*(1+.2*cos(x*7)))
 }
 rocks.computeVertexNormals()
 const crags=batch(rocks,pbr('#ffffff'),1050)
 for(let i=0;i<crags.count;i++){
 const x=(rand()-.5)*970,z=(rand()-.5)*970,h=ground(x,z)
 const size=h>85?6+rand()*18:rand()*1.5
 place(crags,i,x,h-.3*size,z,size,size*(.6+rand()),size*.77,new C('#938478').multiplyScalar(.65+rand()*.55))
 }
 const trunk=batch(new T.CylinderGeometry(.08,.36,6,7).translate(0,2.8,0),pbr('#563e30'),1700)
 const clumps:T.BufferGeometry[]=[]
 for(let i=0;i<9;i++){
 const b=rocks.clone().scale(1.65,1.35,1.6).translate(1.75*cos(i*2.4),4.4+i*.29,1.75*sin(i*2.4))
 clumps.push(b)
 }
 clumps.push(rocks.clone().scale(2.5,1.8,2.6).translate(0,7.1,0))
 const leaves=new T.MeshStandardNodeMaterial({roughness:.85})
 leaves.positionNode=positionLocal.add(vec3(wave(time.mul(1.7).add(positionLocal.y)).mul(.09),0,0))
 const canopy=batch(mergeGeometries(clumps),leaves,1700)
 const pines=batch(mergeGeometries([0,1,2,3,4].map(i=>new T.ConeGeometry(2.1-i*.29,4-i*.24,8).translate(0,3+i*1.24,0))),leaves,1700)
 let broad=0,pine=0
 for(let i=0;i<1700;i++){
 let x=0,z=0,h=0
 do{
 x=(rand()-.5)*840;z=(rand()-.5)*820
 if(i<720){x=-80-rand()*198;z=rand()*245-180}
 h=height(x,z)
 }while(sites.some(([a,b])=>abs(x-a)<22&&abs(z-b)<22)||h<2||h>120||noise(x*.027,z*.027)<-.37||abs(x)<16&&abs(z-170)<32||abs(x-19)<7&&abs(z-133)<8)
 if(i<4){x=[-18,16,-19,21][i];z=[164,161,168,165][i];h=ground(x,z)}
 const s=.55+rand()**2*1.2, conifer=i>3&&(h>45||rand()<.46)
 const tint=new C(conifer?'#1e4942':'#446b31').lerp(new C(conifer?'#5c813c':rand()<.26?'#ec9236':'#a5b23c'),rand())
 place(trunk,i,x,h-.65,z,s,s,s,'#ffffff');place(conifer?pines:canopy,conifer?pine++:broad++,x,h-.4,z,s,s,s,tint)
 obstacles.push({x,z,r:.32*s})
 }
 canopy.count=broad;pines.count=pine
 const grass=new T.BufferGeometry()
 grass.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,.022,.61,.09,-.026,.61,.09,0,1,.27],3))
 grass.setIndex([0,1,2,0,2,3,3,2,4]);grass.computeVertexNormals()
 const blade=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const scorch=uniform(new V(9999,0,0)),tip=positionGeometry.y
 const off=attribute('root','vec3'),wind=wave(off.x.mul(.65).add(off.z.mul(.4)).add(time.mul(2.6)))
 const away=off.sub(avatar),touch=away.length().smoothstep(.05,1.1).oneMinus()
 blade.positionNode=positionLocal.add(vec3(wind.mul(.36),touch.mul(-.63),wind.mul(.15)).mul(tip.mul(tip))).add(away.mul(touch).mul(tip))
 blade.colorNode=off.sub(scorch).length().smoothstep(1.2,3.45).mul(.8).add(.2).mul(light).mul(tip.mul(.88).add(.27))
 const blades=batch(grass,blade,47000),roots=new T.InstancedBufferAttribute(new Float32Array(47000*3),3)
 grass.setAttribute('root',roots);blades.frustumCulled=false
 const count=blades.count
 let px=Infinity,pz=Infinity
 function meadow(){
 if(abs(pos.x-px)<5&&abs(pos.z-pz)<5)return
 px=Math.round(pos.x/5)*5;pz=Math.round(pos.z/5)*5
 let j=0
 for(let i=0;i<count;i++){
 const x=px+rand()*26-13,z=pz+rand()*26-13,h=height(x,z)
 if(h<.05)continue
 const f=noise(x*.3,z*.3),s=(.22+rand()*.32)*(.84+.4*f)
 const hue=new C('#729735').lerp(new C('#ffee85'),.37+.32*f+rand()*.3)
 place(blades,j,x,h-.08,z,.7,s,.72,hue);roots.setXYZ(j++,x,h,z)
 }
 blades.count=j;blades.instanceMatrix.needsUpdate=roots.needsUpdate=true;if(blades.instanceColor)blades.instanceColor.needsUpdate=true
 }
 const map=new Uint8Array(512*512)
 for(let i=0;i<map.length;i++)map[i]=clamp(-height(((i%512)/512-.5)*1300,(.5-Math.floor(i/512)/512)*1300)*45,0,255)
 const bed=new T.DataTexture(map,512,512,T.RedFormat);bed.magFilter=T.LinearFilter;bed.needsUpdate=true
 const water=new T.MeshStandardNodeMaterial({transparent:true,roughness:.23})
 const depth=texture(bed,uv()).r
 const ripple=mx_noise_float(positionWorld.mul(vec3(.78,0,2.1)).add(vec3(time.mul(.51),0,time.mul(.72))))
 const fresnel=normalView.dot(positionView.negate().normalize()).abs().oneMinus().pow(3)
 const sea=mix(color('#47e3c3'),color('#086a83'),depth).add(ripple.mul(.09))
 water.colorNode=mix(sea,color('#a4d3ef'),fresnel).add(depth.add(ripple.mul(.08)).smoothstep(.01,.13).oneMinus().mul(.38))
 water.opacityNode=depth.mul(.48).add(.52)
 ;(world.lake as T.Mesh).material=water
 const falls=batch(new T.CylinderGeometry(.5,1.2,1,6),new T.MeshStandardMaterial({color:'#c7fffc',transparent:true,opacity:.39}),57)
 for(let i=0;i<57;i++){
 const up=i>20, z=up?-92:56+rand()*20,h=up?84+rand()*10:ground(-170,z)
 place(falls,i,up?(rand()-.5)*14:-140+rand()*3,h*.5,z,up?.26:1.5,h,up?.24:1.4,up?'#a6fafe':'#ffffff')
 }
 const mist=batch(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:'#defbff',transparent:true,opacity:.2,depthWrite:false}),95)
 const shower=batch(new T.PlaneGeometry(.018,.8),new T.MeshBasicMaterial({color:'#defbff',transparent:true,opacity:.48,side:T.DoubleSide}),900)
 const fireflies=batch(new T.OctahedronGeometry(.034),glow('#ffe996',3),160)
 const flowers=batch(new T.IcosahedronGeometry(.037),pbr('#ffffee'),650)
 for(let i=0;i<650;i++){
 const x=rand()*20-10,z=rand()*12+160
 place(flowers,i,x,height(x,z)+.16+rand()*.19,z,1,.75,1,i%4?'#ffcf49':'#fff7da')
 }
 const stars=new T.BufferGeometry(),points=[]
 for(let i=0;i<2200;i++)points.push(...new V(rand()-.5,rand()*.65,rand()-.5).normalize().multiplyScalar(920).toArray())
 stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const starlight=new T.Points(stars,new T.PointsMaterial({size:1.65,fog:false,color:'#eaffff'}));scene.add(starlight)
 return (t:number,day:number,rain:boolean)=>{
 meadow();scorch.value.copy(burn);avatar.value.copy(pos);light.value.setScalar(.18+.87*day*(rain?.56:1))
 wet.value=rain?1:0;starlight.visible=day<.25&&!rain;starlight.position.copy(pos)
 shower.visible=rain;fireflies.visible=day<.6
 for(let i=0;i<95;i++)place(mist,i,-138+sin(i*23)*4,1+((t*2+i*1.5)%6),64+sin(i*17)*12,3,2,3,'#ffffff',i)
 if(rain)for(let i=0;i<900;i++)place(shower,i,pos.x+sin(i*38)*14,pos.y+((i*7.459+t*-18)%17+17)%17-5,pos.z+cos(i*346)*14,1,1,1,'#ffffff',i)
 if(fireflies.visible)for(let i=0;i<160;i++)place(fireflies,i,pos.x+sin(i*9.4)*14,ground(pos.x+sin(i*9.4)*14,pos.z+cos(i)*14)+1.2+sin(i+t),pos.z+cos(i)*14,1,1,1,'#ffffff',0)
 for(const m of [mist,shower,fireflies]){m.frustumCulled=false;m.instanceMatrix.needsUpdate=true}
 }
}
