import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Mesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise, redGust } from './simulation'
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
    if(kind>1.5) {
      float lobes=exp(-abs(l-.35)*16.)*.41+exp(-abs(l-.57)*17.)*.42;
      width*=.56+lobes+.06*sin(l*65.);
    }
    vec3 form=vec3(position.x*width,l,.22*l*l+.19*width*position.x*position.x);
    form.z+=sin(l*4.8+position.x*2.13)*.077;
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
    pigment+=smoothstep(.51,1.,v)*vec3(.21,.15,.093)*vBotanical.w;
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

const wingVertex = `
  varying vec2 vUv;
  void main() {
    vUv=uv;
    vec3 p=vec3(uv.x,position.y,.31*uv.x*uv.x-.15*position.y*uv.x);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

const wingFragment = `
  uniform float uSeed, uLight;
  varying vec2 vUv;
  ${fieldNoise}
  void main() {
    vec2 p=vUv;
    float fore=length((p-vec2(.51,.68))*vec2(2.27,3.4));
    float hind=length((p-vec2(.29,.31))*vec2(3.22,4.5));
    float arch=min(fore,hind);
    float pigment=grainField(p*13.+uSeed);
    float border=smoothstep(.60,.95,arch);
    vec2 vein=p-vec2(.02,.51);
    float ribs=pow(.5+.5*cos(atan(vein.y,vein.x)*24.+p.x*3.71),15.);
    float spots=gaussian(fract(atan(vein.y,vein.x)*4.21)-.56,.13)*smoothstep(.66,.88,arch);
    vec3 teal=mix(vec3(.10,.37,.33),vec3(.52,.86,.72),pigment*.66+uLight*.21);
    vec3 gold=mix(vec3(.47,.60,.25),vec3(.98,.86,.52),pigment);
    vec3 color=mix(teal,gold,sin(uSeed*1.3)*.5+.5);
    color=mix(color,vec3(.035,.09,.09),clamp(border*.94+ribs*.45,0.,1.));
    color+=spots*vec3(.72,.66,.42);
    float opacity=(1.-smoothstep(.94,1.,arch))*smoothstep(0.,.10,p.x);
    if (opacity<.005) discard;
    gl_FragColor=vec4(color,opacity);
  }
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
const autumn = [[.65,.15,.115],[.96,.51,.16],[.79,.28,.111],[.52,.12,.10],[.92,.63,.26],[.74,.32,.17]]

export function createBotanicals() {
  const group = new Group()
  const plantMesh = new PlaneGeometry(2, 2, 9, 17)
  const budget = 320
  const tint = new InstancedBufferAttribute(new Float32Array(budget*4),4).setUsage(DynamicDrawUsage)
  plantMesh.setAttribute('botanical',tint)
  const plantMaterial = new ShaderMaterial({vertexShader:blossomVertex,fragmentShader:blossomFragment,side:DoubleSide})
  const foliage = new InstancedMesh(plantMesh,plantMaterial,budget)
  foliage.frustumCulled = false
  foliage.instanceMatrix.setUsage(DynamicDrawUsage)
  group.add(foliage)
  const stems = new BufferGeometry()
  const positions = new Float32Array(26*17*18)
  const stemColors = new Float32Array(positions.length)
  const coords = new BufferAttribute(positions,3).setUsage(DynamicDrawUsage)
  const colors = new BufferAttribute(stemColors,3).setUsage(DynamicDrawUsage)
  stems.setAttribute('position',coords)
  stems.setAttribute('tint',colors)
  const stemMaterial = new ShaderMaterial({vertexShader:stalkVertex,fragmentShader:stalkFragment,side:DoubleSide})
  const stalks = new Mesh(stems,stemMaterial)
  stalks.frustumCulled = false
  group.add(stalks)

  const insects = new Group()
  group.add(insects)
  const wingShape = new PlaneGeometry(2,2,18,22)
  const butterflies = Array.from({length:3},(_,i) => {
    const material = new ShaderMaterial({
      vertexShader:wingVertex,fragmentShader:wingFragment,side:DoubleSide,
      uniforms:{uSeed:{value:i+.4},uLight:{value:.8}},
    })
    const insect = new Group()
    const left = new Mesh(wingShape,material)
    const right = new Mesh(wingShape,material)
    left.scale.x = -1
    insect.add(left,right)
    insects.add(insect)
    return { insect, left, right, material }
  })

  const transform = new Object3D()
  const previous = new Vector3()
  const next = new Vector3()
  const sample = new Vector3()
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

  function stalkVertexAt(x: number, y: number, z: number, side: number) {
    const offset = vertices*3
    positions[offset]=x
    positions[offset+1]=y
    positions[offset+2]=z
    stemColors[offset]=.19+side*.10
    stemColors[offset+1]=.35+side*.16
    stemColors[offset+2]=.21+side*.062
    vertices++
  }

  function stalkSegment(radius: number) {
    const angle = Math.atan2(next.y-previous.y,next.x-previous.x)
    const dx=-Math.sin(angle)*radius, dy=Math.cos(angle)*radius
    stalkVertexAt(previous.x-dx,previous.y-dy,previous.z,0)
    stalkVertexAt(next.x-dx,next.y-dy,next.z,0)
    stalkVertexAt(previous.x+dx,previous.y+dy,previous.z,1)
    stalkVertexAt(previous.x+dx,previous.y+dy,previous.z,1)
    stalkVertexAt(next.x-dx,next.y-dy,next.z,0)
    stalkVertexAt(next.x+dx,next.y+dy,next.z,1)
  }

  function grow(frame: StageFrame) {
    const { presence,time,view:{width,height},pointer } = frame
    const mobile = width<650
    const size = Math.min(width,height)
    const count = mobile ? 16 : plants.length
    for (let i=0; i<count; i++) {
      const plant = plants[i]
      const { side, seed, root } = plant
      const opening = smooth(plant.delay*.6,.94+plant.delay*.19,presence)
      if (opening<.014) continue
      const wind = noise(seed*.76+time*.45)-.5
      const response=(pointer.x-.5)*pointer.strength*.024
      function point(t: number, out: Vector3) {
        const x=.5+side*((mobile?.28:.22)+root*.31)+t*t*(side*plant.spread+wind*.062+response)
        const y=plant.base+t*plant.height*(mobile?.74:1)+Math.sin(t*3.+seed)*t*.016
        out.set(x*width,y*height,9+root*44+t*19)
      }
      point(0,previous)
      for (let step=1;step<=16;step++) {
        const t=step*opening/16
        point(t,next)
        stalkSegment(plant.stemWidth*(1-.65*t)*(mobile?.83:1))
        previous.copy(next)
      }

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
      const length = size*(.013+plant.color*.022)*(.59+bloom*.41)
      point(opening,sample)
      const petalsPerFlower = 5+i%3
      for (let petal=0;petal<petalsPerFlower;petal++) {
        const ring=petal/petalsPerFlower*Math.PI*2+seed+wind*.23
        const opened=smooth(.02+petal*.038,.94,bloom)
        frond(sample,length*(.27+.73*opened),length*(.26+.23*opened),
          ring,.93*(1-opened)+Math.sin(ring)*.36,petals[(i+Math.floor(plant.color*3))%petals.length],1)
      }
      frond(sample,length*.39,length*.28,.15,.11,[.94,.66,.23],1)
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

  function paint(frame: StageFrame) {
    const {era,presence,time,view:{width,height},leaving,pointer}=frame
    group.visible=(era===0||era===3)&&presence>.004
    if (!group.visible) return
    count=0
    vertices=0
    if (era===0) grow(frame)
    scatter(frame)
    foliage.count=count
    foliage.instanceMatrix.needsUpdate=true
    tint.needsUpdate=true
    stems.setDrawRange(0,vertices)
    coords.needsUpdate=true
    colors.needsUpdate=true
    insects.visible=era===0
    if (!insects.visible) return
    for (let i=0;i<butterflies.length;i++) {
      const {insect,left,right,material}=butterflies[i]
      const t=time*(.42+i*.059)+i*7.12
      const wingbeat=t*(13.6+i*2.12)+noise(t*.81+5.81)*5.0
      const flutter=Math.sin(wingbeat)*(.65+.47*noise(t+13.5))+.29
      const emerge=smooth(.34+i*.117,.91,presence)
      insect.visible=emerge>.012
      const side=i%2===0?-1:1
      const turn=noise(t*.52+i*2.97)-.5
      const x=.5+side*(.33+.116*Math.sin(t*.75))+(pointer.x-.5)*pointer.strength*.039
      const y=.49+i*.091+Math.cos(t*.56)*.135+(leaving?.37:-.30)*(1-emerge)
      insect.position.set(x*width,y*height,40+i*11)
      insect.rotation.set(.23+Math.sin(t*.92)*.37,turn*.57,side*.32+turn*2.2)
      insect.scale.setScalar(Math.min(width*.039,height*.076)*(1-i*.168)*(.36+.64*emerge))
      left.rotation.y=-flutter
      right.rotation.y=flutter*.93
      material.uniforms.uLight.value=.48+.52*noise(t+1.2)
    }
  }

  return {group,paint,dispose() {
    foliage.dispose()
    plantMesh.dispose()
    plantMaterial.dispose()
    stems.dispose()
    stemMaterial.dispose()
    wingShape.dispose()
    butterflies.forEach(({material})=>material.dispose())
  }}
}
