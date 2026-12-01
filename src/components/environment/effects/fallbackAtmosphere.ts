import { noise, weightOf } from './simulation'
import type { EraBlend, PointerField, Viewport } from './simulation'

export function drawFallbackAtmosphere(
  ctx: CanvasRenderingContext2D, view: Viewport, blend: EraBlend, time: number,
  pointer: PointerField, waterReveal: number, surge: number,
) {
  const {width:w,height:h}=view
  const sea=weightOf(4,blend)*Math.min(1,waterReveal/.18)
  if (sea>.004) {
    const horizon=h*(1-.28*waterReveal)
    const surface=(u: number) => horizon+h*(.009*Math.sin(u*15+time*.55)-.17*surge*Math.exp(-((u-.39)**2/.087)))
    const gradient=ctx.createLinearGradient(0,h*.56,0,h)
    gradient.addColorStop(0,'#d6eff600')
    gradient.addColorStop(.43,'#85b8c95c')
    gradient.addColorStop(1,'#6397ae83')
    ctx.globalAlpha=sea
    ctx.fillStyle=gradient
    ctx.beginPath()
    for (let j=0; j<=40; j++) {
      const u=j/40
      if (j===0) ctx.moveTo(0,surface(0))
      else ctx.lineTo(u*w,surface(u))
    }
    ctx.lineTo(w,h)
    ctx.lineTo(0,h)
    ctx.closePath()
    ctx.fill()
    for (let i=0; i<14; i++) {
      const distance=(i+.7)/14
      ctx.globalAlpha=sea*(.042+.24*noise(i*6.8+time*.55))*(1+surge*.37)
      ctx.strokeStyle=i%4===0 ? '#fff0c9' : '#e5f4f4'
      ctx.lineWidth=.60+distance*distance*1.7
      ctx.beginPath()
      for (let j=0; j<=39; j++) {
        const u=j/39
        const phase=u*(7+i*.86)+time*(1.53+i*.04)+i*1.23
        const y=surface(u)*(1-distance*distance)+h*distance*distance+
          Math.sin(phase)*(1.3+distance*5.1)+Math.sin(phase*1.66-time*.42)*distance*2.8
        if (j===0) ctx.moveTo(0,y)
        else ctx.lineTo(u*w,y)
      }
      ctx.stroke()
    }
    if (pointer.impulseAge<1.25) {
      const radius=9+pointer.impulseAge*78
      ctx.globalAlpha=sea*(1-pointer.impulseAge/1.25)**2*.68
      ctx.strokeStyle='#f9fbec'
      ctx.lineWidth=1
      ctx.beginPath()
      ctx.ellipse(w*pointer.impulseX,h*pointer.impulseY,radius,radius*.33,0,0,Math.PI*2)
      ctx.stroke()
    }
  }

  const night=weightOf(9,blend)
  if (night>.005) {
    for (let i=0; i<5; i++) {
      const x=w*(noise(i*7.1+time*.085)*.78+.1)
      const y=h*(.32+noise(i*5.46+time*.105)*.47)
      const radius=Math.max(54,w*(.19+.13*noise(i*14.1+time*.083)))
      const wash=ctx.createRadialGradient(x,y,0,x,y,radius)
      wash.addColorStop(0,'#ac86e13d')
      wash.addColorStop(1,'#ac86e100')
      ctx.globalAlpha=night*.73
      ctx.fillStyle=wash
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
    }
  }
  ctx.globalAlpha=1
}
