import {
  DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { meadowBreeze, noise } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const wingVertex = `
  attribute vec4 flight;
  varying vec4 vFlight;
  varying vec2 vUv;
  varying float vLight, vDepth;
  void main() {
    vUv=uv;
    vFlight=flight;
    float arch=.24 + .115*sin(flight.z*1.56);
    float sweep=.19 + .12*step(2.5,flight.z);
    vec3 wing=vec3(uv.x,position.y,arch*uv.x*uv.x-sweep*position.y*uv.x);
    vec3 normal=normalize(mat3(instanceMatrix)*vec3(-2.*arch*uv.x,sweep*uv.x,1.));
    vLight=abs(dot(normal,normalize(vec3(-.52,.46,.76))));
    vec4 point=instanceMatrix*vec4(wing,1.);
    vDepth=point.z;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`

const wingFragment = `
  varying vec4 vFlight;
  varying vec2 vUv;
  varying float vLight, vDepth;
  ${fieldNoise}
  void main() {
    vec2 p=vUv;
    float species=vFlight.z;
    float fore=length((p-vec2(.50,.66))*vec2(1.99,3.47));
    float hind=length((p-vec2(.29,.31))*vec2(2.70,4.92));
    float scallop=.039*sin(p.y*72.)*smoothstep(.26,.77,p.x);
    float outline=min(fore,hind)+scallop;
    if (species>.5 && species<1.5) {
      vec2 sail=p-vec2(.46,.68);
      fore=length(vec2(sail.x-.72*sail.y,sail.y)*vec2(2.18,3.28));
      hind=length((p-vec2(.27,.383))*vec2(2.60,5.2));
      vec2 tail=p-vec2(.475,.214);
      float spur=length(vec2(tail.x+tail.y*.68,tail.y)*vec2(17.2,6.7));
      outline=min(min(fore,hind),spur)+scallop*.54;
    } else if (species>1.5 && species<2.5) {
      fore=length((p-vec2(.42,.653))*vec2(2.39,3.88));
      hind=length((p-vec2(.35,.351))*vec2(2.82,4.5));
      outline=min(fore,hind)+scallop*.40;
    } else if (species>2.5) {
      vec2 sail=p-vec2(.44,.691);
      fore=length(vec2(sail.x-.44*sail.y,sail.y)*vec2(2.22,3.65));
      hind=length((p-vec2(.275,.43))*vec2(2.92,5.81));
      outline=min(fore,hind)+scallop*.26;
    }
    float shape=(1.-smoothstep(.948,1.,outline))*smoothstep(0.,.075,p.x);
    if (shape*vFlight.x<.01) discard;

    float veinAngle=atan(p.y-.478,p.x+.018);
    float fibers=pow(.5+.5*cos(veinAngle*(19.+species*3.)+p.x*4.5),14.);
    float silk=grainField(p*vec2(44.,34.)+vFlight.w);
    float thumb=gaussian(p.x-.34,.40)*gaussian(p.y-.59,.31);
    vec3 base=mix(vec3(.034,.23,.22),vec3(.18,.76,.65),thumb*.59+silk*.41);
    vec3 flash=mix(vec3(.19,.67,.58),vec3(.64,1.,.81),vLight*vLight);
    vec3 color=mix(base,flash,thumb*.70*vLight)*(.54+.51*vLight);
    vec3 ink=vec3(.026,.11,.103);
    float edge=smoothstep(.70,.96,outline);
    float pattern=0.;
    if(species>.5 && species<1.5) {
      color=mix(vec3(.57,.61,.23),vec3(.99,.85,.48),silk*.41+thumb*.42)*(.65+.37*vLight);
      pattern=gaussian(p.x-.24-.19*p.y,.06)*smoothstep(.42,.69,p.y)*.59+gaussian(p.x-.59,.08)*gaussian(p.y-.59,.21)*.36;
      edge*=.91;
      ink=vec3(.13,.19,.097);
    } else if(species>1.5 && species<2.5) {
      color=mix(vec3(.20,.39,.26),vec3(.79,.86,.63),silk*.59+thumb*.23)*(.60+.42*vLight);
      float eye=length((p-vec2(.48,.37))*vec2(1.,1.24));
      pattern=(gaussian(eye-.069,.018)+gaussian(eye,.027))*.57;
      edge*=.80;
      ink=vec3(.091,.20,.14);
    } else if(species>2.5) {
      color=mix(vec3(.68,.66,.39),vec3(1.,.97,.76),silk*.38+thumb*.62)*(.72+.31*vLight);
      pattern=gaussian(p.x-.60-.15*p.y,.083)*smoothstep(.51,.70,p.y)*.52
        +gaussian(p.x-.39,.048)*gaussian(p.y-.61,.053)*.57;
      edge*=.58;
      ink=vec3(.29,.36,.24);
    }
    color=mix(color,ink,clamp(edge*.94+fibers*(species>2.5?.23:.41)+pattern,0.,1.));
    float spots=gaussian(fract(veinAngle*5.4+p.x*.32)-.53,.118)*gaussian(outline-.83,.062);
    color+=vec3(.73,.79,.51)*spots*(.29+.48*vLight)*(1.-step(2.5,species)*.5);
    float backlight=(.19+.58*vLight)*smoothstep(.04,.73,p.y);
    color=mix(color,vec3(.93,.79,.44),gaussian(outline-.945,.030)*backlight*(.53+.29*silk));
    float depth=smoothstep(28.,144.,vDepth);
    color=mix(color,vec3(.53,.65,.49),(.16-.13*depth)*vFlight.y);
    gl_FragColor=vec4(color,shape*vFlight.x);
  }
`

const bodyVertex = `
  attribute float visibility;
  varying float vVisibility;
  varying vec3 vNormal;
  void main() {
    vVisibility=visibility;
    vNormal=normal;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }
`

const bodyFragment = `
  varying float vVisibility;
  varying vec3 vNormal;
  void main() {
    float glint=max(0.,dot(normalize(vNormal),normalize(vec3(-.21,.32,.91))));
    gl_FragColor=vec4(mix(vec3(.025,.10,.087),vec3(.21,.37,.26),glint*glint),vVisibility);
  }
`

const random = seededRandom(602017)
const paths = Array.from({ length: 23 }, (_, index) => ({
  side: index % 2 === 0 ? -1 : 1,
  rim: index % 3 !== 2,
  delay: 3.05 + index * .036 + random() * .245,
  speed: .72 + random() * .72,
  reach: .49 + random() * .62,
  height: random(),
  wing: .075 + random() * .117,
  seed: random() * 89,
  depth: random(),
  softness: random(),
  species: (index*3+Math.floor(index/4))%4,
}))

function bezier(start: number, bend: number, rise: number, end: number, t: number) {
  const s = 1 - t
  return s*s*s*start + 3*s*s*t*bend + 3*s*t*t*rise + t*t*t*end
}

export function createMeadowFlight() {
  const group = new Group()
  const capacity = paths.length + 1
  const wingGeometry = new PlaneGeometry(2, 2, 12, 14)
  const wingStyle = new InstancedBufferAttribute(new Float32Array(capacity * 8), 4).setUsage(DynamicDrawUsage)
  wingGeometry.setAttribute('flight', wingStyle)
  const wingMaterial = new ShaderMaterial({
    vertexShader: wingVertex, fragmentShader: wingFragment, side: DoubleSide,
    transparent: true, depthWrite: false,
  })
  const wings = new InstancedMesh(wingGeometry, wingMaterial, capacity * 2)
  wings.instanceMatrix.setUsage(DynamicDrawUsage)
  wings.frustumCulled = false
  wings.renderOrder = 3.21
  group.add(wings)

  const bodyGeometry = new SphereGeometry(1, 8, 8)
  const bodyOpacity = new InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(DynamicDrawUsage)
  bodyGeometry.setAttribute('visibility', bodyOpacity)
  const bodyMaterial = new ShaderMaterial({
    vertexShader: bodyVertex, fragmentShader: bodyFragment, transparent: true, depthWrite: false,
  })
  const bodies = new InstancedMesh(bodyGeometry, bodyMaterial, capacity)
  bodies.instanceMatrix.setUsage(DynamicDrawUsage)
  bodies.frustumCulled = false
  bodies.renderOrder = 3.22
  group.add(bodies)

  const insect = new Object3D()
  const part = new Object3D()
  let age = 11.6
  let wasOpening = false
  let lastOpening = 0
  let wasInMeadow = false
  let count = 0

  function butterfly(x: number, y: number, z: number, size: number, flap: number, bank: number,
    pitch: number, yaw: number, alpha: number, species: number, seed: number, softness: number) {
    if (alpha < .013) return
    insect.position.set(x, y, z)
    insect.rotation.set(pitch, yaw, bank)
    insect.scale.setScalar(size)
    insect.updateMatrix()
    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1
      part.rotation.set(0, -sign * flap, 0)
      part.scale.set(sign, 1, 1)
      part.updateMatrix()
      part.matrix.premultiply(insect.matrix)
      const slot = count * 2 + side
      wings.setMatrixAt(slot, part.matrix)
      wingStyle.setXYZW(slot, alpha, softness, species, seed)
    }
    part.rotation.set(0, 0, 0)
    const slender = species===1 || species===3
    part.scale.set(slender ? .039 : .051, slender ? .75 : .64, slender ? .064 : .073)
    part.updateMatrix()
    part.matrix.premultiply(insect.matrix)
    bodies.setMatrixAt(count, part.matrix)
    bodyOpacity.setX(count++, alpha)
  }

  function paint(frame: StageFrame, opening: number | undefined, dt: number, quality: number) {
    const { era, time, presence, leaving, dial, view, pointer } = frame
    group.visible = era === 0 && dial.radius > 0
    if (!group.visible) {
      wasInMeadow = false
      wasOpening = false
      return
    }

    if (opening !== undefined) {
      age = opening * 4
      lastOpening = opening
    } else if (!wasInMeadow || (wasOpening && lastOpening < .72)) {
      age = 11.6
    } else {
      age += dt
    }
    wasInMeadow = true
    wasOpening = opening !== undefined
    count = 0
    const mobile = view.width < 680
    const gust = meadowBreeze(time)
    const { x: cx, y: cy, radius } = dial
    const fade = opening === undefined ? smooth(.02, .53, presence) : 1
    const smaller = mobile ? 15 : 23
    const limit = quality < .74 ? Math.min(smaller, 17) : smaller

    if (age < 5.15) {
      const release = smooth(2.82, 4.72, age)
      const flight = smooth(2.79, 3.13, age)
      const unfold = smooth(1.95, 2.69, age)
      const flap = 1.48 * (1 - unfold) + unfold * (.21 + flight * (.52 + .47 * Math.sin(age * 22.4)))
      const size = Math.min(radius * .28, mobile ? 53 : 78) * (.85 + release * .23)
      const rise = bezier(.018, .021, .92, 1.42, release)
      butterfly(cx + radius * bezier(0, -.25, .44, 1.72, release), cy + radius * rise,
        165 + release * 74, size, flap, -.13 - release * .86 + flight * Math.sin(age * 8.4) * .09,
        .21 + flight*.35, release * -.46, smooth(1.79, 2.18, age) * (1-smooth(4.47,5.13,age))*fade, 0, 6.17, .18)
    }

    const firstFlight = age < 10.35
    const escape = leaving ? (1 - presence) ** 1.3 : 0
    for (let i = 0; i < limit; i++) {
      const flight = paths[i]
      const { side, seed, depth } = flight
      const run = (age - flight.delay) * flight.speed
      if (firstFlight && run <= 0) continue

      const recurrence = i < (mobile ? 4 : 6)
      const wave = (age + 8 - i*.29) % 19
      if (!firstFlight && recurrence && wave >= 5.8) continue
      const lifespan = 7.5 + 5.5 * flight.reach
      const loop = ((age + seed) * (.64 + depth*.15) % lifespan) / lifespan
      const t = firstFlight ? Math.min(1, run / 4.2) : recurrence ? wave/5.8 : loop
      const burst = firstFlight || recurrence
      const drift = (noise(time*.57+seed*3.71)-.5) * .21
      const progress = burst ? t ** (.82 + depth*.43) : t
      const footprint = mobile ? (.79 + flight.reach*.58) * radius : (.43 + flight.reach*.54) * view.width * .51
      const edge = flight.rim ? .57 + depth*.29 : 1.11 + flight.reach*.29
      const lift = flight.rim ? -.55 + flight.height*.91 : -.88 - flight.height*.51
      const forage = i%5===1 || i%5===3
      const visitDial = i%5===2
      const phase = progress*2*Math.PI+seed
      const orbit = forage ? .83+.13*Math.sin(phase*1.8)+.07*Math.cos(phase*2.3)
        : visitDial ? .65+.51*Math.cos(phase*.8) : .57+.62*Math.sin(phase*.71+depth*.67)
      const px = burst
        ? cx + side * bezier(radius*edge,radius*(edge+.37),footprint*.88,footprint*1.35,progress)
        : cx + side*footprint*orbit + radius*drift
      const restY = forage ? -.67+flight.height*.76+.21*Math.cos(phase*1.61+flight.reach)
        : -.91+2.15*progress+.34*Math.sin(phase+depth*8.6)
      const py = burst
        ? cy + radius*bezier(lift,lift+.87,.95-flight.height*.80,.47+flight.height*1.04,progress)
        : cy + radius*restY
      const glide = smooth(.51,.88,noise(time*.43+seed*4.2))*(forage ? .36 : 1)
      const flapRate = 12.8+flight.species*3.8+flight.speed*8.7
      const flutter = Math.sin(time*flapRate+seed+noise(time*.79+seed)*4.3)
      const wobble = radius*(.018+.043*depth)*(1-glide*.65)*Math.sin(time*(2.02+flight.height*3.07)+seed)
      const pointerDistance = Math.hypot(pointer.x*view.width-px, (1-pointer.y)*view.height-py)/radius
      const nudge = (1-smooth(.1,.65,pointerDistance))*pointer.strength*.091
      const alpha = fade * smooth(0, .15, t) * (1-smooth(.73,1,t)) * (firstFlight ? 1 : .82*smooth(10.35,11.55,age))
      const plane = burst && flight.rim ? 23 + depth*65 + smooth(.22,.75,t)*(flight.depth > .58 ? 99 : 32)
        : 42 + depth*153
      const close = i%9===3 && depth > .37 ? 1.41 : 1
      const bank = burst ? -.41*side+drift*2.9
        : side*(forage ? .25*Math.cos(phase*1.8) : .62*Math.sin(phase*.73)+drift*1.7)
      const flap = .24 + flutter*(.62+.29*noise(time*.98+seed))*(1-glide*.91)
      butterfly(px + radius*(gust*(.09+.07*depth)+side*(escape*.61+nudge)), py+wobble+radius*escape*.37, plane,
        radius*flight.wing*close*(mobile ? .88 : 1)*(burst ? .76+.31*t : 1),
        flap, bank+wobble/radius+gust*.16,
        .23+drift*.86-glide*.19, side*(.19+depth*.46)+Math.sin(phase)*.18,
        alpha,flight.species,seed,flight.softness)
    }
    wings.count = count * 2
    bodies.count = count
    wings.instanceMatrix.needsUpdate = true
    bodies.instanceMatrix.needsUpdate = true
    wingStyle.needsUpdate = true
    bodyOpacity.needsUpdate = true
  }

  return { group, paint, dispose() {
    wings.dispose()
    bodies.dispose()
    wingGeometry.dispose()
    bodyGeometry.dispose()
    wingMaterial.dispose()
    bodyMaterial.dispose()
  } }
}
