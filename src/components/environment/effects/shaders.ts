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
  uniform float uTime, uAspect, uMix, uFrom, uTo, uPresence, uPerformer, uIntroLight, uAurora;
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
      float dawn=gaussian(uv.x-.24,.37)*gaussian(uv.y-.27+.14*sin(uv.x*11.),.23);
      float undergrowth=smoothstep(.24,.8,mist)*low;
      return vec4(mix(vec3(.24,.48,.42),vec3(.97,.82,.40),dawn*mist),undergrowth*.62+dawn*.095);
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
      float dusk=gaussian(uv.y-.24+.17*sin(uv.x*6.1+t*.12),.28);
      return vec4(mix(vec3(.32,.047,.155),vec3(.83,.32,.20),mist),dusk*(.19+.35*mist));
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
      float wisp=gaussian(uv.y-.28-.21*sin(uv.x*9.-t*.18)-mist*.075,.19);
      float gorge=gaussian(uv.x-.77,.33)*gaussian(uv.y-.34,.39);
      vec3 smoke=mix(vec3(.08,.15,.15),vec3(.46,.62,.55),mist*.74+gorge*.14);
      return vec4(smoke,smoothstep(.19,.79,mist)*(.48*wisp+.16*low)+gorge*.16);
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
      vec2 warping=flow(p*3.4,t*.30)*(.31+.18*presence);
      float veins=grainField((p+warping)*8.4+vec2(-t*.09,t*.085));
      float branch=pow(1.-min(1.,abs(veins-.48)*5.7),2.6)*(.21+.38*mist);
      vec2 left=(uv-vec2(.01,.47))*vec2(2.1,1.2);
      vec2 right=(uv-vec2(1.06,.73))*vec2(2.0,1.4);
      float pooling=gaussian(length(left+warping*.49),.56)+gaussian(length(right-warping*.43),.54);
      float liquid=pooling*(.28+.46*mist+.72*branch)+presence*.08;
      float edge=smoothstep(.29,.48,liquid)-smoothstep(.50,.74,liquid);
      float bloom=smoothstep(.25,.57,liquid)*(.69+.30*presence);
      return vec4(mix(vec3(.048,.055,.072),vec3(.34,.36,.39),edge*.83),bloom*.94);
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
    if(uPerformer==1.||uPerformer==4.) {
      float radius=length((vUv-uDial.xy)*vec2(uAspect,1.));
      alpha*=smoothstep(uDial.z-.001,uDial.z+.004,radius);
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
