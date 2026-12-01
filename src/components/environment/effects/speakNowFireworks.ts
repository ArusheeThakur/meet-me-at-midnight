import {
  AdditiveBlending, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, ShaderMaterial, DynamicDrawUsage, Vector2,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import type { StageFrame } from './stageFrame'

const vertex = `
  attribute vec4 strokeFrom,strokeTo,strokePigment;
  varying vec2 vBrush;
  varying vec3 vColor;
  varying float vOpacity,vGlint;
  void main() {
    vBrush=uv;
    vColor=strokePigment.rgb;
    vGlint=strokePigment.a;
    vec2 delta=strokeTo.xy-strokeFrom.xy;
    vec2 tangent=delta/max(.001,length(delta));
    float width=mix(strokeFrom.w,strokeTo.w,uv.x);
    vec2 axis=mix(strokeFrom.xy,strokeTo.xy,uv.x);
    vec2 normal=vec2(-tangent.y,tangent.x);
    vec2 point=axis+normal*width*position.y;
    vOpacity=mix(strokeFrom.z,strokeTo.z,uv.x);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,95.,1.);
  }
`

const fragment = `
  varying vec2 vBrush;
  varying vec3 vColor;
  varying float vOpacity,vGlint;
  void main() {
    vec2 uv=vBrush*2.-1.;
    float radius=abs(uv.y);
    if(vGlint>.5) radius=length(uv);
    float halo=exp(-radius*radius*3.8)*(1.-smoothstep(.69,1.,radius));
    float filament=exp(-radius*radius*32.);
    float light=(halo*.46+filament*.54)*vOpacity;
    vec3 color=mix(vColor,vec3(1.,.959,.892),filament*.37);
    gl_FragColor=vec4(color,light);
  }
`

type Hue = readonly [number,number,number]
type Pattern = 'peony'|'willow'|'orchid'
type Shot = {pattern:Pattern; x:number; y:number; mobileX:number; size:number; duration:number; hue:number; delay:number}
const colors = [
  [.83,.57,.94], [1.,.83,.63], [.97,.62,.79], [.70,.54,.93], [1.,.91,.74], [.90,.72,.94],
] as const satisfies readonly Hue[]
const seed=seededRandom(3102010)
const flecks=Array.from({length:118},(_,i)=>({
  angular:i/118,
  jitter:seed(),
  energy:seed(),
  depth:seed(),
  fade:seed(),
  motion:seed(),
  hue:seed(),
}))
const signature:Shot={pattern:'peony',x:.773,y:.752,mobileX:.634,size:1.19,duration:1.27,hue:0,delay:0}
const ambient:Shot[] = [
  {pattern:'willow',x:.273,y:.787,mobileX:.334,size:1.1,duration:1.47,hue:1,delay:4.30},
  {pattern:'orchid',x:.742,y:.735,mobileX:.662,size:.87,duration:1.18,hue:3,delay:12.3},
  {pattern:'peony',x:.295,y:.723,mobileX:.365,size:.73,duration:1.32,hue:2,delay:19.6},
  {pattern:'willow',x:.798,y:.771,mobileX:.694,size:.90,duration:1.51,hue:4,delay:25.9},
  {pattern:'orchid',x:.240,y:.753,mobileX:.298,size:.74,duration:1.13,hue:5,delay:35.7},
  {pattern:'peony',x:.692,y:.785,mobileX:.579,size:.94,duration:1.41,hue:0,delay:42.4},
]
const tau=Math.PI*2

function bend(a:number,b:number,c:number,d:number,t:number) {
  const back=1-t
  return a*back**3+3*b*back*back*t+3*c*back*t*t+d*t**3
}

export function createSpeakNowFireworks() {
  const group=new Group()
  const geometry=new InstancedBufferGeometry()
  const capacity=2400
  geometry.setAttribute('position',new Float32BufferAttribute([
    0,-1,0,1,-1,0,0,1,0,0,1,0,1,-1,0,1,1,0,
  ],3))
  geometry.setAttribute('uv',new Float32BufferAttribute([0,0,1,0,0,1,0,1,1,0,1,1],2))
  const from=new InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  const to=new InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  const pigment=new InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  geometry.setAttribute('strokeFrom',from)
  geometry.setAttribute('strokeTo',to)
  geometry.setAttribute('strokePigment',pigment)
  const material=new ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:false,
    blending:AdditiveBlending,
  })
  const strokes=new Mesh(geometry,material)
  strokes.frustumCulled=false
  strokes.renderOrder=3.6
  group.add(strokes)
  const p=new Vector2()
  const q=new Vector2()
  const origin=new Vector2()
  let count=0
  let elapsed=-Infinity
  let lastPaint=0
  let exitAt=-1
  let active=false

  function stroke(ax:number,ay:number,bx:number,by:number,left:number,right:number,
    thin:number,thick:number,color:Hue,dot=false) {
    if(count>=capacity||Math.max(left,right)<.002) return
    from.setXYZW(count,ax,ay,left,thin)
    to.setXYZW(count,bx,by,right,thick)
    pigment.setXYZW(count++,color[0],color[1],color[2],dot?1:0)
  }

  function spark(x:number,y:number,diameter:number,opacity:number,color:Hue) {
    const r=diameter*.5
    stroke(x-r,y,x+r,y,opacity,opacity,r,r,color,true)
  }

  function target(frame:StageFrame,shot:Shot) {
    const {width,height}=frame.view
    const mobile=width<640
    origin.set(width*(mobile?shot.mobileX:shot.x),height*(mobile?.871+(shot.y-.743)*.68:shot.y))
  }

  function ascent(frame:StageFrame,shot:Shot,time:number,fade:number) {
    const {width,height}=frame.view
    const mobile=width<640
    const side=origin.x>=frame.dial.x?1:-1
    const signatureShot=shot===signature
    const x0=signatureShot
      ? frame.dial.x+side*frame.dial.radius*(mobile?.62:.85)
      : origin.x-side*width*(mobile?.12:.078)
    const y0=signatureShot ? frame.dial.y+frame.dial.radius*(mobile?.59:.16) : height*(mobile?.40:.31)
    const x1=x0+side*width*(mobile?.16:.135)
    const y1=y0+height*.079
    const x2=origin.x-side*width*(mobile?.146:.072)
    const y2=origin.y-height*.12
    const progress=smooth(0,1,time)
    const tail=Math.max(0,progress-.28)
    const steps=mobile?15:22
    p.set(bend(x0,x1,x2,origin.x,tail),bend(y0,y1,y2,origin.y,tail))
    for(let i=1;i<=steps;i++) {
      const strength=i/steps
      const t=tail+(progress-tail)*strength
      const flicker=.84+.16*Math.sin(i*1.7+t*13.8)
      q.set(bend(x0,x1,x2,origin.x,t),bend(y0,y1,y2,origin.y,t))
      stroke(p.x,p.y,q.x,q.y,fade*(strength-1/steps)*.67,fade*strength*.69,
        .35+strength*2.0,.40+strength*2.4,colors[1])
      if(i%4===1) {
        const drift=1-strength
        spark(p.x+Math.sin(i*13.)*drift*10,p.y+Math.cos(i*7.1)*drift*8,
          2.6+strength*1.4,fade*flicker*(.27+strength*.24),colors[i%2?4:0])
      }
      p.copy(q)
    }
    spark(p.x,p.y,mobile?10:13,fade*.83,colors[4])
  }

  function burst(frame:StageFrame,shot:Shot,age:number,fade:number) {
    const {width,height}=frame.view
    const phone=width<640
    const span=Math.min(width,height)
    const trails=phone?68:flecks.length
    const steps=phone?8:12
    const size=shot.size*span*(phone?1.10:1)
    const bloom=smooth(0,.161,age)
    spark(origin.x,origin.y,22*shot.size,(1-smooth(0,.21,age))*.40*fade,colors[1])
    for(let i=0;i<trails;i++) {
      const number=phone?Math.floor(i*flecks.length/trails):i
      const grain=flecks[number]
      const run=age-grain.motion*.12
      const lifetime=1.46+grain.fade*.96+(shot.pattern==='willow'?.66:0)
      if(run<=0||run>lifetime+.18) continue
      const phase=grain.angular*tau+(grain.jitter-.5)*.14
      const inner=number%5===0
      const drag=.82+grain.energy*.67
      const wave=shot.pattern==='peony'?.78+.22*Math.cos(phase*6+.47)
        : shot.pattern==='orchid'?.39+.61*(.5+.5*Math.cos(phase*3+.52))**1.75
        : .86+.14*Math.cos(phase*5)
      const reach=size*(.166+grain.energy*.178)*wave*(inner?.67:1)*(.76+grain.depth*.29)
      const gravity=size*(.053+grain.fade*.018)*(shot.pattern==='willow'?1.37:.72)
      const dx=Math.cos(phase)*reach*(shot.pattern==='willow'?1.15:1)
      const dy=Math.sin(phase)*reach*(shot.pattern==='willow'?.58:1)+(shot.pattern==='willow'?size*.054:0)
      const tailAge=shot.pattern==='willow'?.92+.21*grain.depth:.54+.32*grain.depth
      const first=Math.max(0,run-tailAge)
      const life=bloom*(1-smooth(lifetime*.47,lifetime+.15,run))*fade
      const hue=grain.hue<.24?colors[1]:grain.hue>.79?colors[shot.hue%2===0?2:5]:colors[shot.hue]
      function drift(t:number,out:Vector2) {
        const inertia=-Math.expm1(-t*drag)/drag
        const shimmer=Math.sin(t*(5.9+grain.motion*4)+grain.angular*31.7)*t*size*.0083
        out.set(origin.x+dx*inertia+shimmer+t*t*(grain.jitter-.47)*size*.025,
          origin.y+dy*inertia-gravity*t*t+shimmer*.47)
      }
      drift(first,p)
      const glimmer=.70+.30*Math.sin(age*(8.1+grain.energy*17)+grain.motion*16)
      for(let s=1;s<=steps;s++) {
        const t=s/steps
        drift(first+(run-first)*t,q)
        const tail=t**1.04*life
        const brightness=(.47+.62*grain.depth)*(.81+.19*glimmer)
        stroke(p.x,p.y,q.x,q.y,(tail-life/steps)*brightness,tail*brightness,
          .55+t*(.81+grain.depth*.79),.68+t*(.89+grain.depth*1.01),hue)
        if(s===steps-1&&number%6===0) {
          spark(q.x+Math.sin(grain.motion*15+run*4.21)*6.4*run,
            q.y-4.4*run,3.6+grain.energy*2.4,tail*glimmer*.48,colors[4])
        }
        p.copy(q)
      }
      spark(q.x,q.y,3.45+grain.depth*3.30,life*glimmer*.82,hue)
    }
  }

  function paintShot(frame:StageFrame,shot:Shot,age:number,fade:number) {
    if(age<0||age>shot.duration+3.25||fade<.01) return
    target(frame,shot)
    if(age<shot.duration) ascent(frame,shot,age/shot.duration,fade)
    else burst(frame,shot,age-shot.duration,fade)
  }

  function weave(frame:StageFrame,age:number,lane:number,fade:number) {
    if(age<0||age>3.68||fade<.01) return
    const {width,height}=frame.view
    const side=lane%2===0?1:-1
    const start=.5-side*.437
    const reach=.5+side*(.29+.043*Math.sin(lane*3.1))
    const progress=smooth(0,2.05,age)
    const tail=Math.max(0,progress-.49)
    const dust=smooth(1.71,3.45,age)
    const exit=frame.leaving?1-frame.presence:0
    const amount=fade*(1-dust)
    const drift=Math.sin(frame.time*.52+lane*6.7)*.026
    const base=.28+(lane%3)*.061
    function trace(t:number,point:Vector2) {
      point.set((bend(start,start+side*.134,reach-side*.174,reach,t)+side*exit*.16*t)*width,
        (bend(base,base+.31,base-.136,base+.181,t)+drift*Math.sin(t*9)+exit*.069*t)*height)
    }
    trace(tail,p)
    for(let i=1;i<=37;i++) {
      const t=i/37
      const t0=tail+(progress-tail)*t
      trace(t0,q)
      const taper=Math.sin(t*1.63)*(1-.49*dust)
      const flutter=.69+.31*Math.sin(t0*23.+lane*11+frame.time*.85)
      stroke(p.x,p.y,q.x,q.y,amount*taper*.55,amount*taper*.69,
        .63+taper*.99,.79+taper*(1.11+.45*flutter),colors[lane%2?0:1])
      if(i%4===0) {
        const spread=1.7+12.9*dust+exit*21
        spark(q.x+spread*Math.sin(i*5.71),q.y+spread*Math.cos(i*8.1),3.1+flutter*2.1,
          amount*taper*flutter*.61,colors[i%3===0?4:0])
      }
      p.copy(q)
    }
  }

  function paint(frame:StageFrame) {
    const inGarden=frame.era===2
    group.visible=inGarden&&frame.presence>.002
    if(!inGarden) {
      if(active) {
        active=false
        elapsed=-Infinity
        lastPaint=0
        exitAt=-1
      }
      return
    }
    active=true
    if(!group.visible) return
    count=0
    if(Number.isFinite(frame.impactAge)) elapsed=frame.impactAge
    else if(Number.isFinite(elapsed)) elapsed+=frame.time-lastPaint
    lastPaint=frame.time
    if(!frame.leaving) exitAt=-1
    else if(exitAt<0) exitAt=frame.time
    const fade=frame.leaving?smooth(.065,.85,frame.presence):1
    if(Number.isFinite(elapsed)) {
      const mainAge=Math.max(.024,elapsed+.077)
      paintShot(frame,signature,signature.duration+mainAge,fade)
      const round=Math.floor(elapsed/53.2)
      const local=elapsed-round*53.2
      const leavingSince=exitAt<0?Infinity:elapsed-(frame.time-exitAt)
      ambient.forEach((shot,index)=>{
        const timing=shot.delay+Math.sin(round*5.17+index*12.4)*.71
        if(local-timing>0&&round*53.2+timing<=leavingSince) paintShot(frame,shot,local-timing,fade*.86)
      })
      const lane=Math.floor((elapsed-2.8)/9.8)
      const start=2.8+lane*9.8+.36*Math.sin(lane*6.37)
      if(lane>=0&&start<=leavingSince) weave(frame,elapsed-start,lane,fade)
    } else if(!frame.leaving) {
      target(frame,signature)
      const ascentProgress=smooth(.10,1.01,frame.presence)
      if(ascentProgress>.006) ascent(frame,signature,ascentProgress,smooth(.10,.39,frame.presence))
    }
    geometry.instanceCount=count
    for(const buffer of [from,to,pigment]) buffer.needsUpdate=true
  }

  return {group,paint,dispose(){geometry.dispose();material.dispose()}}
}
