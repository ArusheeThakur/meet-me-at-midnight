import { fieldNoise } from './stageFrame'

export const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

export const atmosphereFragment = `
  varying vec2 vUv;
  uniform float uTime, uAspect, uMix, uFrom, uTo, uPresence, uPerformer, uIntroLight, uAurora, uMeadowDial;
  uniform vec3 uPointer, uDial;
  ${fieldNoise}

  vec2 flow(vec2 p,float t) {
    return vec2(valueNoise(p+vec2(t*.21,7.8)),valueNoise(p.yx+vec2(9.3,-t*.18)))-.5;
  }

  float cone(vec2 p, vec2 origin, float aim, float width) {
    vec2 delta=p-origin;
    float fall=clamp(-delta.y,0.,1.5);
    return gaussian(delta.x - aim*fall,width*(.37+fall))
      *smoothstep(0.,.15,fall)*(1.-smoothstep(.52,1.27,fall));
  }

  vec4 atmosphere(float era,vec2 uv) {
    float t=uTime;
    float presence=era==uPerformer ? uPresence : 0.;
    float phone=smoothstep(.65,1.25,uAspect);
    vec2 wander=(uPointer.xy-.5)*uPointer.z*.035;
    vec2 p=vec2((uv.x+wander.x)*uAspect,uv.y+wander.y);
    vec2 q=p*vec2(4.1,5.6)+vec2(.035*t,-.025*t);
    float mist=grainField(q+1.72*flow(q*.58,t*.28));
    float low=gaussian(uv.y-.19,.30);

    if (era==0.) {
      vec2 sun=vec2(uAspect*.21,1.025);
      float current=(valueNoise(vec2(t*.089,39.))- .5)*.17;
      float bough=grainField(vec2(atan(p.x-sun.x,sun.y-p.y)*17.1, t*.039));
      float shafts=cone(p,sun,.31+current,.076)+cone(p,sun,.71+current,.11)*.64
        +cone(p,sun,-.16+current,.061)*.39+cone(p,sun,1.21+current,.16)*.24;
      float morning=gaussian(length((p-sun)*vec2(.87,.72)),.58);
      float light=morning*.255+shafts*(.12+.29*bough);
      float drift=grainField(p*vec2(3.9,13.6)+vec2(t*.031,-t*.052));
      float banks=gaussian(uv.y-.235+.049*sin(p.x*4.4+t*.16),.061+.102*mist);
      float grassFog=banks*(.075+.31*drift)+low*mist*.069;
      vec3 dew=mix(vec3(.29,.57,.51),vec3(.73,.79,.55),bough*.7+mist*.18);
      vec3 amber=mix(vec3(.87,.72,.41),vec3(1.,.91,.69),morning*.57+bough*.14);
      return vec4(mix(dew,amber,light/max(.001,light+grassFog)),light+grassFog);
    }

    if (era==1.) {
      vec2 origin=vec2(uAspect*.215,1.055);
      float shift=.12*(valueNoise(vec2(t*.13,21.))-.5);
      float rays=cone(p,origin,.67+shift,.12)+cone(p,origin,.27+shift,.069)*.53
                 +cone(p,origin,-.15+shift,.095)*.34;
      float shiver=grainField(vec2(atan(p.x-origin.x,origin.y-p.y)*37.-t*.17,t*.115));
      float sun=gaussian(length((p-origin)*vec2(1.,.78)),.61);
      float nimbus=gaussian(uv.x-.51,.41)*gaussian(uv.y-.55,.36);
      float mistBank=gaussian(uv.y-.22-.069*sin(uv.x*6.-.1*t),.13+mist*.094);
      float swell=smoothstep(.47,.94,valueNoise(vec2(t*.105,5.))) * .085;
      float haze=mistBank*mist*(.20+.18*(1.-presence));
      return vec4(mix(vec3(.89,.70,.51),vec3(1.,.93,.79),shiver*.65+nimbus*.25),
        rays*shiver*.41 + sun*.11 + nimbus*(.065+swell)+haze);
    }

    if (era==2.) {
      float gardenLight=gaussian(uv.x-.51,.30)*gaussian(uv.y-.32,.24);
      float veil=gaussian(uv.y-.30-.072*sin(uv.x*5.1+t*.12),.122+mist*.085);
      float lace=pow(mist,1.55)*veil*(.68+.32*grainField(q*1.46+t*.10));
      const vec3 plum=vec3(.32,.18,.49);
      vec3 glow=mix(vec3(.57,.38,.69),vec3(1.,.77,.63),gardenLight*.76+.21*mist);
      float handoff=1.-smoothstep(.06,.87,presence);
      return vec4(mix(plum,glow,.53+gardenLight*.42),lace*(.37+.37*handoff)+gardenLight*(.09+.075*mist));
    }

    if (era==3.) {
      vec2 sun=vec2(uAspect*.13,1.065);
      float shafts=cone(p,sun,.65,.18)*.29+cone(p,sun,.26,.072)*.12;
      float amber=gaussian(length((p-sun)*vec2(.78,.72)),.54)*.45;
      float textile=gaussian(uv.y-.26+.15*sin(uv.x*5.2+t*.087),.26)*mist;
      float breath=grainField(p*vec2(6.4,4.1)+vec2(t*.031,0.));
      vec3 tapestry=mix(vec3(.30,.061,.16),vec3(.86,.44,.26),clamp(amber+shafts*1.31+breath*.26,0.,1.));
      return vec4(tapestry,amber*.44+shafts*(.37+.63*breath)+textile*.29);
    }

    if (era==4.) {
      vec2 cloudUV=vec2(uv.x*uAspect*2.35-t*.015,uv.y*9.9);
      float clouds=grainField(cloudUV+2.1*flow(cloudUV*.49,t*.16));
      float high=smoothstep(.38,.77,clouds)*gaussian(uv.y-.76+.085*uv.x,.28);
      float light=gaussian(uv.x-.79,.26)*gaussian(uv.y-.62,.38);
      float glare=gaussian(uv.y-.369+.013*mist,.101)*mist;
      float cool=smoothstep(.0,.64,uv.x);
      vec3 haze=mix(vec3(.81,.914,.942),vec3(1.,.953,.855),light*.69+cool*.16);
      return vec4(haze,high*.30+glare*(.45-presence*.17)+light*.25);
    }

    if (era==5.) {
      vec2 shear=flow(p*3.44+vec2(13.,8.),t*.049);
      vec2 deep=p*vec2(4.8,9.3)+shear*1.66+vec2(t*.064,-t*.026);
      vec2 near=p*vec2(8.3,12.6)+vec2(-t*.082,t*.034)+1.34*flow(p*4.6,t*.092);
      float drift=grainField(deep);
      float curls=grainField(near+vec2(drift*1.9,-drift*.71));
      float floorMist=gaussian(uv.y-.20-.057*sin(uv.x*8.1+t*.11),.123+drift*.12);
      float backMist=gaussian(uv.y-.58+.13*sin(uv.x*5.6-t*.09),.21);
      float edge=gaussian(uv.x-.82,.36)*gaussian(uv.y-.43,.28);
      float minute=mod(t+11.8,26.7);
      float distant=smoothstep(10.9,11.36,minute)*(1.-smoothstep(11.38,12.2,minute));
      distant*=gaussian(uv.x-.835,.087)*gaussian(uv.y-.67,.18);
      float filament=gaussian(uv.x-(.841+.020*sin(uv.y*35.)),.006)
        *gaussian(uv.y-.70,.068)*distant;
      vec3 smoke=mix(vec3(.043,.059,.062),vec3(.42,.54,.50),edge*.45+drift*.40+distant*.55);
      float alpha=floorMist*smoothstep(.27,.80,curls)*.69+backMist*drift*.18+edge*.14;
      return vec4(mix(smoke,vec3(.62,.72,.72),distant*.19+filament*.42),alpha+distant*.14+filament*.10);
    }

    if (era==6.) {
      float folds=gaussian(uv.y-.29-.30*uv.x-.23*sin(uv.x*5.3+t*.115),.235);
      float pink=gaussian(uv.x-.15,.47)*gaussian(uv.y-.70,.31);
      float silk=folds*smoothstep(.12,.84,mist);
      vec3 pearl=mix(vec3(.96,.71,.78),vec3(.66,.84,.99),smoothstep(.23,.81,uv.x+mist*.27));
      return vec4(mix(pearl,vec3(1.,.94,.84),pink*.48),silk*.56+pink*.19);
    }

    if (era==7.) {
      float bed=gaussian(uv.y-.23-.045*sin(uv.x*5.1+t*.21),.10+mist*.12);
      float high=gaussian(uv.y-.56-.15*sin(uv.x*3.1+t*.08),.13+mist*.08);
      float vapor=grainField(q*vec2(1.3,1.83)+t*.13);
      return vec4(mix(vec3(.46,.60,.57),vec3(.76,.81,.74),mist),bed*mist*.82+high*vapor*.33);
    }

    if (era==8.) {
      float clearing=mix(.08,.29,phone);
      vec2 origin=vec2(uAspect*clearing,1.015);
      float sway=.041*sin(t*.19)+.028*valueNoise(vec2(t*.13,2.4));
      float ray=cone(p,origin,.52+sway,.117);
      ray+=.66*cone(p,origin,.28+sway,.072);
      ray+=.38*cone(p,origin,.76+sway,.047);
      float shadowAngle=atan(p.x-origin.x,origin.y-p.y);
      float leaves=grainField(vec2(shadowAngle*22.+t*.096,t*.047+12.2));
      float sunlight=ray*(.21+.51*leaves)*smoothstep(.18,.77,uv.y);
      float distanceMist=gaussian(uv.y-.31-.075*sin(uv.x*4.1+t*.17),.18)*
        gaussian(uv.x-.45,.37)*mist;
      float veil=distanceMist*(.19+.42*(1.-smoothstep(.04,.91,presence)));
      vec3 autumn=mix(vec3(.79,.45,.24),vec3(1.,.88,.61),clamp(sunlight*1.6+mist*.29,0.,1.));
      return vec4(autumn,clamp(sunlight*.46+veil,0.,.49));
    }

    if (era==9.) {
      vec2 clouds=p*vec2(3.7,7.2);
      vec2 shear=flow(clouds*.39,t*.16)*3.2;
      float high=grainField(clouds+shear+vec2(.021*t,-.013*t));
      float deep=grainField(clouds*.69-shear*.38+vec2(-.011*t,.008*t));
      float density=smoothstep(.31,.82,high*.73+deep*.34);
      float band=gaussian(uv.y-.47-.23*sin(uv.x*3.72-.12),.25);
      float backlight=gaussian(uv.x-.53,.43)*gaussian(uv.y-.55,.40);
      vec3 shade=mix(vec3(.17,.20,.39),vec3(.58,.45,.76),density*.49+backlight*.28);
      return vec4(shade+vec3(.11,.071,.18)*uAurora*deep,
        density*band*.29+backlight*(.035+.045*deep+.076*uAurora));
    }

    if (era==10.) {
      vec2 warp=flow(p*3.76,t*.12)*.36;
      float tide=valueNoise(vec2(t*.069,9.6));
      vec2 l=(uv-vec2(-.03,.45))*vec2(2.02,1.42)+warp*.80;
      vec2 r=(uv-vec2(1.05,.65))*vec2(2.25,1.29)+warp*.97;
      float pool=gaussian(length(l),.38+tide*.24)+gaussian(length(r),.41+(1.-tide)*.19);
      vec2 veins=(p+warp)*vec2(10.8,13.4)+vec2(-t*.046,t*.039);
      float membrane=grainField(veins);
      float fibers=1.-smoothstep(.017,.155,abs(membrane-.46));
      float small=grainField(veins*2.14+flow(veins*.38,t*.13)*1.38);
      float ink=pool*(.28+.51*mist+.42*fibers)+presence*.032;
      float push=smoothstep(.22,.54,ink);
      float tendril=smoothstep(.19,.40,ink)*(1.-smoothstep(.48,.74,ink))
        *fibers*(.11+small*.38);
      float sepia=gaussian(uv.x-.50,.33)*gaussian(uv.y-.34,.27);
      vec3 pigment=mix(vec3(.052,.054,.066),vec3(.35,.33,.32),small*.27+tendril*.62+sepia*.13);
      return vec4(pigment,clamp(push*(.49+.35*presence)+tendril+sepia*.095,0.,.88));
    }

    float beam1=cone(p,vec2(uAspect*.16,1.05),.57,.15);
    float beam2=cone(p,vec2(uAspect*.82,1.05),-.35,.17);
    float beam3=cone(p,vec2(uAspect*.63,1.13),sin(.19*t)*.31+.09,.106);
    float cues=smoothstep(.2,.84,presence+.20);
    float light=beam1*.31+beam2*(.14+.17*sin(t*.57)*sin(t*.57))
      +beam3*cues*.24;
    float marquee=gaussian(uv.y-.11,.075)*pow(.5+.5*sin(uv.x*max(130.,230.*phone)),16.);
    return vec4(mix(vec3(.89,.50,.26),vec3(1.,.90,.58),mist*.54+marquee*.44),
      (light*(.37+.63*mist)+marquee*.20)*(.62+.38*cues));
  }

  void main() {
    vec4 a=vec4(0.), b=vec4(0.);
    if (uMix<.998) a=atmosphere(uFrom,vUv);
    if (uMix>.002) b=atmosphere(uTo,vUv);
    float alpha=mix(a.a,b.a,uMix);
    vec3 color=mix(a.rgb*a.a,b.rgb*b.a,uMix)/max(.0001,alpha);
    if(uPerformer<0. && uFrom!=uTo) {
      float handoff=sin(uMix*3.14159);
      float paper=grainField(vUv*vec2(9.3,5.0)+vec2(uTime*.041,-uTime*.062));
      float veil=gaussian(vUv.y-.27+.13*paper,.23)*handoff*.12;
      color=mix(color,vec3(.77,.69,.58),veil*.56);
      alpha+=veil;
    }
    if(uPerformer==1.||uPerformer==4.) {
      float radius=length((vUv-uDial.xy)*vec2(uAspect,1.));
      alpha*=smoothstep(uDial.z-.001,uDial.z+.004,radius);
    }
    if(uMeadowDial>.001) {
      float radius=length((vUv-uDial.xy)*vec2(uAspect,1.));
      alpha*=mix(1.,smoothstep(uDial.z-.002,uDial.z+.009,radius),uMeadowDial);
    }
    gl_FragColor=vec4(color,alpha*uIntroLight);
  }
`

export const bubbleVertex = `
  attribute vec3 bOptics;
  varying vec2 vBubble;
  varying vec3 vOptics;
  void main() {
    vBubble = uv*2.0-1.0;
    vOptics = bOptics;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0);
  }
`

export const bubbleFragment = `
  uniform float uTime;
  varying vec2 vBubble;
  varying vec3 vOptics;
  ${fieldNoise}
  void main() {
    float t=uTime*.39+vOptics.y*.27;
    vec2 p=vBubble;
    float polar=atan(p.y,p.x);
    float ripple=.013*sin(3.*polar+t)+.009*sin(5.*polar-t*.71)+.007*cos(polar*8.+t*.51);
    p*=1.018+ripple;
    float r=length(p);
    if (r>1.) discard;
    float z=sqrt(max(0.,1.-dot(p,p)));
    vec3 normal=vec3(p,z);
    float edge=1.-smoothstep(.976,1.,r);
    float film=grainField(p*2.7+vec2(t*.15,-t*.09))+
      .43*sin(p.y*5.+polar+t*.72)+.19*cos(6.*polar-2.4*z-t*.46);
    float thickness=(.91+.64*film)/(1.+.71*z)+.2*sin(polar+t*.36);
    vec3 interference=.58+.36*cos(6.283*(thickness+vec3(.01,.307,.618)));
    vec3 prism=mix(interference,vec3(.86,.73,.91),.24);
    float shell=pow(1.-z,2.19);
    float reflected=pow(max(dot(normal,normalize(vec3(-.48,.62,.43))),0.),19.);
    float bounce=pow(max(dot(normal,normalize(vec3(.57,-.56,.28))),0.),27.);
    float arc=gaussian(r-.867-.026*cos(polar+t),.055)*smoothstep(.23,.92,cos(polar-2.17));
    float lip=gaussian(r-.977,.019)*(.41+.53*pow(.5+.5*cos(polar-2.05),2.));
    float gleam=gaussian(p.x+.37+.024*sin(t*.65),.077)*gaussian(p.y-.56,.052);
    float pearl=clamp(reflected*.89+bounce*.42+arc*.58+gleam+lip*.48,0.,1.);
    float tint=(.06+.24*film)*gaussian(r-.70,.21)*(.45+.55*vOptics.z);
    vec3 glass=mix(prism,vec3(1.,.977,.963),pearl*.9);
    float alpha=clamp(.008+tint+shell*.67+lip*.38+pearl*.73,0.,1.);
    gl_FragColor=vec4(glass,alpha*edge*vOptics.x);
  }
`
