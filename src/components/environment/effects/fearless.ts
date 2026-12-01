import {
  DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Mesh, Object3D,
  PlaneGeometry, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const ribbonVertex = `
  uniform vec2 uSize,uBreeze;
  uniform float uTime,uSweep,uExit;
  varying vec2 vUv;
  varying vec3 vSilk;
  ${fieldNoise}

  vec3 spine(float s) {
    float t=uTime;
    float momentum=sin(s*6.8-t*.43);
    float glide=gaussian(s-.24,.19);
    float dip=gaussian(s-.55,.163);
    float breath=valueNoise(vec2(s*5.7-t*.20,4.2+t*.11))-.5;
    float x=-.095+1.19*s+sin(s*8.6+t*.20)*sin(s*3.1416)*.094;
    float y=.415+.204*glide-.145*dip+.084*gaussian(s-.90,.16)
      +.052*momentum+breath*.052+uSweep*(.083*sin(s*5.9-.27));
    float z=.143*sin(s*8.1-2.68+.83*sin(t*.26))+.087*gaussian(s-.63,.22)-.032;
    x+=uExit*.14*s+uBreeze.x*.031;
    y+=uExit*.10*s+uBreeze.y*.038;
    return vec3(x*uSize.x,y*uSize.y,z*uSize.y);
  }

  void main() {
    vUv=uv;
    float s=uv.x;
    float across=uv.y*2.-1.;
    vec3 pivot=spine(s);
    vec3 tangent=normalize(spine(s+.001)-spine(s-.001));
    vec3 rail=normalize(vec3(-tangent.y,tangent.x,0.));
    float twist=.81*sin(s*10.6-uTime*.58)+.34*sin(s*21.6-uTime*.32);
    float span=min(uSize.x,uSize.y)*.071;
    float breadth=(.41+.59*sin(pow(s,.71)*3.1416))*(.84+.16*sin(s*13.7+.8));
    breadth*=1.+uSweep*.14*sin(s*7.);
    vec3 p=pivot+span*breadth*across*(rail*cos(twist)+vec3(0.,0.,sin(twist)));
    p.z+=span*(.17*cos(across*2.5+s*8.3-uTime*.65)+.08*across*sin(s*31.1-uTime*1.43));
    vSilk=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

const ribbonFragment = `
  uniform vec3 uDial;
  uniform vec2 uGap;
  uniform float uTime,uReveal,uSweep;
  varying vec2 vUv;
  varying vec3 vSilk;
  ${fieldNoise}

  void main() {
    float dist=length(vSilk.xy-uDial.xy);
    float clock=smoothstep(uDial.z-1.,uDial.z+1.5,dist);
    float lowerRim=1.-smoothstep(uDial.y-uDial.z*.49,uDial.y-uDial.z*.11,vSilk.y);
    float front=smoothstep(1.,12.,vSilk.z)*lowerRim;
    float occlusion=max(clock,front);
    if(occlusion<.004) discard;

    float s=vUv.x, v=vUv.y;
    float grain=grainField(vec2(s*59.-uTime*.91,v*92.));
    float threshold=(uReveal-.045)*1.23;
    float display=1.-smoothstep(threshold-.07,threshold+.008,abs(s-.46)*1.75+(grain-.5)*.04);
    float erosion=uGap.y*(.70+grain*.43);
    float intact=mix(1.,smoothstep(-.009,.013,abs(s-uGap.x)-erosion),smoothstep(.001,.023,uGap.y));
    float ends=smoothstep(0.,.09,s)*(1.-smoothstep(.914,1.,s));
    float cover=smoothstep(.0,.054,v)*(1.-smoothstep(.946,1.,v));
    float body=display*intact*ends*cover*occlusion;
    if(body<.003) discard;

    vec3 normal=normalize(cross(dFdx(vSilk),dFdy(vSilk)));
    if(normal.z<0.) normal=-normal;
    float glow=abs(dot(normal,normalize(vec3(-.59,.71,.43))));
    float silk=abs(dot(normal,normalize(vec3(-.26,.56,.786))));
    float shimmer=pow(silk,8.);
    float fold=.5+.5*cos(v*14.9+s*9.4-uTime*.69);
    float moving=gaussian(fract(s-uTime*.16+.3)-.52,.133);
    float lip=gaussian(v-.035,.030)+gaussian(v-.958,.031);
    float fiber=.5+.5*sin(v*77.+s*9.1+(grain-.5)*2.);
    vec3 bronze=vec3(.56,.30,.15);
    vec3 honey=vec3(.92,.68,.39);
    vec3 ivory=vec3(1.,.945,.81);
    vec3 color=mix(bronze,honey,.21+.29*fold+.27*glow+.21*grain);
    color=mix(color,ivory,clamp(.37*shimmer+.31*moving*shimmer+.44*lip+.15*fiber*shimmer+.10*uSweep,0.,.94));
    float alpha=(.36+.31*glow+.21*shimmer+.17*lip)*body;
    alpha*=mix(.69,1.,clock);
    gl_FragColor=vec4(color,alpha);
  }
`

const dropVertex = `
  attribute vec4 weather;
  varying vec2 vUv;
  varying vec4 vWeather;
  varying vec3 vPosition;
  void main() {
    vUv=uv*2.-1.;
    vWeather=weather;
    vec4 world=instanceMatrix*vec4(position,1.);
    vPosition=world.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*world;
  }
`

const dropFragment = `
  uniform vec3 uDial;
  varying vec2 vUv;
  varying vec4 vWeather;
  varying vec3 vPosition;
  ${fieldNoise}
  void main() {
    vec2 p=vUv;
    float kind=vWeather.y;
    float near=vWeather.z;
    float cut=smoothstep(uDial.z-.5,uDial.z+1.4,length(vPosition.xy-uDial.xy));
    float cover=max(cut,near*.55);
    float shape;
    vec3 color=mix(vec3(.93,.70,.41),vec3(1.,.92,.74),vWeather.w);
    if(kind<.5) {
      float skin=gaussian(p.x,.230+near*.23)*smoothstep(-1.,.03,p.y)*(1.-smoothstep(.76,1.,p.y));
      float drop=gaussian(p.x,.109+near*.10)*gaussian(p.y-.58,.28);
      shape=skin*.57+drop*.64;
    } else if(kind<1.5) {
      float uneven=sin(atan(p.y,p.x)*4.+vWeather.w*4.)*.014;
      float radius=length(p)+uneven;
      shape=gaussian(radius-.74,.021+.034*vWeather.w)*(.58+.42*abs(p.x));
      shape+=gaussian(radius-.51,.027)*.22*vWeather.w;
    } else if(kind<2.5) {
      float patina=.41+.33*grainField(p*vec2(10.,9.))+.24*p.y;
      float petal=length(vec2(p.x*(1.09-.28*p.y)+.14*p.y*p.y,p.y*.94));
      shape=(1.-smoothstep(.78,.99,petal))*patina;
      color=mix(color,vec3(.80,.51,.25),max(0.,.42-.38*p.y));
    } else {
      float radius=length(p);
      shape=gaussian(radius,.49)*.53+gaussian(radius,.23)*.54;
    }
    gl_FragColor=vec4(color,shape*vWeather.x*cover);
  }
`

const random=seededRandom(11112008)
const drops=Array.from({length:172},(_,i)=>({
  x:random(),
  birth:random(),
  speed:.25+.92*random(),
  depth:random(),
  size:random(),
  tilt:random(),
  light:random(),
  threshold:.13+.67*random(),
  fallsOnWater:i%11===0,
}))
const motes=Array.from({length:77},(_,i)=>({
  x:random(),y:random(),phase:random()*90,depth:random(),size:random(),color:random(),
  petal:i%5===0,
}))
const goldenDust=Array.from({length:39},()=>({
  x:random(),phase:random()*4,drift:random(),size:random(),tint:random(),
}))

export function createFearless() {
  const group=new Group()
  const sheet=new PlaneGeometry(2,2,156,22)
  const silk=new ShaderMaterial({
    vertexShader:ribbonVertex,fragmentShader:ribbonFragment,side:DoubleSide,transparent:true,
    depthWrite:false,depthTest:false,forceSinglePass:true,
    uniforms:{
      uSize:{value:new Vector2(1,1)},uBreeze:{value:new Vector2()},uDial:{value:new Vector3()},
      uTime:{value:0},uSweep:{value:0},uExit:{value:0},uReveal:{value:0},uGap:{value:new Vector2(-1,0)},
    },
  })
  const ribbon=new Mesh(sheet,silk)
  ribbon.frustumCulled=false
  ribbon.renderOrder=2.23
  group.add(ribbon)

  const sprites=new PlaneGeometry(2,2)
  const capacity=365
  const weather=new InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  sprites.setAttribute('weather',weather)
  const shine=new ShaderMaterial({
    vertexShader:dropVertex,fragmentShader:dropFragment,transparent:true,depthTest:false,depthWrite:false,
    side:DoubleSide,forceSinglePass:true,uniforms:{uDial:{value:new Vector3()}},
  })
  const particles=new InstancedMesh(sprites,shine,capacity)
  particles.instanceMatrix.setUsage(DynamicDrawUsage)
  particles.frustumCulled=false
  particles.renderOrder=3.2
  group.add(particles)
  const sprite=new Object3D()
  let count=0

  function stamp(x:number,y:number,z:number,width:number,height:number,tilt:number,turn:number,roll:number,
    alpha:number,kind:number,near:number,tint:number) {
    if(alpha<.01||count>=capacity) return
    sprite.position.set(x,y,z)
    sprite.scale.set(width,height,1)
    sprite.rotation.set(tilt,turn,roll)
    sprite.updateMatrix()
    particles.setMatrixAt(count,sprite.matrix)
    weather.setXYZW(count++,alpha,kind,near,tint)
  }

  function rainfall({presence,time,view:{width,height}}:StageFrame,breeze:number) {
    const mobile=width<640
    const span=Math.min(width,height)
    const count=mobile?91:drops.length
    for(let i=0;i<count;i++) {
      const drop=drops[i]
      const forming=smooth(drop.threshold,Math.min(1,drop.threshold+.34),presence)
      if(forming<.01) continue
      const phase=(drop.birth+time*drop.speed)%1
      const falling=Math.min(1,phase/.76)
      const near=smooth(.55,.96,drop.depth)
      const floor=.05+.16*(1-drop.depth)
      const gust=breeze*.034+(noise(drop.tilt*14+time*.29)-.5)*.052
      const x=((drop.x+falling*(.027+gust+drop.tilt*.038)+1.04)%1.08-.04)*width
      const y=height*(1.075-(1.075-floor)*falling**1.20)
      const light=.76+.24*Math.sin(time*(1.31+drop.light*3.7)+drop.birth*29)
      const lit=.28+drop.light*.69
      if(phase<.76) {
        const alpha=forming*(.29+drop.depth*.61)*light
        const tail=span*(.006+drop.depth*.009+drop.size*.008)*(.54+.57*falling)
        const diameter=.62+drop.depth*1.39+near*1.12
        stamp(x,y,near*54-11,diameter,tail,0,0,.076+gust*3+drop.tilt*.135,alpha,0,near,lit)
      } else if(drop.fallsOnWater) {
        const age=(phase-.76)/.24
        const spread=1-(1-age)**1.27
        const radius=2.5+spread*(5.+drop.size*19.)
        const alpha=forming*smooth(0,.10,age)*(1-smooth(.10,1.,age))*(.40+.33*drop.light)
        stamp(x,y,41,radius,radius*(.24+.15*(1-drop.depth)),0,0,0,alpha,1,1,lit)
        if(age<.51) for(let s=0;s<2;s++) {
          const leap=Math.sin(age*Math.PI*1.94)*(3.1+drop.light*4)
          const side=s===0?-1:1
          stamp(x+side*age*(5+drop.size*12),y+leap,48,1.9,2.6,0,0,side*.26,
            alpha*(1-age*1.75)*.64,3,1,.94)
        }
      }
    }
  }

  function floating({presence,time,view:{width,height},pointer}:StageFrame,breeze:number) {
    const count=width<640?42:motes.length
    const form=smooth(.37,.95,presence)
    const span=Math.min(width,height)
    for(let i=0;i<count;i++) {
      const mote=motes[i]
      const elapsed=time*(.025+mote.size*.032)+mote.x
      const drift=elapsed%1
      const curl=Math.sin(mote.phase+time*.53)*(mote.petal?.087:.023)
      const x=((.06+.89*mote.x+curl+drift*.11+breeze*.022
        +(pointer.x-.5)*pointer.strength*.043)%1.14-.05)*width
      const y=(mote.petal ? 1.067-drift*1.16 : .17+.69*mote.y+Math.sin(time*.49+mote.phase)*.065)*height
      const near=smooth(.73,.97,mote.depth)
      const flare=.48+.52*noise(time*.51+mote.phase)
      const size=mote.petal?span*(.004+.012*mote.depth**2)*(1+mote.size*.54):1.1+mote.size*3.4
      const spin=time*(.48+mote.depth)+mote.phase
      stamp(x,y,near*70-10,size,size*(mote.petal?1.21:1),mote.petal?Math.sin(spin)*.76:0,
        mote.petal?spin*.45:0,mote.petal?spin*.53:0,form*flare*(.44+.45*mote.depth),
        mote.petal?2:3,near,mote.color)
    }
  }

  function unravel(frame:StageFrame,gap:number,opening:number,breeze:number) {
    const {time,presence,view:{width,height},leaving}=frame
    const event=smooth(.005,.038,gap)
    const formation=presence<.92?smooth(.045,.34,presence)*(1-smooth(.73,.965,presence)):0
    const intensity=Math.max(event,formation)
    if(intensity<.01) return
    const mobile=width<640
    const count=mobile?27:goldenDust.length
    for(let i=0;i<count;i++) {
      const dust=goldenDust[i]
      const age=(dust.x+time*(.22+dust.drift*.21))%1
      const edge=leaving?.46+presence*.30:.46-(1-presence)*.15
      const s=event>.05?opening+(dust.x-.5)*gap*2.1:edge+(dust.x-.5)*.14
      const outside=Math.sin(s*3.1416)
      const x=(-.095+1.19*s+Math.sin(s*8.6+time*.20)*outside*.094
        +age*(.12+gap*1.02)*(dust.drift-.30))*width
      const y=(.415+.204*Math.exp(-(((s-.24)/.19)**2))-.145*Math.exp(-(((s-.55)/.163)**2))
        +.084*Math.exp(-(((s-.90)/.16)**2))+.052*Math.sin(s*6.8-time*.43)
        +age*(.061+.14*dust.drift)+breeze*.009)*height
      const alpha=intensity*smooth(0,.14,age)*(1-smooth(.63,1.,age))*(.53+.40*dust.tint)
      const size=1.35+dust.size*3.1
      stamp(x,y,54,size,size,0,0,dust.phase,alpha,3,.84,dust.tint)
    }
  }

  function paint(frame:StageFrame) {
    group.visible=frame.era===1&&frame.presence>.002
    if(!group.visible) return
    const {time,presence,impactAge,leaving,view,dial,pointer}=frame
    const wind=noise(time*.28+4.9)-.5
    const flourish=smooth(0,.64,impactAge)*(1-smooth(.84,2.68,impactAge))
    const chapter=Math.floor(time/14.8)
    const onset=2.9+noise(chapter*4.37+6.8)*5.3
    const age=time-chapter*14.8-onset
    const opening=.21+noise(chapter*7.8+8.4)*.56
    const gap=smooth(.06,1.14,age)*(1-smooth(1.38,3.86,age))*.105*smooth(.69,.99,presence)
    const passiveBreeze=wind+flourish*.56
    const {uniforms}=silk
    uniforms.uSize.value.set(view.width,view.height)
    uniforms.uDial.value.set(dial.x,dial.y,dial.radius)
    uniforms.uBreeze.value.set((pointer.x-.5)*pointer.strength,(.5-pointer.y)*pointer.strength)
    uniforms.uGap.value.set(opening,gap)
    uniforms.uTime.value=time
    uniforms.uReveal.value=smooth(.20,.94,presence)
    uniforms.uSweep.value=flourish
    uniforms.uExit.value=leaving?1-presence:0

    count=0
    rainfall(frame,passiveBreeze)
    floating(frame,passiveBreeze)
    unravel(frame,gap,opening,passiveBreeze)
    shine.uniforms.uDial.value.set(dial.x,dial.y,dial.radius)
    particles.count=count
    particles.instanceMatrix.needsUpdate=true
    weather.needsUpdate=true
  }

  return {group,paint,dispose(){
    sheet.dispose()
    silk.dispose()
    sprites.dispose()
    shine.dispose()
    particles.dispose()
  }}
}
