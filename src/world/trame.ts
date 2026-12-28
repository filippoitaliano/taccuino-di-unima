// Le trame del plastico, calcolate dalla scheda grafica: erba, roccia e sabbia sul terreno; finestre, porte e tegole sulle case.
import type * as THREE from 'three'
import { DOMINIO, H, W } from './terreno'
type U = Record<string, { value: number }>
const RUMORE = 'float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}'

export function vestiTerra(m: THREE.MeshStandardMaterial, u: U, piazze: { value: THREE.Texture | null }) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u, { uPiazze: piazze })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz; vSu = normal;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ, vSu; uniform float uT, uNubi, uNeve; uniform sampler2D uPiazze; ${RUMORE}
        vec4 suolo(vec2 p) { return textureLod(uPiazze, (p + vec2(${(W / 2 - DOMINIO.X0).toFixed(1)}, ${(H / 2 - DOMINIO.Y0).toFixed(1)})) / vec2(${DOMINIO.DW.toFixed(1)}, ${DOMINIO.DH.toFixed(1)}), 0.); }`)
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
          vec4 cal = suolo(p); if (cal.r > .004) {                                                                 // terra battuta fra le case, e ciottoli tondi nelle piazze
            float terra = smoothstep(.25, .75, cal.r + (grana - .5) * .35) * (1. - roc); b = mix(b, mix(vec3(.72, .59, .4), vec3(.8, .82, .85), uNeve * .75) * (.92 + grana * .16), terra * .9);
            vec2 q = p * 3.2, c = floor(q), f = q - c, vicino = vec2(0.); float d1 = 9., d2 = 9.;
            for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = g + .5 + (vec2(hq(c + g), hq(c + g + 37.)) - .5) * .62; float e = distance(o, f); if (e < d1) { d2 = d1; d1 = e; vicino = c + o; } else d2 = min(d2, e); }
            float s = hq(floor(vicino * 8.)), c1 = smoothstep(.42, .58, suolo(vicino / 3.2).g + (s - .5) * .5), sf = max(.02, length(fwidth(q))), bordo = smoothstep(.05, .13 + sf, d2 - d1), lontano = smoothstep(.22, .55, sf);
            vec3 sasso = mix(mix(vec3(.66, .61, .54), vec3(.77, .73, .66), s), vec3(.86, .88, .91), uNeve * .7), fuga = mix(vec3(.55, .48, .39), vec3(.74, .77, .82), uNeve * .8);
            vec3 pav = mix(fuga, sasso * (1.05 - d1 * .22), bordo); pav = mix(pav, mix(fuga, sasso, .8), lontano); b = mix(b, pav, c1 * (1. - roc)); }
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
