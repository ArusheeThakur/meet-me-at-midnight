import { discoveries } from '../../data/discoveries'
import type { Discovery } from '../../data/discoveries'

export const discoveryStorageKey = 'meet-me-at-midnight:discoveries:v1'
const known = new Set(discoveries.map(({ id }) => id))
const version = 1
const finaleDuration = 6.45

export function readDiscoveries(raw: string | null) {
  try {
    const data: unknown = raw ? JSON.parse(raw) : null
    if (!data || typeof data !== 'object' || !('version' in data) || data.version !== version
      || !('ids' in data) || !Array.isArray(data.ids)) return new Set<string>()
    return new Set(data.ids.filter((id): id is string => typeof id === 'string' && known.has(id)))
  } catch {
    return new Set<string>()
  }
}

export function savedDiscoveries() {
  try {
    return readDiscoveries(window.localStorage.getItem(discoveryStorageKey))
  } catch {
    return new Set<string>()
  }
}

export function storeDiscoveries(ids: ReadonlySet<string>) {
  try {
    window.localStorage.setItem(discoveryStorageKey, JSON.stringify({ version, ids: [...ids] }))
  } catch {
    // The current session remains usable when storage is blocked or full.
  }
}

export type DiscoveryCue = {
  discovery: Discovery
  serial: number
  started: number
  x: number
  y: number
  fresh: boolean
}

export type FinaleRun = { started: number; skippedAt?: number }
export function finaleAge(run: FinaleRun, now: number) {
  return (now - (run.skippedAt ?? run.started)) / 1000 + (run.skippedAt === undefined ? 0 : finaleDuration)
}
export const finaleSeconds = finaleDuration

// This bridge lets the shared renderer sample transient effects without
// driving React renders at animation speed.
export class DiscoveryStage {
  private position: { item: Discovery; target: HTMLButtonElement } | null = null
  private currentCue: DiscoveryCue | null = null
  private currentRun: FinaleRun | null = null
  private staticPainter: (() => void) | null = null

  get item() { return this.position?.item ?? null }
  get target() { return this.position?.target ?? null }
  get cue() { return this.currentCue }
  get finale() { return this.currentRun }
  get paintStatic() { return this.staticPainter }

  attach(item:Discovery, target:HTMLButtonElement) {
    this.position={item,target}
    return ()=>{
      if(this.position?.target===target)this.position=null
    }
  }
  record(cue:DiscoveryCue|null) { this.currentCue=cue }
  play(run:FinaleRun|null) { this.currentRun=run }
  setStaticPainter(paint:(()=>void)|null) { this.staticPainter=paint }
}

export function placeDiscoveryTarget(button: HTMLButtonElement, x: number, y: number, useMarker: boolean) {
  button.style.setProperty('--secret-x', x.toFixed(2) + 'px')
  button.style.setProperty('--secret-y', y.toFixed(2) + 'px')
  const marker = String(useMarker)
  if (button.dataset.marker !== marker) button.dataset.marker=marker
}
