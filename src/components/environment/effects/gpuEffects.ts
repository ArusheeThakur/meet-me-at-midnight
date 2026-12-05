import {
  CircleGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial,
  Object3D, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import { smooth } from '../../../data/choreography'
import type { Bubble } from './bubbleField'
import { createBotanicals } from './botanicals'
import { createCelestial } from './celestial'
import type { CelestialPose } from './celestial'
import { createEvermoreWoodland } from './evermoreWoodland'
import { createFearless } from './fearless'
import { createMeadowFlight } from './meadowFlight'
import { createRibbons } from './ribbons'
import type { EraBlend, Viewport } from './simulation'
import { atmosphereFragment, bubbleFragment, bubbleVertex, screenVertex } from './shaders'
import { createSpeakNowFireworks } from './speakNowFireworks'
import { createSpeakNowGarden } from './speakNowGarden'
import { createSpecularObjects } from './specularObjects'
import type { StageFrame } from './stageFrame'
import { createStageParticles } from './stageParticles'
import { createWater } from './water'

export type GpuFrame = {
  blend: EraBlend
  stage: StageFrame
  dt: number
  opening?: number
  bubbles: readonly Bubble[]
  bubbleCount: number
  bubbleOpacity: number
  celestial: CelestialPose | null
}

export function createGpuEffects(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  const camera = new OrthographicCamera(0, 1, 1, 0, .1, 1700)
  camera.position.z = 700
  const scene = new Scene()
  const sheet = new PlaneGeometry(2,2)
  const atmosphere = new ShaderMaterial({
    vertexShader:screenVertex, fragmentShader:atmosphereFragment,
    depthTest:false, depthWrite:false, transparent:true,
    uniforms: {
      uTime:{value:0}, uAspect:{value:1}, uMix:{value:1}, uFrom:{value:0}, uTo:{value:0},
      uPresence:{value:0}, uPerformer:{value:-1}, uIntroLight:{value:1}, uAurora:{value:0}, uMeadowDial:{value:0},
      uPointer:{value:new Vector3(.5,.5,0)}, uDial:{value:new Vector3()},
    },
  })
  const background = new Mesh(sheet,atmosphere)
  background.frustumCulled = false
  background.renderOrder = 0
  scene.add(background)

  const celestial = createCelestial()
  scene.add(celestial.group)
  // Compile the opening's materials while the viewport is still dark.
  void renderer.compileAsync(scene,camera).catch(() => {})
  const sculpturalWater = createWater()
  const ribbons = createRibbons()
  const botanicals = createBotanicals()
  const meadow = createMeadowFlight()
  scene.add(meadow.group)
  // The visible dial stays in the DOM. This depth-only disc occludes stems
  // and butterflies that travel behind it, while the rim vines stay in front.
  const dialDepth = new Mesh(new CircleGeometry(1, 96), new MeshBasicMaterial({ colorWrite: false }))
  dialDepth.visible = false
  dialDepth.renderOrder = -1
  scene.add(dialDepth)
  const specular = createSpecularObjects()
  const particles = createStageParticles()
  const stages = [ribbons, specular]
  scene.add(botanicals.group)
  scene.add(sculpturalWater.group)
  for (const effect of stages) {
    effect.group.visible = false
    scene.add(effect.group)
  }
  particles.points.visible = false
  scene.add(particles.points)

  const plane = new PlaneGeometry(2,2)
  const budget = 20
  const optics = new InstancedBufferAttribute(new Float32Array(budget*3),3).setUsage(DynamicDrawUsage)
  plane.setAttribute('bOptics',optics)
  const bubbleMaterial = new ShaderMaterial({
    vertexShader:bubbleVertex, fragmentShader:bubbleFragment,
    transparent:true, depthWrite:false, depthTest:false, uniforms:{uTime:{value:0}},
  })
  const bubbles = new InstancedMesh(plane,bubbleMaterial,budget)
  bubbles.frustumCulled = false
  bubbles.renderOrder = 4
  bubbles.instanceMatrix.setUsage(DynamicDrawUsage)
  scene.add(bubbles)
  bubbles.visible = false

  const dummy = new Object3D()
  const orderedBubbles: Bubble[] = []
  let view: Viewport = {width:1,height:1}
  let quality = 1
  let slowFrames = 0
  let steadyFrames = 0
  let woodland: ReturnType<typeof createEvermoreWoodland> | undefined
  let fearless: ReturnType<typeof createFearless> | undefined
  let garden: ReturnType<typeof createSpeakNowGarden> | undefined
  let fireworks: ReturnType<typeof createSpeakNowFireworks> | undefined

  function resizeRenderer() {
    const mobile = view.width < 680
    const maxPixels = mobile ? 480_000 : 1_190_000
    const density = Math.min(window.devicePixelRatio || 1,mobile ? 1.19 : 1.17,Math.sqrt(maxPixels / (view.width * view.height)))
    renderer.setPixelRatio(density*quality)
    renderer.setSize(view.width,view.height,false)
  }

  function resize(next: Viewport) {
    view = next
    resizeRenderer()
    camera.right = next.width
    camera.top = next.height
    camera.updateProjectionMatrix()
    atmosphere.uniforms.uAspect.value = next.width / next.height
  }

  function paintBubbles(frame: GpuFrame) {
    let count = 0
    orderedBubbles.length = 0
    if (frame.bubbleOpacity > .006) {
      for (let i=0; i<frame.bubbleCount; i++) if (frame.bubbles[i].alpha >= .014) orderedBubbles.push(frame.bubbles[i])
      orderedBubbles.sort((a,b)=>a.depth-b.depth)
      for (const b of orderedBubbles) {
        dummy.position.set(b.x*view.width,(1-b.y-b.lift)*view.height,4+b.depth)
        dummy.rotation.set(0,0,b.wobble*1.7)
        dummy.scale.set(b.radius*(1+b.wobble),b.radius*(1-b.wobble),1)
        dummy.updateMatrix()
        bubbles.setMatrixAt(count,dummy.matrix)
        optics.setXYZ(count++,b.alpha*frame.bubbleOpacity,b.seed,b.depth)
      }
    }
    bubbles.count = count
    bubbles.visible = count > 0
    if (!count) return
    bubbles.instanceMatrix.needsUpdate = true
    optics.needsUpdate = true
    bubbleMaterial.uniforms.uTime.value = frame.stage.time
  }

  function paint(frame: GpuFrame) {
    const { blend, stage } = frame
    const { time, pointer } = stage
    paintBubbles(frame)
    for (const effect of stages) effect.paint(stage)
    const opening = frame.opening
    botanicals.paint(stage, opening)
    meadow.paint(stage, opening, frame.dt, quality)
    const disk = stage.era !== 0 ? 0 : opening === undefined ? 1 : smooth(.30,.49,opening)
    dialDepth.visible = disk > .21 && stage.dial.radius > 0
    if (dialDepth.visible) {
      dialDepth.position.set(stage.dial.x,stage.dial.y,105)
      dialDepth.scale.setScalar(stage.dial.radius)
    }
    if (stage.era === 1 && !fearless) {
      fearless = createFearless()
      scene.add(fearless.group)
    }
    fearless?.paint(stage)
    if (stage.era === 2 && !garden) {
      garden = createSpeakNowGarden()
      fireworks = createSpeakNowFireworks()
      scene.add(garden.group,fireworks.group)
    }
    garden?.paint(stage)
    fireworks?.paint(stage)
    if (stage.era === 8 && !woodland) {
      woodland = createEvermoreWoodland()
      scene.add(woodland.group)
    }
    woodland?.paint(stage)
    slowFrames = frame.dt > .054 ? slowFrames+1 : Math.max(0,slowFrames-1)
    steadyFrames = frame.dt > .04 ? 0 : steadyFrames+1
    if (slowFrames >= 12 && quality > .69) {
      quality = Math.max(.69,quality*.83)
      slowFrames = steadyFrames = 0
      resizeRenderer()
    } else if (steadyFrames >= 150 && quality < 1) {
      quality = Math.min(1,quality*1.11)
      steadyFrames = 0
      resizeRenderer()
    }
    const density = renderer.getPixelRatio()
    const auroraLight=celestial.paint(frame.celestial,stage,density)
    sculpturalWater.paint(stage,density)
    particles.paint(stage,density,opening)
    const uniforms = atmosphere.uniforms
    uniforms.uTime.value=time
    uniforms.uIntroLight.value=opening===undefined?1:.73+.27*smooth(.02,.38,opening)
    uniforms.uMeadowDial.value=disk
    uniforms.uAurora.value=auroraLight
    uniforms.uFrom.value=blend.from
    uniforms.uTo.value=blend.to
    uniforms.uMix.value=blend.mix
    uniforms.uPresence.value=stage.presence
    uniforms.uPerformer.value=stage.era
    uniforms.uPointer.value.set(pointer.x,1-pointer.y,pointer.strength)
    if (stage.era === 0 || stage.era === 1 || stage.era === 4) uniforms.uDial.value.set(stage.dial.x/view.width,stage.dial.y/view.height,stage.dial.radius/view.height)
    renderer.render(scene,camera)
  }

  return {
    resize, paint, available: () => !context.isContextLost(),
    get paperReady() { return specular.paperReady },
    dispose() {
      sheet.dispose()
      plane.dispose()
      atmosphere.dispose()
      bubbleMaterial.dispose()
      bubbles.dispose()
      celestial.dispose()
      sculpturalWater.dispose()
      for (const effect of stages) effect.dispose()
      botanicals.dispose()
      meadow.dispose()
      dialDepth.geometry.dispose()
      dialDepth.material.dispose()
      fearless?.dispose()
      garden?.dispose()
      fireworks?.dispose()
      woodland?.dispose()
      particles.dispose()
      renderer.dispose()
    },
  }
}

export type GpuEffects = ReturnType<typeof createGpuEffects>
