import { DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial, SphereGeometry } from 'three'
import { smooth } from '../../../data/choreography'
import { createAurora } from './aurora'
import { createNightSky } from './nightSky'
import { noise } from './simulation'
import type { StageFrame } from './stageFrame'

const planetVertex = `
  varying vec3 vNormal;
  varying vec3 vSphere;
  void main() {
    vSphere = position;
    vNormal = normalize(normalMatrix*normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`

const bodyFragment = `
  uniform float uKind;
  uniform float uTime;
  uniform float uVisibility;
  uniform float uDawn;
  varying vec3 vNormal;
  varying vec3 vSphere;
  float hash(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,43.9)))*43758.5453); }
  float noise(vec3 p) {
    vec3 i=floor(p), u=fract(p);
    u=u*u*(3.0-2.0*u);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),
      mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),
      mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
  }
  float crater(vec3 p) {
    vec3 cell=floor(p), q=fract(p)-.5;
    float seed=hash(cell);
    q-=vec3(seed-.5,hash(cell-3.)-.5,hash(cell+3.)-.5)*.26;
    float d=length(q);
    float r=.21+seed*.13;
    return .69*exp(-pow((d-r)/.041,2.0)) - (1.0-smoothstep(r*.55,r,d))*.53;
  }
  void main() {
    vec3 n=normalize(vNormal);
    vec3 p=normalize(vSphere);
    float limb=pow(1.0-max(0.,n.z),1.9);
    float fine = noise(p*55.0);
    if (uKind < .5) {
      float lit=dot(n,normalize(vec3(-.91,.34,-.22)));
      float limbLight=limb*max(0.,lit+.09);
      float stone=noise(p*5.1)*.42+noise(p*17.0)*.28+fine*.14+crater(p*9.5)*.29+crater(p*24.0)*.12;
      vec3 mineral=mix(vec3(.33,.265,.38),vec3(.89,.82,.72),clamp(stone+.08,0.,1.));
      vec3 pale = mineral*(.22+max(0.,lit)*.83) + vec3(.41,.29,.14)*limbLight;
      vec3 glass = vec3(.14,.118,.25) + mineral*.14;
      float glow=smoothstep(-.07,.24,lit-.43*(1.-uDawn));
      gl_FragColor=vec4(mix(glass,pale+vec3(.25,.20,.13)*glow,glow),uVisibility*(.1+.9*glow));
    } else {
      float light=max(0.,dot(n,normalize(vec3(-.68,.56,.61))));
      float winds=noise(p*vec3(6.2,17.1,6.2)+vec3(0.,0.,uTime*.022));
      float belts=.50+.25*sin(p.y*26.0+winds*3.2)+.13*sin(p.y*58.0+winds*5.4);
      float wisps=noise(p*vec3(14.,46.,14.)+vec3(uTime*.06,0.,0.));
      vec3 gas=mix(vec3(.245,.198,.375),vec3(.71,.56,.57),clamp(belts*.7+winds*.25+wisps*.23,0.,1.));
      vec3 rim = vec3(.89,.72,.60) * limb * light *.39;
      float daybreak=smoothstep(-.08,.53,light-.37*(1.-uDawn));
      vec3 color=gas*(.22+(.18+.74*daybreak)*light)+rim + fine*.027;
      gl_FragColor=vec4(color,uVisibility*(.42+.58*daybreak));
    }
  }
`

const ringVertex = `
  varying vec2 vRing;
  void main() {
    vRing=position.xy;
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`

const ringFragment = `
  uniform float uTime;
  uniform float uVisibility;
  varying vec2 vRing;
  void main() {
    float r=length(vRing);
    float t=(r-1.24)/1.12;
    float bands=.46+.22*sin(r*104.)+.12*sin(r*171.+.9)+.091*sin(r*324.);
    float gap=.90-.72*exp(-pow((r-1.83)/.023,2.));
    float thin=smoothstep(1.28,1.44,r)*(1.-smoothstep(2.19,2.36,r));
    float face=.52+.48*max(0.,dot(normalize(vRing),vec2(-.78,.62)));
    float polish=.26*exp(-pow((r-2.12)/.026,2.)) + .16*exp(-pow((r-1.56)/.018,2.));
    vec3 color=mix(vec3(.42,.32,.49),vec3(.94,.79,.60),bands*.76+polish);
    color *= face+(sin(uTime*.18+t*2.)*.021);
    gl_FragColor=vec4(color,min(.88,(bands*.91+polish)*gap*thin)*uVisibility);
  }
`

export type CelestialPose = {
  opacity: number
  action: 'enter' | 'exit' | 'rest'
  progress: number
  opening?: number
  settled: boolean
  impactAge: number
  time: number
}

export function createCelestial() {
  const group = new Group()
  const aurora=createAurora()
  const sky=createNightSky()
  group.add(aurora.group,sky.group)
  const planet = new Group()
  group.add(planet)
  const geometry = new SphereGeometry(1,52,36)
  const palette = (kind: number) => new ShaderMaterial({
    vertexShader: planetVertex, fragmentShader: bodyFragment, transparent: true,
    depthWrite: kind === 1, uniforms: {
      uKind: { value: kind }, uTime: { value: 0 }, uVisibility: { value: 0 }, uDawn: { value: 1 },
    },
  })
  const moonMaterial = palette(0)
  const planetMaterial = palette(1)
  const moon = new Mesh(geometry,moonMaterial)
  const globe = new Mesh(geometry,planetMaterial)
  const ringGeometry = new RingGeometry(1.24,2.36,120)
  const ringMaterial = new ShaderMaterial({
    vertexShader: ringVertex, fragmentShader: ringFragment, transparent: true, depthWrite: false, side: DoubleSide,
    forceSinglePass: true, uniforms: { uTime: { value: 0 }, uVisibility: { value: 0 } },
  })
  const ring = new Mesh(ringGeometry,ringMaterial)
  ring.rotation.x = 1.13
  moon.renderOrder = 2
  globe.renderOrder = 2
  ring.renderOrder = 3
  group.add(moon)
  planet.add(globe,ring)

  let active=false

  function paint(pose: CelestialPose | null, frame:StageFrame, density:number) {
    group.visible=pose!==null
    if (!pose) {
      if(active) sky.reset()
      active=false
      return 0
    }
    active=true
    const {pointer,view:{width,height}}=frame
    const {time}=pose
    const nightFrame={...frame,time}
    const small = width < 650
    const skyPresence=pose.opening===undefined?pose.progress:smooth(.12,.79,pose.opening)
    const auroraPresence=pose.opening===undefined?pose.progress:smooth(.45,.91,pose.opening)
    const wave=sky.paint(nightFrame,skyPresence,density,pose.impactAge,pose.settled)
    aurora.paint(nightFrame,auroraPresence,wave,density)
    const moonArrival = smooth(.13,.98,pose.progress)
    const planetArrival = smooth(.24,1,pose.progress)
    moon.visible=moonArrival>.002
    planet.visible=planetArrival>.002
    const moonTravel = 1 - moonArrival
    const planetTravel = 1 - planetArrival
    const moonSweep = Math.sin(moonArrival*Math.PI)
    const planetSweep = Math.sin(planetArrival*Math.PI)
    const direction = pose.action === 'exit' ? -1 : 1
    const dx = (pointer.x-.5) * pointer.strength
    const dy = (pointer.y-.5) * pointer.strength

    const moonOrbit = time*.080+.74+moonTravel*direction*.9
    const planetOrbit = time*.057+2.3-planetTravel*direction*.81
    const moonSize = Math.min(width*(small ? .164 : .105),height*.229)*(1-moonTravel*.17)
    const planetSize = Math.min(width*(small ? .119 : .074),height*.164)*(1-planetTravel*.27)
    const left = (small ? .145 : .184) + .021*Math.cos(moonOrbit) + dx*.018 + direction*moonTravel*.285 - moonSweep*.045
    const right = (small ? .846 : .812) + .019*Math.cos(planetOrbit) + dx*.026 - direction*planetTravel*.29 + planetSweep*.043
    const moonY = (small ? .745 : .565) + .022*Math.sin(moonOrbit) + dy*.013 - moonTravel*.18 + .089*moonSweep
    const globeY = (small ? .727 : .696) + .018*Math.sin(planetOrbit) + dy*.019 - planetTravel*.14 + .074*planetSweep
    moon.position.set(left*width,moonY*height,12+2*Math.sin(moonOrbit))
    moon.scale.setScalar(moonSize)
    moon.rotation.set(.04+.038*noise(time*.11),.2+time*.021,-.19)
    planet.position.set(right*width,globeY*height,16+3*Math.sin(planetOrbit))
    planet.scale.setScalar(planetSize)
    planet.rotation.set(.20+.07*noise(time*.17+18),-.06,.275+.074*noise(time*.13+5))
    globe.rotation.y = time*.052
    moonMaterial.uniforms.uDawn.value = moonArrival
    planetMaterial.uniforms.uDawn.value = planetArrival
    moonMaterial.uniforms.uVisibility.value = pose.opacity * Math.min(1, moonArrival * 1.54)
    planetMaterial.uniforms.uVisibility.value = pose.opacity * Math.min(1, planetArrival * 1.44)
    ringMaterial.uniforms.uVisibility.value = pose.opacity * planetArrival ** 1.6
    for (const material of [moonMaterial,planetMaterial,ringMaterial]) material.uniforms.uTime.value = time
    return auroraPresence * (.28 + wave*.72)
  }

  return {
    group, paint,
    dispose() {
      aurora.dispose()
      sky.dispose()
      geometry.dispose()
      ringGeometry.dispose()
      moonMaterial.dispose()
      planetMaterial.dispose()
      ringMaterial.dispose()
    },
  }
}
