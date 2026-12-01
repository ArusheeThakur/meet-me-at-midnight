import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const petalVertex = `
  attribute vec4 petalTint;
  uniform float uTime;
  varying vec2 vUv;
  varying vec4 vTint;
  varying vec3 vWorld;
  void main() {
    vUv=uv;
    vTint=petalTint;
    float lengthwise=uv.y;
    float spread=pow(max(0.,sin(3.1416*pow(lengthwise,1.35))),.66);
    float fold=position.x*position.x*.27;
    float curl=.46*lengthwise*lengthwise*lengthwise;
    vec3 blade=vec3(position.x*spread+.13*sin(lengthwise*4.1)*lengthwise,lengthwise-.15,
      fold*spread-curl+.045*cos(lengthwise*7.+uTime*.78)*lengthwise);
    vec4 point=instanceMatrix*vec4(blade,1.);
    vWorld=point.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`

const petalFragment = `
  uniform float uWidth,uTime;
  varying vec2 vUv;
  varying vec4 vTint;
  varying vec3 vWorld;
  ${fieldNoise}
  void main() {
    vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
    float sheen=abs(dot(n,normalize(vec3(-.39,.49,.78))));
    float scattered=abs(dot(n,normalize(vec3(.31,.60,-.69))));
    float glow=gaussian(vWorld.x/uWidth-.46,.36);
    float grain=grainField(vUv*vec2(17.,13.));
    float vein=gaussian(fract((vUv.x-.5)*(8.5+vUv.y*9.)+.3*vUv.y)-.50,.078);
    float base=smoothstep(.15,.94,vUv.y);
    vec3 purple=vTint.rgb*(.58+.26*sheen+.19*grain+base*.14);
    vec3 cream=mix(vec3(.78,.52,.79),vec3(1.,.82,.72),glow*.49+scattered*.25);
    vec3 bloom=mix(purple,cream,(.16+.12*grain)*base+vein*.11*(1.-base));
    float near=smoothstep(135.,210.,vWorld.z);
    float edge=smoothstep(.00,.055+near*.15,vUv.x)*(1.-smoothstep(.945-near*.13,1.,vUv.x));
    float softness=mix(1.,edge,near*.83);
    float life=.97+.03*sin(uTime*.82+vWorld.y*.028);
    gl_FragColor=vec4(bloom,softness*vTint.a*life);
  }
`

const petalColors = [
  [.63,.38,.68], [.76,.49,.73], [.90,.64,.81], [.55,.39,.68],
  [.72,.56,.82], [.81,.62,.78], [.95,.73,.79], [.59,.37,.62],
]
const hanging = [
  [.018,.027,.36,.041], [.077,.088,.245,.023], [.118,.144,.19,.028], [.201,.214,.124,.021],
  [.031,.110,.19,.035], [.271,.253,.10,.012], [.973,.942,.38,.038], [.924,.902,.27,.030],
  [.878,.846,.212,.016], [.823,.776,.147,.024], [.978,.886,.19,.034], [.754,.738,.106,.017],
] as const

const random=seededRandom(10302010)
const drifters=Array.from({length:41},(_,i)=>({
  birth:random(),
  depth:i<6?.78+.22*random():random()*.73,
  lane:i<6?(i%2===0?.08+.25*random():.69+.23*random()):random(),
  speed:.022+.044*random(),
  flutter:.55+random()*1.33,
  turn:random()*Math.PI*2,
  size:.48+.58*random(),
  delay:.18+.61*random(),
  tint:petalColors[i%petalColors.length],
}))
const violetClusters=Array.from({length:10},(_,i)=>({
  side:i%2===0?-1:1,
  x:random(),
  y:random(),
  seed:random()*17,
  tilt:(random()-.5)*.62,
  color:petalColors[(i+2)%petalColors.length],
}))

export function createSpeakNowGarden() {
  const group=new Group()
  const blade=new PlaneGeometry(2,2,11,15)
  const budget=384
  const pigment=new InstancedBufferAttribute(new Float32Array(budget*4),4).setUsage(DynamicDrawUsage)
  blade.setAttribute('petalTint',pigment)
  const material=new ShaderMaterial({
    vertexShader:petalVertex,fragmentShader:petalFragment,transparent:true,side:DoubleSide,
    depthWrite:false,depthTest:false,forceSinglePass:true,
    uniforms:{uWidth:{value:1},uTime:{value:0}},
  })
  const petals=new InstancedMesh(blade,material,budget)
  petals.instanceMatrix.setUsage(DynamicDrawUsage)
  petals.frustumCulled=false
  petals.renderOrder=2.35
  group.add(petals)

  const branches=new BufferGeometry()
  const vertices=new Float32Array(hanging.length*20*18)
  const branchPositions=new BufferAttribute(vertices,3).setUsage(DynamicDrawUsage)
  branches.setAttribute('position',branchPositions)
  const bark=new MeshBasicMaterial({color:'#55334b',transparent:true,depthWrite:false,depthTest:false,side:DoubleSide})
  const stems=new Mesh(branches,bark)
  stems.frustumCulled=false
  stems.renderOrder=2.18
  group.add(stems)
  const petal=new Object3D()
  const here=new Vector3()
  const previous=new Vector3()
  let branchCount=0
  let petalCount=0

  function stamp(x:number,y:number,z:number,size:number,aspect:number,rx:number,ry:number,rz:number,tint:number[],opacity:number) {
    if(opacity<.009||petalCount>=budget) return
    petal.position.set(x,y,z)
    petal.scale.set(size*aspect,size,size)
    petal.rotation.set(rx,ry,rz)
    petal.updateMatrix()
    petals.setMatrixAt(petalCount,petal.matrix)
    pigment.setXYZW(petalCount++,tint[0],tint[1],tint[2],opacity)
  }

  function stemSegment(radius:number) {
    const angle=Math.atan2(here.y-previous.y,here.x-previous.x)
    const x=Math.sin(angle)*radius,y=-Math.cos(angle)*radius
    vertices.set([
      previous.x-x,previous.y-y,previous.z,here.x-x,here.y-y,here.z,previous.x+x,previous.y+y,previous.z,
      previous.x+x,previous.y+y,previous.z,here.x-x,here.y-y,here.z,here.x+x,here.y+y,here.z,
    ],branchCount*3)
    branchCount+=6
  }

  function flowerCanopy({time,presence,view:{width,height},pointer}:StageFrame,gust:number) {
    const phone=width<640
    const span=Math.min(width,height)
    for(let i=0;i<hanging.length;i++) {
      if(phone&&[3,5,9,11].includes(i)) continue
      const [root,end,length,bend]=hanging[i]
      const reveal=smooth(.24+(i%5)*.054,.92,presence)
      if(reveal<.01) continue
      const wind=(noise(time*.35+i*3.52)-.5)*.033+gust*.012+(pointer.x-.5)*pointer.strength*.013
      const offset=phone?(root<.5?.027:-.027):0
      function point(t:number,target:Vector3) {
        const x=root+offset+(end-root)*t+Math.sin(t*3.8)*bend+wind*t*t
        const y=1.013-length*(phone?.86:1)*(.39*t+.61*t*t)+(i%3)*.009
        target.set(x*width,y*height,14+i*2.1)
      }
      point(0,previous)
      for(let j=1;j<=16;j++) {
        const t=j/16*reveal
        point(t,here)
        stemSegment((1.47-t*1.02)*(phone?.78:1))
        previous.copy(here)
      }
      const bloomCount=phone?11:12
      for(let j=0;j<bloomCount;j++) {
        const branchT=.10+j/(bloomCount-1)*.86
        const bloom=smooth(branchT*.67,Math.min(1,branchT*.5+.51),reveal)
        if(bloom<.02) continue
        point(branchT,here)
        const seed=i*8.31+j*2.82
        const scale=span*(.012+.015*noise(seed))*(1-branchT*.57)*(phone?1.57:1)
        for(let lobe=0;lobe<2;lobe++) {
          const side=(lobe===0?-1:1)*(j%2===0?1:-1)
          stamp(here.x+side*scale*.33,here.y,here.z+lobe*.5,scale*(.53+.47*bloom),.54,
            .36+noise(seed)*.56,side*.64+wind*12,Math.PI+side*(.40+noise(seed+.4)*.51)+wind*4,
            petalColors[(i*3+j+lobe)%petalColors.length],bloom*(.49+noise(seed*3.19)*.36))
        }
      }
    }
    bark.opacity=smooth(.23,.84,presence)*.69
    for(const flower of violetClusters) {
      const opened=smooth(.52+flower.x*.19,.99,presence)
      const x=width*(.5+flower.side*(.30+flower.x*.245))
      const y=height*(.011+.23*flower.y*flower.x)
      const size=span*(.012+.015*noise(flower.seed))
      const wind=(noise(time*.41+flower.seed)-.5)*.32
      for(let lobe=0;lobe<5;lobe++) {
        stamp(x,y,46+flower.y*25+lobe*.14,size*(.45+.55*opened),.57,.37+flower.tilt,wind,
          lobe*Math.PI*.4+flower.seed+wind,flower.color,opened*.68)
      }
    }
  }

  function floatingPetals({time,presence,view:{width,height},leaving,impactAge,dial,pointer}:StageFrame,gust:number) {
    const mobile=width<640
    const count=mobile?25:drifters.length
    const span=Math.min(width,height)
    const landing=smooth(.08,.65,impactAge)*(1-smooth(.82,2.58,impactAge))
    const departure=leaving?1-presence:0
    for(let i=0;i<count;i++) {
      const petal=drifters[i]
      const reveal=smooth(petal.delay,Math.min(1,petal.delay+.51),presence)
      if(reveal<.012) continue
      const life=(time*petal.speed+petal.birth)%1
      const ripple=noise(petal.turn+i*.51+time*.46)-.5
      const stir=(gust+landing*.59)*(.31+.69*petal.depth)
      let x=(.055+.89*petal.lane+.09*Math.sin(life*8.2+petal.turn)+ripple*.099
        +stir*.074+departure*(.28+.42*petal.depth))*width
      let y=(1.14-life*1.31+.045*Math.sin(life*5.8+petal.turn)+stir*.078+departure*.19)*height
      const distance=Math.hypot(x-dial.x,y-dial.y)
      const rim=(distance/Math.max(1,dial.radius)-1.17)/.70
      const angle=Math.atan2(y-dial.y,x-dial.x)+Math.exp(-(rim**2))*stir*.62
      x=dial.x+Math.cos(angle)*distance
      y=dial.y+Math.sin(angle)*distance
      const dx=x-pointer.x*width,dy=y-(1-pointer.y)*height
      const near=Math.max(0,1-Math.hypot(dx,dy)/120)*pointer.strength
      x+=dx*near*.13
      y+=dy*near*.10
      const spin=time*petal.flutter+petal.turn
      const size=span*(.007+(.045+.007*Number(mobile))*petal.depth**2.13)*petal.size
      stamp(x,y,45+petal.depth*175,size,.69+.21*petal.birth,.71*Math.sin(spin*.81)+ripple*.42,
        spin*.497+.31*Math.sin(spin*1.23),spin*.341+.41*Math.cos(spin*.57),petal.tint,
        reveal*(.42+.43*petal.depth)*(1-departure*.25))
    }
  }

  function paint(frame:StageFrame) {
    group.visible=frame.era===2&&frame.presence>.002
    if(!group.visible) return
    branchCount=0
    petalCount=0
    const interval=Math.floor(frame.time/13.5)
    const moment=frame.time-interval*13.5-1.8-noise(interval*1.31+1.9)*5.61
    const gust=smooth(0,1.03,moment)*(1-smooth(1.26,4.77,moment))*(.33+noise(interval+7.31)*.63)
    flowerCanopy(frame,gust)
    floatingPetals(frame,gust)
    branches.setDrawRange(0,branchCount)
    branchPositions.needsUpdate=true
    petals.count=petalCount
    petals.instanceMatrix.needsUpdate=true
    pigment.needsUpdate=true
    material.uniforms.uTime.value=frame.time
    material.uniforms.uWidth.value=frame.view.width
  }

  return {group,paint,dispose() {
    blade.dispose()
    petals.dispose()
    material.dispose()
    branches.dispose()
    bark.dispose()
  }}
}
