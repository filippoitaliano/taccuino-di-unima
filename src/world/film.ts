// The film: glow, tilt-shift blur and colour, applied to every frame.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const LENS = {
  uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2(0.5, 0.46) }, uR: { value: new THREE.Vector2(9, 0.2) }, uF: { value: 1 }, uT: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uVignette: { value: 0.3 }, uSaturation: { value: 1.24 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx, uC, uR; uniform float uF, uT, uVignette, uSaturation; uniform vec3 uTint; varying vec2 vUv;
    void main(){
      vec2 q = (vUv - uC) / uR; float k = smoothstep(.55, 2.3, length(q)) * uF; vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (k > .02) { float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) * 6.283, w = 1.; c *= w;
        for (int i = 1; i <= 14; i++) { float r = sqrt(float(i) / 14.); a += 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * k * 9.; vec3 s = min(texture2D(tDiffuse, vUv + o * uPx).rgb, vec3(3.)); float p = 1. + dot(s, vec3(.33)) * .8; c += s * p; w += p; } c /= w; }
      vec2 v = vUv - .5; c *= 1. - uVignette * smoothstep(.25, .95, dot(v, v) * 2.6);
      float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSaturation); c *= mix(vec3(1.), uTint, .55);
      gl_FragColor = vec4(c, 1.); }`,
}
export class Film {
  comp: EffectComposer; glow: UnrealBloomPass; lens: ShaderPass; isOn = true
  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, private cam: THREE.Camera) {
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }))
    this.glow = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.7, 0.95); this.lens = new ShaderPass(LENS)
    this.comp.addPass(new RenderPass(scene, cam)); this.comp.addPass(this.glow); this.comp.addPass(this.lens); this.comp.addPass(new OutputPass())
  }
  measure(w: number, h: number) { const d = this.r.getPixelRatio(); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.glow.setSize(w * d * 0.5, h * d * 0.5); this.lens.uniforms.uPx.value.set(1 / w, 1 / h).multiplyScalar(Math.min(1.5, Math.max(0.7, h / 800))) }
  tune(o: { focus?: [number, number]; amplitude?: [number, number]; blur?: number; glow?: number; threshold?: number; tint?: THREE.Color; vignette?: number; saturate?: number }) {
    const u = this.lens.uniforms
    if (o.focus) u.uC.value.set(...o.focus); if (o.amplitude) u.uR.value.set(...o.amplitude); if (o.blur !== undefined) u.uF.value = o.blur; if (o.tint) u.uTint.value.copy(o.tint)
    if (o.saturate) u.uSaturation.value = o.saturate
    if (o.vignette !== undefined) u.uVignette.value = o.vignette; if (o.glow !== undefined) this.glow.strength = o.glow; if (o.threshold !== undefined) this.glow.threshold = o.threshold
  }
  render() { if (this.isOn) this.comp.render(); else this.r.render(this.scene, this.cam) }
  toss() { this.comp.dispose(); this.glow.dispose(); this.lens.dispose() }
}
