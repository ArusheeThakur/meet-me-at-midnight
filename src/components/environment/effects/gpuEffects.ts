import {
  DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Mesh,
  Object3D, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import type { Bubble } from './bubbleField'
import { createCelestial } from './celestial'
import type { CelestialPose } from './celestial'
import { weightOf } from './simulation'
import type { EraBlend, PointerField, Viewport } from './simulation'
import { atmosphereFragment, bubbleFragment, bubbleVertex, screenVertex } from './shaders'

const atmosphereEras = new Set([4,6,9])

export type GpuFrame = {
  blend: EraBlend
  time: number
  dt: number
  pointer: PointerField
  bubbles: readonly Bubble[]
  bubbleCount: number
  bubbleOpacity: number
  celestial: CelestialPose | null
  waterReveal: number
  surge: number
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
      uWaterReveal:{value:0}, uSurge:{value:0},
      uImpulse:{value:new Vector3(.5,.5,100)},
    },
  })
  const background = new Mesh(sheet,atmosphere)
  background.frustumCulled = false
  background.renderOrder = 0
  scene.add(background)

  const celestial = createCelestial()
  scene.add(celestial.group)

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

  const dummy = new Object3D()
  let view: Viewport = {width:1,height:1}
  let blank = true
  let quality = 1
  let slowFrames = 0

  function resizeRenderer() {
    const mobile = view.width < 680
    const maxPixels = mobile ? 480_000 : 755_000
    const density = Math.min(window.devicePixelRatio || 1,mobile ? 1.11 : 1,Math.sqrt(maxPixels / (view.width * view.height)))
    renderer.setPixelRatio(density*quality)
    renderer.setSize(view.width,view.height,false)
    blank = false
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
    if (frame.bubbleOpacity > .006) {
      for (let i=0; i<frame.bubbleCount; i++) {
        const b = frame.bubbles[i]
        if (b.alpha < .014) continue
        dummy.position.set(b.x*view.width,(1-b.y)*view.height,4+b.depth)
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
    bubbleMaterial.uniforms.uTime.value = frame.time
  }

  function paint(frame: GpuFrame) {
    const { blend, pointer, time } = frame
    background.visible = (atmosphereEras.has(blend.from) && weightOf(blend.from,blend) > .002)
      || (atmosphereEras.has(blend.to) && weightOf(blend.to,blend) > .002)
    celestial.paint(frame.celestial,view,time,pointer)
    paintBubbles(frame)
    const active = background.visible || bubbles.visible || celestial.group.visible
    if (active) {
      slowFrames = frame.dt > .053 ? slowFrames+1 : Math.max(0,slowFrames-1)
      if (slowFrames >= 8 && quality > .65) {
        quality *= .79
        slowFrames = 0
        resizeRenderer()
      }
      const uniforms = atmosphere.uniforms
      uniforms.uTime.value=time
      uniforms.uFrom.value=blend.from
      uniforms.uTo.value=blend.to
      uniforms.uMix.value=blend.mix
      uniforms.uWaterReveal.value=frame.waterReveal
      uniforms.uSurge.value=frame.surge
      uniforms.uImpulse.value.set(pointer.impulseX,1-pointer.impulseY,pointer.impulseAge)
      renderer.render(scene,camera)
    } else if (!blank) renderer.clear()
    blank=!active
  }

  return {
    resize, paint, available: () => !context.isContextLost(),
    dispose() {
      sheet.dispose()
      plane.dispose()
      atmosphere.dispose()
      bubbleMaterial.dispose()
      bubbles.dispose()
      celestial.dispose()
      renderer.dispose()
    },
  }
}

export type GpuEffects = ReturnType<typeof createGpuEffects>
