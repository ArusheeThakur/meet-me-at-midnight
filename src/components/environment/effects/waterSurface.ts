import { fieldNoise } from './stageFrame'

export const oceanVertex = `
  uniform vec2 uView;
  uniform vec3 uDial, uRipple;
  uniform vec4 uEvent;
  uniform float uTime, uTide, uWake;
  varying vec3 vWorld, vScreen;
  varying vec2 vWater;
  varying vec4 vSurf;
  ${fieldNoise}

  void gerstner(inout vec3 point, vec2 p, vec2 direction,
                float frequency, float height, float speed, float steepness) {
    float phase=dot(p,direction)*frequency-uTime*speed;
    point.xz+=direction*(height*steepness*cos(phase));
    point.y+=height*sin(phase);
  }

  void main() {
    float aspect=uView.x/uView.y;
    float d=uv.y;
    float spread=mix(.66,1.27,d);
    float x=(uv.x-.5)*aspect*2.1*spread;
    vec2 water=vec2(x,d*1.47);
    float swell=mix(.68,1.26,valueNoise(vec2(x*2.4+uTime*.13,d*3.1)));
    float amplitude=mix(.23,1.,smoothstep(.02,.82,d))*uTide*swell;
    vec3 surface=vec3(water.x,0.,water.y);
    gerstner(surface,water,vec2(.24,.971),14.2,.024*amplitude,1.76,.64);
    gerstner(surface,water,vec2(-.46,.888),22.5,.018*amplitude,2.22,.75);
    gerstner(surface,water,vec2(.62,.785),35.,.011*amplitude,2.91,.52);
    gerstner(surface,water,vec2(-.28,.96),56.,.0045*amplitude,3.76,.48);
    gerstner(surface,water,vec2(.87,.493),9.3,.011*amplitude,1.18,.56);

    vec3 ripples=surface-vec3(water.x,0.,water.y);

    // The swell splits into two shoulders where it reaches the dial. Its lip
    // bends in depth as it pitches forward and turns into a wider wash.
    float across=(x+.5*aspect-uDial.x)/max(.10,uDial.z);
    float offset=.069*sin(x*4.15+uEvent.w*6.2)+.018*sin(x*11.7-uEvent.w);
    float q=d-(uEvent.z+offset);
    float mass=gaussian(q,q<0.?.186:.117+.064*uWake);
    float lip=gaussian(q-.024,.047+.018*uWake);
    float shoulder=gaussian(across+.64,1.43)*(.78+.19*sin(uEvent.w*6.));
    shoulder+=gaussian(across-.72,1.24)*(.52+.18*sin(uEvent.w*9.));
    float wall=(.13+.87*min(1.,shoulder))*(.87+.13*swell);
    float diversion=1.-gaussian(across,.52)*uEvent.y*.56;
    float pitch=lip*uEvent.y*wall*diversion;
    surface.x-=gaussian(across+.48,1.46)*pitch*.052;
    surface.x+=across*gaussian(across,.92)*pitch*.043;
    surface.z+=pitch*.167;
    surface.y*=1.-wall*lip*uEvent.y*.62;
    surface.y+=uEvent.x*(mass*.79+lip*.27)*wall*diversion;
    surface.y-=pitch*.09*smoothstep(.026,.096,q);
    surface.y+=uWake*mass*.023*wall*valueNoise(vec2(x*24.,d*14.-uTime*.35));

    // Project the compressed distance field on a monotonic screen grid.
    // The curled world normal remains intact even when the face rolls over.
    float xp=x+.5*aspect+ripples.x*.19;
    float rise=min(uEvent.x*.53,max(.065,uDial.y-uDial.z*.45-.355));
    float raised=rise*wall*(1.-smoothstep(0.,.52,d))*(.68+.32*diversion);
    float face=gaussian(q,.185)*min(.074,uEvent.x*.27)*wall;
    float yp=.365-.53*d+raised+face+ripples.y*.27-(1.-uTide)*.48;
    if(uRipple.z<1.4) {
      float dist=length(vec2(xp,yp)-uRipple.xy);
      float ring=gaussian(dist-uRipple.z*.22,.037);
      yp+=ring*sin(dist*152.-uRipple.z*13.)*.010*(1.-uRipple.z/1.4);
    }
    vWorld=surface;
    vScreen=vec3(xp,yp,across);
    vWater=water;
    vSurf=vec4(d,lip*wall*diversion,mass*wall,pitch);
    gl_Position=vec4(2.*xp/aspect-1.,2.*yp-1.,mix(.62,-.62,d)-pitch*.12,1.);
  }
`

export const oceanFragment = `
  uniform vec2 uView;
  uniform vec3 uDial;
  uniform vec4 uEvent;
  uniform float uTime, uTide, uWake;
  varying vec3 vWorld, vScreen;
  varying vec2 vWater;
  varying vec4 vSurf;
  ${fieldNoise}

  void main() {
    float d=vSurf.x;
    vec2 detail=vWater*vec2(36.,27.);
    float warp=grainField(detail*.27+vec2(uTime*.18,-uTime*.34));
    vec2 advect=detail+vec2(warp*3.2,warp*2.3-uTime*1.35);
    float chop=grainField(advect);
    float fine=valueNoise(advect*2.4+vec2(uTime*.27,uTime*.73));
    vec3 normal=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
    normal=normalize(normal+vec3((chop-.5)*.26,0.,(fine-.5)*.31));
    vec3 eye=normalize(vec3(-vWorld.x*.31,mix(.17,.80,d),.93));
    vec3 sun=normalize(vec3(.46,.39,-.79));
    vec3 halfRay=normalize(eye+sun);
    float fresnel=pow(1.-clamp(abs(dot(eye,normal)),0.,1.),3.5);
    float reflection=max(dot(normal,halfRay),0.);
    float glint=pow(reflection,31.)*(.31+.69*pow(chop,1.5));
    float warmth=gaussian(vScreen.x/uView.x*uView.y-.78,.37);
    float caustic=pow(1.-abs(2.*fine-1.),8.)*chop;
    float transmitted=pow(max(0.,dot(normal,vec3(.21,.69,-.69))),2.)
      *(.24+.76*chop);

    vec3 shadow=vec3(.144,.399,.492);
    vec3 jade=vec3(.24,.64,.674);
    vec3 shallow=vec3(.55,.79,.827);
    vec3 sky=vec3(.71,.859,.894);
    vec3 ivory=vec3(1.,.973,.87);
    vec3 water=mix(shadow,jade,clamp(.34+normal.y*.23+transmitted*.55,0.,1.));
    water=mix(water,shallow,.17+caustic*.22+vSurf.w*.68);
    water=mix(water,mix(sky,ivory,warmth*.36),fresnel*.66);
    water=mix(water,ivory,glint*(.31+.34*warmth)
      +pow(reflection,5.)*.11*warmth);

    float lace=1.-smoothstep(.021,.15,abs(grainField(advect*.78+warp*1.3)-.51));
    float flecks=smoothstep(.41,.73,chop+.08*fine);
    float slope=gaussian(normal.y-.72,.27)*smoothstep(.02,.47,-normal.z);
    float waveTips=slope*pow(flecks,1.7)*mix(.17,.60,smoothstep(.05,.88,d));
    float breaking=smoothstep(.25,.81,vSurf.y*(.57+warp*.83))*uEvent.y;
    float overrun=vSurf.z*uWake;
    float tumble=breaking*(.36+.64*flecks)+overrun*(.59*lace+.26*flecks);
    float cap=clamp(waveTips+tumble,0.,1.);
    float rim=distance(vScreen.xy,uDial.xy)-uDial.z;
    float bottom=1.-smoothstep(-.54,-.29,(vScreen.y-uDial.y)/uDial.z);
    float collision=gaussian(rim,.014+warp*.019)*bottom
      *uWake*smoothstep(.16,.57,vSurf.z)*(.25+.75*flecks);
    float white=clamp(cap+collision*.85,0.,.98);
    water=mix(water,mix(vec3(.81,.928,.927),vec3(1.,.991,.94),chop),white*.91);
    float distanceMist=1.-smoothstep(.0,.28,d);
    water=mix(water,vec3(.755,.868,.881),distanceMist*.71);

    // Most water travels behind the dial. A narrow low section of the
    // breaking shoulder and its foam can spill over the outer rim.
    float outside=smoothstep(-.005,.006,rim);
    float spill=smoothstep(-.069,-.006,rim) * bottom
      * smoothstep(.23,.73,tumble+collision*.78) * .68;
    float visibility=outside+(1.-outside)*spill;
    if(visibility<.004) discard;
    float edge=smoothstep(.002,.063+distanceMist*.021,d);
    float alpha=(.58+.22*d+fresnel*.13+white*.24)*edge*visibility;
    gl_FragColor=vec4(water,min(.97,alpha)*smoothstep(.015,.39,uTide));
  }
`
