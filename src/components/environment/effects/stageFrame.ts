import type { PointerField, Viewport } from './simulation'

export type StageFrame = {
  era: number
  presence: number
  leaving: boolean
  time: number
  view: Viewport
  dial: { x: number; y: number; radius: number }
  pointer: PointerField
  surge: number
  impactAge: number
  secret?: { intensity: number; anchor: (x: number, y: number) => void }
}

export const fieldNoise = `
  float hash21(vec2 p) {
    p=fract(p*vec2(123.34,456.21));
    p+=dot(p,p+45.32);
    return fract(p.x*p.y);
  }
  float valueNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
      mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
  }
  float grainField(vec2 p) {
    return valueNoise(p)*.59+valueNoise(p*2.16+13.6)*.27+valueNoise(p*4.63-7.8)*.14;
  }
  float gaussian(float x, float width) { return exp(-x*x / (width*width)); }
`
