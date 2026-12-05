import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector2 } from 'three'
import { seededRandom } from '../../../data/geometry'
import { meadowBreeze } from './simulation'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const dustVertex = `
  attribute vec4 mote;
  uniform float uTime,uEra,uForm,uDensity,uImpact,uLeaving,uMeadowWind;
  uniform vec2 uPointer;
  varying float vAlpha,vKind,vSeed,vAngle;
  varying vec3 vPigment;
  ${fieldNoise}
  void main() {
    float a=mote.x,b=mote.y,c=mote.z,id=mote.w;
    float t=uTime;
    float cycle=fract(a+t*(.036+b*.027));
    float beat=valueNoise(vec2(t*(.57+c*.8),a*61.55));
    float sway=valueNoise(vec2(t*.24+b*21.,a*61.82))-.5;
    float x=fract(b+cycle*.19)+sway*.075,y=c+(cycle-.5)*.12;
    float pulse=.24+.76*beat*beat;
    float opacity=smoothstep(.03,.18,cycle)*(1.-smoothstep(.82,.99,cycle));
    float radius=1.+a*4.5;
    float angle=0.,kind=0.;
    vec3 tint=vec3(.94,.79,.43);
    if(uEra==0.) {
      bool seed=mod(id,9.)<.5;
      float depth=.22+c*.78;
      float warmth=gaussian(b-.25-(1.-c)*.23,.32);
      float air=sin(a*39.+t*(.44+b*.28));
      x=fract(b+cycle*(.07+depth*.15))+sway*.087+uPointer.x*.035+uMeadowWind*depth*.086;
      y=seed ? .07+c*.49+cycle*.38+.034*air : .046+c*.86+cycle*.12+.041*air;
      radius=seed ? 8.+10.*depth : 2.1+4.2*a+2.2*depth;
      opacity*=seed ? (.37+.40*warmth) : (.16+.47*warmth+.21*pulse);
      tint=seed ? vec3(.96,.91,.73) : mix(vec3(.63,.84,.55),vec3(1.,.91,.59),warmth*.67+c*.31);
      kind=seed ? 5. : mod(id,7.)<.5 ? 1. : 0.;
      angle=air*.43-uMeadowWind*.75;
    } else if(uEra==2.) {
      x=.025+b*.92+sway*.12+uPointer.x*.024;
      y=.09+pow(c,1.83)*.59+.13*cycle;
      radius=2.+b*4.9+c*2.;
      kind=mod(id,9.)<.5?1.:0.;
      opacity*=pulse*(.27+.45*(1.-abs(.5-x)));
      tint=mix(vec3(.78,.58,.88),vec3(1.,.88,.68),a);
    } else if(uEra==3.) {
      x=.025+b*.94+cycle*.17+sway*.087;
      y=.13+c*.67+.085*sin(cycle*8.4+a*27.);
      radius=1.7+a*4.6;
      float gold=gaussian(x-.21-(1.-y)*.20,.33);
      tint=mix(vec3(.91,.34,.17),vec3(1.,.85,.55),b*.55+gold*.42);
      opacity*=pulse*(.21+.54*gold);kind=mod(id,6.)<.5?1.:0.;
    } else if(uEra==5.) {
      x=b+sway*.13+uPointer.x*.031;
      y=.08+c*.76+sin(t*(.22+a*.29)+a*31.)*.033+.13*cycle;
      radius=1.6+c*4.8;
      opacity*=pulse*(.31+.29*beat);
      tint=mix(vec3(.53,.69,.64),vec3(.89,.93,.91),a);
      kind=mod(id,9.)<.5?1.:0.;
    } else if(uEra==6.) {
      x=.04+b*.92+sway*.073;
      y=.12+c*.72+cycle*.10;
      radius=2.+b*8.;
      opacity*=pulse*.67;
      tint=mix(vec3(.91,.72,.94),vec3(1.,.97,.86),b);
      kind=1.;
    } else if(uEra==7.) {
      float a1=t*(.187+a*.14)+b*27.7;
      float d=.15+c*.69;
      x=.24+cos(a1)*d+.12*sway;
      y=.77+sin(a1)*d*.72-d*.24;
      radius=6.+b*17.;
      opacity=pow(max(0.,sin(a1*1.39+c*29.5)),4.)*(.3+b*.35)
        *smoothstep(.01,.57,uForm);
      tint=mix(vec3(.72,.85,.78),vec3(.99,.96,.82),b);
      kind=3.;
      angle=a1;
    } else if(uEra==8.) {
      x=.04+b*.70+cycle*.19+sway*.072+uPointer.x*.041;
      y=.21+c*.63+.12*(cycle-.5)+.053*sin(a*16.+t*.42);
      radius=1.8+3.2*b+1.9*c;
      float sun=gaussian(x-.27-.36*(1.-y),.26);
      opacity*=pulse*(.17+.65*sun);
      tint=mix(vec3(.82,.55,.28),vec3(1.,.94,.69),b);
      kind=mod(id,11.)<.5?1.:0.;
    } else if(uEra==10.) {
      float bank=mod(id,2.)<.5?-1.:1.;
      float merge=(1.-cycle)*(1.-cycle);
      float eddy=sin(cycle*10.1+a*26.+sway*3.2);
      x=.5+bank*(.27+b*.22-merge*.12)+sway*.09+eddy*.04;
      y=.16+c*.58+.24*merge+.048*sin(eddy*2.+b*16.);
      radius=3.6+b*(7.5+10.*merge);
      opacity*=.47*pulse;
      tint=mix(vec3(.069,.069,.084),vec3(.44,.38,.34),b);
      kind=3.;
      angle=eddy*.76;
    } else if(uEra==11.) {
      x=.06+b*.88+sway*.075;y=.095+c*.74-(cycle-.4)*.15;
      radius=3.+b*10.;
      tint=mix(vec3(.98,.63,.30),vec3(1.,.88,.57),a);
      opacity*=pulse*(.46+uImpact*.38);
      kind=1.;
      if(mod(id,6.)<.5) {
        radius=13.+b*30.;kind=3.;opacity*=.68;
      }
    }
    y+=uLeaving*(1.-uForm)*(.14+.19*a);
    vAlpha=opacity*clamp(uForm*1.57-.27*b,0.,1.);
    vKind=kind;vSeed=c;vAngle=angle;vPigment=tint;
    gl_Position=vec4(x*2.-1.,y*2.-1.,0.,1.);
    gl_PointSize=radius*uDensity;
  }
`

const dustFragment = `
  varying float vAlpha,vKind,vSeed,vAngle;
  varying vec3 vPigment;
  ${fieldNoise}
  void main() {
    vec2 xy=gl_PointCoord*2.-1.;
    vec2 p=mat2(cos(vAngle),-sin(vAngle),sin(vAngle),cos(vAngle))*xy;
    float r=length(p);
    float core=exp(-r*r*10.0);
    float air=exp(-r*r*4.9)*.41;
    float shape=max(core,air);
    if(vKind==5.) {
      vec2 arc=p-vec2(0.,-.03);
      float crownAngle=atan(arc.x,-arc.y);
      float filaments=pow(.5+.5*cos(crownAngle*19.+vSeed*14.),6.)
        *smoothstep(.12,.30,length(arc))*(1.-smoothstep(.46,.62,length(arc)));
      float shuttle=gaussian(p.x-.07*p.y,.051)*smoothstep(-.085,.03,p.y)*(1.-smoothstep(.64,.76,p.y));
      float seed=gaussian(p.x-.047,.11)*gaussian(p.y-.65,.14);
      shape=(filaments*.88+.25*gaussian(length(arc)-.52,.14))*smoothstep(.08,.29,-p.y)+shuttle*.74+seed*.71;
    } else if(vKind==1.) {
      float flare=gaussian(p.x,.092)*gaussian(p.y,.57)+gaussian(p.y,.107)*gaussian(p.x,.60);
      shape=core*.61+flare*.47+air*.19;
    } else if(vKind==2.) {
      shape=gaussian(p.x,.095)*gaussian(p.y,.73)*smoothstep(-1.,.60,p.y)+gaussian(p.x,.21)*gaussian(p.y-.42,.16)*.62;
    } else if(vKind==3.) {
      shape=exp(-dot(p*vec2(1.52,.92),p*vec2(1.52,.92))*4.8)*(1.-smoothstep(.47,1.,r));
    } else if(vKind==4.) {
      shape=gaussian(length(p*vec2(1.,2.6))-.61,.08)*(1.-smoothstep(.83,1.,r));
    }
    gl_FragColor=vec4(mix(vPigment,vec3(1.,.97,.89),core*.30*(1.-step(.5,vKind-2.5))),shape*vAlpha);
  }
`

const budgets = [94,0,58,62,0,53,74,83,62,0,45,81]

export function createStageParticles() {
  const geometry = new BufferGeometry()
  const count = Math.max(...budgets)
  const random=seededRandom(12738)
  geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(count*3),3))
  const motionSeeds=new Float32Array(count*4)
  for(let i=0;i<count;i++) motionSeeds.set([random(),random(),random(),i],i*4)
  geometry.setAttribute('mote',new Float32BufferAttribute(motionSeeds,4))
  const material=new ShaderMaterial({
    vertexShader:dustVertex,fragmentShader:dustFragment,depthWrite:false,depthTest:false,transparent:true,
    uniforms:{
      uTime:{value:0},uEra:{value:0},uForm:{value:0},uDensity:{value:1},uImpact:{value:0},
      uLeaving:{value:0},uMeadowWind:{value:0},uPointer:{value:new Vector2()},
    },
  })
  const points = new Points(geometry,material)
  points.renderOrder=3.34
  points.frustumCulled=false

  function paint({era,presence,view,pointer,time,impactAge,leaving}:StageFrame,density:number,opening?:number) {
    const limit=budgets[era]??0
    const reveal = era===0 && opening!==undefined ? Math.max(.47,presence) : presence
    points.visible=limit>0&&reveal>.004
    if(!points.visible) return
    geometry.setDrawRange(0,Math.floor(limit*(view.width<550?.68:1)))
    const {uniforms}=material
    uniforms.uTime.value=time
    uniforms.uEra.value=era
    uniforms.uForm.value=reveal
    uniforms.uMeadowWind.value=era===0 ? meadowBreeze(time) : 0
    uniforms.uImpact.value=Math.max(0,1-impactAge*.48)
    uniforms.uLeaving.value=leaving?1:0
    uniforms.uDensity.value=density
    uniforms.uPointer.value.set((pointer.x-.5)*pointer.strength,(.5-pointer.y)*pointer.strength)
  }

  return {points,paint,dispose(){geometry.dispose();material.dispose()}}
}
