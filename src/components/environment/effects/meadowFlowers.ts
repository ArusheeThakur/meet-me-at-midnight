import {
  DoubleSide, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh,
  Object3D, PlaneGeometry, Quaternion, ShaderMaterial, Vector3,
} from 'three'
import { smooth } from '../../../data/choreography'
import { noise } from './simulation'
import { fieldNoise } from './stageFrame'

const petalVertex = `
  attribute vec3 pigment, form;
  varying vec2 vUv;
  varying vec3 vColor, vForm, vPoint;
  void main() {
    vUv=uv;
    vColor=pigment;
    vForm=form;
    float u=position.x, v=uv.y;
    float species=form.x, open=form.y, variation=form.z;
    float daisy=step(species,.5);
    float buttercup=step(.5,species)*step(species,1.5);
    float center=step(2.5,species);
    float petalWidth=pow(max(0.,sin(3.141593*pow(v,.78+buttercup*.38))),.48+daisy*.14);
    float notch=exp(-u*u*9.)*smoothstep(.73,1.,v)*(1.-daisy)*(.027+.018*variation);
    float cup=.21*(1.-open)+.12+buttercup*.13;
    vec3 petal=vec3(u*petalWidth+.11*sin(v*3.1)*variation,v-notch,
      cup*v*v+.16*u*u*petalWidth-.16*daisy*v*v*v);
    vec2 plate=vec2(u,2.*v-1.);
    float crown=max(0.,1.-dot(plate,plate))*.31;
    vec3 shape=mix(petal,vec3(plate,crown),center);
    vec4 point=instanceMatrix*vec4(shape,1.);
    vPoint=point.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`

const petalFragment = `
  varying vec2 vUv;
  varying vec3 vColor, vForm, vPoint;
  uniform float uWidth;
  ${fieldNoise}
  void main() {
    vec2 p=vUv;
    vec3 normal=normalize(cross(dFdx(vPoint),dFdy(vPoint)));
    vec3 sun=normalize(vec3(-.57,.59,.66));
    float diffuse=abs(dot(normal,sun));
    float transmission=abs(dot(normal,normalize(vec3(.36,.56,-.73))));
    float pair=sin((p.x-.5)*(14.+p.y*15.));
    float veins=exp(-pair*pair*19.)*(.09+.34*exp(-abs(p.x-.5)*4.));
    float grain=grainField(p*vec2(18.,25.)+vForm.z*2.);
    float rim=smoothstep(.59,1.,p.y) + smoothstep(.30,.49,abs(p.x-.5))*.35;
    float dawn=gaussian(vPoint.x/uWidth-.22,.57);
    vec3 petal=vColor*(.65+.30*diffuse+.15*grain);
    petal=mix(petal,vec3(1.,.96,.78),.20*rim*transmission*dawn+veins*.14);
    petal*=.80+.20*smoothstep(.0,.50,p.y);
    float edge=smoothstep(0.,.09,p.x)*(1.-smoothstep(.91,1.,p.x));
    float opacity=edge*smoothstep(.01,.16,p.y)*(1.-smoothstep(.955,1.,p.y));
    if(vForm.x>2.5) {
      vec2 o=p*2.-1.;
      float dist=length(o);
      if(dist>.99) discard;
      vec2 seed=p*8.;
      float bead=gaussian(length(fract(seed)-.5),.25)*(.52+.48*hash21(floor(seed)));
      float heart=gaussian(dist,.76);
      petal=mix(vColor*.73,vec3(1.,.79,.34),clamp(bead*.56+heart*.37+diffuse*.13,0.,1.));
      opacity=1.-smoothstep(.87,1.,dist);
    }
    if(opacity<.018) discard;
    gl_FragColor=vec4(petal,opacity);
  }
`

const wildflowers = [
  { petals: 11, width: .205, length: 1, colors: [[.98,.96,.86],[.95,.96,.90],[.96,.91,.81]], heart: [.72,.50,.19] },
  { petals: 5, width: .52, length: .84, colors: [[1,.86,.42],[.99,.91,.59],[.98,.82,.35]], heart: [.79,.55,.20] },
  { petals: 5, width: .45, length: .89, colors: [[.78,.87,.98],[.90,.95,1],[.94,.96,.91]], heart: [.88,.76,.36] },
]

export function createMeadowFlowers() {
  const capacity = 390
  const geometry = new PlaneGeometry(2, 2, 10, 13)
  const pigment = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage)
  const form = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('pigment', pigment)
  geometry.setAttribute('form', form)
  const material = new ShaderMaterial({
    vertexShader: petalVertex, fragmentShader: petalFragment, side: DoubleSide,
    transparent: true, depthWrite: false, forceSinglePass: true, uniforms: { uWidth: { value: 1 } },
  })
  const mesh = new InstancedMesh(geometry, material, capacity)
  mesh.count = 0
  mesh.renderOrder = 3.14
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)

  const part = new Object3D()
  const face = new Quaternion()
  const angles = new Euler()
  const offset = new Vector3()
  let count = 0

  function stamp(species: number, open: number, variation: number, color: number[], x: number, y: number, z: number) {
    part.scale.set(x,y,z)
    part.updateMatrix()
    mesh.setMatrixAt(count,part.matrix)
    pigment.setXYZ(count,color[0],color[1],color[2])
    form.setXYZ(count++,species,open,variation)
  }

  function bloom(point: Vector3, span: number, reveal: number, seed: number, wind: number, species: number) {
    const flower = wildflowers[species]
    if (span < 1 || count + flower.petals + 1 > capacity) return
    const size = span * flower.length
    face.setFromEuler(angles.set(.23+noise(seed*3.9)*.62, (noise(seed*7.31)-.5)*1.04+wind*.45, 0))
    for(let i=0;i<flower.petals;i++) {
      const irregular = noise(seed*4.81+i*8.73)
      const angle = i*2*Math.PI/flower.petals + seed + (irregular-.5)*.25
      const open = smooth(.015+i*.027,.87+i*.009,reveal)
      const length = size*(.83+irregular*.30)*(.20+.80*open)
      part.position.copy(point).add(offset.set(0,0,.2+i*.025).applyQuaternion(face))
      part.quaternion.setFromEuler(angles.set(.95*(1-open),0,angle,'ZXY')).premultiply(face)
      stamp(species,open,irregular, flower.colors[Math.floor(noise(seed+i*23.3)*3)],
        flower.width*length, length, length)
    }
    const heart = size*(.11+.19*reveal)
    part.position.copy(point).add(offset.set(0,0,size*.11).applyQuaternion(face))
    part.quaternion.copy(face)
    stamp(3,reveal,seed,flower.heart,heart,heart,heart)
  }

  return { mesh, bloom,
    begin(width: number) {
      count = 0
      material.uniforms.uWidth.value = Math.max(1,width)
    },
    finish() {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
      pigment.needsUpdate = true
      form.needsUpdate = true
    },
    dispose() {
      mesh.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
