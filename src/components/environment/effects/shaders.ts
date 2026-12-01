export const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

export const atmosphereFragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform float uMix;
  uniform float uFrom;
  uniform float uTo;
  uniform float uWaterReveal;
  uniform float uSurge;
  uniform vec3 uImpulse;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 a = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(a), hash(a+vec2(1.,0.)), f.x), mix(hash(a+vec2(0.,1.)), hash(a+1.), f.x), f.y);
  }
  float field(vec2 p) {
    float n = .57 * noise(p);
    p = mat2(1.63,1.19,-1.19,1.63)*p + 13.1;
    n += .27*noise(p);
    p = mat2(1.5,-1.27,1.27,1.5)*p - 7.3;
    return n + .13 * noise(p);
  }
  float band(float value, float center, float width) {
    return exp(-pow((value-center)/width, 2.0));
  }
  vec2 wind(vec2 p, float t) {
    return vec2(noise(p+vec2(0.31*t,7.8)),noise(p.yx+vec2(9.3,-0.23*t))) - .5;
  }
  vec4 ocean(vec2 uv, float t) {
    if (uWaterReveal < .002) return vec4(0.);
    float front = band(uv.x,.38+.037*sin(t*1.2),.29);
    float surge = front*uSurge;
    float crosswind = noise(vec2(uv.x*12.-t*.19,t*.26));
    float shore = .28*uWaterReveal + .013*sin(7.4*uv.x+.48*t) + .010*sin(17.*uv.x-.63*t)
      + .21*surge + (crosswind-.5)*(.019+.037*surge);
    float envelope = (1.0-smoothstep(shore-.063,shore+.012,uv.y))*smoothstep(0.,.18,uWaterReveal);
    if (envelope < .002) return vec4(0.);
    float d = 1.0 / max(.077, shore - uv.y + .081);
    vec2 q = vec2((uv.x-.48)*uAspect*d, d*.73);
    vec2 current = q*.84 + vec2(-.07*t,.10*t);
    float texture = field(current + .62 * wind(current*.52,t*.22));
    float swell = sin(q.y*4.2+q.x*.64+t*1.13+texture*1.75);
    float chop = sin(q.x*4.2-q.y*2.7-t*1.38) * .32 + sin(q.x*1.7+q.y*6.1+t*.91)*.22;
    float crest = swell + chop + texture*.77;
    float grain = noise(q*5.6+vec2(-t*.15,t*.38));
    vec2 shoreFlow = vec2(uv.x*uAspect*24.-t*.34,(uv.y-shore)*39.+t*.18);
    float surf = field(shoreFlow + .82*wind(shoreFlow*.42,t*.57));
    float cap = band(uv.y,shore-.013-.024*surf,.016+.014*surge)
      * smoothstep(.28,.72,surf+grain*.19)*(.47+1.04*surge);
    float lacing = smoothstep(1.08,1.54,crest) * smoothstep(.4,.78,texture*.72+grain*.35);
    float foam = min(1.,max(cap,lacing));
    float shadow = band(uv.y,shore-.048,.028)*(.22+.54*surf)*surge;
    float sunlight = exp(-pow((uv.x-.715+.016*sin(q.y+t*.7))/.21,2.0));
    float shine = sunlight*smoothstep(.51,1.52,crest)*(.25+.75*texture);
    vec3 water = mix(vec3(.28,.52,.61),vec3(.60,.79,.83),.42+.23*swell+.27*texture);
    water = mix(water,vec3(.225,.465,.565),shadow*.62);
    water = mix(water,vec3(.99,.947,.825),min(.89,shine*.64+foam*.93));
    float ring = 0.0;
    if (uImpulse.z < 1.25) {
      vec2 delta = (uv-uImpulse.xy)*vec2(uAspect,1.);
      float dist = length(delta);
      float radius = .025 + uImpulse.z*.115;
      ring = (band(dist,radius,.007) + .42*band(dist,radius*.74,.005)) * pow(1.0-uImpulse.z/1.25,2.);
    }
    water = mix(water,vec3(.91,.99,1.),ring*.7);
    float margin = smoothstep(.01,.11,uv.x) * (1.0-smoothstep(.97,1.,uv.x));
    return vec4(water, envelope*margin*(.43+foam*.48+shine*.12+ring*.27));
  }

  vec4 atmosphere(float era, vec2 uv) {
    float t = uTime;
    vec2 p = vec2(uv.x * uAspect,uv.y);
    if (era == 4.) return ocean(uv,t);

    if (era == 9.) {
      vec2 q = p * vec2(3.1,4.9) + vec2(.026*t,-.021*t);
      float mist = field(q + 1.82*wind(q*.55,t*.28));
      float tail = band(uv.y,.34+.26*uv.x+.095*sin(uv.x*7.2-t*.063),.23);
      float cloud = smoothstep(.33,.81,mist) * tail;
      return vec4(mix(vec3(.25,.21,.52),vec3(.66,.49,.83),mist),cloud*.34);
    }

    if (era == 6.) {
      float nacre = band(uv.y,.41+.22*uv.x+.11*sin(6.28*uv.x+t*.15),.20);
      vec3 color = mix(vec3(.87,.72,.93),vec3(.74,.95,1.),.5+.5*sin(uv.x*6.0+t*.27));
      return vec4(color,nacre*field(p*4.+vec2(.044*t,0.))*.18);
    }

    return vec4(0.);
  }

  void main() {
    vec4 a = vec4(0.);
    vec4 b = vec4(0.);
    if (uMix < .998) a = atmosphere(uFrom,vUv);
    if (uMix > .002) b = atmosphere(uTo,vUv);
    float strength = mix(a.a,b.a,uMix);
    vec3 color = mix(a.rgb*a.a,b.rgb*b.a,uMix) / max(.0001,strength);
    gl_FragColor = vec4(color,strength);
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
  void main() {
    vec2 p = vBubble;
    float radius = length(p);
    if (radius > 1.0) discard;
    float depth = sqrt(max(0.0,1.0-dot(p,p)));
    vec3 normal = vec3(p,depth);
    float angle = atan(p.y,p.x);
    float shell = pow(1.0-depth,2.15);
    float edge = (1.0-smoothstep(.964,1.0,radius));
    float t = uTime*.65 + .33*vOptics.y;
    float film = 2.3*depth + .84*sin(angle*2.1 + t*.33) +
                 .54*sin(angle*3.6 + depth*6.9 + t*.74) + t*.14 + vOptics.y;
    vec3 color = .62 + .33*cos(6.28*(film*.218 + vec3(.01,.31,.62)));
    color = mix(color,vec3(.81,.75,.9),.18);
    float key = pow(max(dot(normal,normalize(vec3(-.49,.63,.50))),0.),28.);
    float cool = pow(max(dot(normal,normalize(vec3(.61,-.65,.35))),0.),23.);
    float rim = smoothstep(.71,.96,radius) * (.32+.49*pow(.5+.5*sin(angle+1.35),2.0));
    float arc = smoothstep(.40,.93,cos(angle-2.12)) * exp(-pow((radius-.86)/.042,2.0));
    float glint = exp(-pow((p.x+.32+.044*sin(t))/.117,2.)-pow((p.y-.53)/.081,2.));
    float highlight = key*.71 + cool*.21 + arc*.66 + glint*.89;
    vec3 light = mix(color,vec3(1.,.978,1.),clamp(highlight+rim*.20,0.,.94));
    float alpha = min(1.,0.016 + shell*.64 + rim*.43 + highlight*.64) * edge * vOptics.x;
    gl_FragColor = vec4(light,alpha);
  }
`
