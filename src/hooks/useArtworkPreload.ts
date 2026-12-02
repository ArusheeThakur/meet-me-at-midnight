import { useEffect, useState } from 'react'
import { eraArtwork, artworkUrl } from '../data/eraArtwork'
import type { ClockMotion } from '../data/choreography'
import { eras, initialEraIndex, wrapHour } from '../data/eras'

type Priority = 'high' | 'auto' | 'low'
const imageCache = new Map<string, { image: HTMLImageElement; ready: Promise<void> }>()

function loadImage(url: string, priority: Priority) {
  const cached = imageCache.get(url)
  if (cached) {
    if (priority === 'high') cached.image.fetchPriority = priority
    return cached.ready
  }

  const image = new Image()
  image.fetchPriority = priority
  image.decoding = 'async'
  image.src = url
  const ready = image.decode().catch((error: unknown) => {
    imageCache.delete(url)
    throw error
  })
  imageCache.set(url, { image, ready })
  return ready
}

const filesByEra = eras.map((era, index) => [...new Set(
  eraArtwork[era.id].map((placement) => artworkUrl(index, placement)),
)])

function loadEra(index: number, priority: Priority) {
  return Promise.all(filesByEra[index].map((url) => loadImage(url, priority)))
}

export function useArtworkPreload(motion: ClockMotion) {
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set())

  function markReady(index: number) {
    setReady((current) => current.has(index) ? current : new Set([...current, index]))
  }

  useEffect(() => {
    let stopped = false
    let timer: number | undefined
    const neighbors = [wrapHour(initialEraIndex - 1), wrapHour(initialEraIndex + 1)]
    const rest = eras.map((_, index) => index).filter((index) => index !== initialEraIndex && !neighbors.includes(index))

    async function prepare(index: number, priority: Priority) {
      try {
        await loadEra(index, priority)
        if (!stopped) markReady(index)
      } catch {
        // Selection can retry a failed background request.
      }
    }

    async function start() {
      await prepare(initialEraIndex, 'high')
      if (stopped) return
      await Promise.all(neighbors.map((index) => prepare(index, 'auto')))
      if (stopped) return

      function next() {
        const index = rest.shift()
        if (index === undefined || stopped) return
        void prepare(index, 'low').then(() => {
          if (!stopped) timer = window.setTimeout(next, 110)
        })
      }
      timer = window.setTimeout(next, 2200)
    }

    void start()
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    let alive = true
    const requested = new Set<number>()
    function prefetch(index: number) {
      if (requested.has(index)) return
      requested.add(index)
      void loadEra(index, 'high').then(() => {
        if (alive) markReady(index)
      }).catch(() => { requested.delete(index) })
    }

    const request = ({ from, to }: ReturnType<ClockMotion['read']>) => {
      prefetch(to)
      if (from !== to) prefetch(from)
    }
    request(motion.read())
    const unsubscribe = motion.subscribe(request)
    return () => {
      alive = false
      unsubscribe()
    }
  }, [motion])

  return ready
}
