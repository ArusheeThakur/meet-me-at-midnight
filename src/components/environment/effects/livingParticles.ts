import { seededRandom } from '../../../data/geometry'
import { approach, fadeEdges, noise } from './simulation'
import type { PointerField, Viewport } from './simulation'

type Mote = { x: number; y: number; seed: number; depth: number; life: number; age: number; vx: number; vy: number; size: number; light: number }
type Meteor = { x: number; y: number; life: number; age: number; vx: number; vy: number; length: number }

function makeStarGlow() {
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 56
  const ctx = stamp.getContext('2d')!
  const radiance = ctx.createRadialGradient(28,28,0,28,28,28)
  radiance.addColorStop(0,'#fff9f0')
  radiance.addColorStop(.11,'#e3d0ff')
  radiance.addColorStop(.27,'#ccadf79a')
  radiance.addColorStop(1,'#bf9cf000')
  ctx.fillStyle = radiance
  ctx.fillRect(0,0,56,56)
  return stamp
}

export function createLivingField(stars: boolean) {
  const random = seededRandom(stars ? 30981772 : 19661989)
  const motes: Mote[] = []
  const meteors: Meteor[] = []
  const star = stars ? makeStarGlow() : null
  let time = 0
  let untilMeteor = 5 + random()*7

  function spawn(initial: boolean): Mote {
    const depth = .12 + random()*.88
    const life = stars ? 18+random()*28 : 2.9+random()*5.4
    return {
      x:.035+random()*.93, y:stars ? .035+random()*.91 : .71+random()*.24,
      seed:random()*999, depth, life, age:initial ? life*(.16+random()*.64) : -random()*.9,
      vx:(random()-.47)*.045, vy:-.025-random()*.04,
      size:.40+(depth*.62+random()*.38)*1.32, light:.3+random()*.51,
    }
  }

  function meteor(x: number, y: number, delay = 0) {
    if (meteors.length >= 4) meteors.shift()
    meteors.push({
      x,y,age:-delay,life:.72+random()*.5,
      vx:.15+random()*.13,vy:.085+random()*.09,length:.061+random()*.07,
    })
  }

  function trigger() {
    if (!stars) return
    meteor(.11,.16,.13)
    meteor(.67,.14,.47)
    untilMeteor=7.8+random()*3
  }

  function step(dt: number, view: Viewport, pointer: PointerField) {
    time += dt
    const count = stars ? (view.width < 620 ? 82 : 137) : (view.width < 620 ? 31 : 57)
    while (motes.length < count) motes.push(spawn(true))
    for (let i=0; i<count; i++) {
      let p=motes[i]
      p.age+=dt
      if (p.age>p.life || p.x>1.08 || p.x<-.08 || (!stars && p.y<.55)) {
        p=motes[i]=spawn(false)
      }
      if (!stars) {
        const gust=noise(time*.59+p.seed+p.y*2)-.5
        p.vx=approach(p.vx,.018+gust*.1*p.depth,2.3,dt)
        p.vy=approach(p.vy,-.041+gust*.09*p.depth,1.25,dt)
        p.x+=p.vx*dt
        p.y+=p.vy*dt
      }
      const close=pointer.active ? Math.max(0,1-Math.hypot(p.x-pointer.x,p.y-pointer.y)/.23)*pointer.strength : 0
      const brightness=noise(p.seed+time*(.32+p.depth*.83))**2.05
      p.light=approach(p.light,Math.min(1,brightness+close*.7),3.6,dt)
    }
    if (stars) {
      untilMeteor-=dt
      if (untilMeteor<0) {
        meteor(random()<.5 ? .09+random()*.2 : .65+random()*.16,.09+random()*.22)
        untilMeteor=6.2+random()*9
      }
      for (let i=meteors.length-1; i>=0; i--) {
        meteors[i].age+=dt
        if (meteors[i].age>meteors[i].life) meteors.splice(i,1)
      }
    }
    return count
  }

  function paint(ctx: CanvasRenderingContext2D, view: Viewport, count: number, weight: number) {
    const {width,height}=view
    for (let i=0; i<count; i++) {
      const p=motes[i]
      const life=fadeEdges(p.age,p.life,.6,stars ? 4.3 : 1.0)
      if (life<.01) continue
      const x=p.x*width
      const y=p.y*height
      const gain=life*weight*(.33+.67*p.depth)*(.38+.62*p.light)
      ctx.globalAlpha=gain
      if (star) {
        const size=p.size*3.4*(.67+.9*p.light)
        ctx.drawImage(star,x-size,y-size,size*2,size*2)
        if (p.light>.50 && i%11===0) {
          ctx.strokeStyle='#f3dfff'
          ctx.lineWidth=.59
          ctx.beginPath()
          ctx.moveTo(x-size*.69,y)
          ctx.lineTo(x+size*.69,y)
          ctx.moveTo(x,y-size*.53)
          ctx.lineTo(x,y+size*.53)
          ctx.stroke()
        }
      } else {
        const size=p.size*.67
        ctx.fillStyle=i%4===0 ? '#fff7dc' : '#e4faff'
        ctx.beginPath()
        ctx.ellipse(x,y,size,size*.76,0,0,Math.PI*2)
        ctx.fill()
      }
    }

    for (const m of meteors) {
      if (m.age<0) continue
      const phase=m.age/m.life
      const travel=m.age*(.74+phase*.29)
      const x=(m.x+m.vx*travel)*width
      const y=(m.y+m.vy*travel)*height
      const tail=Math.min(165,width*m.length)*(.5+phase*.7)
      const drop=tail*m.vy/m.vx * height/width
      const light=ctx.createLinearGradient(x,y,x-tail,y-drop)
      light.addColorStop(0,'#fff7ed')
      light.addColorStop(.23,'#dbc1ffc4')
      light.addColorStop(1,'#c2a5ff00')
      ctx.globalAlpha=Math.sin(Math.PI*phase)**.78*weight*.9
      ctx.strokeStyle=light
      ctx.lineWidth=1.25
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x-tail,y-drop)
      ctx.stroke()
      if (star) ctx.drawImage(star,x-6,y-6,12,12)
    }
    ctx.globalAlpha=1
  }

  return { step,paint,trigger }
}
