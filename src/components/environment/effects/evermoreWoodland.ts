import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group,
  InstancedBufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, ShaderMaterial, ShapeUtils, Vector2, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const leafVertex = `
  attribute vec4 autumnTint;
  uniform float uTime;
  varying vec2 vBlade;
  varying vec3 vPosition;
  varying vec4 vTint;
  void main() {
    vBlade=position.xy;
    vTint=autumnTint;
    vec3 form=position;
    float crease=abs(form.x)*(.23+.19*form.y);
    float curl=form.y*form.y*(.21+sin(uTime*.79+vTint.r*22.)*.085);
    form.z+=crease+curl+.092*sin(form.y*3.8)*form.x;
    vec4 point=instanceMatrix*vec4(form,1.);
    vPosition=point.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`

const leafFragment = `
  varying vec2 vBlade;
  varying vec3 vPosition;
  varying vec4 vTint;
  uniform vec3 uSun;
  uniform float uShape;
  ${fieldNoise}
  void main() {
    vec3 normal=normalize(cross(dFdx(vPosition),dFdy(vPosition)));
    float diffuse=abs(dot(normal,normalize(vec3(-.55,.62,.65))));
    float transmitted=pow(max(dot(-normal,normalize(vec3(-.63,.67,.41))),0.),1.75);
    float sun=gaussian(vPosition.x/uSun.x-uSun.y,.48)*
      (.75+.25*gaussian(vPosition.y/uSun.z-.66,.55));
    vec2 p=vBlade;
    float grain=grainField(p*vec2(20.,16.));
    float mottled=grainField(p*vec2(4.4,5.1)+8.9);
    float midrib=gaussian(p.x+.019*sin(p.y*4.),.021);
    float bifurcation=fract((p.y-.72*abs(p.x))*5.2+.11*sin(abs(p.x)*22.));
    float seams=gaussian(bifurcation-.5,.072)*smoothstep(.018,.19,abs(p.x));
    vec2 axis=p+vec2(0.,.68);
    float fan=abs(sin(atan(axis.x,axis.y)*4.21));
    float palmate=gaussian(fan,.143)*smoothstep(.05,.34,length(axis));
    float veins=(midrib*.87+mix(seams*.42,palmate*.49,step(.5,uShape)))*
      (.38+.62*smoothstep(-.7,.02,p.y));
    vec3 color=vTint.rgb*(.60+diffuse*.39+mottled*.25+grain*.12);
    color+=vec3(.25,.137,.052)*transmitted*sun;
    color=mix(color,vec3(.73,.40,.15),veins*(.22+.26*sun));
    color*=.88+.12*sun;
    gl_FragColor=vec4(color,vTint.a);
  }
`

type Outline = readonly (readonly [number, number])[]

const maple: Outline = [
  [0,-.89],[-.035,-.62],[-.28,-.52],[-.39,-.43],[-.58,-.43],[-.75,-.31],[-.53,-.26],[-.58,-.17],
  [-.88,-.12],[-.82,.01],[-.94,.24],[-.66,.19],[-.59,.30],[-.47,.22],[-.28,.10],[-.37,.42],
  [-.30,.55],[-.18,.52],[-.18,.69],[-.09,.77],[.015,1],[.105,.78],[.206,.66],[.186,.52],
  [.32,.61],[.35,.42],[.29,.18],[.52,.26],[.58,.37],[.68,.25],[.94,.34],[.82,.09],[.88,-.06],
  [.56,-.12],[.57,-.24],[.69,-.25],[.52,-.43],[.32,-.43],[.255,-.52],[.041,-.60],[.037,-.88],
]

const oak: Outline = [
  [0,-.96],[-.05,-.74],[-.27,-.63],[-.31,-.46],[-.15,-.37],[-.40,-.26],[-.47,-.09],[-.35,.01],
  [-.28,.014],[-.43,.19],[-.38,.38],[-.22,.43],[-.20,.59],[-.29,.69],[-.23,.87],[-.06,.97],
  [.095,.91],[.26,.77],[.20,.63],[.15,.51],[.35,.47],[.43,.28],[.37,.13],[.25,.09],[.33,-.03],
  [.46,-.095],[.38,-.28],[.235,-.37],[.28,-.50],[.19,-.65],[.044,-.73],[.037,-.95],
]

const willow: Outline = [
  [0,-.96],[-.06,-.79],[-.21,-.43],[-.27,-.11],[-.24,.24],[-.14,.58],[-.025,.98],
  [.12,.66],[.225,.32],[.31,-.075],[.22,-.44],[.087,-.71],[.026,-.93],
]

const palette = [
  [.68,.255,.087], [.84,.38,.13], [.93,.59,.185], [.55,.20,.105],
  [.76,.449,.245], [.47,.151,.107], [.95,.69,.30], [.63,.35,.16],
]

function makeLeaf(outline: Outline, samples: number) {
  const curve = new CatmullRomCurve3(outline.map(([x,y])=>new Vector3(x,y,0)),true,'centripetal')
  const edge = Array.from({length:samples},(_,i)=>{
    const point=curve.getPoint(i/samples)
    return new Vector2(point.x,point.y)
  })
  const positions = edge.flatMap(({x,y})=>[x,y,0])
  const indices: number[] = []
  const midpoints = new Map<number,number>()
  function midpoint(a:number,b:number) {
    const key=Math.min(a,b)*samples+Math.max(a,b)
    const cached=midpoints.get(key)
    if(cached!==undefined) return cached
    const index=positions.length/3
    positions.push((edge[a].x+edge[b].x)/2,(edge[a].y+edge[b].y)/2,0)
    midpoints.set(key,index)
    return index
  }
  for(const [a,b,c] of ShapeUtils.triangulateShape(edge,[])) {
    const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
    indices.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  return geometry
}

function leafBatch(outline: Outline, samples: number, capacity: number, form: number, order: number) {
  const geometry=makeLeaf(outline,samples)
  const tint=new InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  geometry.setAttribute('autumnTint',tint)
  const material=new ShaderMaterial({
    vertexShader:leafVertex,fragmentShader:leafFragment,side:DoubleSide,
    transparent:true,depthWrite:false,depthTest:false,forceSinglePass:true,
    uniforms:{uTime:{value:0},uSun:{value:new Vector3(1,.33,1)},uShape:{value:form}},
  })
  const mesh=new InstancedMesh(geometry,material,capacity)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.renderOrder=order
  return {mesh,tint,count:0}
}

const random=seededRandom(11902020)
const falling=Array.from({length:55},(_,i)=>({
  seed:random()*50,
  start:random(),
  lane:i<8?(i%2===0?.06+random()*.26:.66+random()*.29):random(),
  depth:i<8?.79+random()*.21:random()*.77,
  speed:.032+random()*.052,
  turn:.48+random()*1.09,
  breadth:.43+random()*.61,
  delay:.06+random()*.51,
  tone:palette[i%palette.length],
  maple:i%4!==2,
}))
const boughs=[
  {root:.034,tip:.14,top:1.045,length:.36,bend:-.016,side:-1,seed:1.9},
  {root:.083,tip:.20,top:1.034,length:.27,bend:.032,side:-1,seed:6.1},
  {root:.148,tip:.20,top:1.091,length:.26,bend:.040,side:-1,seed:4.2},
  {root:.216,tip:.26,top:1.065,length:.20,bend:.021,side:-1,seed:8.6},
  {root:.957,tip:.859,top:1.039,length:.40,bend:.027,side:1,seed:5.6},
  {root:.906,tip:.792,top:1.073,length:.33,bend:-.024,side:1,seed:9.7},
  {root:.852,tip:.789,top:1.076,length:.33,bend:.024,side:1,seed:3.7},
  {root:.815,tip:.719,top:1.063,length:.26,bend:-.020,side:1,seed:6.8},
  {root:.991,tip:.922,top:1.031,length:.61,bend:-.019,side:1,seed:2.4},
]
const understory=Array.from({length:44},(_,i)=>({
  side:i%2===0?-1:1,
  inward:random(),
  rise:random(),
  size:random(),
  turn:random(),
  tone:palette[(i+2)%palette.length],
}))

export function createEvermoreWoodland() {
  const group=new Group()
  const branches=new BufferGeometry()
  const branchPositions=new Float32Array(boughs.length*22*18)
  const branchAttribute=new BufferAttribute(branchPositions,3).setUsage(DynamicDrawUsage)
  branches.setAttribute('position',branchAttribute)
  const bark=new MeshBasicMaterial({color:'#694124',transparent:true,depthWrite:false,depthTest:false,side:DoubleSide})
  const sticks=new Mesh(branches,bark)
  sticks.frustumCulled=false
  sticks.renderOrder=1.02
  group.add(sticks)

  const fronds=leafBatch(willow,37,200,0,1.3)
  const understoryLeaves=leafBatch(oak,46,44,0,1.45)
  const driftingOak=leafBatch(oak,57,20,0,3.26)
  const driftingMaple=leafBatch(maple,77,55,1,3.28)
  const batches=[fronds,understoryLeaves,driftingOak,driftingMaple]
  for(const {mesh} of batches) group.add(mesh)

  const craft=new Object3D()
  const stemStart=new Vector3()
  const stemEnd=new Vector3()
  const spot=new Vector3()
  let branchVertex=0

  function addLeaf(batch: typeof fronds, x: number,y: number,z: number, size: number, width: number,
    rx: number,ry: number,rz: number, pigment: number[], opacity: number) {
    if(opacity<.015) return
    craft.position.set(x,y,z)
    craft.scale.set(size*width,size,size)
    craft.rotation.set(rx,ry,rz)
    craft.updateMatrix()
    batch.mesh.setMatrixAt(batch.count,craft.matrix)
    batch.tint.setXYZW(batch.count++,pigment[0],pigment[1],pigment[2],opacity)
  }

  function addStem(radius: number) {
    const angle=Math.atan2(stemEnd.y-stemStart.y,stemEnd.x-stemStart.x)
    const x=Math.sin(angle)*radius
    const y=-Math.cos(angle)*radius
    branchPositions.set([
      stemStart.x-x,stemStart.y-y,stemStart.z,stemEnd.x-x,stemEnd.y-y,stemEnd.z,stemStart.x+x,stemStart.y+y,stemStart.z,
      stemStart.x+x,stemStart.y+y,stemStart.z,stemEnd.x-x,stemEnd.y-y,stemEnd.z,stemEnd.x+x,stemEnd.y+y,stemEnd.z,
    ],branchVertex*3)
    branchVertex+=6
  }

  function paintCanopy({presence,time,view:{width,height},pointer}:StageFrame,gust:number) {
    const scale=Math.min(width,height)
    const mobile=width<630
    branchVertex=0
    const mist=smooth(.30,.97,presence)
    for(let i=0;i<boughs.length;i++) {
      const bough=boughs[i]
      const reveal=smooth(.34+(i%4)*.065,.92,presence)
      if(reveal<.012 || (mobile && i===2)) continue
      const waving=(noise(bough.seed+time*.34)-.5)*.027+gust*.018
      const pointerWake=(pointer.x-.5)*pointer.strength*.013
      const z=20+i*1.7
      const reach=mobile ? .89 : 1
      function point(t:number,target:Vector3) {
        const arch=bough.root+(bough.tip-bough.root)*(t*.62+t*t*.38)
        const x=arch+Math.sin(t*3.9)*bough.bend+t*t*(waving+pointerWake)
        const y=bough.top-bough.length*reach*(.58*t+.42*t*t)
        target.set(x*width,y*height,z+t*10)
      }
      point(0,stemStart)
      for(let j=1;j<=17;j++) {
        const t=j/17
        point(t,stemEnd)
        addStem((1.72-t*1.36)*(mobile?.82:1))
        stemStart.copy(stemEnd)
      }
      const junction=.30+noise(bough.seed*.85)*.18
      point(junction,spot)
      stemStart.copy(spot)
      for(let j=1;j<=4;j++) {
        const t=j/4
        stemEnd.set(spot.x-bough.side*t*width*(.020+noise(bough.seed)*.022),
          spot.y-t*height*(.036+t*.043),spot.z+t*5)
        addStem(.86-t*.53)
        stemStart.copy(stemEnd)
      }
      const blades=mobile?10:17
      for(let j=0;j<blades;j++) {
        const seed=bough.seed+j*1.3
        const t=.14+j/(blades+1)*.89
        point(t,spot)
        const side=j%2===0?1:-1
        const size=scale*(.009+noise(seed)*.017)*(1-.39*t)
        if(spot.y>height+size) continue
        addLeaf(fronds,spot.x,spot.y,spot.z+.2,size,.88,.45+noise(seed+7.1)*.48,
          waving*11+side*.47,Math.PI+side*(.70+noise(seed*3.18)*.58)+waving*2,
          palette[(i*3+j)%palette.length],reveal*(.47+noise(seed*7.17)*.35))
      }
    }
    branches.setDrawRange(0,branchVertex)
    branchAttribute.needsUpdate=true
    bark.opacity=mist*.78

    const reveal=smooth(.49,.97,presence)
    const count=mobile?24:understory.length
    for(let i=0;i<count;i++) {
      const blade=understory[i]
      const x=.5+blade.side*(.50-blade.inward*.23)
      const y=-.055+blade.rise*.255*blade.inward
      const scale= Math.min(width,height)*(.007+.023*blade.size)
      const motion=(noise(blade.turn*13+time*.44)-.5)*.24+gust*.048
      addLeaf(understoryLeaves,x*width,y*height,44+i*.21,scale,.81,.84+blade.rise*.48,motion*.81,
        blade.side*(.32+blade.turn*2.57)+motion,blade.tone,reveal*(.42+blade.size*.39))
    }
  }

  function paintDrifting({presence,time,view:{width,height},pointer,dial,leaving}:StageFrame,gust:number,settling:number) {
    const mobile=width<630
    const count=mobile?34:falling.length
    const size=Math.min(width,height)
    for(let i=0;i<count;i++) {
      const leaf=falling[i]
      const shown=smooth(leaf.delay, Math.min(1,leaf.delay+.54),presence)
      if(shown<.008) continue
      const t=(leaf.start+time*leaf.speed)%1
      const turbulence=noise(leaf.seed+t*6+time*.36)-.5
      const sideways=noise(leaf.seed*4.21+t*3.89+time*.20)-.5
      const wind=(gust+settling*.81)*(.35+leaf.depth*.68)
      const exit=leaving ? 1-presence : 0
      let x=(.055+leaf.lane*.89+Math.sin(t*7.3+leaf.seed)*.068
        +sideways*.17+wind*.11+exit*(.37+leaf.depth*.38))*width
      let y=(1.13-t*1.32+turbulence*.092+wind*.062+exit*.22)*height
      const distance=Math.hypot(x-dial.x,y-dial.y)
      const distanceFromRim=(distance/Math.max(dial.radius,1)-1.27)/.74
      const sweep=Math.exp(-(distanceFromRim**2))*wind*.62
      const angle=Math.atan2(y-dial.y,x-dial.x)+sweep
      x=dial.x+Math.cos(angle)*distance
      y=dial.y+Math.sin(angle)*distance
      const dx=x-pointer.x*width,dy=y-(1-pointer.y)*height
      const proximity=Math.max(0,1-Math.hypot(dx,dy)/(125+50*leaf.depth))*pointer.strength
      x+=dx*proximity*.31
      y+=dy*proximity*.25

      const scale=size*(.004+leaf.depth**1.78*(mobile?.048:.041))*leaf.breadth
      const spin=time*leaf.turn+leaf.seed
      const opening=leaving?shown:smooth(.10,.82,shown)
      const alpha=(.43+leaf.depth*.53)*opening*(1-exit*.18)
      const batch=leaf.maple?driftingMaple:driftingOak
      addLeaf(batch,x,y,74+leaf.depth*92,scale,1,
        .72*Math.sin(spin*.87)+turbulence*.60,
        spin*.91+.39*Math.sin(spin*1.42)+wind*.58,
        spin*.44+Math.sin(spin*.78)*.63+sideways*1.09,leaf.tone,alpha)
    }
  }

  function paint(frame:StageFrame) {
    const {era,presence,time,impactAge,view,pointer}=frame
    group.visible=era===8&&presence>.004
    if(!group.visible) return
    for(const batch of batches) batch.count=0
    const cycle=Math.floor(time/12.7)
    const onset=1.2+noise(cycle*.97+3.43)*4.24
    const gustAge=time-cycle*12.7-onset
    const gust=smooth(0,.84,gustAge)*(1-smooth(1.3,3.8,gustAge))*(.36+.53*noise(cycle*3.63+8.1))
    const settling=smooth(0,.37,impactAge)*(1-smooth(.54,2.64,impactAge))
    paintCanopy(frame,gust)
    paintDrifting(frame,gust,settling)
    for(const {mesh,tint,count} of batches) {
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
      tint.needsUpdate=true
      mesh.material.uniforms.uTime.value=time
      mesh.material.uniforms.uSun.value.set(view.width,.28+Math.sin(time*.19)*.043+(pointer.x-.5)*pointer.strength*.078,view.height)
    }
  }

  return {group,paint,dispose() {
    branches.dispose()
    bark.dispose()
    for(const {mesh} of batches) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }}
}
