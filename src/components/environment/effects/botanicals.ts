import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Mesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { createMeadowFlowers } from './meadowFlowers'
import { meadowBreeze, noise, redGust } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const blossomVertex = `
  attribute vec4 botanical;
  varying vec2 vUv;
  varying vec4 vBotanical;
  varying vec3 vSurface;
  void main() {
    vUv=uv;
    vBotanical=botanical;
    float kind=botanical.w;
    float l=uv.y;
    float width=sin(pow(l,.78)*3.1416);
    width*=kind>.5 ? .80+.16*l : .76-.24*l;
    if(kind>1.5 && kind<2.5) {
      float lobes=exp(-abs(l-.35)*16.)*.41+exp(-abs(l-.57)*17.)*.42;
      width*=.56+lobes+.06*sin(l*65.);
    }
    if(kind>2.5) width=pow(1.-l,.72)*(.71+.29*sin(l*2.6));
    vec3 form=vec3(position.x*width,l,.22*l*l+.19*width*position.x*position.x);
    form.z+=sin(l*4.8+position.x*2.13)*.077;
    if(kind>2.5) {
      form.x+=2.82*l*l;
      form.z+=.28*l*l*l;
    }
    vec4 point=instanceMatrix*vec4(form,1.);
    vSurface=point.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`

const blossomFragment = `
  varying vec2 vUv;
  varying vec4 vBotanical;
  varying vec3 vSurface;
  ${fieldNoise}
  void main() {
    float u=vUv.x, v=vUv.y;
    vec3 normal=normalize(cross(dFdx(vSurface),dFdy(vSurface)));
    float light=abs(dot(normal,normalize(vec3(-.53,.66,.57))));
    float texture=grainField(vUv*vec2(25.,20.));
    float spine=gaussian(u-.5,.027)*sin(v*3.14);
    float veins=gaussian(fract(v*9.-1.9*abs(u-.5))-.50,.077)*abs(u-.5)*1.38;
    vec3 pigment=vBotanical.rgb*(.54+.55*light+.18*texture);
    pigment+=vec3(.22,.21,.11)*(spine+veins)*(.44+.18*vBotanical.w);
    pigment+=smoothstep(.51,1.,v)*vec3(.21,.15,.093)*min(2.,vBotanical.w);
    if(vBotanical.w>2.5) {
      pigment=vBotanical.rgb*(.35+.56*light+.18*texture)*(.60+.40*smoothstep(.0,.68,v));
      pigment+=vec3(.24,.22,.11)*spine*.38 + vec3(.19,.17,.082)*smoothstep(.42,.98,v)*light;
    }
    gl_FragColor=vec4(pigment,.95);
  }
`

const stalkVertex = `
  attribute vec3 tint;
  varying vec3 vTint;
  void main() {
    vTint=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const stalkFragment = `
  varying vec3 vTint;
  void main() { gl_FragColor=vec4(vTint,.92); }
`

const random = seededRandom(5192006)
const plants = Array.from({ length: 22 }, (_, i) => ({
  seed: random()*50, root: random(), height: .16+random()*.35, spread: .023+random()*.11,
  base: .01+random()*.18, delay: random()*.30, stemWidth: 1.15+random()*1.42,
  side: i%2===0 ? -1 : 1, blooming: i%4!==2, color: random(),
}))
const petals = [
  [.98,.74,.49], [.98,.885,.72], [.83,.49,.49], [.83,.75,.85], [.99,.96,.81],
]
const leaves = [[.33,.55,.31],[.51,.63,.34],[.26,.45,.33],[.44,.58,.42]]
const grasses = Array.from({ length: 82 }, () => ({
  side: random() < .5 ? -1 : 1, root: random(), size: random(),
  bend: (random()-.32)*1.48, depth: random(), delay: random()*.32, seed: random()*72,
}))
const crawlers = [
  { start: 3.93, sweep: -1.48, depth: 151, distance: .97, base: .66, delay: .00, seed: 2.61 },
  { start: -.82, sweep: 1.42, depth: 147, distance: 1.012, base: .64, delay: .13, seed: 7.18 },
  { start: 2.25, sweep: -.85, depth: 74, distance: 1.09, base: -.27, delay: .11, seed: 17.61 },
  { start: 4.30, sweep: -.67, depth: 82, distance: 1.19, base: .40, delay: .25, seed: 31.4 },
]
const autumn = [[.65,.15,.115],[.96,.51,.16],[.79,.28,.111],[.52,.12,.10],[.92,.63,.26],[.74,.32,.17]]

export function createBotanicals() {
  const group = new Group()
  const flowers = createMeadowFlowers()
  group.add(flowers.mesh)
  const plantMesh = new PlaneGeometry(2, 2, 9, 17)
  const budget = 590
  const tint = new InstancedBufferAttribute(new Float32Array(budget*4),4).setUsage(DynamicDrawUsage)
  plantMesh.setAttribute('botanical',tint)
  const plantMaterial = new ShaderMaterial({vertexShader:blossomVertex,fragmentShader:blossomFragment,side:DoubleSide})
  const foliage = new InstancedMesh(plantMesh,plantMaterial,budget)
  foliage.frustumCulled = false
  foliage.instanceMatrix.setUsage(DynamicDrawUsage)
  group.add(foliage)
  const stems = new BufferGeometry()
  const positions = new Float32Array(920*36)
  const stemColors = new Float32Array(positions.length)
  const coords = new BufferAttribute(positions,3).setUsage(DynamicDrawUsage)
  const colors = new BufferAttribute(stemColors,3).setUsage(DynamicDrawUsage)
  stems.setAttribute('position',coords)
  stems.setAttribute('tint',colors)
  const stemMaterial = new ShaderMaterial({vertexShader:stalkVertex,fragmentShader:stalkFragment,side:DoubleSide})
  const stalks = new Mesh(stems,stemMaterial)
  stalks.frustumCulled = false
  group.add(stalks)

  const transform = new Object3D()
  const sample = new Vector3()
  const branch = new Vector3()
  const stemCenter = new Vector3()
  const join = new Vector3()
  const tangent = new Vector3()
  const before = new Vector3()
  const after = new Vector3()
  const lastSection = new Float32Array(9)
  const section = new Float32Array(9)
  let count = 0
  let vertices = 0

  function frond(point: Vector3, length: number, width: number, angle: number, tilt: number, color: number[], kind: number) {
    if (length < .45 || count >= budget) return
    transform.position.copy(point)
    transform.rotation.set(.14+tilt*.22,tilt,angle)
    transform.scale.set(width,length,length)
    transform.updateMatrix()
    foliage.setMatrixAt(count,transform.matrix)
    tint.setXYZW(count,color[0],color[1],color[2],kind)
    count++
  }

  function stalkVertexAt(section: Float32Array, side: number, vine: boolean) {
    const offset = vertices*3
    const index = side*3
    positions[offset]=section[index]
    positions[offset+1]=section[index+1]
    positions[offset+2]=section[index+2]
    const light = side === 1 ? 1 : side === 0 ? .23 : .48
    stemColors[offset]=(vine ? .117 : .15)+light*.15
    stemColors[offset+1]=(vine ? .255 : .31)+light*.205
    stemColors[offset+2]=(vine ? .127 : .17)+light*.102
    vertices++
  }

  function traceStem(point: (t: number, out: Vector3) => void, reveal: number, radius: number, steps: number, vine = false) {
    for (let step=0;step<=steps;step++) {
      const t = step/steps*reveal
      point(t,stemCenter)
      point(Math.max(0,t-.009),before)
      point(Math.min(1,t+.009),after)
      const angle = Math.atan2(after.y-before.y,after.x-before.x)
      const tip = .28+.72*smooth(0,.16,(reveal-t)/reveal)
      const thickness = radius*(.19+.81*(1-t)**.81)*tip
      const dx = -Math.sin(angle)*thickness, dy = Math.cos(angle)*thickness
      section[0] = stemCenter.x-dx
      section[1] = stemCenter.y-dy
      section[2] = stemCenter.z
      section[3] = stemCenter.x
      section[4] = stemCenter.y
      section[5] = stemCenter.z+thickness*.56
      section[6] = stemCenter.x+dx
      section[7] = stemCenter.y+dy
      section[8] = stemCenter.z
      if (step>0) {
        for (let side=0;side<2;side++) {
          stalkVertexAt(lastSection,side,vine)
          stalkVertexAt(section,side,vine)
          stalkVertexAt(lastSection,side+1,vine)
          stalkVertexAt(lastSection,side+1,vine)
          stalkVertexAt(section,side,vine)
          stalkVertexAt(section,side+1,vine)
        }
      }
      lastSection.set(section)
    }
  }

  function groundCover(frame: StageFrame, growth: number) {
    const { width, height } = frame.view
    const reach = Math.min(width, height)
    const mobile = width < 680
    const breeze = meadowBreeze(frame.time)
    const limit = mobile ? 48 : grasses.length
    for (let i=0; i<limit; i++) {
      const blade = grasses[i]
      const length = reach*(.056+blade.size*.25)*smooth(blade.delay,.86+blade.delay*.4,growth)
      const x = width*(.50+blade.side*(.07+blade.root*.48))
      const y = height*(-.023+blade.depth*.12) - length*.52
      const localWind = noise(frame.time*.61+blade.seed)-.5
      const near = Math.abs(frame.pointer.x - x/width) < .18
      const response = near ? (frame.pointer.x-x/width)*frame.pointer.strength*1.86 : 0
      sample.set(x,y,6+blade.depth*61)
      frond(sample,length,length*(.014+blade.depth*.021),
        blade.bend*.78+breeze*.56+localWind*.46+response,
        blade.depth*.62+localWind*.46,leaves[i%leaves.length],3)
    }
  }

  function vines(frame: StageFrame, growth: number) {
    const { dial, time } = frame
    const { x: cx, y: cy, radius } = dial
    const breeze = meadowBreeze(time)
    for (const vine of crawlers) {
      const reveal = smooth(vine.delay, .91+vine.delay*.21, growth)
      if (reveal < .013) continue
      const sway = (noise(vine.seed + time*.51)-.5)*.038 + breeze*.032
      const thickness = Math.min(2.61, radius*.013)
      const leadEnd = vine.base > 0 ? .34 : 0
      function wrap(progress: number, out: Vector3) {
        const angle = vine.start+vine.sweep*progress+sway*progress
        const root = vine.base*Math.exp(-progress*8.7)
        const offset = vine.distance+root+Math.sin(vine.seed+progress*16.3)*.037+sway*progress
        out.set(cx+Math.cos(angle)*radius*offset,cy+Math.sin(angle)*radius*offset,vine.depth+progress*10)
      }
      if(leadEnd) {
        wrap(leadEnd,join)
        wrap(leadEnd+.008,tangent)
        tangent.sub(join).multiplyScalar(14)
      }
      const side = Math.sign(Math.cos(vine.start))
      function point(progress: number, out: Vector3) {
        if (progress>=leadEnd) {
          wrap(progress,out)
          return
        }
        const t=progress/leadEnd, a=1-t
        // The stem grows from the ground and meets the wrapping curve at its tangent.
        const root=cx+side*radius*(1.52+vine.base*.52)
        const elbow=cx+side*radius*(1.14+vine.base*.14+sway*.81)
        const shoulder=join.x-tangent.x
        const x=a*a*a*root+3*a*a*t*elbow+3*a*t*t*shoulder+t*t*t*join.x
        const y=a*a*a*(-frame.view.height*.06)+3*a*a*t*(join.y*.24)
          +3*a*t*t*(join.y-tangent.y)+t*t*t*join.y
        out.set(x,y,vine.depth+progress*10)
      }
      traceStem(point,reveal,thickness,34,true)
      for (let i=0;i<8;i++) {
        const position = .115+i*.104+noise(i*7.11+vine.seed)*.039
        const leaf = smooth(position, position+.23, reveal)
        if (leaf < .014) continue
        const turn = vine.start+vine.sweep*position
        const outward = i%3!==1
        point(position,sample)
        const direction = outward ? turn : turn+Math.PI
        const baseLeaf = position < .43 && vine.base > 0
        const length = radius*(.090+.075*noise(vine.seed+i*3.81))*leaf
        if (outward || baseLeaf || vine.depth < 110 || i===4) {
          frond(sample,length,length*.30,direction-Math.PI*.5+sway*5,.47+(1-leaf)*.85,
            leaves[(i+(outward ? 2 : 1))%leaves.length],0)
        }
        if (!outward || i%2!==0) continue
        const open = smooth(position+.072,position+.27,reveal)
        if(open < .014) continue
        const branchAngle = turn + (i%4===0 ? .44 : -.72)
        const span = radius*(.069+.037*noise(vine.seed*4.11+i))*leaf
        function shoot(t: number, out: Vector3) {
          const direction=branchAngle+sway*6+t*.42
          out.set(sample.x+Math.cos(direction)*span*t,sample.y+Math.sin(direction)*span*t,sample.z+2*t)
        }
        traceStem(shoot,open,.85,6,true)
        shoot(open,branch)
        const leaflet = span*.51*open
        frond(branch,leaflet,leaflet*.31,branchAngle+.85,1.12-open*.58,leaves[i%leaves.length],0)
        flowers.bloom(branch,radius*(.038+.029*noise(i*3.43+vine.seed))*open,open,
          vine.seed+i,sway,(i/2+Math.floor(vine.seed))%3)
      }
    }
  }

  function grow(frame: StageFrame, growth: number) {
    const { time,view:{width,height},pointer } = frame
    const mobile = width<650
    const size = Math.min(width,height)
    const count = mobile ? 16 : plants.length
    const breeze = meadowBreeze(time)
    for (let i=0; i<count; i++) {
      const plant = plants[i]
      const { side, seed, root } = plant
      const opening = smooth(plant.delay*.6,.94+plant.delay*.19,growth)
      if (opening<.014) continue
      const wind = noise(seed*.76+time*.45)-.5 + breeze*.43
      const lane = (Math.floor(i/2)+root*.73)/11
      const foot = .5+side*((mobile ? .24 : .17)+lane*(mobile ? .33 : .40))
      const base = -.039-plant.base*.63
      const reach = (plant.height+.13)*(mobile ? .86 : 1)
      const sway = wind*.031 + (pointer.x-.5)*pointer.strength*.021
      const bend = (noise(seed*5.2)-.52)*.19
      function point(t: number, out: Vector3) {
        const bowed = Math.sin(t*Math.PI*.96)*bend + Math.sin(t*5.4+seed)*t*.018
        const x = foot + side*bowed*t + t*t*(side*plant.spread*.48+sway)
        const y = base + reach*t*(1.12-.12*t)
        out.set(x*width,y*height,(lane>.73 ? 123 : 13)+lane*39+t*17)
      }

      traceStem(point,opening,plant.stemWidth*(mobile ? .55 : .66),19)
      const pieces=5
      for (let leaf=1;leaf<=pieces;leaf++) {
        const t=leaf/(pieces+1.8)
        const unfold=smooth(t,t+.18,opening)
        if(unfold<.015) continue
        point(t,sample)
        const direction=(leaf%2===0 ? 1 : -1)*side
        const length=size*.043*(.57+root*.91)*unfold
        const rotation=direction*(.64+.52*noise(leaf*3.42+seed))+wind*.32
        frond(sample,length,length*.31,rotation,(1-unfold)*1.21+wind*.28,leaves[(i+leaf*3)%leaves.length],0)
      }

      const bloom = smooth(.59,.99,opening**.9)
      if (!plant.blooming || bloom < .03) continue
      const length = size*(.012+plant.color*.017)*(.50+bloom*.50)
      const species = i%3
      point(opening,sample)
      flowers.bloom(sample,length,bloom,seed,wind,species)

      if (i%3!==2 || (mobile && i%2===0)) continue
      const node = .64+root*.10
      const branchGrowth = smooth(node+.03,node+.25,opening)
      if (branchGrowth < .03) continue
      point(node,sample)
      const spread = side*(.021+root*.024)*width
      const rise = reach*height*.28
      function shoot(t: number,out: Vector3) {
        out.set(sample.x+spread*(.38*t+.62*t*t),sample.y+rise*t*(1.16-.16*t),
          sample.z+2.6*t)
      }
      traceStem(shoot,branchGrowth,.82,8)
      shoot(branchGrowth,branch)
      flowers.bloom(branch,length*.63*branchGrowth,branchGrowth,seed+4.22,wind,(species+1)%3)
    }
  }

  function scatter({era,presence,time,view:{width,height},leaving,pointer}:StageFrame) {
    const size=Math.min(width,height)
    const red=era===3
    const scatter=red?(width<680?23:38):7
    const breeze=red?redGust(time):0
    for(let i=0;i<scatter;i++) {
      const seed=plants[i%plants.length].seed+(i>=plants.length?156.72:0)
      const depth=noise(seed*8.22)
      const phase=(time*(.026+(red?.029:.018)*noise(seed+2))+noise(seed*4.37))%1
      const drift=(noise(seed*.39+time*.31)-.5)*(red?.18:.24)
      const sway=Math.sin(phase*5.7+seed)*(red?.075:.10)
      const surge=breeze*(.068+.095*depth)*Math.sin(phase*Math.PI)
      const y=1.14-phase*(red?1.25:1.24)+surge*.54+(leaving?(1-presence)*.22:0)
      const x=noise(seed*2.68)*1.03+sway+drift+surge
        +(pointer.x-.5)*pointer.strength*(red?.03+depth*.022:.045)
      sample.set(x*width,y*height,red?29+depth*83:60+depth*40)
      const close=red&&i%11===0&&width>=680
      const life=red?smooth(0,.10,phase)*(1-smooth(.88,1,phase)):1
      const length=size*(.004+(red?.018:.019)*noise(seed*9.7))*(close?2.01:red?.84+depth*.43:1)
        *smooth(.12,.78,presence)*life
      const color=red?autumn[i%autumn.length]:petals[i%petals.length]
      const turn=seed-time*(.75+noise(seed*5.1)*.91)+surge*2.6
      const tilt=seed+(red?time*(.59+depth*.44)+Math.sin(phase*8.1+seed)*.5:time*.87)
      frond(sample,length,length*(red?.72:.55),turn,tilt,color,red?2:1)
    }
  }

  function paint(frame: StageFrame, opening?: number) {
    const { era, presence } = frame
    group.visible = (era===0 || era===3) && (presence>.004 || opening!==undefined)
    if (!group.visible) return
    count=0
    vertices=0
    flowers.begin(frame.view.width)
    if (era===0) {
      const growth = opening === undefined ? presence : smooth(.15,.88,opening)
      const hedge = opening === undefined ? presence : .31+.69*smooth(.04,.86,opening)
      groundCover(frame,hedge)
      grow(frame,hedge)
      if (frame.dial.radius > 0) vines(frame,growth)
    }
    scatter(frame)
    flowers.finish()
    foliage.count=count
    foliage.instanceMatrix.needsUpdate=true
    tint.needsUpdate=true
    stems.setDrawRange(0,vertices)
    coords.needsUpdate=true
    colors.needsUpdate=true
  }

  return {group,paint,dispose() {
    foliage.dispose()
    plantMesh.dispose()
    plantMaterial.dispose()
    stems.dispose()
    stemMaterial.dispose()
    flowers.dispose()
  }}
}
