import { eras } from './eras'

export type Depth = 'distance' | 'middle' | 'foreground'
export type Entrance = 'bloom' | 'grow' | 'horse' | 'flight' | 'butterfly' | 'fabric' | 'coil' | 'ivy' | 'part' | 'descend' | 'orbit' | 'bubble' | 'ink' | 'curtain' | 'paper' | 'wave' | 'mist' | 'typewriter'
export type Ambient = 'still' | 'sway' | 'butterfly' | 'firefly' | 'horse' | 'flight' | 'fabric' | 'tide' | 'cloud' | 'bubble' | 'mirror' | 'leaf' | 'orbit' | 'ink' | 'paper' | 'feather'

type Framing = readonly [x: number, y: number, width: number]

export type ArtworkPlacement = {
  file: string
  depth: Depth
  desktop: Framing
  mobile: Framing
  entrance: Entrance
  ambient: Ambient
  rotation: number
  parallax: number
  opacity: number
  blur: number
  direction: 1 | -1
  scaleX?: -1
  mask?: 'scarf' | 'serpent'
  anchor?: 'dial' | 'curtain'
  highlight?: 'silver' | 'gem'
  sourceFolder?: string
  delay: number
}

type PlacementOptions = Partial<Omit<ArtworkPlacement, 'file' | 'depth' | 'desktop' | 'mobile' | 'entrance' | 'ambient'>>
const parallaxByDepth: Record<Depth, number> = { distance: 0.19, middle: 0.48, foreground: 0.83 }

function place(
  file: string, depth: Depth, desktop: Framing, mobile: Framing,
  entrance: Entrance, ambient: Ambient, options: PlacementOptions = {},
): ArtworkPlacement {
  return {
    file, depth, desktop, mobile, entrance, ambient,
    rotation: 0, parallax: parallaxByDepth[depth], opacity: 1, blur: 0, direction: 1, delay: 0,
    ...options,
  }
}

export const eraArtwork = {
  debut: [
    place('spring-garden', 'distance', [50, 50, 100], [50, 50, 100], 'mist', 'still', { parallax: .13, opacity: .88 }),
    place('meadow-grasses', 'distance', [44, 97, 59], [44, 96, 98], 'grow', 'sway', { opacity: .82, blur: .8 }),
    place('meadow-grasses', 'distance', [14, 82, 39], [2, 83, 54], 'grow', 'sway',
      { direction: -1, scaleX: -1, rotation: -8, delay: .21, opacity: .31, blur: 2.2 }),
    place('meadow-grasses', 'distance', [88, 88, 34], [98, 87, 53], 'grow', 'sway',
      { rotation: 9, delay: .31, opacity: .39, blur: 1.8 }),
    place('wildflower-bank-left', 'foreground', [3, 83, 35], [-3, 88, 56], 'grow', 'sway', { direction: -1, delay: .09, opacity: .91 }),
    place('wildflower-bank-right', 'foreground', [97, 86, 37], [104, 89, 54], 'grow', 'sway', { delay: .16, opacity: .89 }),
    place('blue-green-butterfly', 'middle', [22, 38, 16], [16, 29, 24], 'butterfly', 'butterfly', { rotation: -13, direction: -1, delay: .39 }),
    place('firefly-gold', 'foreground', [21, 77, 5], [16, 70, 10], 'bloom', 'firefly', { delay: .69 }),
    place('firefly-amber', 'middle', [81, 35, 4], [88, 33, 9], 'bloom', 'firefly', { delay: .73, direction: -1 }),
    place('firefly-lemon', 'foreground', [80, 72, 4.5], [83, 74, 11], 'bloom', 'firefly', { delay: .83 }),
    place('firefly-cream', 'middle', [18, 51, 3.8], [11, 46, 7], 'bloom', 'firefly', { delay: .94, direction: -1 }),
  ],
  fearless: [
    place('castle-in-golden-mist', 'distance', [83, 37, 37], [81, 24, 64], 'mist', 'still', { opacity: .87, delay: .44, parallax: .12 }),
    place('gilded-bough', 'middle', [2, 20, 23], [-8, 22, 45], 'mist', 'sway', { direction: -1, rotation: -31, opacity: .45, delay: .51 }),
    place('golden-flower-garland', 'foreground', [95, 94, 36], [103, 95, 49], 'mist', 'sway', { rotation: -5, opacity: .76, delay: .52 }),
    place('golden-flower-garland', 'foreground', [2, 93, 30], [-4, 94, 46], 'mist', 'sway', { scaleX: -1, rotation: 9, opacity: .57, delay: .59 }),
  ],
  'speak-now': [
    place('wisteria-garden', 'distance', [50, 50, 100], [50, 50, 100], 'mist', 'still', { parallax: 0 }),
  ],
  red: [
    place('crimson-silk-scarf', 'middle', [50, 50, 108], [54, 48, 176], 'fabric', 'fabric', { rotation: 9, mask: 'scarf', direction: -1, parallax: .30 }),
    place('russet-maple-leaf', 'distance', [78, 24, 6], [85, 20, 12], 'orbit', 'leaf', {
      sourceFolder: 'evermore', opacity: .77, rotation: -30, direction: -1, delay: .32, blur: .45,
    }),
    place('small-maple-leaf', 'foreground', [88, 83, 9.5], [91, 79, 15], 'orbit', 'leaf', {
      sourceFolder: 'evermore', opacity: .82, rotation: 29, delay: .59,
    }),
  ],
  '1989': [
    place('breaking-ocean-wave', 'middle', [31, 90, 62], [32, 83, 106], 'wave', 'tide', { direction: -1, opacity: .95 }),
    place('dune-grass-left', 'foreground', [0, 87, 15], [-5, 88, 27], 'grow', 'sway', { rotation: -12, direction: -1, delay: .22, opacity: .59 }),
    place('dune-grass-right', 'foreground', [100, 84, 15], [104, 86, 27], 'grow', 'sway', { rotation: 5, delay: .24, opacity: .62 }),
    place('seagull', 'middle', [24, 27, 32], [19, 25, 57], 'flight', 'flight', { rotation: -10, delay: .11 }),
  ],
  reputation: [
    place('silver-serpent', 'middle', [50, 46, 48], [50, 46, 115], 'coil', 'still', {
      anchor: 'dial', mask: 'serpent', parallax: 0, highlight: 'silver',
    }),
  ],
  lover: [
    place('rose-cloud-bank', 'distance', [3, 91, 41], [-11, 92, 70], 'part', 'cloud', { direction: -1, blur: 1.4, opacity: .44 }),
    place('sunlit-cloud-bank', 'distance', [99, 79, 34], [104, 83, 60], 'part', 'cloud', { delay: .24, blur: 1.8, opacity: .42 }),
    place('pearlescent-bubble', 'middle', [77, 25, 12], [80, 21, 23], 'bubble', 'bubble', { delay: .43 }),
    place('blue-pink-bubble', 'foreground', [83, 71, 11], [84, 72, 18], 'bubble', 'bubble', { delay: .59, direction: -1 }),
    place('small-iridescent-bubble', 'foreground', [12, 59, 6.5], [14, 62, 11], 'bubble', 'bubble', { delay: .65 }),
    place('tiny-iridescent-bubble', 'middle', [22, 20, 3.8], [25, 15, 8], 'bubble', 'bubble', { delay: .48, direction: -1 }),
  ],
  folklore: [
    place('woodland-pine-cluster', 'distance', [87, 46, 32], [102, 48, 53], 'mist', 'still', { opacity: .36, blur: 3, scaleX: -1 }),
    place('woodland-pine-cluster', 'distance', [32, 58, 28], [23, 59, 46], 'mist', 'still', { opacity: .37, blur: 2, delay: .20 }),
    place('woodland-pine-cluster', 'middle', [6, 45, 34], [-8, 51, 57], 'mist', 'still', { direction: -1, delay: .13 }),
    place('woodland-cabin', 'middle', [82, 68, 32], [92, 68, 53], 'mist', 'still', { delay: .33 }),
    place('fern-and-wildflower-bed', 'foreground', [17, 92, 48], [10, 88, 72], 'grow', 'sway', { direction: -1, delay: .29 }),
    place('fern-and-wildflower-bed', 'foreground', [95, 99, 30], [107, 89, 53], 'grow', 'sway',
      { scaleX: -1, opacity: .73, blur: 1, delay: .48 }),
    place('hanging-mirrorball', 'middle', [25, 17, 10.5], [23, 17, 20], 'descend', 'mirror', { delay: .36, highlight: 'silver' }),
  ],
  evermore: [
    place('golden-woodland', 'distance', [50, 50, 100], [50, 50, 100], 'mist', 'still', { parallax: 0 }),
    place('weeping-willow-bough', 'middle', [94, 8, 37], [104, 10, 63], 'mist', 'sway', { direction: -1, rotation: 8, delay: .38, opacity: .79, parallax: .26 }),
    place('weeping-willow-bough', 'middle', [-4, 8, 29], [-12, 8, 57], 'mist', 'sway', { scaleX: -1, rotation: -14, delay: .58, opacity: .59, parallax: .30 }),
    place('fern-and-wildflower-bed', 'foreground', [1, 98, 36], [-9, 99, 59], 'mist', 'sway', { sourceFolder: 'folklore', direction: -1, delay: .58, opacity: .58, parallax: .38 }),
    place('fern-and-wildflower-bed', 'foreground', [101, 101, 31], [108, 99, 56], 'mist', 'sway', { sourceFolder: 'folklore', scaleX: -1, delay: .74, opacity: .53, parallax: .39 }),
    place('looping-golden-thread', 'middle', [69, 77, 41], [73, 72, 68], 'fabric', 'fabric', { rotation: -17, delay: .55, opacity: .26 }),
    place('russet-maple-leaf', 'foreground', [84, 73, 5.5], [91, 70, 11], 'orbit', 'leaf', { rotation: 23, delay: .46 }),
    place('amber-maple-leaf', 'middle', [25, 62, 4.5], [17, 67, 9], 'orbit', 'leaf', { rotation: -17, direction: -1, delay: .57 }),
    place('small-maple-leaf', 'middle', [72, 30, 3.1], [84, 29, 7.8], 'orbit', 'leaf', { rotation: 38, delay: .64, opacity: .75 }),
  ],
  midnights: [
    place('violet-nebula', 'distance', [57, 56, 110], [57, 58, 181], 'bloom', 'cloud', { rotation: -10, opacity: .54, parallax: .14 }),
    place('violet-nebula', 'distance', [59, 18, 76], [57, 23, 132], 'bloom', 'cloud', { scaleX: -1, rotation: 9, blur: 2, opacity: .23, direction: -1 }),
    place('ornate-crescent-moon', 'middle', [18, 46, 26], [17, 26, 38], 'orbit', 'orbit', { rotation: -9, direction: -1, delay: .13 }),
    place('ringed-planet', 'middle', [82, 31, 35], [82, 28, 49], 'orbit', 'orbit', { rotation: -6, delay: .27 }),
    place('lavender-gemstone', 'foreground', [81, 73, 9.5], [88, 71, 17], 'bloom', 'orbit', { rotation: 13, delay: .61, highlight: 'gem' }),
  ],
  poets: [
    place('vertical-ink-blooms', 'distance', [84, 40, 32], [100, 45, 58], 'ink', 'ink', { blur: 2, opacity: .52 }),
    place('spreading-ink-bloom', 'middle', [12, 44, 42], [2, 52, 68], 'ink', 'ink', { opacity: .58, delay: .12 }),
    place('curled-manuscript', 'middle', [17, 29, 29], [15, 24, 49], 'paper', 'paper', { rotation: -14, delay: .27 }),
    place('fountain-pen-and-ink', 'middle', [79, 32, 13], [88, 27, 24], 'paper', 'paper', { rotation: 7, delay: .38 }),
    place('antique-typewriter', 'foreground', [17, 80, 31], [8, 77, 48], 'typewriter', 'still', { rotation: -5, delay: .47 }),
    place('overlapping-paper-sheets', 'foreground', [84, 73, 26], [94, 74, 45], 'paper', 'paper', { rotation: 12, delay: .49, direction: -1 }),
  ],
  showgirl: [
    place('grand-feather-fan', 'middle', [83, 68, 35], [95, 68, 52], 'bloom', 'sway', { rotation: 14, delay: .54 }),
    place('velvet-curtain-left', 'foreground', [18, 50, 38], [-23, 49, 114], 'curtain', 'fabric', { direction: -1, anchor: 'curtain', parallax: .29 }),
    place('velvet-curtain-right', 'foreground', [82, 50, 38], [123, 49, 114], 'curtain', 'fabric', { anchor: 'curtain', parallax: .29 }),
    place('orange-ostrich-feather', 'foreground', [22, 71, 17], [11, 73, 30], 'orbit', 'feather', { rotation: -16, delay: .51, direction: -1 }),
    place('ivory-ostrich-feather', 'foreground', [91, 40, 14], [96, 37, 24], 'orbit', 'feather', { rotation: 32, delay: .65 }),
    place('art-deco-gold-star', 'middle', [65, 17, 6.3], [73, 19, 13], 'bloom', 'orbit', { opacity: .83, delay: .57 }),
  ],
} satisfies Record<(typeof eras)[number]['id'], ArtworkPlacement[]>

const folders = eras.map(({ id }) => id === 'poets' ? 'tortured-poets' : id)

const liveReplacements = new Set([
  'blue-green-butterfly', 'firefly-gold', 'firefly-amber', 'firefly-lemon', 'firefly-cream',
  'crimson-silk-scarf', 'russet-maple-leaf', 'small-maple-leaf', 'amber-maple-leaf',
  'seagull', 'hanging-mirrorball',
  'trailing-ivy', 'curved-ivy-branch', 'looping-golden-thread', 'ornate-crescent-moon', 'ringed-planet',
  'vertical-ink-blooms', 'spreading-ink-bloom', 'fountain-pen-and-ink', 'grand-feather-fan', 'art-deco-gold-star',
])

export function artworkReplacement(file: string) {
  if (file === 'curled-manuscript' || file === 'overlapping-paper-sheets') return 'paper'
  return file === 'blue-green-butterfly' || liveReplacements.has(file) ? 'webgl' : undefined
}

export function artworkUrl(index: number, { file, sourceFolder }: ArtworkPlacement) {
  return import.meta.env.BASE_URL + 'assets/eras/' + (sourceFolder ?? folders[index]) + '/' + file + '.webp'
}
