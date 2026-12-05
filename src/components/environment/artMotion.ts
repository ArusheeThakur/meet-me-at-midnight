import gsap from 'gsap'
import { mix, smooth } from '../../data/choreography'
import type { ArtPose } from '../../data/choreography'
import type { ArtworkPlacement } from '../../data/eraArtwork'

export function paintArtwork(element: HTMLElement, placement: ArtworkPlacement, pose: ArtPose) {
  const enter = pose.act === 'enter'
  const resting = pose.act === 'rest'
  const side = placement.direction
  const delay = placement.delay
  const amount = resting ? 1 : enter ? smooth(delay * .39, 1, pose.progress) : 1 - smooth(0, 1 - delay * .12, pose.progress)
  if (placement.file === 'spring-garden') {
    element.style.setProperty('--spring-garden-reveal', String(smooth(.015, .65, amount)))
    return
  }
  if (placement.file === 'golden-woodland') {
    const clearing = enter ? smooth(.11, .92, amount) : smooth(.06, .94, amount)
    element.style.setProperty('--woodland-clearing', String(clearing))
    element.style.setProperty('--woodland-tone', String(smooth(.045, .69, amount)))
    return
  }
  if (placement.file === 'wisteria-garden') {
    element.style.setProperty('--garden-clearing', String(smooth(enter ? .13 : .06, .93, amount)))
    element.style.setProperty('--garden-opacity', String(smooth(.08, .73, amount)))
    return
  }
  const away = 1 - amount
  const arc = Math.sin(amount * Math.PI)
  const visible = smooth(0, .22, amount)
  const facing = enter ? -1 : 1
  let x = 0
  let y = 0
  let turn = 0
  let scale = 1
  let skew = 0
  let opacity = visible
  let reveal = 100
  let sweep = 360
  let iris = 100

  switch (placement.entrance) {
    case 'grow':
      y = away * 54
      turn = side * away * (enter ? 11 : -7)
      scale = mix(.82, 1, amount)
      reveal = amount * 100
      break
    case 'bloom':
      x = side * away * (placement.ambient === 'firefly' ? 23 : 16)
      y = away * (placement.ambient === 'firefly' ? (enter ? 23 : -26) : 12)
      scale = mix(.69, 1, amount)
      break
    case 'horse':
      x = away * (enter ? -51 : 109)
      y = away * (enter ? 6 : -12) - arc * 8 + Math.sin(amount * 5 * Math.PI) * arc * 1.05
      turn = facing * arc * 3.2
      opacity = smooth(0, .1, amount)
      break
    case 'butterfly':
      x = away * (enter ? 30 : -58) - arc * 7
      y = away * (enter ? 14 : -48) - arc * 12
      turn = facing * away * 32 + arc * 9
      scale = mix(.62, 1, amount) * (1 - Math.sin(amount * Math.PI * 7) ** 2 * arc * .066)
      break
    case 'flight':
      x = side * away * (enter ? -58 : 75) + side * arc * 8
      y = away * (enter ? 25 : -31) - arc * 10
      turn = facing * side * away * 23
      scale = mix(.73, 1, amount)
      break
    case 'fabric':
      x = side * away * (enter ? 93 : -102)
      y = away * (enter ? -23 : 21) + arc * 9
      turn = facing * away * 19 + arc * 12
      skew = arc * side * 8
      opacity = smooth(0, .11, amount)
      break
    case 'wave':
      y = away * 58 - arc ** 2 * (enter ? 14 : 5)
      x = away * (enter ? -12 : 18) + arc * 7
      scale = mix(.91, 1, amount) + arc * .07
      turn = arc * 3.5
      reveal = smooth(0, .76, amount) * 100
      opacity = smooth(0, .13, amount)
      break
    case 'coil':
      sweep = mix(-28, 360, amount)
      turn = away * (enter ? -10 : -7)
      scale = 1 + away * .12 - smooth(.72, .91, amount) * (1 - smooth(.91, 1, amount)) * .016
      break
    case 'ivy':
      turn = side * away * (enter ? -9 : 10)
      y = -away * 9
      break
    case 'part':
      x = side * (enter ? -1 : 1) * away * 51
      y = (enter ? 9 : 16) * away - arc * 2
      scale = mix(1.16, 1, amount)
      break
    case 'bubble':
      x = side * (away * (enter ? 17 : 19) - arc * 11)
      y = away * (enter ? 63 + delay * 24 : -58)
      scale = mix(enter ? .47 + delay * .48 : .84, 1, amount) + arc * .055
      break
    case 'mist':
      x = -side * away * 8
      y = away * 8
      reveal = amount * 100
      opacity = smooth(0, .47, amount)
      break
    case 'descend':
      y = -away * 62
      x = side * arc * 3
      turn = side * arc * 5
      break
    case 'orbit':
      x = side * (away * (enter ? -31 : 51) + arc * (enter ? 3 : 7))
      y = away * (enter ? 27 : -41) - arc * (placement.ambient === 'leaf' ? 7 : 10)
      turn = side * (facing * away * 27 + arc * (placement.ambient === 'leaf' ? 64 : 11))
      scale = mix(enter ? .68 : .46, 1, amount)
      break
    case 'ink':
      x = -side * away * 11
      scale = enter ? mix(.26, 1, amount) : mix(1.59, 1, amount)
      iris = enter ? mix(0, 110, amount) : mix(14, 110, amount)
      opacity = enter ? visible : smooth(0, .47, amount)
      break
    case 'paper':
      x = side * away * facing * 51
      y = away * (enter ? 34 : -53) - arc * 10
      turn = side * away * facing * 52
      iris = mix(9, 110, amount)
      break
    case 'typewriter':
      y = away * (enter ? 61 : 72)
      x = away * (enter ? -13 : -26)
      turn = -away * 14
      iris = mix(24, 110, amount)
      opacity = smooth(0, .13, amount)
      break
    case 'curtain':
      {
        const follow = Math.sin(amount * Math.PI) * .89
        element.style.setProperty('--curtain-travel', -side * away * (enter ? 81 : 91) + '%')
        element.style.setProperty('--curtain-tug', (follow * side * (enter ? 1 : -.65)) + 'deg')
      }
      opacity = smooth(0, .085, amount)
      break
  }

  if (placement.entrance !== 'curtain') {
    element.style.transform = 'translate3d(' + x + 'vw,' + y + 'svh,0) rotate(' + turn + 'deg) scale(' + scale + ') skewX(' + skew + 'deg)'
  }
  element.style.opacity = String(opacity)
  if (['grow', 'wave', 'mist'].includes(placement.entrance)) element.style.setProperty('--reveal', reveal + '%')
  if (placement.entrance === 'coil') element.style.setProperty('--sweep', sweep + 'deg')
  if (placement.entrance === 'ivy') {
    element.style.setProperty('--vine-draw', String(amount))
    element.style.setProperty('--vine-finish', String(smooth(.86, 1, amount)))
  }
  if (['ink', 'paper', 'typewriter'].includes(placement.entrance)) element.style.setProperty('--iris', iris + '%')
  if (placement.highlight === 'silver' && placement.entrance === 'coil') {
    element.style.setProperty('--landing-sheen', String((1 - smooth(.9, 1, amount)) * smooth(.68, .9, amount) * .42))
    element.style.setProperty('--landing-sheen-x', mix(22, 82, amount) + '%')
  }
}

export function ambientArtwork(ambient: HTMLElement, sheen: HTMLElement | null, placement: ArtworkPlacement) {
  const { direction: side, delay } = placement
  const ambientLoop = gsap.timeline({ paused: true })
  const base = { yoyo: true, repeat: -1, ease: 'sine.inOut' }
  switch (placement.ambient) {
    case 'sway':
      ambientLoop.to(ambient, { ...base, rotation: side * 2.5, skewX: side * 1.4, duration: 5.4 + delay * 4 }, 0)
      break
    case 'butterfly':
      ambientLoop.to(ambient, { ...base, x: side * 22, y: -23, rotation: side * 12, scaleX: .87, duration: 4.7 }, 0)
      break
    case 'firefly':
      ambientLoop.to(ambient, { ...base, x: side * 29, y: -21, opacity: .38, scale: .85, duration: 4.1 + delay * 3 }, 0)
      break
    case 'horse':
      ambientLoop.to(ambient, { ...base, xPercent: 4.6, yPercent: -1.2, duration: 8.6 }, 0)
      break
    case 'flight':
      ambientLoop.to(ambient, { ...base, xPercent: side * 2.8, yPercent: -2.4, rotation: side * 1.6, duration: 7.2 }, 0)
      break
    case 'fabric':
      ambientLoop.to(ambient, { ...base, skewX: side * 2, rotation: side * 1.25, scaleX: 1.018, duration: 6.3 }, 0)
      break
    case 'tide':
      ambientLoop.to(ambient, { ...base, xPercent: 2.6, yPercent: -2.8, scaleX: 1.045, duration: 7.1 }, 0)
      break
    case 'cloud':
      ambientLoop.to(ambient, { ...base, xPercent: side * 4.4, scaleX: 1.045, duration: 14.2 + delay * 4 }, 0)
      break
    case 'bubble':
      ambientLoop.to(ambient, { ...base, x: side * 23, y: -(25 + delay * 23), scale: 1.06, duration: 5.7 + delay * 6 }, 0)
      break
    case 'mirror':
      ambientLoop.to(ambient, { ...base, scaleX: .961, rotation: 2.5, duration: 7.7 }, 0)
      break
    case 'leaf':
      ambientLoop.to(ambient, { ...base, x: 19 * side, y: 18, rotation: 19 * side, scaleX: .82, duration: 5.9 + delay * 3 }, 0)
      break
    case 'orbit':
      ambientLoop.to(ambient, { ...base, xPercent: side * 4.8, yPercent: -4.5, rotation: side * 3.2, duration: 11 + delay * 5 }, 0)
      break
    case 'ink':
      ambientLoop.to(ambient, { ...base, scale: 1.09, rotation: 4.5, opacity: .70, duration: 13.6 }, 0)
      break
    case 'paper':
      ambientLoop.to(ambient, { ...base, x: 16 * side, y: -18, rotation: 7 * side, duration: 8.4 + delay * 4 }, 0)
      break
    case 'feather':
      ambientLoop.to(ambient, {
        ...base, x: 16 * side, y: 21, rotation: 11 * side, rotationY: side * 14,
        skewX: side * 2.8, scaleY: .972, duration: 7.1 + delay * 5.4,
      }, 0)
      break
  }

  if (sheen) {
    const scales=placement.file==='silver-serpent'
    ambientLoop.fromTo(sheen, { opacity: 0, '--sheen-x': '19%' }, {
      keyframes: [
        { opacity: scales ? .57 : .49, '--sheen-x': scales ? '56%' : '47%', duration: scales ? 2.9 : 2.1 },
        { opacity: 0, '--sheen-x': scales ? '105%' : '86%', duration: scales ? 3.7 : 3.3 },
      ],
      ease: 'sine.inOut',
      delay: 1.1 + delay,
      repeat: -1,
      repeatDelay: scales ? 5.3 : 4,
    }, 0)
  }
  return ambientLoop
}
