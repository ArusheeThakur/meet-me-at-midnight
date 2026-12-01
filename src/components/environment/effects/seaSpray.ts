import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Points, ShaderMaterial } from 'three'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import type { StageFrame } from './stageFrame'

const vertex = `
  attribute vec4 aDrop;
  uniform float uDensity;
  varying vec4 vDrop;
  void main() {
    vDrop=vec4(aDrop.zw,position.z,aDrop.y);
    gl_PointSize=max(1.,aDrop.x*uDensity);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,0.,1.);
  }
`

const fragment = `
  varying vec4 vDrop;
  void main() {
    vec2 uv=gl_PointCoord*2.-1.;
    float a=vDrop.x;
    vec2 p=vec2(cos(a)*uv.x+sin(a)*uv.y,-sin(a)*uv.x+cos(a)*uv.y);
    if(vDrop.y>1.5) {
      float vapor=exp(-dot(p*vec2(1.,1.55),p*vec2(1.,1.55))*4.5);
      float grain=.76+.24*cos(p.x*9.+p.y*7.+vDrop.z*29.);
      gl_FragColor=vec4(.93,.974,.94,vapor*grain*vDrop.w*.30);
      return;
    }
    float glass=step(.5,vDrop.y);
    float taper=mix(.76,.34,glass);
    vec2 lens=vec2(p.x*(1.29+.70*max(p.y,0.)),p.y*taper);
    float r=length(lens);
    float shape=1.-smoothstep(.52,.73,r);
    float rim=exp(-pow((r-.52)*10.,2.));
    float backlight=exp(-dot((lens-vec2(-.20,-.32))*vec2(2.9,4.5),
      (lens-vec2(-.20,-.32))*vec2(2.9,4.5)));
    float highlight=exp(-dot(lens-vec2(.24,-.26),lens-vec2(.24,-.26))*57.);
    float trail=exp(-pow(p.x*13.,2.))*smoothstep(.19,.78,-p.y)*(1.-smoothstep(.78,1.,-p.y));
    vec3 ink=mix(vec3(.28,.54,.62),vec3(.94,.982,.96),
      clamp(.22+rim*.60+backlight*.48+highlight*.52,0.,1.));
    float alpha=(.095+rim*.38+backlight*.31+highlight*.56)*shape;
    gl_FragColor=vec4(ink,vDrop.w*(alpha+trail*glass*.22));
  }
`

const splashSize=224
const ambientSize=36
const glassSize=7
const capacity=splashSize+ambientSize+glassSize+28
const random=seededRandom(198905)
const drops=Array.from({length:splashSize},()=>({
  delay:random(), lift:random(), speed:random(), drift:random(), radius:random(),
  life:random(), bank:random(), phase:random(), height:random(),
}))

export function createSeaSpray() {
  const geometry=new BufferGeometry()
  const positions=new Float32BufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
  const optics=new Float32BufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('aDrop',optics)
  const material=new ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthTest:false,depthWrite:false,
    uniforms:{uDensity:{value:1}},
  })
  const points=new Points(geometry,material)
  points.renderOrder=2.3
  points.frustumCulled=false
  let count=0

  function put(x:number,y:number,phase:number,size:number,opacity:number,angle:number,kind:number) {
    positions.setXYZ(count,x,y,phase)
    optics.setXYZW(count++,size,opacity,angle,kind)
  }

  function paint({time,presence,view,dial,pointer,leaving}:StageFrame, age:number,
    energy:number, variation:number, density:number) {
    count=0
    const {width:w,height:h}=view
    const budget=w<680||density<.83?.57:1
    const scale=Math.min(h,w*1.25)
    const rim=dial.radius
    const reach=smooth(.12,.72,presence)
    const dropOpacity=leaving ? smooth(.08,.62,presence) : reach

    if(age>=0&&age<3.1) {
      for(let i=0;i<Math.floor(splashSize*budget);i++) {
        const seed=drops[i]
        const mist=i%4===0
        const dt=age-(.08+seed.delay*(mist?.66:.32))
        const life=mist?1.2+seed.life*1.42:.66+seed.life*1.13
        if(dt<0||dt>life) continue
        const side=seed.bank<.48+variation*.09?-1:1
        const offset=.40+seed.drift*.43
        const spread=.075+seed.speed*.225
        const x0=dial.x+side*rim*(offset+(variation-.5)*.16)
        const y0=dial.y-rim*(Math.sqrt(1-offset*offset)+.018+seed.height*.072)
        const vx=side*(spread+(mist?.12:0))*scale*energy
        const vy=(.188+seed.lift*.57)*(mist?.63:1)*scale*(.65+energy*.35)
        const gravity=scale*(mist?.34:.88)
        const breeze=(Math.sin(dt*4.1+seed.phase*6.3)-Math.sin(seed.phase*6.3))*scale*(mist?.027:.013)
        const px=x0+vx*dt/(1.+dt*.64)+breeze
        const py=y0+vy*dt-gravity*.5*dt*dt
        if(py < h*.10) continue
        const focus=smooth(.012,.09,dt)*(1-smooth(life*.44,life,dt))
        const size=(mist?11+seed.radius*29+dt*13:3.4+seed.radius**2*16.5)*Math.min(1.13,scale/615)
        const opacity=focus*dropOpacity*energy*(mist?.52:.60+seed.speed*.35)
        const turn=Math.atan2(vx/(1+dt*.64)**2,vy-gravity*dt)
        put(px,py,seed.phase,size,opacity,turn,mist?2:0)
      }

      for(let i=0;i<glassSize;i++) {
        const seed=drops[i+37]
        const dt=age-(.40+seed.delay*.65)
        if(dt<0||dt>1.93) continue
        const offset=(seed.bank-.5)*1.32
        const y=-rim*(.35+seed.height*.37)+rim*(.007-dt*dt*.068)
        if(Math.hypot(offset*rim,y)>rim*.915) continue
        const alpha=smooth(0,.16,dt)*(1-smooth(.4,1.9,dt))*.41*dropOpacity
        put(dial.x+offset*rim,dial.y+y,seed.phase,7+11*seed.radius,alpha,-.09+seed.drift*.14,1)
      }
    }

    for(let i=0;i<Math.floor(ambientSize*budget);i++) {
      const seed=drops[i+82]
      const cycle=(seed.life+time*(.16+seed.speed*.13))%1
      const x=((seed.bank+.14*cycle+time*.011)%1)*w
      const y=(.15+seed.delay*.17+cycle*.075)*h
      if(Math.hypot(x-dial.x,y-dial.y)<rim*.87) continue
      const alpha=reach*Math.sin(Math.PI*cycle)**2*(.12+.34*seed.height)
      put(x,y,seed.phase,(12+seed.radius*47+cycle*16)*Math.min(1,scale/620),alpha,.17,2)
    }

    if(pointer.impulseAge<1.13&&presence>.65) {
      for(let i=0;i<Math.floor(28*budget);i++) {
        const seed=drops[i+142]
        const dt=pointer.impulseAge-seed.delay*.11
        if(dt<0) continue
        const vx=(seed.bank-.5)*scale*.21
        const vy=(.18+seed.lift*.21)*scale
        const x=pointer.impulseX*w+vx*dt
        const y=(1-pointer.impulseY)*h+dt*vy-dt*dt*scale*.48
        if(y<(1-pointer.impulseY)*h-.013*h) continue
        put(x,y,seed.phase,3+seed.radius*8,(1-smooth(.26,.91,dt))*reach*.86,
          Math.atan2(vx,vy-dt*scale*.96),0)
      }
    }

    points.visible=count>0
    geometry.setDrawRange(0,count)
    positions.needsUpdate=optics.needsUpdate=true
    material.uniforms.uDensity.value=density
  }
  return {points,paint,dispose(){geometry.dispose();material.dispose()}}
}
