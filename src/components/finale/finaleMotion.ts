import { smooth } from '../../data/choreography'

export const finaleTitle = "13 O'Clock"
export const finaleSeconds = 7.35
export const sceneHandoff = .86
const returnSeconds = 1.18

export const eraLights = [
  '#83d8bb','#f4d189','#c79aef','#ee6f79','#8bd5e7','#a5bdbb',
  '#eeb3da','#c0d2c3','#dfaa68','#b4a8ee','#ded2d0','#ed9b6e',
] as const
export const eraReflections = [
  '#78cfd8','#fff0c5','#ead0ff','#b9385e','#6ea8da','#535b6e',
  '#a4d9ed','#a3b2aa','#bd704d','#727bc9','#746786','#9cc8b6',
] as const

export type FinaleRun = {
  era: number
  started: number
  skippedAt?: number
  ending?: { at: number; outcome: 'return' | 'replay' }
}

export function sampleFinale(run: FinaleRun, now: number, reduced: boolean) {
  const age = reduced ? finaleSeconds + .8
    : Math.max(0,(now - (run.skippedAt ?? run.started))/1000) + (run.skippedAt===undefined ? 0 : finaleSeconds)
  const elapsed = run.ending ? (now-run.ending.at)/1000 : 0
  const returnProgress = run.ending ? reduced ? 1 : smooth(.32,returnSeconds,elapsed) : 0
  const fade = run.ending ? (reduced ? 1 : smooth(0,.82,elapsed)) : 0
  const departureAge = run.ending && !reduced ? Math.max(0,age-elapsed) : age
  const exit = reduced ? 1 : smooth(.19,1.41,departureAge)
  const veil = smooth(.18,1.68,departureAge)*(1-returnProgress)
  return {
    age, exit, veil, fade, returnProgress,
    showScene: departureAge>=sceneHandoff && (!run.ending || elapsed<.81),
    finished: Boolean(run.ending) && (reduced || elapsed>=returnSeconds),
  }
}
