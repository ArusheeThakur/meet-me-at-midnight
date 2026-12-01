import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'

export function useLayerTransition<T extends Element>(
  layers: RefObject<(T | null)[]>,
  selected: number,
  reduced: boolean,
  travel = 0,
) {
  useLayoutEffect(() => {
    const tweens: gsap.core.Tween[] = []

    layers.current.forEach((layer, index) => {
      if (!layer) return

      const entering = index === selected
      const opacity = Number(gsap.getProperty(layer, 'opacity'))
      if (!entering && opacity === 0) return

      if (entering && opacity === 0 && travel) {
        gsap.set(layer, { y: travel })
      }

      tweens.push(gsap.to(layer, {
        autoAlpha: entering ? 1 : 0,
        ...(travel ? { y: entering ? 0 : -travel } : {}),
        duration: reduced ? 0 : entering ? .46 : .32,
        ease: travel ? 'power2.inOut' : 'sine.inOut',
      }))
    })

    return () => tweens.forEach((tween) => tween.kill())
  }, [layers, selected, reduced, travel])
}
