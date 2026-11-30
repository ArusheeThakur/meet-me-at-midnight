import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import './starfield.css'

function createStars() {
  let seed = 1977

  // Keep the positions stable across renders and remounts.
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }

  return Array.from({ length: 128 }, (_, index) => ({
    id: index,
    x: next() * 100,
    y: next() * 100,
    size: index % 9 === 0 ? 1.75 + next() * 0.75 : 0.75 + next() * 0.7,
    opacity: 0.13 + next() * 0.43,
  }))
}

const stars = createStars()

export function Starfield() {
  const field = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const motion = gsap.matchMedia()

    motion.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        gsap.to('[data-twinkle]', {
          opacity: (_, star: HTMLElement) => Number(star.dataset.twinkle) + 0.26,
          duration: 'random(1.8, 3.6)',
          ease: 'sine.inOut',
          repeat: -1,
          repeatDelay: 0.6,
          yoyo: true,
          stagger: { each: 0.12, from: 'random' },
        })
      },
      field,
    )

    return () => motion.revert()
  }, [])

  return (
    <div className="starfield" aria-hidden="true" ref={field}>
      {stars.map(({ id, x, y, size, opacity }) => (
        <span
          key={id}
          className="starfield__star"
          data-twinkle={id % 3 === 0 ? opacity : undefined}
          style={{ left: x + '%', top: y + '%', width: size, height: size, opacity }}
        />
      ))}
    </div>
  )
}
