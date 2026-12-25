// Le trame del plastico, calcolate dalla scheda grafica: erba, roccia e sabbia sul terreno; finestre, porte e tegole sulle case.
import type * as THREE from 'three'
type U = Record<string, { value: number }>
const RUMORE = 'float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}'

export function vestiTerra(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz; vSu = normal;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ, vSu; uniform float uT, uNubi, uNeve; ${RUMORE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p = vQ.xz; float vic = smoothstep(75., 24., distance(cameraPosition, vQ)), grana = rq(p * 4.3) * .6 + rq(p * 11.) * .4, pend = 1. - normalize(vSu).y;
          vec3 b = diffuseColor.rgb; float verde = smoothstep(.015, .12, b.g - max(b.r * .92, b.b));
          b *= 1. + (rq(p * .5) - .5) * .16 + (grana - .5) * .2 * vic;                                            // chiazze larghe e grana fine
          b *= 1. + verde * (rq(vec2(p.x * 17., p.y * 5.)) - .5) * .3 * vic;                                       // fili d'erba
          float roc = smoothstep(.055, .16, pend + (grana - .5) * .05), righe = rq(vec2(vQ.y * 6. + rq(p * .7) * 2.4, (p.x + p.y) * .35));
          vec3 pietra = mix(vec3(.47, .4, .33), vec3(.62, .55, .45), righe) * (.88 + grana * .26); pietra = mix(pietra, b, .28);
          b = mix(b, mix(pietra, vec3(.8, .85, .9), uNeve * .45), roc);
          float neve = smoothstep(5.2, 6.4, vQ.y + (grana - .5) * .9) * (1. - .5 * roc); b = mix(b, vec3(.93, .96, 1.), neve);                 // cime innevate
          float riva = smoothstep(.34, .1, vQ.y + (grana - .5) * .14); b = mix(b, mix(vec3(.9, .78, .52), vec3(.86, .88, .9), uNeve * .5) * (.93 + grana * .12), riva); // spiaggia
          b *= 1. - .25 * smoothstep(.09, .0, vQ.y);                                                               // sabbia bagnata
          diffuseColor.rgb = b; }
        { vec2 u = vQ.xz * .055 - vec2(uT * .032, uT * .011); float n = rq(u) * .65 + rq(u * 2.3) * .35; diffuseColor.rgb *= 1. - uNubi * smoothstep(.42, .66, n); }`)
  }
}
const MISURE = '#include <common>\nvarying vec3 vL, vS, vNo; varying vec2 vChi;'
const PRENDI = '#include <begin_vertex>\n vL = position; vNo = normal; vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vChi = instanceMatrix[3].xz;'
export function vestiCase(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', MISURE).replace('#include <begin_vertex>', PRENDI)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `${MISURE} uniform float uNotte, uNeve; float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float vetro = 0., acceso = 0.;
        if (abs(vNo.y) < .5) {
          bool fianco = abs(vNo.x) > .5; float w = fianco ? vS.z : vS.x, a = (fianco ? vL.z : vL.x) + .5, h = vL.y * vS.y; bool torre = vS.y > 2.;
          if (vS.y > .28 && w > .3) {
            vec2 n = max(vec2(1.), floor(vec2(w / (torre ? .3 : .44), vS.y / (torre ? .42 : .6)) + .35)), q = vec2(a, vL.y) * n, id = floor(q), f = fract(q) - .5; vec2 lim = torre ? vec2(.34, .3) : vec2(.24, .23);
            float cornice = step(abs(f.x), lim.x + .09) * step(abs(f.y), lim.y + .09); vetro = step(abs(f.x), lim.x) * step(abs(f.y), lim.y);
            bool porta = vNo.z > .5 && !torre && vS.y < 1.7 && vS.y > .5; float px = abs(a - .5) * w;
            if (porta && px < .24 && h < .5) { vetro = cornice = 0.; if (px < .13 && h < .38) diffuseColor.rgb = mix(vec3(.36, .2, .13), vec3(.5, .3, .18), step(.3, fract(px * 14.))); else if (px < .17 && h < .42) diffuseColor.rgb *= 1.12; }
            acceso = step(.42, hh(id + floor(vChi * 7.) + (fianco ? 31. : 0.)));
            diffuseColor.rgb = mix(diffuseColor.rgb, torre ? diffuseColor.rgb * .92 : vec3(.97, .95, .9), cornice * (1. - vetro));
            vec3 cielo = mix(vec3(.3, .5, .66), vec3(.6, .8, .92), smoothstep(-.3, .35, f.y + f.x * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, cielo * (1. - .55 * uNotte), vetro * .9);
          }
          diffuseColor.rgb *= .86 + .14 * smoothstep(0., .3, h);
        } else diffuseColor.rgb = mix(diffuseColor.rgb * .9, vec3(.95, .97, 1.), uNeve * .85);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .74, .36) * vetro * acceso * uNotte * 1.5;')
  }
}
export function vestiTetti(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', MISURE).replace('#include <begin_vertex>', PRENDI)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `${MISURE} uniform float uNeve;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (abs(vNo.x) > .5) { float d = 1. - abs(vL.z) * 2. - vL.y; diffuseColor.rgb = d > .2 ? vec3(.98, .94, .86) : diffuseColor.rgb * .82; }                  // timpano chiaro col bordo del tetto
        else { float fila = vL.y * 5., t = fract(fila), colonna = fract(vL.x * vS.x / .17 + .5 * mod(floor(fila), 2.)); diffuseColor.rgb *= .86 + .2 * smoothstep(0., .5, t) - .1 * step(colonna, .1); if (vL.y > .93) diffuseColor.rgb *= 1.12;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .97, 1.), uNeve * smoothstep(.12, .3, vL.y + .1 * sin(vL.x * 19.))); }`)
  }
}
/** Centri e palestre: di notte si accendono i vetri, che sono le uniche parti azzurre chiare. */
export function accendiVetri(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNotte;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (vec3(1., .8, .45) * 1.3 * step(.4, vColor.b - vColor.r) + diffuseColor.rgb * .22) * uNotte;') }
}
