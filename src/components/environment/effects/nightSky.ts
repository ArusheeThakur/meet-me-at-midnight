import {
  AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Group, Mesh, Points, ShaderMaterial,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise } from './simulation'
import type { StageFrame } from './stageFrame'

const pointVertex = `
  attribute vec4 aLight;
  uniform float uDensity;
  varying vec4 vLight;
  void main() {
    vLight=aLight;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=max(1.,aLight.x*uDensity);
  }
`
const pointFragment = `
  varying vec4 vLight;
  void main() {
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    float air=exp(-r*5.7);
    float core=exp(-r*26.);
    float diffraction=exp(-abs(p.x)*34.-abs(p.y)*5.5)+exp(-abs(p.y)*34.-abs(p.x)*5.5);
    float light=(core*.74+air*.25+diffraction*vLight.z*.76)*(1.-smoothstep(.69,1.,r));
    vec3 tint=mix(vec3(.64,.65,.98),vec3(1.,.886,.684),vLight.w);
    tint=mix(tint,vec3(1.,.974,.937),core*.56);
    gl_FragColor=vec4(tint,light*vLight.y);
  }
`
const strokeVertex = `
  attribute vec4 aInk;
  varying vec4 vInk;
  void main() {
    vInk=aInk;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const strokeFragment = `
  varying vec4 vInk;
  void main() {
    float edge=exp(-vInk.x*vInk.x*4.8)*(1.-smoothstep(.77,1.,abs(vInk.x)));
    float core=exp(-vInk.x*vInk.x*20.);
    vec3 tint=mix(vec3(.61,.62,.97),vec3(1.,.85,.61),vInk.z);
    tint=mix(tint,vec3(.99,.947,.895),core*.53);
    gl_FragColor=vec4(tint,edge*vInk.y);
  }
`

const random=seededRandom(19891014)
const stars=Array.from({length:159},()=>({
  x:random(),y:random(),size:random(),phase:random(),cycle:random(),depth:random(),tint:random(),
}))
const dust=Array.from({length:86},()=>({
  phase:random(),angle:random(),speed:random(),radius:random(),height:random(),tint:random(),
}))
const patterns=[
  // The Northern Crown, a loose Swan, and an original celestial lyre.
  {points:[[0,.28],[.13,.47],[.31,.61],[.49,.62],[.67,.54],[.86,.38],[1,.14]],connections:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]},
  {points:[[.07,.18],[.35,.33],[.52,.50],[.72,.65],[.98,.83],[.25,.72],[.85,.37]],connections:[[0,1],[1,2],[2,3],[3,4],[5,2],[2,6]]},
  {points:[[.19,.31],[.28,.72],[.48,.92],[.70,.75],[.91,.58],[.76,.28],[.42,.36]],connections:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[1,6]]},
]

type Meteor={
  start:number; life:number; x:number; y:number; vx:number; vy:number;
  size:number; warmth:number; seed:number; tail:number;
}

const meteorCount=8
const tailSteps=20
const pointCapacity=stars.length+dust.length+meteorCount*12+18
const strokeCapacity=(meteorCount*tailSteps+10)*6

export function createNightSky() {
  const group=new Group()
  const makeGeometry=(count:number,key:string)=>{
    const geometry=new BufferGeometry()
    const pos=new Float32BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage)
    const shade=new Float32BufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage)
    geometry.setAttribute('position',pos)
    geometry.setAttribute(key,shade)
    geometry.setDrawRange(0,0)
    return {geometry,pos,shade}
  }
  const points=makeGeometry(pointCapacity,'aLight')
  const strokes=makeGeometry(strokeCapacity,'aInk')
  const pointMaterial=new ShaderMaterial({
    vertexShader:pointVertex,fragmentShader:pointFragment,transparent:true,
    depthTest:false,depthWrite:false,blending:AdditiveBlending,uniforms:{uDensity:{value:1}},
  })
  const strokeMaterial=new ShaderMaterial({
    vertexShader:strokeVertex,fragmentShader:strokeFragment,transparent:true,
    depthTest:false,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,forceSinglePass:true,
  })
  const dots=new Points(points.geometry,pointMaterial)
  const paths=new Mesh(strokes.geometry,strokeMaterial)
  dots.renderOrder=1.37
  paths.renderOrder=1.34
  dots.frustumCulled=paths.frustumCulled=false
  group.add(dots,paths)

  let pointIndex=0,strokeIndex=0
  const dice=seededRandom(903702)
  const meteors:Meteor[]=Array.from({length:meteorCount},()=>({
    start:-100,life:0,x:0,y:0,vx:0,vy:0,size:0,warmth:0,seed:0,tail:0,
  }))
  let slot=0
  let nextSolo=Infinity
  let nextShow=Infinity
  let showTime=Infinity
  let pattern=0
  let landedAt=Infinity
  let wasRest=false
  let previousImpact=Infinity

  function glow(x:number,y:number,size:number,alpha:number,spikes:number,temperature:number){
    points.pos.setXYZ(pointIndex,x,y,0)
    points.shade.setXYZW(pointIndex++,size,alpha,spikes,temperature)
  }

  function segment(ax:number,ay:number,bx:number,by:number, aw:number,bw:number,
                   a:number,b:number,temperature:number) {
    const length=Math.hypot(bx-ax,by-ay)
    if(length<.01) return
    const nx=(ay-by)/length,ny=(bx-ax)/length
    const first=strokeIndex
    strokes.pos.setXYZ(first,ax+nx*aw,ay+ny*aw,0)
    strokes.pos.setXYZ(first+1,ax-nx*aw,ay-ny*aw,0)
    strokes.pos.setXYZ(first+2,bx+nx*bw,by+ny*bw,0)
    strokes.pos.setXYZ(first+3,bx+nx*bw,by+ny*bw,0)
    strokes.pos.setXYZ(first+4,ax-nx*aw,ay-ny*aw,0)
    strokes.pos.setXYZ(first+5,bx-nx*bw,by-ny*bw,0)
    strokes.shade.setXYZW(first,1,a,temperature,0)
    strokes.shade.setXYZW(first+1,-1,a,temperature,0)
    strokes.shade.setXYZW(first+2,1,b,temperature,0)
    strokes.shade.setXYZW(first+3,1,b,temperature,0)
    strokes.shade.setXYZW(first+4,-1,a,temperature,0)
    strokes.shade.setXYZW(first+5,-1,b,temperature,0)
    strokeIndex+=6
  }

  function spawn(at:number,feature:boolean, side:number) {
    const m=meteors[slot++%meteorCount]
    m.start=at
    m.seed=dice()
    m.life=feature?1.85+dice()*.63:1.22+dice()*.74
    m.x=side>0 ? (feature?.09:.08+dice()*.29) : .74+dice()*.20
    m.y=feature?.884:.57+dice()*.39
    m.vx=side*(.20+dice()*.10)*(feature?1.27:1)
    m.vy=-.135-dice()*.105
    m.size=feature?1.14:.35+dice()*.62
    m.warmth=feature?.76:dice()*.64
    m.tail=feature?.80:.31+dice()*.31
  }

  function reset(){
    wasRest=false
    previousImpact=nextShow=nextSolo=showTime=landedAt=Infinity
    meteors.forEach(m=>{m.start=-100})
  }

  function cues(time:number, rest:boolean, impact:number) {
    const landed=Number.isFinite(impact)&&(!Number.isFinite(previousImpact)||impact<previousImpact-.1)
    if(rest && (!wasRest || landed)) {
      landedAt=time
      nextSolo=time+7+dice()*7
      nextShow=time+19+dice()*14
      showTime=Infinity
      if(landed) {
        spawn(time+.12,true,1)
        spawn(time+.73,false,-1)
      }
    }
    if(rest && time>=nextSolo) {
      spawn(time,false,dice()>.49?1:-1)
      nextSolo=time+8+dice()*15
    }
    if(rest && time>=nextShow) {
      showTime=time
      pattern=(pattern+1)%patterns.length
      spawn(time+2.64,true,dice()>.48?1:-1)
      for(let i=0;i<4;i++) spawn(time+2.83+i*.32+dice()*.36,false,i===3?-1:1)
      nextSolo=time+10+dice()*7
      nextShow=time+36+dice()*26
    }
    previousImpact=impact
    wasRest=rest
  }

  function starfield(frame:StageFrame, presence:number, burst:number, budget:number) {
    const {time,view:{width:w,height:h},dial,pointer}=frame
    for(let i=0;i<Math.floor(stars.length*budget);i++) {
      const s=stars[i]
      const shine=.42+.58*noise(s.phase*108+time*(.32+s.cycle*.91))**1.79
      const x=(s.x+(pointer.x-.5)*pointer.strength*.017*s.depth)*w
      const y=(s.y+(.5-pointer.y)*pointer.strength*.014*s.depth)*h
      const light=smooth(s.phase*.28,s.phase*.28+.29,presence)
      const anchor=s.size>.955
      const size=3.1+s.size**4*(7.9+2.2*s.depth)
      glow(x,y,size,shine*light*(.49+s.depth*.61),anchor?.59:0,s.tint*.57)
    }
    const gravity=smooth(.14,.72,presence)
    const drift=frame.leaving?(1-presence)*.76:0
    for(let i=0;i<Math.floor(dust.length*budget);i++) {
      const p=dust[i]
      const progress=(p.phase+time*(.031+p.speed*.023))%1
      const swing=progress*progress*(.63+p.speed*2.4)
      const angle=p.angle*Math.PI*2+swing+noise(time*.19+i*27.1)*.29
      const range=1.15+(1-progress)*(.51+p.radius*.88)+drift-burst*.16*p.phase
      const shake=(noise(i*14.2+time*.38)-.5)*dial.radius*.24
      const x=dial.x+Math.cos(angle)*dial.radius*range*(1.27+p.speed*.53)+shake
      const y=dial.y+Math.sin(angle)*dial.radius*range*(.78+p.height*.24)+Math.sin(progress*7.+p.phase*19.)*19
      const edge=smooth(.0,.19,progress)*(1-smooth(.66,1,progress))
      const cluster=.33+.67*noise(time*.42+Math.floor(p.angle*5)*41.6)
      const size=2.6+p.height**3*7.1
      const close=1+pointer.strength*.24*(1-smooth(12,145,Math.hypot(x-pointer.x*w,y-(1-pointer.y)*h)))
      glow(x,y,size,close*gravity*edge*cluster*(.31+p.radius*.37+burst*.39),.2,p.tint*.79)
    }
  }

  function constellation(frame:StageFrame, presence:number, age:number) {
    const {view:{width:w,height:h}}=frame
    const small=w<620
    const arriving=smooth(.46,.96,presence)*.57
    const intro=Number.isFinite(showTime)?0:arriving
    const sweep=Number.isFinite(age) ? intro+(1-intro)*smooth(.38,3.75,age) : arriving
    const fade=Number.isFinite(age)?(1-smooth(6,9.2,age)):1
    const lift=smooth(.31,.72,presence)*fade
    const shape=patterns[pattern]
    const onRight=pattern%2===1
    const baseX=onRight?(small?.58:.69):(small?.053:.064)
    const baseY=small?.767:onRight?.68:.62
    const width=Math.min(w*(small?.34:.236),h*.43)
    const height=h*(small?.132:.226)
    const nodeCount=shape.points.length
    for(let i=0;i<nodeCount;i++) {
      const [x,y]=shape.points[i]
      const shine=smooth(i*.057,i*.057+.18,sweep+.1)
      glow(baseX*w+x*width,baseY*h+y*height,i%3===0?10.2:6.7,shine*lift*.74,i%3===0?.43:.15,.57)
    }
    for(let i=0;i<shape.connections.length;i++) {
      const [from,to]=shape.connections[i]
      const [ax,ay]=shape.points[from]
      const [bx,by]=shape.points[to]
      const head=smooth(.21+i*.056,.47+i*.056,sweep)*smooth(.16,.86,presence)
      const trailing=Number.isFinite(age)?smooth(6.7+i*.11,9.7,age)*head:0
      if(head-trailing<.004) continue
      segment(baseX*w+(ax+(bx-ax)*trailing)*width,baseY*h+(ay+(by-ay)*trailing)*height,
        baseX*w+(ax+(bx-ax)*head)*width,baseY*h+(ay+(by-ay)*head)*height,
        1.43,1.09,lift*.49,lift*.31,.73)
    }
  }

  function shootingStars(frame:StageFrame, presence:number, budget:number) {
    const {time,view:{width:w,height:h}}=frame
    for(const m of meteors) {
      const age=time-m.start
      if(age<0||age>m.life+m.tail) continue
      const rise=smooth(0,.27,age)*(1-smooth(m.life*.79,m.life,age))
      const live=Math.min(age,m.life)
      const distance=live*(.53+.47*live/m.life)
      let ax=(m.x+m.vx*distance)*w
      let ay=(m.y+m.vy*distance-.041*live*live)*h
      const tail=Math.min(live,m.tail)
      const steps=Math.floor(tailSteps*budget)
      const dim=presence*(1-smooth(m.life,m.life+m.tail*.91,age))
      let alpha=dim*(.32+.60*rise)*m.size
      let thickness=1.25+m.size*4.4
      if(rise>.003) glow(ax,ay,11+12*m.size,rise*presence*.89,.88,m.warmth)
      for(let i=1;i<=steps;i++){
        const u=i/steps
        const past=live-tail*u
        const path=past*(.53+.47*past/m.life)
        const flutter=Math.sin(past*7.6+m.seed*83)*u*1.3
        const bx=(m.x+m.vx*path)*w+flutter
        const by=(m.y+m.vy*path-.041*past*past)*h+flutter*.67
        const decay=(1-u)**1.67
        const nextAlpha=dim*decay*(.37+rise*.40)*m.size*(.67+.33*noise(i*.62+m.seed*48))
        const nextWidth=(.56+m.size*3.9)*(.55+.45*decay)
        segment(ax,ay,bx,by,thickness,nextWidth,alpha,nextAlpha,m.warmth)
        if(i%2===0) {
          const scatter=(noise(i*14.6+m.seed*43)-.5)*u*(6+age*16)
          glow(bx+scatter,by-scatter*.55,2.8+m.size*2.1,nextAlpha*.69,0,m.warmth)
        }
        ax=bx;ay=by;alpha=nextAlpha;thickness=nextWidth
      }
    }
  }

  function paint(frame:StageFrame, presence:number, density:number, impactAge:number, rest:boolean) {
    const {time}=frame
    cues(time,rest,impactAge)
    const showerAge=time-showTime
    const wave=Number.isFinite(showTime)?smooth(.0,3.2,showerAge)*(1-smooth(4.8,9.2,showerAge)):0
    pointIndex=strokeIndex=0
    const budget=frame.view.width<680||density<.84?.65:1
    starfield(frame,presence,wave,budget)
    const age=Number.isFinite(showTime)?showerAge:time-landedAt
    constellation(frame,presence,Number.isFinite(age)?age:Infinity)
    shootingStars(frame,presence,budget)
    points.geometry.setDrawRange(0,pointIndex)
    strokes.geometry.setDrawRange(0,strokeIndex)
    points.pos.needsUpdate=points.shade.needsUpdate=strokes.pos.needsUpdate=strokes.shade.needsUpdate=true
    pointMaterial.uniforms.uDensity.value=density
    return wave
  }

  return {group,paint,reset,dispose(){
    points.geometry.dispose()
    strokes.geometry.dispose()
    pointMaterial.dispose()
    strokeMaterial.dispose()
  }}
}
