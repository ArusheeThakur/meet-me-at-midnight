import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { sampleFinale } from '../finale/finaleMotion'
import type { FinaleRun } from '../finale/finaleMotion'
import type { StageFrame } from './effects/stageFrame'
import { eras } from '../../data/eras'
import { artAt, atmosphereAt, materialProgress, nearestHour, smooth } from '../../data/choreography'
import type { ClockMotion } from '../../data/choreography'
import { drawActParticles, drawFearlessSilk, drawLandingParticles, drawParticles, particlesByEra } from './particles'
import { createBubbleField, drawFlatBubbles } from './effects/bubbleField'
import { drawFallbackAtmosphere } from './effects/fallbackAtmosphere'
import type { CelestialPose } from './effects/celestial'
import type { GpuEffects } from './effects/gpuEffects'
import { createLivingField } from './effects/livingParticles'
import { approach, weightOf } from './effects/simulation'
import type { EraBlend, PointerField, Viewport } from './effects/simulation'

const lover = 6
const coast = 4
const midnights = 9

export function ParticleField({ motion, reduced, finale }: { motion: ClockMotion; reduced: boolean; finale: RefObject<FinaleRun|null> }) {
  const surface = useRef<HTMLCanvasElement>(null)
  const paint = useRef<HTMLCanvasElement>(null)
  const haze = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const front = paint.current!
    const back = surface.current!
    const fallback = haze.current!
    const world = front.closest<HTMLElement>('.experience')
    const ctx = front.getContext('2d')
    const atmosphere = fallback.getContext('2d')
    if (!ctx || !world || !atmosphere) return

    const root = world
    const view: Viewport = { width: 0, height: 0 }
    const dial = { x: 0, y: 0, radius: 0 }
    const clock = root.querySelector('.clock')
    const pointer: PointerField = { x: .5, y: .5, active: false, strength: 0, impulseX: .5, impulseY: .5, impulseAge: 100 }
    const fields = new Map([
      [coast, createLivingField(false)],
      [midnights, createLivingField(true)],
    ])
    const bubbles = createBubbleField()
    let renderer: GpuEffects | null = null
    let disposed = false
    let request = 0
    let last = 0
    let time = 0
    const opened = performance.now()
    let lastImpact: number | null = null
    let openingProgress = 0
    let firstMidnight = -Infinity
    let midnightTime = 0
    let midnightFrame = 0
    let renderedEra = -1
    let finaleDrawn=false
    let loverWeight = 0
    let blend: EraBlend = { from: motion.read().to, to: motion.read().to, mix: 1 }
    let down: { id: number; x: number; y: number } | null = null

    // Use the 2D path immediately on devices without a WebGL2 context.
    const context = reduced ? null : back.getContext('webgl2', {
      alpha: true, antialias: back.clientWidth >= 680, powerPreference: 'low-power',
    })
    if (context) {
      void import('./effects/gpuEffects').then(({ createGpuEffects }) => {
        if (disposed) return
        renderer = createGpuEffects(back,context)
        if (view.width && view.height) renderer.resize(view)
      }).catch(() => { renderer?.dispose(); renderer = null })
    }

    function render(now: number, dt: number) {
      if (!ctx || !atmosphere || !view.width || !view.height) return
      const active=finale.current
      const scene=active?sampleFinale(active,now,reduced):null
      const realDt=dt
      if(scene) dt*=1-smooth(.07,1.10,scene.age)*(1-scene.returnProgress)
      time += dt
      pointer.strength = approach(pointer.strength, pointer.active ? 1 : 0, 7, dt)
      pointer.impulseAge = Math.min(100, pointer.impulseAge + dt)
      const frame = motion.read()
      const settled = reduced ? nearestHour(frame.angle) : frame.to
      blend = reduced ? { from: settled, to: settled, mix: 1 }
        : { from: frame.from, to: frame.to, mix: atmosphereAt(frame).lighting }
      const nextImpact = !reduced && frame.impactAt !== null && frame.impactAt !== lastImpact
      lastImpact = frame.impactAt
      const impactAge = frame.impactAt === null ? Infinity : Math.max(0, (now - frame.impactAt) / 1000)

      const pose = artAt(frame,reduced)
      const performer = pose?.index ?? -1
      const arrival = materialProgress(pose)
      if (frame.opening === undefined && openingProgress > .84 && frame.settled && settled === midnights) {
        firstMidnight = now
      }
      openingProgress = frame.opening ?? 0
      const midnightImpact = Math.min(impactAge, (now - firstMidnight) / 1000)
      if (pose?.index === midnights) {
        // The celestial shaders are analytic. Keep their timing independent
        // of the physics integration cap when the graphics device is slow.
        if (midnightFrame) midnightTime += Math.min(.35, (now - midnightFrame) / 1000)*(realDt>0?dt/realDt:0)
        midnightFrame = now
      } else midnightFrame = 0
      const celestial: CelestialPose | null = pose?.index === midnights ? {
        opacity: smooth(.04,.84,arrival), action: pose.act, progress: arrival,
        opening: frame.opening, settled: frame.settled, impactAge: midnightImpact, time: midnightTime,
      } : null
      if (pose?.index !== midnights || pose.act === 'exit') firstMidnight = -Infinity
      if (celestial && !reduced) {
        const catchLight = smooth(.13,.52,midnightImpact)*(1-smooth(.61,1.69,midnightImpact))
        const reflection = .12 + .32 * Math.max(0,Math.sin(midnightTime*.61+.76)) ** 8
        root.style.setProperty('--midnights-facet', `${(reflection+catchLight*.56)*arrival}`)
        root.style.setProperty('--midnights-light-x', `${46+27*Math.sin(midnightTime*.32)}%`)
        root.style.setProperty('--midnights-turn', `${1.85*Math.sin(midnightTime*.37)*arrival}deg`)
      }
      const atCoast = pose?.index === coast
      const waterReveal = atCoast ? arrival : 0
      const surge = reduced || !atCoast ? 0 : pose.act === 'enter'
        ? .89 * Math.sin(Math.PI * arrival) + .24 * arrival
        : frame.settled ? .24 * Math.exp(-impactAge*.91) : 0
      const gpu = !reduced && renderer?.available() ? renderer : null
      const stage:StageFrame={
        era:performer,presence:arrival,leaving:pose?.act==='exit',time,view,dial,pointer,surge,impactAge,
      }
      if(scene?.showScene && gpu) {
        ctx.clearRect(0,0,view.width,view.height)
        gpu.paintFinale(stage,scene.age,realDt)
        back.dataset.finalRender='true'
        back.style.visibility='visible'
        root.dataset.livingGpu='true'
        finaleDrawn=true
        return
      }
      if(finaleDrawn) {
        renderer?.releaseFinale()
        finaleDrawn=false
      }
      delete back.dataset.finalRender

      ctx.clearRect(0,0,view.width,view.height)
      if (!gpu && performer === 1) drawFearlessSilk(ctx,view.width,view.height,arrival,time,dial)
      const indices = blend.from === blend.to ? [blend.to] : [blend.from, blend.to]
      for (const index of indices) {
        const weight = weightOf(index,blend)
        if (weight < .004) continue
        if (gpu) continue
        const dawn = frame.opening === undefined || reduced ? 1 : smooth(.48,.98,frame.opening)
        const field = fields.get(index)
        if (field && !reduced) {
          if (nextImpact && index === frame.to) field.trigger()
          const count = field.step(dt,view,pointer)
          field.paint(ctx,view,count,weight*.94*dawn)
        } else {
          const age = reduced ? 0 : frame.settled ? Math.max(0,(now-(frame.impactAt ?? opened))/1000)
            : index === frame.to ? frame.progress*2.4 : 3+frame.progress*1.6
          const strength = reduced ? .68 : frame.settled ? .93 : index === frame.to ? .79 : .77
          drawParticles(ctx,eras[index],particlesByEra[index],age,view.width,view.height,weight*strength,
            !reduced && frame.settled && frame.impactAt !== null ? impactAge : undefined)
        }
      }

      const bubbleWeight = pose?.index === lover ? arrival : 0
      loverWeight = reduced ? 0 : bubbleWeight
      if (weightOf(lover,blend) > .003) {
        bubbles.step(dt,time,view,pointer,bubbleWeight,pose?.act === 'exit')
        if (!reduced) bubbles.drawPops(ctx,view,bubbleWeight)
      }
      root.dataset.livingGpu = String(Boolean(gpu))
      root.dataset.webglFront = gpu && pose?.index === 1 ? 'fearless'
        : gpu && atCoast ? 'coast'
        : String(Boolean(gpu && pose && [3,6,8,11].includes(pose.index)))
      back.dataset.renderer = reduced ? 'static' : gpu ? 'webgl' : 'canvas'
      front.dataset.bubblePops = String(bubbles.popCount)
      if (gpu) {
        gpu.paint({
          blend,dt:realDt,bubbles:bubbles.bubbles,bubbleCount:bubbles.count,
          bubbleOpacity:bubbleWeight,celestial,
          stage,
        })
        root.dataset.livingPaper = String(gpu.paperReady)
      } else if (bubbleWeight > .002) {
        drawFlatBubbles(ctx,bubbles.bubbles,bubbles.count,view,bubbleWeight,time)
      }

      if (!reduced) {
        if (pose && pose.act !== 'rest' && (!gpu || pose.index === 11)) {
          drawActParticles(ctx,eras[pose.index].id,pose.act,arrival,view.width,view.height,particlesByEra[pose.index])
        }
        if (impactAge < 1.85 && (!gpu || settled === 11)) {
          drawLandingParticles(ctx,eras[settled].id,impactAge,view.width,view.height,particlesByEra[settled])
        }
      }

      if (!gpu) {
        atmosphere.clearRect(0,0,view.width,view.height)
        drawFallbackAtmosphere(atmosphere,view,blend,time,pointer,waterReveal,surge)
      }
      back.style.visibility = gpu ? 'visible' : 'hidden'
      fallback.style.visibility = gpu ? 'hidden' : 'visible'
      front.style.visibility = 'visible'
      renderedEra = performer
    }

    function resize() {
      const bounds = front.getBoundingClientRect()
      view.width = bounds.width
      view.height = bounds.height
      if (!view.width || !view.height) return
      const dialBounds = clock?.getBoundingClientRect()
      dial.x = dialBounds ? dialBounds.left - bounds.left + dialBounds.width / 2 : bounds.width / 2
      dial.y = dialBounds ? bounds.bottom - dialBounds.bottom + dialBounds.height / 2 : bounds.height * .54
      dial.radius = (dialBounds?.width ?? Math.min(bounds.width,bounds.height)*.72)*.475
      const density = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_950_000 / (view.width * view.height)))
      for (const [element, context] of [[front,ctx],[fallback,atmosphere]] as const) {
        element.width = Math.round(view.width * density)
        element.height = Math.round(view.height * density)
        context!.setTransform(density,0,0,density,0,0)
      }
      renderer?.resize(view)
      if (reduced) render(performance.now(),0)
    }

    function tick(now: number) {
      if (!last || now - last >= 31) {
        render(now, last ? Math.min(.065,(now-last)/1000) : 0)
        last = now
      }
      request = window.requestAnimationFrame(tick)
    }

    function visibility() {
      window.cancelAnimationFrame(request)
      last = 0
      midnightFrame = 0
      if (!reduced && !document.hidden) request = window.requestAnimationFrame(tick)
    }

    function location(event: PointerEvent) {
      const { left, top } = front.getBoundingClientRect()
      pointer.x = (event.clientX - left) / view.width
      pointer.y = (event.clientY - top) / view.height
      pointer.active = true
    }

    function decoration(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest('button, .clock, header, footer, .era-caption')) return false
      const bounds = clock?.getBoundingClientRect()
      if (!bounds) return true
      const distance = Math.hypot(event.clientX - bounds.x - bounds.width/2, event.clientY - bounds.y - bounds.height/2)
      return distance > bounds.width * .485
    }

    function move(event: PointerEvent) {
      location(event)
      const hover = event.pointerType !== 'touch' && loverWeight > .47 && decoration(event) && bubbles.hit(pointer.x,pointer.y,view) !== -1
      root.classList.toggle('experience--bubble-hover',hover)
    }

    function leave() {
      pointer.active = false
      root.classList.remove('experience--bubble-hover')
    }

    function start(event: PointerEvent) {
      if (finale.current || !event.isPrimary || event.button !== 0 || !decoration(event)) return
      location(event)
      down = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }

    function release(event: PointerEvent) {
      const tap = down
      if (!tap || tap.id !== event.pointerId) return
      down = null
      if (!decoration(event) || Math.hypot(tap.x-event.clientX,tap.y-event.clientY) > 12) return
      location(event)
      if (loverWeight > .47) {
        const bubble = bubbles.hit(pointer.x,pointer.y,view)
        if (bubble !== -1) {
          bubbles.pop(bubble)
          root.classList.remove('experience--bubble-hover')
        }
      }
      if (renderedEra === coast && pointer.y > .723) {
        pointer.impulseX = pointer.x
        pointer.impulseY = pointer.y
        pointer.impulseAge = 0
      }
      if (event.pointerType === 'touch') leave()
    }

    function cancel() {
      down = null
      leave()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(front)
    if (clock) observer.observe(clock)
    resize()
    const unsubscribe = motion.subscribe((frame) => {
      if (reduced) render(performance.now(),0)
      else if ((artAt(frame)?.index ?? -1) !== renderedEra) {
        // The clock can skip a detent between renderer frames. Conceal the
        // previous foreground until the shared renderer paints the new act.
        back.style.visibility = 'hidden'
        front.style.visibility = 'hidden'
      }
    })
    if (!reduced) {
      document.addEventListener('visibilitychange',visibility)
      root.addEventListener('pointermove',move,{ passive:true })
      root.addEventListener('pointerleave',leave)
      root.addEventListener('pointerdown',start)
      root.addEventListener('pointerup',release)
      root.addEventListener('pointercancel',cancel)
      visibility()
    }
    return () => {
      disposed = true
      observer.disconnect()
      unsubscribe()
      window.cancelAnimationFrame(request)
      renderer?.dispose()
      root.removeAttribute('data-living-gpu')
      root.removeAttribute('data-webgl-front')
      root.removeAttribute('data-living-paper')
      for (const property of ['facet','light-x','turn']) root.style.removeProperty('--midnights-' + property)
      leave()
      document.removeEventListener('visibilitychange',visibility)
      root.removeEventListener('pointermove',move)
      root.removeEventListener('pointerleave',leave)
      root.removeEventListener('pointerdown',start)
      root.removeEventListener('pointerup',release)
      root.removeEventListener('pointercancel',cancel)
    }
  }, [motion,reduced,finale])

  return (
    <>
      <canvas className="environment__fluid" ref={haze} aria-hidden="true" />
      <canvas className="environment__fluid environment__fluid--webgl" ref={surface} aria-hidden="true" />
      <canvas className="environment__particles" ref={paint} aria-hidden="true" />
    </>
  )
}
