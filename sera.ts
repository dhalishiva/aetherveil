import * as T from 'three/webgpu'
import {V,C,PI,sin,cos,abs,max,min,clamp,mesh,ground,glow,pbr} from './land'
export function sculpt(root:T.Group){
 const bones:T.Bone[]=[],pts:number[]=[],cols:number[]=[],faces:number[]=[],weights:number[]=[],ids:number[]=[]
 function joint(name:string,parent:T.Bone|null,x:number,y:number,z:number){
 const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent?.add(b);bones.push(b);return b
 }
 const hips=joint('pelvis',null,0,.9,0),spine=joint('spine',hips,0,.12,0),head=joint('head',spine,0,.46,0)
 const gold='#f6ba57',teal='#15515c',indigo='#172339',scarf='#c02735',ivory='#ffedcd',brown='#542c2b',hair='#723429',skin='#f4b187'
 // Cross sections in bind space. Each row controls height, width, depth, centre and joint blend.
 function loft(b:T.Bone,tint:string,rows:number[][],second=b,n=16){
 const base=pts.length/3,c=new C(tint)
 rows.forEach(([y,w,d,x=0,z=0,m=0],k)=>{
 for(let j=0;j<n;j++){
 const a=2*PI*j/n,idx=base+k*n+j,next=base+k*n+(j+1)%n
 pts.push(x+w*cos(a),y,z+d*sin(a));cols.push(...c.toArray())
 weights.push(1-m,m,0,0);ids.push(bones.indexOf(b),bones.indexOf(second),0,0)
 if(k)faces.push(idx-n,idx,next,next,next-n,idx-n)
 }
 })
 }
 loft(hips,teal,[[.7,.26,.17],[.86,.2,.14],[.96,.154,.113,0,0,.2],[1.1,.143,.1,0,0,.8],[1.25,.183,.136,0,-.02,1],[1.36,.207,.12,0,0,1],[1.416,.11,.083,0,0,1]],spine)
 loft(hips,gold,[[.688,.264,.172],[.715,.261,.174]])
 loft(hips,brown,[[.92,.184,.138],[1,.166,.123]])
 for(const y of [.913,.997])loft(hips,gold,[[y,.189-(y-.91)*.23,.141-(y-.91)*.19],[y+.014,.185-(y-.91)*.23,.14-(y-.91)*.19]])
 loft(spine,ivory,[[1.31,.21,.145],[1.36,.222,.14],[1.42,.14,.104],[1.46,.077,.081]])
 loft(spine,skin,[[1.4,.073,.07],[1.57,.064,.065]])
 loft(head,skin,[[1.48,.02,.035,0,-.06],[1.512,.077,.085,0,-.037],[1.58,.125,.12,0,-.02],[1.67,.13,.123,0,-.008],[1.76,.07,.08]])
 loft(head,hair,[[1.43,.095,.06,0,.085],[1.54,.144,.092,0,.065],[1.66,.151,.138,0,.021],[1.71,.146,.153],[1.77,.119,.125],[1.813,.055,.064],[1.82,0,0]])
 for(let i=-4;i<=4;i++){
 const x=i*.031,z=-.135+.066*(i/4)**2
 loft(head,i%2?'#673233':hair,[[1.686-.023*abs(i),0,0,x-.022,z],[1.714,.028,.023,x,z],[1.766,.026,.022,x*.9,z*.82],[1.79,0,0,x*.66,z*.62]])
 }
 loft(head,'#a04f48',[[1.526,.018,.007,0,-.125],[1.533,.024,.007,0,-.124]])
 loft(spine,scarf,[[1.37,.155,.145],[1.414,.181,.153],[1.452,.128,.126],[1.49,.104,.111]])
 const braid=joint('braid',head,0,.124,.12)
 for(let i=0;i<9;i++){
 const y=1.66-i*.052,x=.019*cos(i*PI),z=.16+i*.012,r=.064-i*.0037
 loft(braid,i===7?gold:i%2?brown:hair,[[y-.054,r*.55,r*.55,x,z],[y,r,r,x,z],[y+.05,r*.57,r*.61,x,z]])
 }
 const limbs=[-1,1].map(s=>{
 const x=.102*s,a=.222*s
 const thigh=joint('thigh'+s,hips,x,0,0),shin=joint('shin'+s,thigh,0,-.425,0),foot=joint('ankle'+s,shin,0,-.39,0)
 const arm=joint('shoulder'+s,spine,a,.323,0),elbow=joint('elbow'+s,arm,0,-.29,0),hand=joint('hand'+s,elbow,0,-.265,0)
 const tail=joint('ribbon'+s,spine,.1*s,.4,.12)
 loft(head,indigo,[[1.586,.018,.01,.052*s,-.131],[1.607,.022,.012,.053*s,-.128],[1.62,.01,.006,.052*s,-.127]])
 loft(head,ivory,[[1.603,.005,.005,.049*s,-.141],[1.613,.004,.005,.05*s,-.141]])
 loft(thigh,indigo,[[.39,.063,.066,x,0,1],[.47,.069,.074,x,0,.55],[.61,.082,.091,x],[.8,.102,.114,x],[.9,.083,.09,x]],shin)
 loft(shin,brown,[[.053,.064,.074,x],[.16,.059,.069,x],[.32,.079,.085,x],[.43,.075,.08,x]])
 loft(shin,gold,[[.38,.08,.088,x],[.409,.08,.086,x]])
 loft(foot,'#382331',[[.008,.068,.139,x,-.056],[.05,.073,.15,x,-.056],[.087,.066,.125,x,-.046],[.13,.058,.069,x]])
 loft(arm,ivory,[[1.012,.05,.049,a,0,1],[1.066,.066,.064,a,0,.49],[1.15,.065,.066,a],[1.29,.08,.079,a],[1.348,.082,.09,a],[1.4,.025,.025,a]],elbow)
 loft(arm,s===1?gold:teal,[[1.255,.092,.091,a],[1.32,.103,.102,a],[1.382,.084,.081,a],[1.409,.019,.03,a]])
 loft(elbow,teal,[[.78,.049,.05,a],[.9,.065,.068,a],[1.022,.062,.067,a]])
 for(const y of [.805,.96,1])loft(elbow,gold,[[y,.069,.071,a],[y+.016,.069,.071,a]])
 loft(hand,brown,[[.665,.017,.02,a],[.695,.045,.047,a],[.77,.041,.05,a],[.812,.037,.039,a]])
 loft(tail,gold,[[.672+s*.12,.06,.022,s*.245,.355],[.704+s*.12,.066,.021,s*.24,.349]])
 loft(tail,scarf,[[.51+s*.15,.006,.009,s*.27,.39],[.7+s*.1,.065,.018,s*.242,.34],[1.05,.082,.024,s*.167,.238],[1.412,.074,.049,s*.1,.105]])
 return {thigh,shin,foot,arm,elbow,hand,tail,s}
 })
 const geo=new T.BufferGeometry()
 for(const [key,data] of Object.entries({position:pts,color:cols,skinWeight:weights}))geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='skinWeight'?4:3))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setIndex(faces);geo.computeVertexNormals()
 const body=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66}))
 body.add(hips);body.bind(new T.Skeleton(bones));body.frustumCulled=false;body.castShadow=true;root.add(body)
 const sword=new T.Group();limbs[1].hand.add(sword)
 const brass=pbr(gold,.32,.4)
 mesh(sword,new T.CylinderGeometry(.025,.022,.34,9),brass)
 mesh(sword,new T.CylinderGeometry(.028,.037,.34,6),brass,0,.13).rotation.z=PI/2
 mesh(sword,new T.CylinderGeometry(.002,.072,1.02,4),pbr('#c2e9f7',.21,.35),0,.65).scale.z=.39
 const edge=mesh(sword,new T.CylinderGeometry(.004,.016,.85,4),glow('#79efff',2),.028,.57)
 sword.rotation.x=1.58;sword.rotation.z=-.45
 const wing=new T.Group();root.add(wing);wing.position.y=1.56
 for(const s of [-1,1]){
 const g=new T.BufferGeometry(),v=[]
 for(let i=0;i<9;i++){
 const u=i/8
 v.push(s*u*2.65,.48*sin(u*2.6),-.38+u*.42,s*u*2.65,.48*sin(u*2.6)-.17,1.22-u*.98+(i%2)*.18)
 if(i%2===0){const rib=mesh(wing,new T.CylinderGeometry(.016,.024,1.75-u,5),brass,s*u*2.65,.48*sin(u*2.6)-.08,.4-.22*u);rib.rotation.x=1.72}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));const ix=[]
 for(let i=0;i<16;i+=2)ix.push(i,i+1,i+2,i+1,i+2,i+3)
 g.setIndex(ix);g.computeVertexNormals();mesh(wing,g,new T.MeshStandardMaterial({color:'#e2b25d',side:T.DoubleSide,transparent:true,opacity:.89}))
 }
 let stride=0,weight=0
 return {wing,edge,animate(dt:number,t:number,speed:number,mode:string,swing=0,hurt=0){
 const fly=mode==='glide',swim=mode==='swim',climb=mode==='climb',jump=mode==='jump'
 wing.visible=fly;weight+=(min(1,speed*.26)-weight)*(1-Math.exp(-11*dt));stride+=dt*(speed>6?13:9)
 hips.position.y=.9+.045*weight*abs(sin(stride))+.009*sin(t*2.8)
 hips.rotation.x=swim?-1.12:fly?-.32:-weight*.1;spine.rotation.y=sin(stride)*weight*.17+swing*1.25
 spine.rotation.x=hurt*.42;head.rotation.x=swim?.87:weight*.066;braid.rotation.x=-.19-weight*.46+.084*cos(5*t)
 for(const l of limbs){
 const v=sin(stride)*l.s*weight
 const sample=root.localToWorld(new V(l.s*.1,0,-v*.32))
 const lift=clamp(ground(sample.x,sample.z)-root.position.y,0,.18)
 const bend=Math.acos(1-lift/.82)
 const smooth=1-Math.exp(-18*dt)
 l.thigh.rotation.x+=((fly?-.38:climb?.8+v*.7:jump?.44*l.s+.26:v*.68+bend)-l.thigh.rotation.x)*smooth
 l.shin.rotation.x+=((-bend*2-.105-(jump||fly?.51:climb?.8:weight*max(0,-cos(stride)*l.s)*.87))-l.shin.rotation.x)*smooth
 l.foot.rotation.x=-l.shin.rotation.x*.56
 l.arm.rotation.z=l.s*(fly?1.44:swim?1.06+v*.46:.13+abs(v)*.12)
 l.arm.rotation.x=climb?2.35-v*.53:swim?v*2:-v*.58+(l.s===1?swing*1.84:0)
 l.elbow.rotation.x=.14+weight*.44+(l.s===1?swing*.45:0)
 l.tail.rotation.x=-.17-weight*.51+.096*sin(t*4+l.s);l.tail.rotation.z=l.s*.09+.095*sin(t*3)
 }
 }}
}
