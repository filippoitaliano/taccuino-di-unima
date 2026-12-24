// La pellicola: bagliori, sfocatura da modellino e colore, applicati a ogni fotogramma.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const LENTE = {
  uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2(0.5, 0.46) }, uR: { value: new THREE.Vector2(9, 0.2) }, uF: { value: 1 }, uT: { value: 0 }, uTinta: { value: new THREE.Color(1, 1, 1) }, uVi: { value: 0.3 }, uSa: { value: 1.24 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx, uC, uR; uniform float uF, uT, uVi, uSa; uniform vec3 uTinta; varying vec2 vUv;
    void main(){
      vec2 q = (vUv - uC) / uR; float k = smoothstep(.55, 2.3, length(q)) * uF; vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (k > .02) { float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) * 6.283, w = 1.; c *= w;
        for (int i = 1; i <= 14; i++) { float r = sqrt(float(i) / 14.); a += 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * k * 9.; vec3 s = min(texture2D(tDiffuse, vUv + o * uPx).rgb, vec3(3.)); float p = 1. + dot(s, vec3(.33)) * .8; c += s * p; w += p; } c /= w; }
      vec2 v = vUv - .5; c *= 1. - uVi * smoothstep(.25, .95, dot(v, v) * 2.6);
      float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSa); c *= mix(vec3(1.), uTinta, .55);
      gl_FragColor = vec4(c, 1.); }`,
}
export class Pellicola {
  comp: EffectComposer; bagliore: UnrealBloomPass; lente: ShaderPass; accesa = true
  constructor(private r: THREE.WebGLRenderer, private scena: THREE.Scene, private cam: THREE.Camera) {
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }))
    this.bagliore = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.7, 0.95); this.lente = new ShaderPass(LENTE)
    this.comp.addPass(new RenderPass(scena, cam)); this.comp.addPass(this.bagliore); this.comp.addPass(this.lente); this.comp.addPass(new OutputPass())
  }
  misura(w: number, h: number) { const d = this.r.getPixelRatio(); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.bagliore.setSize(w * d * 0.5, h * d * 0.5); this.lente.uniforms.uPx.value.set(1 / w, 1 / h).multiplyScalar(Math.min(1.5, Math.max(0.7, h / 800))) }
  regola(o: { fuoco?: [number, number]; ampiezza?: [number, number]; sfoca?: number; bagliore?: number; soglia?: number; tinta?: THREE.Color; vignetta?: number; satura?: number }) {
    const u = this.lente.uniforms
    if (o.fuoco) u.uC.value.set(...o.fuoco); if (o.ampiezza) u.uR.value.set(...o.ampiezza); if (o.sfoca !== undefined) u.uF.value = o.sfoca; if (o.tinta) u.uTinta.value.copy(o.tinta)
    if (o.satura) u.uSa.value = o.satura
    if (o.vignetta !== undefined) u.uVi.value = o.vignetta; if (o.bagliore !== undefined) this.bagliore.strength = o.bagliore; if (o.soglia !== undefined) this.bagliore.threshold = o.soglia
  }
  gira() { if (this.accesa) this.comp.render(); else this.r.render(this.scena, this.cam) }
  butta() { this.comp.dispose(); this.bagliore.dispose(); this.lente.dispose() }
}
