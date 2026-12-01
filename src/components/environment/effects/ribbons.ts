import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
import { fieldNoise } from './stageFrame'
import type { StageFrame } from './stageFrame'

const vertex = `
  uniform vec2 uSize, uPointer;
  uniform float uTime, uForm, uLeaving, uKind, uStrand;
  varying vec2 vUv;
  varying vec3 vCloth;
  ${fieldNoise}
  vec3 path(float s) {
    float t=uTime;
    float i=uStrand;
    float breeze=valueNoise(vec2(s*4.9-t*.154,i*3.9+t*.21))-.5;
    float angle=s*6.283+i*1.71;
    vec3 p;
    if (uKind==3.) {
      float x=-.17+1.34*s+.031*cos(s*12.-t*.55)+i*.022;
      float y=.40+.211*sin(s*6.8-.69+i*1.22)+.054*sin(s*15.8+t*.39)+breeze*.083;
      p=vec3(x,y,.080*cos(s*11.+t*.25));
      p.y+=uLeaving*(1.-uForm)*(.20+.29*s);
      p.x+=uLeaving*(1.-uForm)*.31;
    } else if (uKind==8.) {
      float turn=s*7.2+sin(t*.24)*.22;
      p=vec3(.13+.68*s+.071*sin(turn),.203+.054*sin(turn-.64)+.018*cos(turn*2.02),
        .074*sin(turn*1.22));
      p.xy+=uPointer*.032+breeze*.017;
    } else if (uKind==2.) {
      float turn=angle*1.13+.83;
      p=vec3(.5+cos(turn)*(.33+.11*s),.51+sin(turn+.48)*(.198+s*.15),
        .095*sin(turn+.83));
      p.xy+=breeze*.052;
    } else {
      float a=angle*.69+.68;
      p=vec3(.48+cos(a)*(.14+.46*s)+.20*s,.54+sin(a)*(.088+.22*s),
        .074*sin(a*.93+.69));
      p.xy+=breeze*.045;
    }
    return p*vec3(uSize,uSize.y);
  }
  void main() {
    vUv=uv;
    float x=uv.x;
    vec3 center=path(x);
    vec3 tangent=normalize(path(x+.001)-path(x-.001));
    vec3 crosswise=normalize(vec3(-tangent.y,tangent.x,.0001));
    float silk=1.-step(.1,abs(uKind-3.));
    float twist=sin(x*9.901-uTime*.55+uStrand)*1.19;
    float breadth=mix(.023,.159,silk)*uSize.y;
    breadth*=mix(.51,1.,sin(pow(x,.74)*3.1416));
    breadth*=uStrand>0. ? mix(.88,.41,silk) : 1.;
    float width=(uv.y-.5)*breadth;
    vec3 p=center+width*(crosswise*cos(silk*twist)+vec3(0.,0.,sin(silk*twist)));
    p.z+=silk*sin(uv.y*16.+x*11.3-uTime*.83)*breadth*.093*sin(x*4.9+.93);
    vCloth=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

const fragment = `
  uniform float uTime, uForm, uKind, uStrand, uLeaving;
  varying vec2 vUv;
  varying vec3 vCloth;
  ${fieldNoise}
  void main() {
    float x=vUv.x,y=vUv.y;
    float phase=smoothstep(.022,.93,clamp(uForm*(1.15+uStrand*.04)-uStrand*.09,0.,1.));
    float head=phase*1.15-.117;
    float edge=smoothstep(0.,.115,x)*smoothstep(0.,.115,1.-x)*
      (1.-smoothstep(head-.055,head+.025,uLeaving>.5?1.-x:x));
    if (edge<.002) discard;
    float fiber=grainField(vec2(x*44.-uTime*.23,y*63.));
    if (uKind==3.) {
      vec3 normal=normalize(cross(dFdx(vCloth),dFdy(vCloth)));
      if (normal.z<0.) normal=-normal;
      float lustre=pow(max(dot(normal,normalize(vec3(-.25,.55,.80))),0.),7.);
      float silhouette=smoothstep(0.,.041,y)*(1.-smoothstep(.962,1.,y));
      float fold=.55+.45*sin(y*13.8+x*6.4-uTime*.43);
      vec3 dyed=mix(vec3(.24,.011,.053),vec3(.72,.074,.176),clamp(lustre*.65+fold*.24+fiber*.19,0.,1.));
      dyed+=vec3(.40,.118,.097)*pow(lustre,2.4)*(.54+fiber*.36);
      float hem=gaussian(y-.075,.011)+gaussian(y-.934,.011);
      dyed+=hem*vec3(.28,.13,.073)*(.64+.36*lustre);
      gl_FragColor=vec4(dyed,edge*silhouette*(uStrand>.5?.52:.96));
    } else {
      float tail=pow(.5+.5*sin(x*19.-uTime*.8+uStrand*4.2),3.);
      float core=gaussian(y-.5,.062+tail*.04);
      float plume=gaussian(y-.5,.236)*(.18+.78*tail)*(.40+.60*fiber);
      vec3 color=uKind==2. ? mix(vec3(.58,.32,.89),vec3(.97,.77,1.),.32+core*.64)
        : mix(vec3(.86,.51,.20),vec3(1.,.94,.65),.34+core*.60);
      float intensity=(core*.78+plume*.36)*edge*smoothstep(.02,.25,phase);
      float filament=uKind==8.? .28*(.72+.28*sin(x*9.1-uTime*.46)) : .76;
      gl_FragColor=vec4(color,intensity*filament);
    }
  }
`

const strands = new Map([[1,4], [2,4], [3,2], [8,1]])

export function createRibbons() {
  const group = new Group()
  const geometry = new PlaneGeometry(2,2,132,18)
  const ribbons = Array.from({ length: 4 }, (_, index) => {
    const material = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, side: DoubleSide,
      depthWrite: false, depthTest: false, forceSinglePass: true,
      uniforms: {
        uSize: { value: new Vector2(1,1) }, uPointer: { value: new Vector2() }, uTime: { value: 0 },
        uForm: { value: 0 }, uLeaving: { value: 0 }, uKind: { value: 0 }, uStrand: { value: index },
      },
    })
    const mesh = new Mesh(geometry,material)
    mesh.renderOrder = 2.1 + index*.1
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  })

  function paint({ era, presence, pointer, leaving, time, view }: StageFrame) {
    const count = strands.get(era) ?? 0
    group.visible = count > 0 && presence > .006
    if (!group.visible) return
    ribbons.forEach((mesh, index) => {
      mesh.visible = index < count
      if (!mesh.visible) return
      const { uniforms } = mesh.material
      uniforms.uSize.value.set(view.width,view.height)
      uniforms.uPointer.value.set((pointer.x-.5)*pointer.strength,(.5-pointer.y)*pointer.strength)
      uniforms.uForm.value = presence
      uniforms.uKind.value = era
      uniforms.uLeaving.value = leaving ? 1 : 0
      uniforms.uTime.value = time
    })
  }

  return { group, paint, dispose() {
    geometry.dispose()
    ribbons.forEach(({material}) => material.dispose())
  } }
}
