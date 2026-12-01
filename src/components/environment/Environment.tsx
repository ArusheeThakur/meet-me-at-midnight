import { memo, useCallback, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, RefObject } from 'react'
import gsap from 'gsap'
import { eras, initialEraIndex } from '../../data/eras'
import type { Era } from '../../data/eras'
import { artAt, atmosphereAt, actTiming, nearestHour, smooth } from '../../data/choreography'
import type { ArtPose, ClockFrame, ClockMotion } from '../../data/choreography'
import { eraArtwork } from '../../data/eraArtwork'
import { useArtworkPreload } from '../../hooks/useArtworkPreload'
import { Artwork } from './Artwork'
import type { Actor, RegisterActor } from './Artwork'
import { ParticleField } from './ParticleField'
import type { DiscoveryStage } from '../discoveries/discoveryState'
import { SceneAccents } from './SceneAccents'
import './environment.css'

function sceneColors(era: Era) {
  const [base, mood, glint, sheen, paper] = era.palette
  return {
    '--scene-base': base,
    '--scene-mood': mood,
    '--scene-glint': glint,
    '--scene-sheen': sheen,
    '--scene-paper': paper,
  } as CSSProperties
}

const styles = eras.map(sceneColors)
type Layers = (HTMLDivElement | null)[]

const ArtPlane = memo(function ArtPlane({ foreground, layers, ready, register }: {
  foreground: boolean
  layers: RefObject<Layers>
  ready: ReadonlySet<number>
  register: RegisterActor
}) {
  return (
    <div className={'environment__art environment__art--' + (foreground ? 'front' : 'back')} aria-hidden="true">
      {eras.map((era, index) => (
        <div className="environment__art-layer" data-art-era={era.id} key={era.id}
          ref={(element) => { layers.current[index] = element }}>
          {ready.has(index) && eraArtwork[era.id].map((placement, position) => {
            if (placement.entrance === 'bubble' || placement.file === 'breaking-ocean-wave') return null
            const isInFront = placement.depth === 'foreground'
            if (isInFront !== foreground && !(foreground && placement.mask)) return null
            return <Artwork key={position} index={index} placement={placement} foreground={foreground} register={register} />
          })}
        </div>
      ))}
    </div>
  )
})

function lightLayers(layers: Layers, from: number, to: number, amount: number, solidBase: boolean) {
  layers.forEach((layer, index) => {
    if (!layer) return
    const opacity = index === to ? amount : index === from ? (solidBase ? 1 : 1 - amount) : 0
    const style = layer.style
    style.visibility = opacity > .001 ? 'visible' : 'hidden'
    if (opacity > .001) {
      style.opacity = String(opacity)
      style.zIndex = index === to ? '1' : '0'
    }
  })
}

function showArtwork(layers: Layers, index: number | undefined, visible: boolean) {
  if (index === undefined) return
  const layer = layers[index]
  if (!layer) return
  layer.style.visibility = visible ? 'visible' : 'hidden'
}

export function Environment({ motion, reduced, discovery }: { motion: ClockMotion; reduced: boolean; discovery: DiscoveryStage }) {
  const ready = useArtworkPreload(motion)
  const loaded = useRef(ready)
  const backgrounds = useRef<Layers>([])
  const behind = useRef<Layers>([])
  const foreground = useRef<Layers>([])
  const atmos = useRef<Layers>([])
  const sky = useRef<HTMLDivElement>(null)
  const outgoingCover = useRef<HTMLDivElement>(null)
  const incomingCover = useRef<HTMLDivElement>(null)
  const impact = useRef<HTMLDivElement>(null)
  const actors = useRef(eras.map(() => new Set<Actor>()))
  const display = useRef<{ pose: ArtPose | null; ambient: boolean }>({ pose: null, ambient: false })
  const renderFrame = useRef<((frame: ClockFrame) => void) | null>(null)

  const register: RegisterActor = useCallback((index, actor) => {
    actors.current[index].add(actor)
    const { pose, ambient } = display.current
    if (pose?.index === index) actor(pose, ambient)
    return () => { actors.current[index].delete(actor) }
  }, [])

  useLayoutEffect(() => {
    let landing: gsap.core.Timeline | null = null
    let lastImpact: number | null = null
    let lastSettled: number | null = null
    const backdrop = sky.current!
    const outgoing = outgoingCover.current!
    const incoming = incomingCover.current!
    const pulse = impact.current!
    const starMap = backgrounds.current[initialEraIndex]?.querySelector<SVGSVGElement>('.scene-map')

    function paint(frame: ClockFrame) {
      const lighting = atmosphereAt(frame)
      const from = reduced ? nearestHour(frame.angle) : frame.from
      const to = reduced ? from : frame.to
      const amount = reduced ? 1 : lighting.lighting
      lightLayers(backgrounds.current, from, to, amount, true)
      lightLayers(atmos.current, from, to, amount, false)

      const wanted = artAt(frame, reduced)
      const pose = wanted && loaded.current.has(wanted.index) ? wanted : null
      const ambient = !reduced && frame.settled
      const previous = display.current.pose
      if (previous?.index !== pose?.index) {
        showArtwork(behind.current, previous?.index, false)
        showArtwork(foreground.current, previous?.index, false)
        if (previous) actors.current[previous.index].forEach((actor) => actor(null, false))
      }
      display.current = { pose, ambient }
      if (pose) {
        actors.current[pose.index].forEach((actor) => actor(pose, ambient))
        showArtwork(behind.current, pose.index, true)
        showArtwork(foreground.current, pose.index, true)
        if (eras[pose.index].id === 'showgirl') {
          const open = pose.act === 'rest' ? 1 : pose.act === 'enter' ? pose.progress : 1 - pose.progress
          foreground.current[pose.index]?.style.setProperty('--stage-opening', String(smooth(.26, 1, open)))
        }
      }

      const lastAir = lastSettled === null ? null : atmos.current[lastSettled]
      const nextAir = ambient ? frame.to : null
      if (nextAir !== lastSettled) {
        if (lastAir) lastAir.dataset.playing = 'false'
        if (nextAir !== null) atmos.current[nextAir]!.dataset.playing = 'true'
        lastSettled = nextAir
      }

      backdrop.dataset.motion = frame.settled ? 'settled' : 'travel'
      backdrop.dataset.performer = pose ? eras[pose.index].id : ''
      backdrop.dataset.act = pose?.act ?? 'handoff'
      backdrop.style.setProperty('--act-progress', String(pose?.progress ?? frame.progress))
      const drift = (lighting.lighting - .5) * frame.direction * 9
      outgoing.dataset.cover = lighting.outgoingCover
      outgoing.style.opacity = String(reduced ? 0 : lighting.outgoingOpacity * .87)
      outgoing.style.setProperty('--cover-position', (drift + 3) + '%')
      incoming.dataset.cover = lighting.incomingCover
      incoming.style.opacity = String(reduced ? 0 : Math.max(lighting.incomingOpacity * .87, wanted && !pose ? .26 : 0))
      incoming.style.setProperty('--cover-position', (drift - 3) + '%')

      const stars = from === initialEraIndex
        ? 1 - (to === from ? 0 : smooth(0, .44, frame.progress))
        : to === initialEraIndex ? smooth(.49, 1, frame.progress) : 0
      const drawn = frame.opening === undefined || reduced ? stars : smooth(.42, .91, frame.opening)
      starMap?.style.setProperty('--constellation-draw', String(drawn))

      if (lastImpact === frame.impactAt) return
      lastImpact = frame.impactAt
      landing?.kill()
      if (frame.impactAt === null || reduced) {
        gsap.set(pulse, { opacity: 0 })
        return
      }
      const era = eras[frame.to]
      pulse.dataset.impact = actTiming[frame.to].impact
      pulse.dataset.impactEra = era.id
      pulse.style.setProperty('--impact-color', era.palette[3])
      landing = gsap.timeline()
        .fromTo(pulse, { opacity: 0, scale: .97 }, { opacity: .39, scale: 1, duration: .26, ease: 'power2.out' })
        .to(pulse, { opacity: 0, scale: 1.08, duration: era.id === 'showgirl' ? 1.18 : .79, ease: 'sine.out' })
    }

    renderFrame.current = paint
    paint(motion.read())
    const unsubscribe = motion.subscribe(paint)
    return () => {
      unsubscribe()
      renderFrame.current = null
      landing?.kill()
    }
  }, [motion, reduced])

  useLayoutEffect(() => {
    loaded.current = ready
    renderFrame.current?.(motion.read())
  }, [ready, motion])

  return (
    <>
      <div className="environment" ref={sky} aria-hidden="true">
        {eras.map((era, index) => (
          <div className="environment__scene" data-era={era.id}
            data-initial={index === initialEraIndex} key={era.id} style={styles[index]}
            ref={(element) => { backgrounds.current[index] = element }}>
            <SceneAccents era={era.id} />
          </div>
        ))}
      </div>
      <ArtPlane foreground={false} layers={behind} ready={ready} register={register} />
      <ArtPlane foreground layers={foreground} ready={ready} register={register} />
      <div className="environment__atmosphere" aria-hidden="true">
        {eras.map(({ id }, index) => (
          <div className="environment__atmosphere-layer" data-air={id}
            data-initial={index === initialEraIndex} ref={(element) => { atmos.current[index] = element }} key={id}>
            <div className="scene-halo" />
            <div className="scene-veil" />
          </div>
        ))}
        <div className="stage-cover" ref={outgoingCover} />
        <div className="stage-cover" ref={incomingCover} />
        <div className="stage-impact" ref={impact} />
        <div className="environment__grain" />
      </div>
      <ParticleField motion={motion} reduced={reduced} discovery={discovery} />
    </>
  )
}
