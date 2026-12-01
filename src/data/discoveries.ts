import { eras } from './eras'
import type { Era } from './eras'

export type Discovery = {
  id: string
  era: Era['id']
  label: string
  title: string
  explanation: string
  reference: 'Documented reference' | 'Fan interpretation'
  object: string
  accent: string
  desktop: readonly [number, number]
  mobile: readonly [number, number]
  art?: { file: string; point: readonly [number, number] }
  seconds: number
}

export const discoveries: readonly Discovery[] = [
  {
    id:'blue-butterfly',era:'debut',label:'Follow the blue butterfly',title:'Between the letters',
    explanation:'Swift hid messages in the capital letters of her early album booklets, a tradition echoed by this butterfly’s own note.',
    reference:'Documented reference',object:'butterfly',accent:'#a1e6e1',desktop:[21,38],mobile:[18,22],
    art:{file:'blue-green-butterfly',point:[.51,.48]},seconds:4.2,
  },
  {
    id:'lucky-engraving',era:'fearless',label:'Inspect the castle engraving',title:'Lucky number thirteen',
    explanation:'The castle engraving honors the number Swift has carried as a good-luck charm since her early tours.',
    reference:'Documented reference',object:'number',accent:'#ffdb91',desktop:[84,45],mobile:[79,25],seconds:3,
  },
  {
    id:'violet-button',era:'speak-now',label:'Press the violet jewel',title:'The third floor',
    explanation:'The violet jewel recalls the button Swift selects for the third floor in the “Bejeweled” video.',
    reference:'Documented reference',object:'jewel',accent:'#efc4ff',desktop:[80,33],mobile:[78,24],seconds:3.8,
  },
  {
    id:'ten-minute-mark',era:'red',label:'Inspect the etched time',title:'All Too Well (10 Minute Version)',
    explanation:'The time etched beside the silk is a nod to the extended recording of “All Too Well.”',
    reference:'Fan interpretation',object:'time',accent:'#ffa29a',desktop:[21,72],mobile:[19,70],seconds:3.6,
  },
  {
    id:'folded-plane',era:'1989',label:'Send the paper airplane flying',title:'Out of the Woods',
    explanation:'The airplane takes flight from a paper-plane motif associated with “Out of the Woods.”',
    reference:'Fan interpretation',object:'plane',accent:'#d9f7ff',desktop:[79,29],mobile:[80,22],seconds:4.4,
  },
  {
    id:'serpent-eye',era:'reputation',label:'Look into the serpent’s eye',title:'The serpent',
    explanation:'The silver scales catch the light in a tribute to the serpent imagery of the reputation era.',
    reference:'Fan interpretation',object:'eye',accent:'#a9e7c9',desktop:[66,15],mobile:[78,25],
    art:{file:'silver-serpent',point:[.7615,.041]},seconds:3.5,
  },
  {
    id:'heart-reflection',era:'lover',label:'Pop the heart-reflection bubble',title:'A heart in the light',
    explanation:'The bubble holds a fleeting heart in its reflection, an original interpretation of Lover’s pastel romance.',
    reference:'Fan interpretation',object:'bubble',accent:'#ffcef0',desktop:[81,64],mobile:[79,25],seconds:3,
  },
  {
    id:'silver-mirror',era:'folklore',label:'Touch the mirrorball',title:'mirrorball',
    explanation:'The forest mirrorball lends a moving silver reflection to Swift’s song about catching the light.',
    reference:'Fan interpretation',object:'mirror',accent:'#eff4e8',desktop:[22,19],mobile:[21,19],
    art:{file:'hanging-mirrorball',point:[.5,.67]},seconds:4.8,
  },
  {
    id:'champagne-glass',era:'evermore',label:'Raise the champagne glass',title:'champagne problems',
    explanation:'A flute hidden among the leaves gives “champagne problems” a quiet autumn toast.',
    reference:'Fan interpretation',object:'glass',accent:'#ffe0a8',desktop:[83,71],mobile:[80,72],seconds:4.1,
  },
  {
    id:'lavender-facet',era:'midnights',label:'Touch the lavender gemstone',title:'Bejeweled',
    explanation:'The gemstone scatters twelve colors of starlight in a tribute to “Bejeweled.”',
    reference:'Fan interpretation',object:'gem',accent:'#e5cdfd',desktop:[81,73],mobile:[87,71],
    art:{file:'lavender-gemstone',point:[.5,.50]},seconds:4.2,
  },
  {
    id:'second-sheet',era:'poets',label:'Lift the numbered page',title:'The Anthology',
    explanation:'The second sheet nods to The Anthology, the surprise second installment Swift released at 2 a.m.',
    reference:'Documented reference',object:'paper',accent:'#f4e3cb',desktop:[81,68],mobile:[79,80],
    art:{file:'overlapping-paper-sheets',point:[.48,.42]},seconds:3.7,
  },
  {
    id:'orange-door',era:'showgirl',label:'Open the little orange door',title:'The orange door',
    explanation:'This miniature door recalls Swift’s orange-door exit at the final Eras Tour show in Vancouver.',
    reference:'Documented reference',object:'door',accent:'#ffc27f',desktop:[79,70],mobile:[83,81],seconds:4.1,
  },
]

export const discoveryByEra = new Map(eras.map((era, index) =>
  [index, discoveries.find((discovery) => discovery.era === era.id)!] as const,
))

export const discoveryColors = eras.map((_, index) => discoveryByEra.get(index)!.accent)
