import { memo, useId, useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { eras } from '../../data/eras'
import { artworkReplacement, artworkUrl } from '../../data/eraArtwork'
import type { ArtworkPlacement } from '../../data/eraArtwork'
import type { ArtPose } from '../../data/choreography'
import { ambientArtwork, paintArtwork } from './artMotion'

function placementStyle(placement: ArtworkPlacement) {
  const { desktop: [x, y, width], mobile: [mobileX, mobileY, mobileWidth] } = placement
  return {
    '--art-x': x + '%', '--art-y': y + '%', '--art-width': width + 'vw',
    '--mobile-x': mobileX + '%', '--mobile-y': mobileY + '%', '--mobile-width': mobileWidth + 'vw',
    '--art-rotation': placement.rotation + 'deg', '--parallax': placement.parallax,
    '--art-opacity': placement.opacity, '--art-blur': placement.blur + 'px',
    '--art-reflect': placement.scaleX ?? 1, '--curtain-side': placement.direction,
  } as CSSProperties
}

export type Actor = (pose: ArtPose | null, ambient: boolean) => void
export type RegisterActor = (index: number, actor: Actor) => () => void

type ArtworkProps = {
  index: number
  placement: ArtworkPlacement
  foreground: boolean
  register: RegisterActor
}

export const Artwork = memo(function Artwork({ index, placement, foreground, register }: ArtworkProps) {
  const entrance = useRef<HTMLDivElement>(null)
  const ambient = useRef<HTMLDivElement>(null)
  const sheen = useRef<HTMLDivElement>(null)
  const src = artworkUrl(index, placement)
  const maskId = 'ivy-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const stage = eras[index].id
  const replacement = artworkReplacement(placement.file)
  const procedural = stage === 'midnights' || stage === 'lover' || (stage === '1989' && placement.ambient !== 'sway')
  const ivy = placement.entrance === 'ivy'
  const vinePath = placement.file === 'trailing-ivy'
    ? 'M-.16 .48 C .15 .7 .32 .2 .55 .52 S .91 .28 1.16 .52'
    : 'M1.12 .14 C .71 -.11 .38 .06 .23 .3 C .04 .57 .13 .76 .34 .96 L .46 1.16'

  useLayoutEffect(() => {
    const enter = entrance.current!
    const movement = ambient.current!
    let loop: ReturnType<typeof ambientArtwork> | null = null
    let wasPlaying = false
    const unregister = register(index, (pose, playing) => {
      if (pose) paintArtwork(enter, placement, pose)
      if (!procedural && playing && !wasPlaying) {
        loop ??= ambientArtwork(movement, sheen.current, placement)
        loop.play()
      } else if (!playing && wasPlaying) loop?.pause()
      wasPlaying = playing
    })
    return () => {
      unregister()
      loop?.revert()
    }
  }, [index, placement, procedural, register])

  return (
    <div className="artwork" data-depth={placement.depth} data-anchor={placement.anchor}
      data-art={placement.file} data-replacement={replacement} style={placementStyle(placement)}>
      <div className="artwork__staging" data-overlap={foreground ? placement.mask : undefined}>
        <div className="artwork__entrance" data-entrance={placement.entrance} ref={entrance}>
          {ivy && (
            <svg className="artwork__mask" aria-hidden="true">
              <defs>
                <mask id={maskId} maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox" x="0" y="0" width="1" height="1">
                  <path className="artwork__vine-draw" d={vinePath} pathLength="1" fill="none" stroke="white"
                    strokeWidth={placement.file === 'trailing-ivy' ? '.76' : '.59'} strokeLinecap="round"/>
                  <rect className="artwork__vine-finish" width="1" height="1" fill="white"/>
                </mask>
              </defs>
            </svg>
          )}
          <div className="artwork__ambient" ref={ambient} style={ivy ? { maskImage: 'url(#' + maskId + ')' } : undefined}>
            <img src={src} alt="" decoding="async" draggable={false} />
            {placement.highlight && (
              <>
                <div className="artwork__sheen" data-highlight={placement.highlight}
                  style={{ '--sheen-mask': 'url("' + src + '")' } as CSSProperties} ref={sheen} />
                {placement.file === 'silver-serpent' && (
                  <div className="artwork__sheen artwork__sheen--secret"
                    style={{ '--sheen-mask': 'url("' + src + '")' } as CSSProperties} />
                )}
                {placement.entrance === 'coil' && (
                  <div className="artwork__sheen artwork__sheen--coil"
                    style={{ '--sheen-mask': 'url("' + src + '")' } as CSSProperties} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
