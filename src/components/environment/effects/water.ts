import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  PlaneGeometry, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const waterVertex = `
  uniform vec2 uSize;
  uniform float uTime, uForm, uSurge, uBank;
  uniform vec3 uRipple;
  varying vec2 vUv;
  varying vec3 vSurface;
  varying float vCrest;
  ${fieldNoise}
  void main() {
    vUv=uv;
    float u=uv.x, v=uv.y;
    float direction=uBank<.5? -1. : 1.;
    float center=.23+uBank*.28+.035*sin(uTime*.24+uBank*4.);
    float lobe=gaussian(u-center,.217+uBank*.028);
    float curl=grainField(vec2(u*5.7-uTime*.10,uBank*5.6+v*1.7));
    float peak=(.30*lobe+.062*curl+.028*sin(u*9.+uTime*.41))*(.85+uSurge*.55);
    float fold=sin(v*2.23);
    float curlBack=smoothstep(.73,1.,v);
    float x=mix(-.16,1.16,u)+direction*(.077*lobe*fold-.08*curlBack*lobe);
    float y=-.18+fold*(.25+peak)+v*.062-.051*uBank-.066*curlBack*lobe;
    y+=(curl-.5)*(.031+.036*lobe)*smoothstep(.29,1.,v);
    y-=pow(1.-uForm,1.1)*(.40+.22*lobe);
    float z=(v*.31+lobe*fold*.72-.12*uBank+curl*.11)*uSize.y*.232;
    if (uRipple.z<1.35) {
      vec2 delta=(vec2(x,y)-uRipple.xy)*vec2(uSize.x/uSize.y,1.);
      float distanceToTouch=length(delta);
      float ripple=gaussian(distanceToTouch-uRipple.z*.115,.016);
      y+=ripple*.011*sin(distanceToTouch*133.-10.*uRipple.z)*(1.-uRipple.z/1.35);
    }
    vCrest=peak;
    vSurface=vec3(x*uSize.x,y*uSize.y,z);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(vSurface,1.);
  }
`

const waterFragment = `
  uniform float uTime, uForm, uSurge, uBank;
  varying vec2 vUv;
  varying vec3 vSurface;
  varying float vCrest;
  ${fieldNoise}
  void main() {
    vec2 uv=vUv;
    vec2 tide=vec2(uv.x*16.,uv.y*9.)+vec2(-uTime*.12,uTime*.28);
    float swash=grainField(tide+vec2(1.4,-1.8)*valueNoise(tide*.67+1.43));
    float scallop=valueNoise(tide*1.43+swash);
    vec3 normal=normalize(cross(dFdx(vSurface),dFdy(vSurface)));
    normal=normalize(normal+vec3((swash-.5)*.26,(scallop-.5)*.29,0.));
    if (normal.z<0.) normal=-normal;
    vec3 sun=normalize(vec3(.62,.34,.69));
    float fresnel=.048+.78*pow(1.-max(0.,normal.z),2.5);
    float gleam=pow(max(dot(normal,normalize(sun+vec3(0.,0.,1.))),0.),11.);
    float sheen=pow(max(dot(normal,normalize(sun+vec3(0.,0.,1.))),0.),4.);
    float lace=grainField(tide*vec2(2.27,1.64)+swash*2.02);
    float filigree=1.-smoothstep(.03,.17,abs(lace-.50));
    float lip=.727+.061*swash-.044*vCrest;
    float foamLine=gaussian(uv.y-lip,.044+vCrest*.044)*smoothstep(.22,.62,swash+.17*scallop);
    float wake=gaussian(uv.y-.56-.105*swash,.096)*filigree*smoothstep(.37,.69,swash+scallop*.13);
    float foam=min(1.,(foamLine*1.12+wake*.62)*(1.+uSurge*.24));
    float currents=sin(uv.x*64.+uv.y*17.+2.4*scallop-uTime*.67);
    float crossed=sin(uv.x*39.-uv.y*25.+2.7*swash+uTime*.57);
    float filaments=pow(.5+.25*currents+.25*crossed,4.5)*smoothstep(.09,.62,uv.y);
    float sugar=gleam*(.27+.73*filaments)+foam*.22;
    vec3 lapis=vec3(.14,.35,.48), powder=vec3(.51,.77,.90);
    vec3 surface=mix(lapis,powder,clamp(.26+swash*.37+normal.y*.34+fresnel*.49,0.,1.));
    surface=mix(surface,vec3(.91,.94,.91),gleam*.54+sheen*.12);
    surface=mix(surface,vec3(.97,.985,.93),clamp(foam*.87+sugar*.45+filaments*.21,0.,1.));
    float hem=smoothstep(.03,.23,uv.y)*(1.-smoothstep(.90,1.,uv.y));
    float edge=smoothstep(.003,.14,uv.x)*(1.-smoothstep(.87,.995,uv.x));
    float alpha=clamp((.31+.37*fresnel+.70*foam+.27*gleam)*hem*edge*(1.-.18*uBank),0.,.88);
    gl_FragColor=vec4(surface,alpha*smoothstep(.035,.35,uForm));
  }
`

function foldedPlane() {
  const nose = [1.4, 0, .08]
  const tail = [-.94, 0, -.18]
  const ridge = [.17, 0, .39]
  const left = [-.92, .77, .035]
  const right = [-.92, -.77, .035]
  const midLeft = [-.49, .26, -.08]
  const midRight = [-.49, -.26, -.08]
  const faces = [
    [nose, left, midLeft, [.855,.89,.892]],
    [nose, right, midRight, [.987,.963,.866]],
    [nose, midLeft, ridge, [.927,.938,.907]],
    [nose, ridge, midRight, [.65,.726,.736]],
    [ridge, midLeft, tail, [.764,.798,.795]],
    [ridge, tail, midRight, [.888,.891,.836]],
  ]
  const geometry = new BufferGeometry()
  const positions = faces.flatMap(([a,b,c]) => [...a,...b,...c])
  const colors = faces.flatMap((face) => [...face[3],...face[3],...face[3]])
  geometry.setAttribute('position', new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors,3))
  return geometry
}

export function createWater() {
  const group = new Group()
  const surface = new PlaneGeometry(2,2,76,30)
  const sheets = [1, .48, 0].map((bank,i) => {
    const material = new ShaderMaterial({
      vertexShader: waterVertex, fragmentShader: waterFragment, transparent: true, side: DoubleSide,
      depthWrite: false, depthTest: false, forceSinglePass: true,
      uniforms: {
        uSize: { value: new Vector2(1,1) }, uTime: { value: 0 }, uForm: { value: 0 },
        uSurge: { value: 0 }, uBank: { value: bank }, uRipple: { value: new Vector3(.5,.5,100) },
      },
    })
    const mesh = new Mesh(surface, material)
    mesh.renderOrder = 1 + i * .15
    mesh.frustumCulled = false
    group.add(mesh)
    return material
  })
  const paper = foldedPlane()
  const planes = [0,1,2].map((i) => {
    const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false })
    const plane = new Mesh(paper,material)
    plane.renderOrder = 2.4 + i * .1
    group.add(plane)
    return plane
  })

  function paint(frame: StageFrame) {
    group.visible = frame.era === 4 && frame.presence > .003
    if (!group.visible) return
    const { time, presence, pointer, surge, view:{width,height}, leaving } = frame
    for (const { uniforms } of sheets) {
      uniforms.uSize.value.set(width,height)
      uniforms.uTime.value = time
      uniforms.uForm.value = presence
      uniforms.uSurge.value = surge
      uniforms.uRipple.value.set(pointer.impulseX,1-pointer.impulseY,pointer.impulseAge)
    }
    for (let i = 0; i < planes.length; i++) {
      const plane = planes[i]
      const drift = time*(.106+i*.024) + [2.1,.71,5.18][i]
      const bank = i === 0 ? -1 : 1
      const flight = smooth(i*.105+.18,1,presence)
      const x = .5+bank*(.29+Math.cos(drift)*.083)
      const y = [.72,.68,.82][i]+Math.sin(drift*.81)*.052
      plane.position.set((x+bank*(1-flight)*.39)*width,(y+(1-flight)*(leaving?.20:-.15))*height,35+i*5)
      plane.rotation.set(.49+Math.sin(drift*.76)*.4, -.27+Math.sin(drift)*.41, .12+Math.sin(drift*.91)*.35)
      plane.scale.setScalar(Math.min(width*.027,height*.047)*[1,.64,.33][i])
      plane.material.opacity = smooth(0,.23,flight)*[.94,.84,.52][i]
    }
  }
  return { group, paint, dispose() {
    surface.dispose()
    paper.dispose()
    sheets.forEach((material) => material.dispose())
    planes.forEach(({material}) => material.dispose())
  } }
}
