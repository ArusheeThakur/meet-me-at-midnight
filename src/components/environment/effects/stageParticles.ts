import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector2 } from 'three'
import { seededRandom } from '../../../data/geometry'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const dustVertex = `
  attribute vec4 mote;
  uniform float uTime,uEra,uForm,uSurge,uDensity,uImpact,uLeaving;
  uniform vec2 uSize,uPointer;
  varying float vAlpha,vKind,vSeed,vAngle;
  varying vec3 vPigment;
  ${fieldNoise}
  void main() {
    float a=mote.x,b=mote.y,c=mote.z,id=mote.w;
    float t=uTime, aspect=uSize.x/uSize.y;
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
      float side=mod(id,2.)<.5?-1.:1.;
      x=.50+side*(.22+.35*b)+sway*.085+uPointer.x*.06;
      y=.10+c*.52+cycle*.10+.07*sin(a*32.+t*.41);
      radius=3.+b*11.;
      opacity*=pulse*.76;
      tint=mix(vec3(.67,.91,.55),vec3(1.,.91,.56),c);
      kind=mod(id,5.)<.5?1.:0.;
    } else if(uEra==1.) {
      cycle=fract(b+t*(.22+c*.24));
      x=fract(a+(.29+.08*c)*cycle);
      y=1.09-1.22*cycle;
      radius=4.+c*11.;
      angle=.24+.09*cos(a*13.);
      kind=2.;
      opacity*=.40+pulse*.58;
      tint=mix(vec3(.84,.56,.25),vec3(1.,.92,.65),b);
      if(mod(id,8.)<.5) {
        x=.10+b*.83;y=.09+c*.19;kind=4.;radius=8.+cycle*30.;
        opacity=pow(1.-cycle,2.4)*.42;angle=0.;
      }
    } else if(uEra==2.) {
      float cluster=floor(id/24.);
      float show=fract(cluster*.273+t*(.102+cluster*.011));
      float az=a*6.283+cluster;
      float scatter=show*.24*(.49+b*.78);
      float orbit=.55+.5*b;
      x=.5+(.27+.11*orbit)*cos(cluster*2.83+.62)+cos(az)*scatter/aspect+sway*.02;
      y=.59+.22*sin(cluster*2.83+.62)+sin(az)*scatter-show*show*.093;
      radius=2.+b*8.+pulse*2.;
      kind=1.;
      opacity=pow(1.-show,2.5)*smoothstep(0.,.07,show)*(.51+.49*pulse);
      tint=mix(vec3(.75,.48,.97),vec3(1.,.84,1.),a);
    } else if(uEra==3.) {
      x=.09+b*.88+cycle*.22+sway*.092;
      y=.15+c*.56+.13*sin(cycle*9.1+a*27.);
      radius=1.6+a*5.7;
      tint=mix(vec3(.94,.39,.24),vec3(1.,.78,.48),b);
      opacity*=pulse*.49;kind=1.;
    } else if(uEra==4.) {
      float side=mod(id,2.)<.5?-1.:1.;
      cycle=fract(a+t*(.13+.21*c));
      x=.5+side*(.12+b*.28+cycle*.11)+sway*.075;
      float jet=sin(cycle*3.1416)*(.14+.17*c)*uForm;
      y=.08+c*.25+jet+.12*uSurge*b-cycle*cycle*.19;
      radius=2.+c*6.+uSurge*2.;
      opacity*=pow(1.-cycle,1.34)*(.30+.52*uSurge);
      tint=mix(vec3(.81,.94,1.),vec3(1.,.96,.81),b);
    } else if(uEra==5.) {
      x=b+sway*.16+uPointer.x*.045;
      y=.08+c*.75+sin(t*.38+a*31.)*.04+.17*cycle;
      radius=1.5+c*7.;
      opacity*=pulse*.55;
      tint=mix(vec3(.55,.79,.68),vec3(.86,.91,.85),a);
      kind=mod(id,7.)<.5?1.:0.;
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
      x=.5+bank*(.27+b*.24)+sway*.12;
      y=.18+c*.58+.24*merge;
      radius=5.+b*14.*merge;
      opacity*=.44*pulse;
      tint=mix(vec3(.10,.14,.19),vec3(.28,.25,.22),b);
      kind=3.;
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
    if(vKind==1.) {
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

const budgets = [94,106,96,62,74,53,74,83,62,0,45,81]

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
      uTime:{value:0},uEra:{value:0},uForm:{value:0},uSurge:{value:0},uDensity:{value:1},uImpact:{value:0},
      uLeaving:{value:0},uSize:{value:new Vector2(1,1)},uPointer:{value:new Vector2()},
    },
  })
  const points = new Points(geometry,material)
  points.renderOrder=3.34
  points.frustumCulled=false

  function paint({era,presence,view,pointer,time,surge,impactAge,leaving}:StageFrame,density:number) {
    const limit=budgets[era]??0
    points.visible=limit>0&&presence>.004
    if(!points.visible) return
    geometry.setDrawRange(0,Math.floor(limit*(view.width<550?.68:1)))
    const {uniforms}=material
    uniforms.uTime.value=time
    uniforms.uEra.value=era
    uniforms.uForm.value=presence
    uniforms.uSurge.value=surge
    uniforms.uImpact.value=Math.max(0,1-impactAge*.48)
    uniforms.uLeaving.value=leaving?1:0
    uniforms.uDensity.value=density
    uniforms.uSize.value.set(view.width,view.height)
    uniforms.uPointer.value.set((pointer.x-.5)*pointer.strength,(.5-pointer.y)*pointer.strength)
  }

  return {points,paint,dispose(){geometry.dispose();material.dispose()}}
}
