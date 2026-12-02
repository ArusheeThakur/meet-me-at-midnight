import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  InstancedBufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, PlaneGeometry,
  Points, RingGeometry, Scene, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { eraLights, eraReflections } from '../../finale/finaleMotion'
import { smooth } from '../../../data/choreography'
import { seededRandom } from '../../../data/geometry'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const skyVertex=`
  varying vec2 vUv;
  void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`

const skyFragment=`
  uniform float uAge,uReveal,uAspect,uAfter;
  uniform vec2 uCenter;
  varying vec2 vUv;
  ${fieldNoise}
  void main(){
    vec2 p=(vUv-uCenter)*vec2(uAspect,1.);
    float radius=length(p*vec2(1.,1.07));
    float t=uAge;
    float turn=atan(p.y,p.x);
    vec2 drift=vec2(t*.021,-t*.017);
    float wav=grainField(p*vec2(4.4,13.)+drift);
    float cloud=grainField(p*vec2(6.,12.)+vec2(wav*2.0,wav*1.6)-drift*.51);
    float dust=grainField(p*vec2(15.2,24.)+vec2(wav*2.1,-cloud*3.2)+drift*.48);
    float bank=gaussian(p.y+.18-.23*sin(p.x*2.6-.31),.23);
    float farBank=gaussian(p.y-.12+.25*cos(p.x*2.21),.14);
    float hollow=smoothstep(.12,.47,radius);
    float thickness=clamp(.70*cloud+.30*dust,0.,1.);
    float ridge=sin(turn*2.92+radius*11.+wav*2.3+t*.16)*.5+.5;
    vec3 ink=vec3(.024,.028,.081);
    vec3 blue=vec3(.13,.169,.37);
    vec3 violet=vec3(.42,.26,.55);
    vec3 gold=vec3(1.,.771,.479);
    vec3 color=ink+blue*(.12+.61*bank*cloud+.31*farBank*dust);
    color=mix(color,violet,(bank*.63+farBank*.40)*hollow*pow(thickness,2.6)*(.56+.44*ridge));
    float curtain=gaussian(radius-.45-.057*sin(turn*3.7+t*.18),.16);
    color+=vec3(.16,.15,.28)*curtain*cloud*(.34+.55*uAfter);
    float gate=smoothstep(4.92,5.82,t);
    float waveRadius=mix(.042,.75,smoothstep(4.98,8.02,t));
    float wave=gaussian(radius-waveRadius,.018+.059*gate)*gate*(1.-smoothstep(6.4,8.8,t));
    float bloom=exp(-radius*(5.8+4.2*uAfter))*(.35+.43*gate);
    float dustGlow=pow(max(0.,.5+.5*sin(turn*7.+wav*3.4)),5.)*gaussian(radius-.22,.36);
    color+=gold*(wave*.52+bloom*.34+dustGlow*.016);
    vec2 chart=p*vec2(.89,1.25);
    float chartRadius=length(chart);
    float ruled=gaussian(chartRadius-.39,.0018)+gaussian(chartRadius-.62,.0015)
      +gaussian(chartRadius-.71,.0011);
    float angleInk=smoothstep(.25,.92,.5+.5*cos(turn*72.));
    float ticks=angleInk*gaussian(chartRadius-.588,.0071);
    float polish=pow(.5+.5*cos(turn-t*.22),3.);
    color+=vec3(.47,.34,.24)*(ruled*(.28+.23*polish)+ticks*.23)*uAfter;
    float sunLine=gaussian(p.y+.246+.026*sin(p.x*3.+t*.27),.012+.024*cloud);
    color+=vec3(.33,.19,.18)*sunLine*gaussian(p.x,.75)*uAfter*.67;
    vec2 grid=vUv*vec2(512.*uAspect,512.);
    vec2 cell=floor(grid);
    vec2 within=fract(grid)-.5;
    float seed=hash21(cell);
    float glimmer=smoothstep(.996,1.,seed)*exp(-dot(within,within)*19.);
    color+=(.17+.20*valueNoise(vec2(seed*301.,t*.45)))*glimmer*vec3(.77,.82,1.);
    color*=1.-.49*smoothstep(.42,1.26,length(p));
    gl_FragColor=vec4(color,uReveal);
  }
`

const strandPath=`
  const float TAU=6.2831853;
  uniform vec2 uView,uCenter;
  uniform float uAge,uAfter,uRadius;
  float laneDelay(float lane){
    return mod(lane,3.)*.11+floor(lane/3.)*.082+sin(lane*2.7)*.057;
  }
  vec2 memoryPath(float lane,float s,float t){
    float angle=lane*TAU/12.;
    float twist=s*(2.91+.34*sin(lane*2.8))+.25*sin(s*9.+lane*1.8-t*.82);
    float collapse=smoothstep(3.74+laneDelay(lane)*.7,5.61+laneDelay(lane)*.55,uAge);
    float radius=mix(1.62+.54*sin(lane*3.137),.235+.17*sin(lane*2.4),pow(s,1.23));
    radius*=1.-collapse*(.63+.35*s);
    float ripple=(s-.29)*4.;
    radius+=.14*exp(-ripple*ripple)*sin(angle*2.8+t*.65);
    float a=angle+twist+t*.16+s*collapse*1.25;
    vec2 turn=vec2(cos(a),sin(a));
    return uCenter+uRadius*turn*vec2(radius,radius*(.67+.15*sin(s*3.+lane)));
  }
  vec2 afterPath(float lane,float s,float t){
    float a=s*TAU+lane*1.47+t*(.111+lane*.024);
    float sweep=1.65+lane*.142+.09*sin(a*2.+lane*.71-t*.18);
    float fold=.41+.056*sin(t*.21+lane*.68);
    vec2 p=vec2(cos(a)*sweep,sin(a)*sweep*fold);
    float turn=.19+lane*.28+.11*sin(t*.17+lane);
    p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
    vec2 orbitCenter=mix(uCenter,vec2(uView.x*.5,uView.y*.51),uAfter);
    return orbitCenter+uRadius*p*1.32;
  }
`

const threadVertex=`
  attribute vec4 aLane;
  attribute vec3 aColor;
  uniform float uDensity;
  varying vec2 vTrack;
  varying vec4 vTone;
  ${strandPath}
  ${fieldNoise}
  void main(){
    float lane=aLane.x,s=uv.x;
    bool after=lane>=12.;
    float line=after?lane-12.:lane;
    float t=uAge*.69;
    vec2 p=after?afterPath(line,s,t):memoryPath(lane,s,t);
    float before=max(0.,s-.002), afterSample=min(1.,s+.002);
    vec2 past=after?afterPath(line,before,t):memoryPath(lane,before,t);
    vec2 next=after?afterPath(line,afterSample,t):memoryPath(lane,afterSample,t);
    vec2 along=normalize(next-past);
    vec2 perp=vec2(-along.y,along.x);
    float ripple=grainField(vec2(s*4.7-t*.22,lane*2.12))-.5;
    float width=(after?.147:.112)*uRadius;
    width*=.59+aLane.z*.50+.22*sin(s*12.+lane*3.7+t*.64);
    width*=after?(.61+sin(s*TAU)*.22+.19*abs(along.x)):sin(s*3.1416)*.76+.22;
    // At an orbit's tips the ribbon must be narrower than its bend.
    // Oversized offsets fold neighboring triangles back over each other.
    vec2 lead=next-p, trail=p-past;
    float curvature=2.*abs(lead.x*trail.y-lead.y*trail.x)/
      max(.0001,length(lead)*length(trail)*length(next-past));
    width=max(3.8/uDensity,min(width,1.05/max(.0001,curvature)));
    p+=perp*((uv.y-.5)*width+ripple*width*(after?.13:.26));
    vTrack=uv;
    vTone=vec4(aColor,lane);
    float depth=uRadius*.61*sin(line*.57-s*(after?TAU:4.7)+t*.22);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,depth,1.);
  }
`
const threadFragment=`
  uniform float uAge,uAfter;
  varying vec2 vTrack;
  varying vec4 vTone;
  ${fieldNoise}
  void main(){
    float s=vTrack.x,v=vTrack.y,lane=vTone.w;
    float age=uAge;
    bool after=lane>=12.;
    float turbulence=grainField(vec2(s*22.-age*.96,lane*2.8+v*7.3));
    float strands=valueNoise(vec2(s*9.8-age*.39,v*42.+turbulence*2.26+lane));
    float suture=.13*cos(s*17.+lane*2.4-age*.76)+.031*sin(s*43.-age*.51);
    float center=v-.50-suture;
    float coreWidth=.043+.082*strands;
    // Widen subpixel highlights at the renderer's lowest density while
    // preserving the amount of light in each filament.
    float sampleWidth=clamp(fwidth(center)*.64,0.,.28);
    float spread=length(vec2(coreWidth,sampleWidth));
    float core=gaussian(center,spread)*coreWidth/spread;
    float silk=gaussian(v-.50-suture*.68,.245)*(.40+.60*strands);
    float bite=smoothstep(.07,.16,s)*(1.-smoothstep(.81,1.,s));
    float delay=mod(lane,3.)*.11+floor(lane/3.)*.082+sin(lane*2.7)*.057;
    float open=smoothstep(1.48+delay,3.95+delay,uAge);
    float lead=smoothstep(s-.12,s+.115,open*1.24);
    float cut=smoothstep(.008,.17,v)*(1.-smoothstep(.84,.996,v));
    float voile=gaussian(v-.49-suture*.37,.34)*smoothstep(.17,.83,turbulence);
    float haze=(core*.57+silk*.43+voile*(after?.26:.11))*cut*bite;
    float together=smoothstep(4.06,5.59,age);
    vec3 color=mix(vTone.rgb,vec3(1.,.846,.655),after?.48:.13+together*.61);
    color=mix(color,vec3(1.,.962,.873),core*.32+strands*.12);
    float wave=sin(s*8.1+lane*.81-age*.78)*.5+.5;
    float alpha=haze*(.37+.63*turbulence)*(.51+.49*wave);
    alpha*=after ? uAfter*1.03 : lead*(1.-smoothstep(5.14,6.18,age))*smoothstep(1.32+delay,2.72+delay,age);
    gl_FragColor=vec4(color,alpha);
  }
`

const moteVertex=`
  attribute vec4 aMote;
  attribute vec3 aColor;
  uniform float uDensity;
  uniform vec3 uPointer;
  varying vec4 vSprite;
  varying vec3 vColor;
  ${strandPath}
  void main(){
    float lane=aMote.x,seed=aMote.y,speed=aMote.z;
    float t=uAge;
    vec2 p;
    float strength;
    float size;
    if(lane<12.) {
      float cycle=fract(seed+t*(.13+speed*.24));
      float advance=pow(cycle,1.43);
      p=memoryPath(lane,advance,t*.69);
      p+=vec2(sin(lane*2.19+t*1.54+seed*93.),cos(lane+t*.93+seed*51.))*uRadius*(.02+speed*.094);
      float delay=laneDelay(lane);
      float head=smoothstep(advance-.11,advance+.12,smoothstep(1.62+delay,4.02+delay,t)*1.21);
      strength=sin(cycle*3.1416)*head*smoothstep(1.59+delay,3.03+delay,t)*(1.-smoothstep(5.07,6.22,t));
      size=2.3+aMote.w*aMote.w*(5.7+4.9*speed);
    } else {
      float a=seed*TAU+t*(.024+speed*.117);
      float radius=.56+2.3*fract(seed*31.7+lane);
      vec2 center=mix(uCenter,vec2(uView.x*.5,uView.y*.51),.62);
      p=center+uRadius*radius*vec2(cos(a+speed*2.)*(.81+speed*.57),sin(a)*(.68+.31*speed));
      p+=vec2(sin(t*.35+seed*49.),cos(t*.52+seed*31.))*uRadius*.11;
      float glimpse=fract(t*.047+(lane-12.)*.171+seed*.055);
      float memory=smoothstep(.26,.36,glimpse)*(1.-smoothstep(.41,.65,glimpse));
      vec2 away=p-uPointer.xy;
      float nearPointer=(1.-smoothstep(0.,uRadius*.59,length(away)))*uPointer.z*uAfter;
      p+=away*nearPointer*.17;
      strength=(.20+.50*pow(.5+.5*sin(t*(.7+speed*2.)+seed*71.),2.7)) * mix(.43,1.,uAfter);
      strength+=memory*uAfter*.24+nearPointer*.18;
      size=2.3+pow(aMote.w,3.)*7.9+memory*uAfter*1.7;
    }
    gl_Position=vec4(p/uView*2.-1.,0.,1.);
    gl_PointSize=max(1.,size*uDensity);
    vSprite=vec4(strength,seed,mod(lane,12.),t*.72+seed*21.);
    vColor=aColor;
  }
`
const moteFragment=`
  varying vec4 vSprite;
  varying vec3 vColor;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float c=cos(vSprite.w),s=sin(vSprite.w);
    vec2 spun=mat2(c,-s,s,c)*p;
    float r=length(p),lane=vSprite.z;
    float core=exp(-r*r*27.);
    float aura=exp(-r*r*6.);
    float form=core*.67+aura*.38;
    if(lane==1. || lane==4.) {
      float rain=exp(-abs(spun.x)*12.-abs(spun.y)*4.);
      form+=rain*.69;
    }else if(lane==2. || lane==9. || lane==7.){
      float crossbeam=exp(-abs(p.x)*25.-abs(p.y)*4.5)+exp(-abs(p.y)*25.-abs(p.x)*4.5);
      form+=crossbeam*.71;
    }else if(lane==3. || lane==8. || lane==11.){
      float leaf=exp(-dot(spun*vec2(1.9,.94),spun*vec2(1.9,.94))*5.2);
      form=leaf*.79+aura*.23;
    }else if(lane==6.){
      float rim=(r-.58)*12.;
      float ring=exp(-rim*rim);
      form=ring*.68+.29*aura;
    }else if(lane==10.){
      form=aura*.68 + exp(-length(spun+vec2(.21,.11))*9.)*.29;
    }
    vec3 color=mix(vColor,vec3(1.,.894,.739),.29+.43*core);
    gl_FragColor=vec4(color,form*vSprite.x*(1.-smoothstep(.91,1.,r)));
  }
`

const ringVertex=`
  varying vec2 vRing;
  void main(){vRing=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const ringFragment=`
  uniform float uAlpha,uAge,uBand;
  varying vec2 vRing;
  void main(){
    float a=atan(vRing.y,vRing.x);
    float r=length(vRing);
    float face=.5+.5*sin(a*2.+uAge*.39+uBand*1.38);
    float rake=pow(.5+.5*sin(a*3.-uAge*.89+uBand),5.);
    float ribs=pow(.5+.5*sin(a*144.+uBand),14.);
    vec3 engraved=(r-vec3(.989,.916,.945))*vec3(182.,170.,227.);
    vec3 incision=exp(-engraved*engraved);
    float edge=incision.x+incision.y;
    float seam=incision.z;
    vec3 bronze=vec3(.18,.103,.108);
    vec3 brass=vec3(.76,.47,.233);
    vec3 gilt=vec3(1.,.875,.598);
    vec3 color=mix(bronze,brass,.16+face*.62);
    color=mix(color,gilt,clamp(rake*.59+edge*.65+seam*.23+ribs*.14,0.,1.));
    gl_FragColor=vec4(color,uAlpha*(.68+.20*rake+.079*edge));
  }
`

const toLight=(value:string)=>new Color(value).convertLinearToSRGB()
const palette=eraLights.map(toLight)
const memoryTints=eraLights.map((value,index)=>toLight(value).lerp(toLight(eraReflections[index]),.27))
const random=seededRandom(131313)
const particles=821

export function createFinaleScene(){
  const scene=new Scene()
  const common={
    uAge:{value:0},uView:{value:new Vector2()},uCenter:{value:new Vector2()},
    uRadius:{value:0},uAfter:{value:0},uDensity:{value:1},uPointer:{value:new Vector3()},
  }
  const backgroundGeometry=new PlaneGeometry(2,2)
  const backdropMaterial=new ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,depthTest:false,depthWrite:false,
    transparent:true,
    uniforms:{uAge:common.uAge,uAfter:common.uAfter,uReveal:{value:0},uAspect:{value:1},uCenter:{value:new Vector2(.5,.5)}},
  })
  const sky=new Mesh(backgroundGeometry,backdropMaterial)
  sky.frustumCulled=false
  scene.add(sky)

  const bandGeometry=new RingGeometry(.909,1,144)
  const etching=new BufferGeometry()
  const segments:number[]=[]
  for(let i=0;i<144;i++){
    const a=i*Math.PI/72
    const inner=i%12===0?.955:i%3===0?.965:.976
    segments.push(Math.cos(a)*inner,Math.sin(a)*inner,0,Math.cos(a)*.987,Math.sin(a)*.987,0)
    if(i%12===0) {
      const c=Math.cos(a),s=Math.sin(a)
      for(let k=0;k<4;k++){
        const b=a+k*Math.PI/2
        const next=b+Math.PI/2
        segments.push(c*.924+Math.cos(b)*.015,s*.924+Math.sin(b)*.015,0,c*.924+Math.cos(next)*.015,s*.924+Math.sin(next)*.015,0)
      }
    }
  }
  etching.setAttribute('position',new Float32BufferAttribute(segments,3))
  const rings=Array.from({length:6},(_,i)=>{
    const group=new Group()
    const material=new ShaderMaterial({
      vertexShader:ringVertex,fragmentShader:ringFragment,transparent:true,depthTest:true,
      depthWrite:true,side:DoubleSide,forceSinglePass:true,
      uniforms:{uAge:common.uAge,uAlpha:{value:0},uBand:{value:i}},
    })
    const ring=new Mesh(bandGeometry,material)
    ring.renderOrder=1+i*.17
    const strokes=new LineBasicMaterial({color:'#eab96b',transparent:true,depthTest:false,depthWrite:false})
    const marks=new LineSegments(etching,strokes)
    marks.renderOrder=ring.renderOrder+.008
    marks.position.z=.2
    group.add(ring,marks)
    scene.add(group)
    return {group,material,strokes}
  })

  const ribbonShape=new PlaneGeometry(2,2,144,9)
  const lane=new Float32Array(16*4),tints=new Float32Array(16*3)
  const afterColors=['#d49862','#8c88d8','#627ebc','#b16eac'].map(hex=>new Color(hex).convertLinearToSRGB())
  for(let i=0;i<16;i++){
    lane.set([i,random(),random(),random()],i*4)
    const c=i<12?memoryTints[i]:afterColors[i-12]
    tints.set([c.r,c.g,c.b],i*3)
  }
  ribbonShape.setAttribute('aLane',new InstancedBufferAttribute(lane,4))
  ribbonShape.setAttribute('aColor',new InstancedBufferAttribute(tints,3))
  const threadsMaterial=new ShaderMaterial({
    vertexShader:threadVertex,fragmentShader:threadFragment,transparent:true,depthTest:true,depthWrite:false,
    side:DoubleSide,forceSinglePass:true,blending:AdditiveBlending,uniforms:common,
  })
  const threads=new InstancedMesh(ribbonShape,threadsMaterial,16)
  threads.frustumCulled=false
  threads.renderOrder=2.9
  scene.add(threads)

  const cloud=new BufferGeometry()
  const points=new Float32Array(particles*4),colors=new Float32Array(particles*3)
  for(let i=0;i<particles;i++){
    const era=Math.floor(i/3)%palette.length
    const lane=i%3===0?12+era:era
    const c=i%2===0?palette[era]:memoryTints[era]
    points.set([lane,random(),random(),random()],i*4)
    colors.set([c.r,c.g,c.b],i*3)
  }
  cloud.setAttribute('position',new Float32BufferAttribute(new Float32Array(particles*3),3))
  cloud.setAttribute('aMote',new Float32BufferAttribute(points,4))
  cloud.setAttribute('aColor',new Float32BufferAttribute(colors,3))
  const stellarMaterial=new ShaderMaterial({
    vertexShader:moteVertex,fragmentShader:moteFragment,transparent:true,depthTest:false,depthWrite:false,
    blending:AdditiveBlending,uniforms:common,
  })
  const dust=new Points(cloud,stellarMaterial)
  dust.frustumCulled=false
  dust.renderOrder=3.06
  scene.add(dust)

  function paint(frame:StageFrame, age:number, density:number){
    const {view:{width,height},dial,pointer}=frame
    const after=smooth(5.22,7.34,age)
    const dialX=dial.x||width*.5, dialY=dial.y||height*.54
    const centerX=dialX+(width*.5-dialX)*after
    const centerY=dialY+(height*.52-dialY)*after
    const lens=(dial.radius||Math.min(width,height)*.29)*(1+.10*smooth(2.35,4.08,age))
    common.uAge.value=age
    common.uView.value.set(width,height)
    common.uCenter.value.set(centerX,centerY)
    common.uRadius.value=lens
    common.uAfter.value=after
    common.uDensity.value=density
    common.uPointer.value.set(pointer.x*width,(1-pointer.y)*height,pointer.strength)
    backdropMaterial.uniforms.uReveal.value=smooth(.64,1.34,age)
    backdropMaterial.uniforms.uAspect.value=width/height
    backdropMaterial.uniforms.uCenter.value.set(centerX/width,centerY/height)
    cloud.setDrawRange(0,width<690||density<.85?495:particles)
    const rotate=smooth(.82,3.87,age)
    const split=smooth(.86,2.92,age)
    const pull=smooth(3.89,5.85,age)
    const awake=smooth(.73,1.50,age)
    for(let i=0;i<rings.length;i++){
      const {group,material,strokes}=rings[i]
      const radius=lens*(1-i*.139)
      const side=i%2===0?1:-1
      const eye=rotate*(i-.8)*.15
      const fade=1-smooth(4.32+i*.07,6.25+i*.05,age)
      material.depthWrite=fade>.27
      material.uniforms.uAlpha.value=awake*fade*(1-i*.056)
      group.visible=fade>.003
      group.position.set(dialX+split*side*lens*.094*i, dialY+Math.sin(i*.91)*lens*.11*split,
        (i-2.5)*31*split)
      group.rotation.set(eye+Math.sin(age*.54+i)*.14*rotate,-eye*.64,-.061*i + side*rotate*(.27+i*.17))
      group.scale.setScalar(radius*(1+split*i*.086-pull*.31))
      strokes.opacity=awake*fade*.75
    }
  }

  return { scene,paint,dispose(){
    backgroundGeometry.dispose();backdropMaterial.dispose();bandGeometry.dispose();etching.dispose()
    for(const ring of rings){ring.material.dispose();ring.strokes.dispose()}
    ribbonShape.dispose();threadsMaterial.dispose();threads.dispose();cloud.dispose();stellarMaterial.dispose()
    scene.clear()
  }}
}
