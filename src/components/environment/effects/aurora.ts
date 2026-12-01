import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { smooth } from '../../../data/choreography'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const vertex = `
  uniform vec3 uLayer;
  uniform float uTime,uSpread;
  varying vec2 vCloth;
  varying vec3 vShape;
  ${fieldNoise}

  void main() {
    float s=uv.x, h=uv.y;
    float layer=uLayer.x;
    float t=uTime*uLayer.y;
    float bend=valueNoise(vec2(s*3.4+t*.10,layer*5.7))-.5;
    float second=valueNoise(vec2(s*6.7-t*.12,layer*4.2+11.))-.5;
    float width=mix(.142,.248,valueNoise(vec2(s*4.+t*.081,layer*4.)))+bend*.095;
    float x=s*1.34-.17;
    float arch=.21*sin(s*4.43-.40)-.082*sin(s*8.4+layer*.49);
    float upper=.64+arch+bend*.16+second*.050+layer*.072;
    float lower=.23+.26*s+.08*sin(s*8.16+1.86)+bend*.15;
    float height=mix(upper,lower,uLayer.z);
    width*=mix(1.,.75,uLayer.z);
    float fold=sin(s*(32.+layer*8.)+bend*4.3-t*.96+h*1.8);
    float hem=sin(s*69.+second*3.1+h*1.57+t*.56);
    float fall=h*width*(.76+.24*uSpread);
    x+=(h-.23)*(.088*sin(s*9.3+layer-t*.21)+.023*fold)-bend*.025;
    x=mix(.42,x,.80+.20*uSpread);
    height-=fall*(1.+.21*fold+.064*hem);
    height+=.027*fold+.016*second*cos(h*3.3);
    vCloth=uv;
    vShape=vec3(fold,hem,bend);
    gl_Position=vec4(x*2.-1.,height*2.-1.,0.,1.);
  }
`

const fragment = `
  uniform vec3 uLayer;
  uniform float uTime,uSpread,uGlow,uExit,uEvent;
  varying vec2 vCloth;
  varying vec3 vShape;
  ${fieldNoise}
  void main() {
    float s=vCloth.x,h=vCloth.y;
    float t=uTime*uLayer.y;
    vec2 fiber=vec2(s*46.+vShape.x*1.2,h*7.9-t*.21);
    float wisps=grainField(fiber+vec2(t*.31,t*.14));
    float weave=valueNoise(fiber*vec2(3.1,.40)+wisps*2.6);
    float breadth=sin(s*15.8+vShape.z*3.8-t*.47)*.5+.5;
    float folds=pow(.5+.5*vShape.x,2.4);
    float texture=wisps*.49+weave*.31+folds*.20;
    float silk=gaussian(h-.35,.43)*smoothstep(.02,.25,h);
    float hem=gaussian(h-(.25+.074*wisps),.054+.071*weave);
    float rays=smoothstep(.43,.84,weave)*smoothstep(.10,.36,h)*(1.-smoothstep(.49,.98,h));
    float sides=smoothstep(.045,.28,s)*(1.-smoothstep(.81,.98,s));
    float front=smoothstep(s-.10,s+.13,uSpread*1.18);
    float fray=smoothstep(.23,.70,texture+(1.-uExit)*.47);
    float veil=silk*(.13+.51*texture)+hem*(.22+.40*breadth)*(.39+.61*folds)+rays*.29;
    vec3 ink=vec3(.315,.287,.655);
    vec3 mauve=vec3(.663,.51,.845);
    vec3 pearl=vec3(.822,.82,.967);
    vec3 tone=mix(ink,mauve,clamp(h*.61+texture*.51+uLayer.z*.15,0.,1.));
    tone=mix(tone,pearl,hem*weave*.74+folds*.16);
    float ember=pow(max(0.,sin(s*12.+t*.36+uLayer.x)),10.)*hem*(.18+.34*uEvent);
    tone=mix(tone,vec3(.979,.854,.678),ember);
    gl_FragColor=vec4(tone,veil*sides*front*fray*uGlow*(1.+uEvent*.31));
  }
`

export function createAurora() {
  const group=new Group()
  const detailed=new PlaneGeometry(2,2,159,23)
  const compact=new PlaneGeometry(2,2,103,15)
  const layers=[
    {identity:-.38, speed:.67, lower:0, gain:.58},
    {identity:.76, speed:.92, lower:0, gain:1.06},
    {identity:1.53, speed:1.28, lower:1, gain:.89},
  ].map((layer,index)=>{
    const material=new ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,
      side:DoubleSide,forceSinglePass:true,transparent:true,
      uniforms:{
        uLayer:{value:new Vector3(layer.identity,layer.speed,layer.lower)},
        uTime:{value:0},uSpread:{value:0},uGlow:{value:0},uExit:{value:0},uEvent:{value:0},
      },
    })
    const mesh=new Mesh(detailed,material)
    mesh.frustumCulled=false
    mesh.renderOrder=.8+index*.035
    group.add(mesh)
    return {mesh,material,gain:layer.gain}
  })

  function paint(frame:StageFrame, presence:number, glow:number, density:number) {
    const {time,view,leaving}=frame
    const mesh= view.width<680||density<.84?compact:detailed
    for(let i=0;i<layers.length;i++) {
      const {material,mesh:ribbon,gain}=layers[i]
      const reveal=smooth(.05+i*.10,.90+i*.04,presence)
      ribbon.geometry=mesh
      ribbon.visible=reveal>.004
      const u=material.uniforms
      u.uTime.value=time+23+i*5.4
      u.uSpread.value=reveal
      u.uGlow.value=smooth(0,.65,reveal)*gain
      u.uExit.value=leaving?1-presence:0
      u.uEvent.value=glow
    }
  }
  return {group,paint,dispose(){
    compact.dispose()
    detailed.dispose()
    layers.forEach(({material})=>material.dispose())
  }}
}
