import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group,
  InstancedMesh, Line, LineBasicMaterial, Matrix3, Mesh, Object3D, PlaneGeometry, ShaderMaterial,
  SphereGeometry, TextureLoader,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { noise } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const meshVertex = `
  varying vec2 vUv;
  varying vec3 vLocal;
  void main() {
    vUv=uv;
    vLocal=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

const mirrorFragment = `
  uniform mat3 uTurn;
  uniform float uTime,uForm,uSecret;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying vec3 vLocal;
  ${fieldNoise}
  void main() {
    vec3 n=normalize(vLocal);
    float theta=acos(clamp(n.y,-1.,1.));
    float phi=atan(n.z,n.x);
    vec2 r=vec2(phi/6.283+.5,theta/3.1416);
    vec2 tiles=vec2(43.,25.);
    vec2 cell=floor(r*tiles);
    vec2 center=(cell+.5)/tiles;
    float a=(center.x-.5)*6.283, b=center.y*3.1416;
    vec3 facet=uTurn*vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
    vec3 light=reflect(vec3(0.,0.,-1.),normalize(facet));
    float key=pow(max(0.,dot(light,normalize(vec3(-.55+uPointer.x*.16,.59+uPointer.y*.11,.61)))),10.);
    float bounced=pow(max(0.,dot(light,normalize(vec3(.55,.39,.66)))),8.)*.55;
    float needles=pow(max(0.,dot(light,normalize(vec3(.39*sin(uTime*.24),-.72,.64)))),44.)*1.29;
    vec3 forest=mix(vec3(.128,.19,.19),vec3(.48,.55,.49),smoothstep(-.48,.81,light.y));
    vec3 silver=forest+vec3(.91,.88,.72)*key+vec3(.66,.78,.79)*bounced+vec3(.98,.94,.81)*needles;
    vec2 grout=abs(fract(r*tiles)-.5);
    float gap=1.-smoothstep(.461,.496,max(grout.x,grout.y));
    silver+=uSecret*(.24+.64*needles)*vec3(.91,.98,1.);
    silver*=mix(.27,1.,gap)*(.76+.28*hash21(cell));
    gl_FragColor=vec4(silver,smoothstep(.16,.78,uForm));
  }
`

const paperVertex = `
  uniform float uTime,uForm,uSeed;
  varying vec2 vUv;
  varying vec3 vGlass;
  void main() {
    vUv=uv;
    vec3 p=position;
    float opening=(1.-uForm)*(1.02+.25*sin(uSeed));
    p.z+=.23*sin(uv.x*4.4+uTime*.29+uSeed)*(.78-uv.y*.49);
    p.z+=.70*sin(uv.y*uv.y*2.8)*opening;
    p.y-=(.23*uv.y*uv.y)*opening;
    p.x+=sin(uv.y*3.7+p.x*2.0)*(.058+.16*opening);
    vGlass=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const paperFragment = `
  uniform sampler2D uPaper;
  uniform float uTime,uForm,uSeed;
  varying vec2 vUv;
  varying vec3 vGlass;
  ${fieldNoise}
  void main() {
    vec4 sheet=texture2D(uPaper,vUv);
    if (sheet.a<.04) discard;
    float smudge=grainField(vUv*vec2(7.1,3.8)+vec2(.037*uTime,uSeed));
    float tide=smoothstep(1.-uForm-.29,1.-uForm+.08,vUv.y*.65+smudge*.45);
    vec3 n=normalize(cross(dFdx(vGlass),dFdy(vGlass)));
    float light=.69+.38*abs(dot(n,normalize(vec3(-.34,.59,.73))));
    vec3 edge=mix(vec3(.23,.25,.28),sheet.rgb*light,smoothstep(.14,.76,tide));
    gl_FragColor=vec4(edge,sheet.a*tide*smoothstep(.10,.57,uForm));
  }
`

const foilVertex = `
  varying vec2 vUv;
  varying vec3 vSurface;
  void main() {
    vUv=uv;
    vec3 p=position;
    p.z+=sin(uv.x*3.14)*(.28-.21*uv.y);
    vec4 point=instanceMatrix*vec4(p,1.);
    vSurface=point.xyz;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`
const foilFragment = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vSurface;
  void main() {
    vec3 n=normalize(cross(dFdx(vSurface),dFdy(vSurface)));
    vec3 ray=normalize(vec3(-.36+.21*sin(uTime*.47),.61,.71));
    float shine=pow(abs(dot(n,ray)),6.);
    float c=sin(vSurface.x*.035+vSurface.y*.057)*.5+.5;
    vec3 metal=mix(vec3(.56,.23,.059),vec3(.85,.57,.18),c);
    metal=mix(metal,vec3(1.,.96,.69),shine);
    gl_FragColor=vec4(metal,.63+.30*shine);
  }
`

const random = seededRandom(12122025)
const confettiSeeds = Array.from({length:71},()=>Array.from({length:8},()=>random()))

export function createSpecularObjects() {
  const group = new Group()
  const mirror = new Group()
  group.add(mirror)
  const sphere = new SphereGeometry(1,52,38)
  const mirrorMaterial = new ShaderMaterial({
    vertexShader:meshVertex, fragmentShader:mirrorFragment, transparent:true,
    uniforms:{uTurn:{value:new Matrix3()},uSecret:{value:0},uTime:{value:0},uForm:{value:0},uPointer:{value:{x:0,y:0}}},
  })
  const ball = new Mesh(sphere,mirrorMaterial)
  ball.renderOrder = 2
  mirror.add(ball)
  const cableGeometry = new BufferGeometry()
  const cablePoints = new Float32BufferAttribute(new Float32Array(6),3).setUsage(DynamicDrawUsage)
  cableGeometry.setAttribute('position',cablePoints)
  const cableMaterial = new LineBasicMaterial({color:new Color('#d9d8c2'),opacity:.42,transparent:true})
  const cable = new Line(cableGeometry,cableMaterial)
  cable.frustumCulled = false
  mirror.add(cable)

  const paperGeometry = new PlaneGeometry(2,2,48,33)
  const loader = new TextureLoader()
  const papers = new Group()
  group.add(papers)
  const sheets = ['curled-manuscript','overlapping-paper-sheets'].map((name,index)=>{
    const material = new ShaderMaterial({
      vertexShader:paperVertex,fragmentShader:paperFragment,transparent:true,depthWrite:false,
      side:DoubleSide,forceSinglePass:true,
      uniforms:{uPaper:{value:null},uTime:{value:0},uForm:{value:0},uSeed:{value:2.5+index*4.21}},
    })
    const mesh = new Mesh(paperGeometry,material)
    mesh.renderOrder=2.6+index*.2
    papers.add(mesh)
    return {name,mesh,texture:null as ReturnType<TextureLoader['load']>|null}
  })
  let requested = false
  let loaded = 0

  const strip = new PlaneGeometry(2,2,4,3)
  const foil = new ShaderMaterial({
    vertexShader:foilVertex,fragmentShader:foilFragment,side:DoubleSide,transparent:true,
    depthWrite:false,forceSinglePass:true,uniforms:{uTime:{value:0}},
  })
  const confetti = new InstancedMesh(strip,foil,confettiSeeds.length)
  confetti.instanceMatrix.setUsage(DynamicDrawUsage)
  confetti.frustumCulled=false
  confetti.renderOrder=3.7
  group.add(confetti)
  const atom = new Object3D()

  function paperPaint({time,presence,view:{width,height},leaving,pointer,secret}:StageFrame) {
    if(!requested) {
      requested=true
      for (const sheet of sheets) {
        sheet.texture=loader.load(import.meta.env.BASE_URL+'assets/eras/tortured-poets/'+sheet.name+'.webp',(texture)=>{
          sheet.mesh.material.uniforms.uPaper.value=texture
          loaded++
        })
      }
    }
    sheets.forEach(({mesh},i)=>{
      const side=i===0?-1:1
      const reveal=smooth(.14+i*.13,.98,presence)
      const pulse=noise(time*.31+i*2.7)-.5
      const x=.50+side*(.307+(1-reveal)*(leaving?.17:.084))+pulse*.05
      const y=(i===0?.68:.315)+(1-reveal)*(leaving?-.19:-.20)+pulse*.062
      const size=Math.min(width*(width<640?.205:.135),height*.23)
      mesh.position.set((x+(pointer.x-.5)*pointer.strength*.016)*width,y*height,35+i*19)
      const gap=(secret?.intensity??0)*i
      mesh.position.x+=gap*size*.34
      mesh.position.y+=gap*size*.21
      mesh.rotation.set(.26+i*.26+gap*.34,.53*side+pulse*.5+gap*.38,-.27*side+pulse*.4)
      if(i===1&&loaded===sheets.length) secret?.anchor(mesh.position.x,mesh.position.y)
      mesh.scale.set(size,size*(i===0?.76:.97),size*.75)
      mesh.material.uniforms.uForm.value=reveal
      mesh.material.uniforms.uTime.value=time
    })
  }

  function foilPaint({time,presence,impactAge,view:{width,height},leaving,pointer}:StageFrame) {
    const budget=width<580?40:confettiSeeds.length
    const form=smooth(.26,.89,presence)
    const impact=Math.max(0,1-impactAge/3.7)
    let drawn=0
    for(let i=0;i<budget;i++) {
      const [a,b,c,d,e,f,g,h]=confettiSeeds[i]
      const t=(b+time*(.045+c*.070))%1
      if(a>form*.91+.035||t<.03||t>.98)continue
      const side=a<.5?-1:1
      const x=.50+side*(.21+f*.28)+Math.sin(t*7.7+d*13.)*.065
        +(noise(time*.65+c*19)-.5)*.09*e+(pointer.x-.5)*pointer.strength*.041
      const y=1.10-t*1.17+(leaving?-(1-presence)*.14:0)+impact*.08*(1-e)
      const life=smooth(.03,.08,t)*(1-smooth(.86,.985,t))
      const size=Math.min(width,height)*(.0021+g*.0072)*life*Math.sqrt(form)
      atom.position.set(x*width,y*height,35+h*66)
      atom.rotation.set(time*(1.1+e*3.3)+h*8.,time*(.53+g*2.4)+c*10.,time*(.62+f*2.1)+d*14.)
      atom.scale.set(size*.57,size*(.65+e*.93),size)
      atom.updateMatrix()
      confetti.setMatrixAt(drawn++,atom.matrix)
    }
    confetti.count=drawn
    confetti.instanceMatrix.needsUpdate=true
    foil.uniforms.uTime.value=time
  }

  function paint(frame: StageFrame) {
    const {era,presence,time,view:{width,height},pointer}=frame
    mirror.visible=era===7&&presence>.006
    papers.visible=era===10&&presence>.006
    confetti.visible=era===11&&presence>.006
    if(mirror.visible) {
      const arrival=smooth(.27,.91,presence)
      const px=(width<640?.205:.221)*width
      const py=(.806+(1-arrival)*.31)*height
      const radius=Math.min(width*(width<640?.092:.057),height*.103)
      ball.position.set(px,py,39)
      ball.rotation.set(-.16,time*.189,.19+Math.sin(time*.24)*.10)
      ball.scale.setScalar(radius)
      ball.updateMatrix()
      mirrorMaterial.uniforms.uTurn.value.setFromMatrix4(ball.matrix)
      mirrorMaterial.uniforms.uTurn.value.multiplyScalar(1/radius)
      mirrorMaterial.uniforms.uPointer.value.x=(pointer.x-.5)*pointer.strength
      mirrorMaterial.uniforms.uPointer.value.y=(.5-pointer.y)*pointer.strength
      mirrorMaterial.uniforms.uForm.value=arrival
      mirrorMaterial.uniforms.uSecret.value=frame.secret?.intensity??0
      frame.secret?.anchor(px,py)
      mirrorMaterial.uniforms.uTime.value=time
      cablePoints.setXYZ(0,px,height*1.02,34)
      cablePoints.setXYZ(1,px,py+radius*.94,34)
      cablePoints.needsUpdate=true
      cableMaterial.opacity=.47*arrival
    }
    if(papers.visible) {
      paperPaint(frame)
      papers.visible=loaded===sheets.length
    }
    if(confetti.visible) foilPaint(frame)
    group.visible=mirror.visible||papers.visible||confetti.visible
  }

  return {group,paint,get paperReady(){return loaded===sheets.length},dispose() {
    sphere.dispose()
    mirrorMaterial.dispose()
    cableGeometry.dispose()
    cableMaterial.dispose()
    paperGeometry.dispose()
    sheets.forEach(({texture,mesh})=>{texture?.dispose();mesh.material.dispose()})
    strip.dispose()
    foil.dispose()
    confetti.dispose()
  }}
}
