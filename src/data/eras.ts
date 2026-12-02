type Palette = readonly [string, string, string, string, string]
type Metal = readonly [highlight: string, brass: string, shadow: string]

type EraConfig = {
  id: string
  name: string
  roman: string
  year: number
  palette: Palette
  metal: Metal
  engraving: 'botanical' | 'vine' | 'floral' | 'leaves' | 'deco' | 'scales' | 'iridescent' | 'woodland' | 'ivy' | 'astral' | 'literary' | 'theatre'
  particles: number
}

export const eras = [
  { id: 'debut', name: 'Taylor Swift', roman: 'I', year: 2006, palette: ['#142F29', '#386B50', '#83AA86', '#B5D4CA', '#F4E7C7'], metal: ['#E9D9AB', '#A48B56', '#443D25'], engraving: 'botanical', particles: 46 },
  { id: 'fearless', name: 'Fearless', roman: 'II', year: 2008, palette: ['#382711', '#89652D', '#D4A94F', '#F3DA96', '#FFF1D4'], metal: ['#F8E4A6', '#C19548', '#563910'], engraving: 'vine', particles: 65 },
  { id: 'speak-now', name: 'Speak Now', roman: 'III', year: 2010, palette: ['#21152F', '#51336C', '#895BA8', '#C69DDF', '#F1DCF8'], metal: ['#EDCDED', '#A97FAC', '#412A4B'], engraving: 'floral', particles: 50 },
  { id: 'red', name: 'Red', roman: 'IV', year: 2012, palette: ['#300D17', '#721E30', '#B43D44', '#C57E55', '#F4D8BB'], metal: ['#F5D5BA', '#C08871', '#512923'], engraving: 'leaves', particles: 33 },
  { id: '1989', name: '1989', roman: 'V', year: 2014, palette: ['#29465B', '#729FB6', '#B2D2DF', '#E3D8C8', '#F6EFE7'], metal: ['#F4ECE3', '#9CB1BB', '#405464'], engraving: 'deco', particles: 30 },
  { id: 'reputation', name: 'reputation', roman: 'VI', year: 2017, palette: ['#080909', '#202322', '#424C46', '#939C93', '#D7DBD7'], metal: ['#D3DEDA', '#778681', '#252F2F'], engraving: 'scales', particles: 39 },
  { id: 'lover', name: 'Lover', roman: 'VII', year: 2019, palette: ['#956D9F', '#D99FBD', '#F5B8CF', '#BBDCE8', '#FFF0D8'], metal: ['#FFD9D8', '#C690AF', '#694E75'], engraving: 'iridescent', particles: 45 },
  { id: 'folklore', name: 'folklore', roman: 'VIII', year: 2020, palette: ['#222A27', '#515C54', '#90978D', '#C3C7BE', '#E5E4DF'], metal: ['#E3E4D8', '#9CA693', '#3F4A42'], engraving: 'woodland', particles: 60 },
  { id: 'evermore', name: 'evermore', roman: 'IX', year: 2020, palette: ['#29251C', '#55442D', '#93704C', '#B28A64', '#D9C4A1'], metal: ['#E6C5A4', '#A86C46', '#483420'], engraving: 'ivy', particles: 52 },
  { id: 'midnights', name: 'Midnights', roman: 'X', year: 2022, palette: ['#090D25', '#1C2850', '#494A80', '#A294C9', '#DCD6F0'], metal: ['#F3DCAB', '#B78C52', '#524027'], engraving: 'astral', particles: 103 },
  { id: 'poets', name: 'The Tortured Poets Department', roman: 'XI', year: 2024, palette: ['#201E1B', '#514D47', '#9B9387', '#D5CEC0', '#F5F0E7'], metal: ['#F4E9D3', '#ACA092', '#575046'], engraving: 'literary', particles: 32 },
  { id: 'showgirl', name: 'The Life of a Showgirl', roman: 'XII', year: 2025, palette: ['#3D2018', '#B74A24', '#F58A3E', '#EBC280', '#86B5AB'], metal: ['#FFE0A5', '#CD914B', '#66331F'], engraving: 'theatre', particles: 72 },
] as const satisfies readonly EraConfig[]

export type Era = (typeof eras)[number]

export const initialEraIndex = 0
export const hourDegrees = 360 / eras.length

export function wrapHour(index: number) {
  return ((index % eras.length) + eras.length) % eras.length
}
