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
/** Gli edifici: ogni pezzo sa se è muro, tetto o vetro. Qui prendono i colori della città, le tegole, la neve e le luci di notte. */
export function vestiEdifici(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float parte; attribute vec3 aMuro, aTetto; varying float vParte, vAcceso; varying vec3 vL, vNo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position; vNo = normal; vParte = floor(parte); vAcceso = step(.46, fract(sin(floor(parte * 100. + .5) * 12.9898 + floor(instanceMatrix[3].x * 7. + .5) * 4.137 + floor(instanceMatrix[3].z * 7. + .5) * 7.713) * 437.5853)); vColor.rgb *= parte > .5 && parte < 1.5 ? aMuro : parte > 1.5 && parte < 2.5 ? aTetto : vec3(1.);')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vParte, vAcceso; varying vec3 vL, vNo; uniform float uNotte, uNeve;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nn = normalize(vNo); float vetro = step(2.5, vParte), acceso = step(.5, vAcceso), lungo = abs(nn.x) > abs(nn.z) ? vL.z : vL.x;
        if (vetro > .5) { diffuseColor.rgb = mix(vec3(.3, .5, .66), vec3(.68, .86, .95), smoothstep(-.5, .9, sin((lungo + vL.y) * 5.))) * (1. - .5 * uNotte); }
        else {
          if (vParte > 1.5 && nn.y > .2 && nn.y < .97) { float fila = vL.y * 13., t = fract(fila), col = fract(lungo * 7. + .5 * mod(floor(fila), 2.)); diffuseColor.rgb *= .84 + .22 * smoothstep(0., .5, t) - .09 * step(col, .12); }  // tegole
          if (nn.y < .5) diffuseColor.rgb *= .84 + .16 * smoothstep(-.05, .35, vL.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .97, 1.), uNeve * smoothstep(.45, .7, nn.y) * .92);
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (vec3(1., .74, .36) * vetro * acceso * .95 + diffuseColor.rgb * .05) * uNotte;')
  }
}
