import { eras } from '../../data/eras'
import type { Era } from '../../data/eras'
import { seededRandom } from '../../data/geometry'

export type Particle = {
  x: number
  y: number
  size: number
  phase: number
  speed: number
  opacity: number
  kind: number
}

export const particlesByEra = eras.map((era, index) => {
  const random = seededRandom(13819 + index * 338)
  return Array.from({ length: era.particles }, (_, i): Particle => ({
    x: random(),
    y: random(),
    size: 0.48 + random() * 1.28,
    phase: random() * Math.PI * 2,
    speed: 0.44 + random() * 0.82,
    opacity: 0.19 + random() * 0.52,
    kind: i,
  }))
})

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath()
  ctx.arc(x, y, size, 0, Math.PI * 2)
  ctx.fill()
}

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.quadraticCurveTo(x + 0.32 * size, y - 0.24 * size, x + size, y)
  ctx.quadraticCurveTo(x + 0.32 * size, y + 0.24 * size, x, y + size)
  ctx.quadraticCurveTo(x - 0.32 * size, y + 0.24 * size, x - size, y)
  ctx.quadraticCurveTo(x - 0.32 * size, y - 0.24 * size, x, y - size)
  ctx.fill()
}

const loop = (value: number) => ((value % 1) + 1) % 1

function line(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + dx, y + dy)
  ctx.stroke()
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, spin: number, maple: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(spin)
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.moveTo(0, -4.7)
  if (maple) {
    ctx.lineTo(1.5, -1.6)
    ctx.lineTo(3.7, -2.65)
    ctx.lineTo(3.14, 0)
    ctx.lineTo(4.7, .6)
    ctx.lineTo(1, 2.5)
    ctx.lineTo(0, 4.8)
    ctx.lineTo(-1, 2.5)
    ctx.lineTo(-4.7, .6)
    ctx.lineTo(-3.14, 0)
    ctx.lineTo(-3.7, -2.65)
    ctx.lineTo(-1.5, -1.6)
    ctx.closePath()
  } else {
    ctx.quadraticCurveTo(5.4, -0.7, 0, 4.4)
    ctx.quadraticCurveTo(-4.9, 1.1, 0, -4.7)
  }
  ctx.fill()
  ctx.restore()
}

function meteor(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, strength: number) {
  const trail = ctx.createLinearGradient(x, y, x - length, y - length * .54)
  trail.addColorStop(0, '#f3ebff')
  trail.addColorStop(.17, '#d5b9ffb0')
  trail.addColorStop(1, '#bdadf000')
  ctx.strokeStyle = trail
  ctx.globalAlpha = strength
  ctx.lineWidth = 1.1
  line(ctx, x, y, -length, -length * .54)
}

function skyEvents(
  ctx: CanvasRenderingContext2D, id: Era['id'], age: number, w: number, h: number, opacity: number,
  entranceAge: number | undefined,
) {
  if (age === 0) return

  if (id === 'midnights') {
    const length = Math.min(w * .105, 120)
    if (entranceAge !== undefined && entranceAge < 2.35) {
      for (let i = 0; i < 4; i++) {
        const step = (entranceAge - .35 - i * .24) / (1.07 + i * .04)
        if (step <= 0 || step >= 1) continue
        const x = w * ([.06, .66, .16, .78][i] + step * .15)
        const y = h * ([.23, .16, .49, .43][i] + step * .12)
        meteor(ctx, x, y, length * (1 - i * .14), Math.sin(step * Math.PI) * opacity)
      }
      return
    }
    const cycle = Math.floor((age + 3.7) / 9.2)
    const step = (age + 3.7) % 9.2 / 1.05
    if (step >= 1) return
    const left = cycle % 2 === 0
    const x = w * ((left ? .03 : .64) + step * .22)
    const y = h * ((left ? .24 : .16) + step * .135)
    meteor(ctx, x, y, length, Math.sin(step * Math.PI) * .7 * opacity)
  }

  if (id === 'speak-now') {
    const inEntrance = entranceAge !== undefined && entranceAge < 2.65
    const cycle = Math.floor((age + 3.1) / 9.8)
    const step = inEntrance ? entranceAge + .085 : (age + 3.1) % 9.8 - .89
    if (step <= 0 || step >= 2.58) return
    const phone = w < 650
    const right = inEntrance || cycle % 2 !== 0
    const x = w * (right ? phone ? .65 : .744 : phone ? .34 : .272)
    const y = h * (phone ? .131 : right ? .255 : .214)
    const size = Math.min(w, h) * .165
    const front = 1 - Math.exp(-step * 1.41)
    const tail = 1 - Math.exp(-Math.max(0, step - .43) * 1.41)
    const dust = Math.min(1, step / .31) * Math.max(0, (1 - step / 2.58) ** 1.54)
    for (let i = 0; i < (phone ? 38 : 57); i++) {
      const angle = i * 2.39996
      const lobe = .73 + .27 * Math.cos(angle * (right ? 6 : 3))
      const r = size * lobe * (.62 + (i * 11 % 17) / 17 * .63)
      const gravity = size * (right ? .16 : .30)
      const oldTime = Math.max(0, step - .43)
      const ax = x + Math.cos(angle)*r*tail
      const ay = y + Math.sin(angle)*r*tail + oldTime*oldTime*gravity
      const bx = x + Math.cos(angle)*r*front
      const by = y + Math.sin(angle)*r*front + step*step*gravity
      ctx.globalAlpha = dust * opacity * (.48 + (i % 5)*.11)
      ctx.strokeStyle = ctx.fillStyle = ['#e6bef1','#ffe5ad','#d9b9fb','#f2c2d7'][i % 4]
      ctx.lineWidth = i % 7 === 0 ? 1.23 : .7
      ctx.beginPath()
      ctx.moveTo(ax,ay)
      ctx.quadraticCurveTo(ax+(bx-ax)*.68,ay+(by-ay)*.32,bx,by)
      ctx.stroke()
      dot(ctx,bx,by,i%6===0?1.58:.76)
    }
  }
}

export function drawParticles(
  ctx: CanvasRenderingContext2D, era: Era, particles: Particle[],
  age: number, width: number, height: number, opacity: number,
  entranceAge?: number,
) {
  const [, , accent, sheen, paper] = era.palette
  const isSmall = width < 650
  const count = isSmall ? Math.round(particles.length * .55) : particles.length
  for (let i = 0; i < count; i++) {
    const p = particles[i]
    const t = age * p.speed
    const wave = Math.sin(t * .72 + p.phase)
    const glimmer = .69 + .31 * Math.sin(t * .85 + p.phase)
    const upperSky = p.y * .83 + .07
    const x = p.x * width
    const y = upperSky * height
    const drift = loop(p.x + t * .009) * width
    const down = (loop(p.y + t * .031) * 1.1 - .05) * height
    const up = (1.06 - loop(1 - p.y + t * .015) * 1.13) * height
    const size = p.size * (isSmall ? .82 : 1)
    ctx.globalAlpha = p.opacity * opacity
    ctx.fillStyle = i % 3 === 0 ? sheen : paper
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = .8

    switch (era.id) {
      case 'debut':
        ctx.globalAlpha *= .22 + .78 * glimmer ** 4
        ctx.fillStyle = '#f3da8d'
        dot(ctx, x + wave * 15, height * (.42 + p.y * .53) + wave * 12, size * .95)
        break
      case 'fearless':
        ctx.globalAlpha *= glimmer
        if (p.kind % 5 === 0) spark(ctx, drift, up, size * 1.83)
        else line(ctx, x + wave * 11, (loop(p.y + t * .14) * 1.1 - .05) * height, -2 * size, 12 * size)
        break
      case 'speak-now':
        ctx.globalAlpha *= glimmer
        if (p.kind % 11 === 0) spark(ctx, drift, up, size * 2.6)
        else dot(ctx, x + wave * 16, y + Math.sin(t + p.phase) * 19, size)
        break
      case 'red':
        ctx.fillStyle = [accent, '#cf6e45', '#e6a070'][i % 3]
        leaf(ctx, drift + wave * 26, down, size * 1.12, p.phase + t * .88, true)
        break
      case '1989':
        ctx.globalAlpha *= glimmer * .54
        dot(ctx, drift, y + wave * 11, size * .82)
        break
      case 'reputation':
        ctx.globalAlpha *= glimmer * .53
        if (p.kind % 7 === 0) line(ctx, drift, up, size * 5.5, -size * 1.2)
        else dot(ctx, drift + wave * 13, up, size * .76)
        break
      case 'lover':
        ctx.globalAlpha *= glimmer * .67
        if (p.kind % 5 === 0) spark(ctx, drift, up, size * 1.48)
        else dot(ctx, x + wave * 15, up, size * .86)
        break
      case 'folklore':
        ctx.globalAlpha *= .57
        line(ctx, x, (loop(p.y + t * .22) * 1.1 - .05) * height, -size * 3.2, size * 12.2)
        break
      case 'evermore':
        if (p.kind % 5 === 0 && p.x < .71) {
          ctx.fillStyle = '#c89762'
          leaf(ctx, drift + wave * 20, down, size, t * .89 + p.phase, false)
        } else {
          ctx.globalAlpha *= .7 * (entranceAge === undefined ? 1 : Math.min(1, entranceAge * .53))
          dot(ctx, x + wave * 19, (loop(p.y + t * .045) * 1.1 - .05) * height, size * .8)
        }
        break
      case 'midnights':
        ctx.globalAlpha *= glimmer * .87
        if (p.kind % 19 === 0) spark(ctx, x, y, size * 3.4)
        else dot(ctx, x, y, size * .85)
        break
      case 'poets':
        ctx.globalAlpha *= .45 * glimmer
        dot(ctx, drift + wave * 20, up, size * .78)
        break
      case 'showgirl':
        ctx.fillStyle = [accent, sheen, '#89bdad'][i % 3]
        if (p.kind % 6 === 0) {
          spark(ctx, x, y - wave * 5, size * 2.2)
        } else {
          ctx.save()
          ctx.translate(drift + wave * 21, down)
          ctx.rotate(p.phase + t * 1.4)
          ctx.fillRect(-size, -size, size * 2.8, size * (.85 + glimmer))
          ctx.restore()
        }
        break
    }
  }
  if (entranceAge !== undefined) skyEvents(ctx, era.id, age, width, height, opacity, entranceAge)
  ctx.globalAlpha = 1
}

export function drawActParticles(
  ctx: CanvasRenderingContext2D, era: Era['id'], act: 'enter' | 'exit', amount: number,
  w: number, h: number, particles: Particle[],
) {
  if (amount <= 0 || amount >= 1) return
  const arc = Math.sin(amount * Math.PI)
  const ahead = act === 'enter'
  const count = w < 600 ? 17 : 33
  switch (era) {
    case 'speak-now': {
      if (!ahead) break
      const phone=w<650
      const top=phone?.135:.257
      ctx.fillStyle='#ffdda1'
      for(let i=0;i<17;i++) {
        const t=Math.max(0,amount-i*.018)
        if(t<=.012) break
        const x=w*(.64+(phone?.03:.104)*t+.057*Math.sin(t*Math.PI))
        const y=h*(.43+(top-.43)*t*t+.034*Math.sin(t*4.2))
        ctx.globalAlpha=(1-i/17)*Math.min(1,amount*3.1)*.74
        dot(ctx,x,y,1.05+(1-i/17)*.76)
      }
      break
    }
    case '1989':
      ctx.fillStyle = '#fff9ec'
      for (const p of particles.slice(0, count)) {
        const lift = (ahead ? 1 : .55) * arc * p.speed
        const x = w * (.17 + p.x * .34 + lift * .13)
        const y = h * (.76 - lift * (.07 + p.y * .19) + (1 - amount) * .17)
        ctx.globalAlpha = arc * p.opacity * .83
        dot(ctx, x, y, p.size * (.69 + lift * .75))
      }
      break
    case 'lover':
      if (ahead) break
      ctx.strokeStyle = '#fff1fa'
      ctx.lineWidth = 1
      for (const [i, p] of particles.slice(0, 3).entries()) {
        const pop = (1 - amount - i * .12) * 1.65
        if (pop <= 0 || pop >= 1) continue
        ctx.globalAlpha = Math.sin(pop * Math.PI) * .55
        ctx.beginPath()
        ctx.ellipse(w * [.84, .13, .76][i], h * [.54, .49, .18][i],
          9 + pop * 34 * p.speed, 9 + pop * 32 * p.speed, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      break
  }
  ctx.globalAlpha = 1
}

export function drawFearlessSilk(
  ctx: CanvasRenderingContext2D, width: number, height: number, amount: number, time: number,
  dial: { x: number; y: number; radius: number },
) {
  if (amount < .13) return
  const reach = (amount - .13) / .87
  const span = Math.min(width,height)
  const finish = Math.min(1,.46+reach*.54)
  const start = Math.max(0,.46-reach*.46)
  const gust = Math.sin(time*.59)*.028
  const waist = ctx.createLinearGradient(0,0,width,height*.66)
  waist.addColorStop(0,'#fff1bb2e')
  waist.addColorStop(.30,'#ffedc9c9')
  waist.addColorStop(.59,'#b7835e6c')
  waist.addColorStop(.77,'#ffedbfa6')
  waist.addColorStop(1,'#ffe9bb1a')
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,width,height)
  ctx.moveTo(dial.x+dial.radius,height-dial.y)
  ctx.arc(dial.x,height-dial.y,dial.radius,0,Math.PI*2)
  ctx.clip('evenodd')
  ctx.beginPath()
  for (let i=0;i<=84;i++) {
    const s=start+(finish-start)*i/84
    const x=width*(-.068+1.14*s+.073*Math.sin(s*8.6+time*.21)*Math.sin(s*Math.PI))
    const y=height*(.57-.203*Math.exp(-(((s-.24)/.19)**2))+.146*Math.exp(-(((s-.55)/.164)**2))
      -.084*Math.exp(-(((s-.9)/.16)**2))+gust*Math.sin(s*7.2-.32))
    if(i===0) ctx.moveTo(x,y)
    else ctx.lineTo(x,y)
  }
  ctx.lineCap='round'
  ctx.globalAlpha=.39+.27*reach
  ctx.lineWidth=span*.054
  ctx.strokeStyle=waist
  ctx.stroke()
  ctx.globalAlpha=.36*reach
  ctx.lineWidth=Math.max(1.1,span*.024)
  ctx.stroke()
  ctx.restore()
}

export function drawLandingParticles(
  ctx: CanvasRenderingContext2D, era: Era['id'], age: number,
  w: number, h: number, particles: Particle[],
) {
  if (era === 'folklore') {
    ctx.fillStyle = '#f9f9e6'
    for (const p of particles.slice(0, 21)) {
      const strength = Math.sin(Math.min(1, age / 1.5) * Math.PI) * p.opacity
      ctx.globalAlpha = strength * .66
      const x = w * (.23 + (p.x - .32) * (.4 + p.speed * age * .24))
      const y = h * (.17 + p.y * (.26 + age * .28))
      spark(ctx, x, y, 1.3 + p.size * strength)
    }
  }
  if (era === 'showgirl') {
    const count = w < 600 ? 24 : 48
    for (let i = 0; i < count; i++) {
      const p = particles[i]
      const time = age - p.y * .17
      if (time < 0) continue
      ctx.save()
      const side = i % 2 ? -1 : 1
      ctx.translate(w * (.5 + side * (.25 - time * p.speed * .18 + (p.x - .5) * .21)),
        h * (.17 + time * (.15 * time - .12 * p.speed) + p.y * .1))
      ctx.rotate(p.phase + time * 5 * side)
      ctx.globalAlpha = (1 - age / 1.85) * (.53 + p.opacity * .45)
      ctx.fillStyle = ['#f7d789', '#ffad58', '#a5c2a9'][i % 3]
      ctx.fillRect(-p.size * 1.6, -p.size * .9, p.size * 3.2, p.size * 1.85)
      ctx.restore()
    }
  }
  ctx.globalAlpha = 1
}
