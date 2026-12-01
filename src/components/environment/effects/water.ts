import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh,
  PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4,
} from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { createSeaSpray } from './seaSpray'
import type { StageFrame } from './stageFrame'
import { oceanFragment, oceanVertex } from './waterSurface'

const gullVertex = `
  uniform vec4 uBird;
  varying vec2 vWing;
  void main() {
    vec3 p=position;
    float span=abs(p.x);
    float raised=span*span*uBird.x;
    p.y+=raised*sign(p.z)+span*.13;
    p.x*=1.-abs(raised)*.48;
    p.y+=p.z*.38;
    vWing=vec2(span,uBird.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xy,0.,1.);
  }
`
const gullFragment = `
  varying vec2 vWing;
  void main() {
    vec3 feather=mix(vec3(.98,.965,.882),vec3(.50,.63,.68),smoothstep(.51,1.,vWing.x)*.87);
    gl_FragColor=vec4(feather,vWing.y);
  }
`

function gullGeometry() {
  const points:number[]=[]
  const outline=[
    [0,.115,0,-.26],[.21,.17,.19,-.12],[.46,.21,.32,-.033],
    [.68,.19,.45,.06],[.89,.12,.52,.10],[1.,.06,.53,.06],
  ]
  for(const side of [-1,1]) {
    for(let i=1;i<outline.length;i++) {
      const [x,a,z,b]=outline[i-1]
      const [nx,na,nz,nb]=outline[i]
      const front=[side*x,a,side*z]
      const back=[side*x,b,side*z-.12]
      const nextFront=[side*nx,na,side*nz]
      const nextBack=[side*nx,nb,side*nz-.12]
      points.push(...front,...back,...nextFront,...nextFront,...back,...nextBack)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  return geometry
}

const random=seededRandom(2051989)
const events=Array.from({length:21},()=>({interval:10+random()*13,strength:.54+random()*.38,seed:random()}))
const quiet={age:Infinity,strength:0,seed:.5}

export function createWater() {
  const group=new Group()
  const detailed=new PlaneGeometry(2,2,166,113)
  const compact=new PlaneGeometry(2,2,108,77)
  const uniforms={
    uView:{value:new Vector2(1,1)},uDial:{value:new Vector3()},
    uEvent:{value:new Vector4()},uRipple:{value:new Vector3(.5,.5,100)},
    uTime:{value:0},uTide:{value:0},uWake:{value:0},
  }
  const material=new ShaderMaterial({
    vertexShader:oceanVertex,fragmentShader:oceanFragment,uniforms,
    transparent:true,side:DoubleSide,forceSinglePass:true,depthTest:false,depthWrite:false,
  })
  const ocean=new Mesh(detailed,material)
  ocean.frustumCulled=false
  ocean.renderOrder=1.1
  group.add(ocean)

  const spray=createSeaSpray()
  group.add(spray.points)
  const birdGeometry=gullGeometry()
  const gulls=Array.from({length:5},()=>{
    const gull=new Mesh(birdGeometry,new ShaderMaterial({
      vertexShader:gullVertex,fragmentShader:gullFragment,side:DoubleSide,forceSinglePass:true,
      transparent:true,depthTest:false,depthWrite:false,uniforms:{uBird:{value:new Vector4()}},
    }))
    gull.renderOrder=1.2
    group.add(gull)
    return gull
  })

  let landingTime:number|null=null
  let eventIndex=0
  let nextBreak=Infinity

  function breaker(frame:StageFrame) {
    const {impactAge,time,leaving,presence}=frame
    if(Number.isFinite(impactAge) && (landingTime===null || impactAge<.12 && time-landingTime>.3)) {
      landingTime=time-impactAge
      eventIndex=0
      nextBreak=time+events[0].interval
    }
    if(landingTime===null) {
      if(!leaving && presence>.48) return { age:-1.7+1.7*smooth(.49,1,presence),strength:1,seed:.32 }
      return quiet
    }
    const sinceLanding=time-landingTime
    if(sinceLanding<3.45) return {age:sinceLanding,strength:1,seed:.32}
    if(time-nextBreak>3.45) {
      eventIndex=(eventIndex+1)%events.length
      nextBreak=time+events[eventIndex].interval
    }
    if(time>=nextBreak-(leaving?0:1.7)) {
      const event=events[eventIndex]
      return {age:time-nextBreak,strength:event.strength,seed:event.seed}
    }
    return quiet
  }

  function paint(frame:StageFrame,density:number) {
    group.visible=frame.era===4&&frame.presence>.003
    if(!group.visible) {
      landingTime=null
      return
    }
    const {time,presence,view:{width,height},dial,pointer}=frame
    const {age,strength,seed}=breaker(frame)
    const approach=smooth(-1.7,.17,age)
    const release=1-smooth(.25,1.68,age)
    const energy=strength*smooth(.15,.88,presence)
    const build=approach*release
    const rimHeight=(dial.y-dial.radius*.78)/height
    const heightToRim=Math.max(.14,rimHeight-.133)
    const curl=smooth(-.59,.23,age)*(1-smooth(.68,1.82,age))
    const depth=.024+smooth(-.44,1.82,age)*.62
    const wash=smooth(.06,.46,age)*(1-smooth(.83,2.91,age))*energy
    uniforms.uView.value.set(width,height)
    uniforms.uDial.value.set(dial.x/height,dial.y/height,dial.radius/height)
    uniforms.uTime.value=time
    uniforms.uTide.value=smooth(0,1,presence)
    uniforms.uEvent.value.set(build*heightToRim*1.98*energy,curl*energy,depth,seed)
    uniforms.uWake.value=wash
    uniforms.uRipple.value.set(pointer.impulseX*width/height,1-pointer.impulseY,pointer.impulseAge)
    ocean.geometry=width<680||density<.83?compact:detailed
    spray.paint(frame,age,strength,seed,density)

    const birdSize=Math.min(width*.016,height*.033)
    for(let i=0;i<gulls.length;i++) {
      const gull=gulls[i]
      const cycle=(.18+i*.173+time*(.014+i*.00071))%1
      const phase=time*(.53+i*.077)+i*1.685
      const size=birdSize*(.29+i*.16)
      const opacity=smooth(.03,.12,cycle)*(1-smooth(.87,.98,cycle))*smooth(.32,.90,presence)
      const x=(cycle*1.18-.09)*width
      const y=(.61+i*.046+Math.sin(phase)*.018+Math.sin(cycle*Math.PI)*.06)*height
      const clear=smooth(dial.radius-size,dial.radius+size*1.3,Math.hypot(x-dial.x,y-dial.y))
      gull.position.set(x,y,0)
      gull.scale.setScalar(size)
      gull.rotation.z=.08+Math.cos(phase*.83)*.17
      const glide=.33+.67*smooth(-.15,.72,Math.sin(phase*.59))
      gull.material.uniforms.uBird.value.set(Math.sin(phase*3.83)*glide,opacity*clear*.77,0,0)
    }
  }

  return {group,paint,dispose(){
    detailed.dispose()
    compact.dispose()
    material.dispose()
    spray.dispose()
    birdGeometry.dispose()
    gulls.forEach(({material})=>material.dispose())
  }}
}
