// The textures of the scale model, computed by the graphics card: grass, rock and sand on the terrain; windows, doors and tiles on the houses.
import type * as THREE from 'three'
import { DOMAIN, H, W } from './terrain'
type U = Record<string, { value: number }>
const NOISE = 'float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}'

export function dressGround(m: THREE.MeshStandardMaterial, u: U, plazas: { value: THREE.Texture | null }) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u, { uPlazas: plazas })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz; vUp = normal;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ, vUp; uniform float uT, uClouds, uSnow; uniform sampler2D uPlazas; ${NOISE}
        vec4 ground(vec2 p) { return textureLod(uPlazas, (p + vec2(${(W / 2 - DOMAIN.X0).toFixed(1)}, ${(H / 2 - DOMAIN.Y0).toFixed(1)})) / vec2(${DOMAIN.DW.toFixed(1)}, ${DOMAIN.DH.toFixed(1)}), 0.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p = vQ.xz; float near = smoothstep(75., 24., distance(cameraPosition, vQ)), grain = rq(p * 4.3) * .6 + rq(p * 11.) * .4, slope = 1. - normalize(vUp).y;
          vec3 b = diffuseColor.rgb; float greens = smoothstep(.015, .12, b.g - max(b.r * .92, b.b));
          b *= 1. + (rq(p * .5) - .5) * .16 + (grain - .5) * .2 * near;                                            // broad patches and fine grain
          b *= 1. + greens * (rq(vec2(p.x * 17., p.y * 5.)) - .5) * .3 * near;                                       // blades of grass
          float rocky = smoothstep(.055, .16, slope + (grain - .5) * .05), stripes = rq(vec2(vQ.y * 6. + rq(p * .7) * 2.4, (p.x + p.y) * .35));
          vec3 stone = mix(vec3(.47, .4, .33), vec3(.62, .55, .45), stripes) * (.88 + grain * .26); stone = mix(stone, b, .28);
          b = mix(b, mix(stone, vec3(.8, .85, .9), uSnow * .45), rocky);
          float snowy = smoothstep(5.2, 6.4, vQ.y + (grain - .5) * .9) * (1. - .5 * rocky); b = mix(b, vec3(.93, .96, 1.), snowy);                 // snowy peaks
          float shore = smoothstep(.34, .1, vQ.y + (grain - .5) * .14); b = mix(b, mix(vec3(.9, .78, .52), vec3(.86, .88, .9), uSnow * .5) * (.93 + grain * .12), shore); // beach
          b *= 1. - .25 * smoothstep(.09, .0, vQ.y);                                                               // wet sand
          vec4 warmth = ground(p); if (warmth.r > .004) {                                                                 // beaten earth among the houses, and round cobbles in the squares
            float earth = smoothstep(.25, .75, warmth.r + (grain - .5) * .35) * (1. - rocky); b = mix(b, mix(vec3(.72, .59, .4), vec3(.8, .82, .85), uSnow * .75) * (.92 + grain * .16), earth * .9);
            vec2 q = p * 3.2, c = floor(q), f = q - c, close = vec2(0.); float d1 = 9., d2 = 9.;
            for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = g + .5 + (vec2(hq(c + g), hq(c + g + 37.)) - .5) * .62; float e = distance(o, f); if (e < d1) { d2 = d1; d1 = e; close = c + o; } else d2 = min(d2, e); }
            float s = hq(floor(close * 8.)), c1 = smoothstep(.42, .58, ground(close / 3.2).g + (s - .5) * .5), sf = max(.02, length(fwidth(q))), edge = smoothstep(.05, .13 + sf, d2 - d1), far = smoothstep(.22, .55, sf);
            vec3 pebble = mix(mix(vec3(.66, .61, .54), vec3(.77, .73, .66), s), vec3(.86, .88, .91), uSnow * .7), joint = mix(vec3(.55, .48, .39), vec3(.74, .77, .82), uSnow * .8);
            vec3 paved = mix(joint, pebble * (1.05 - d1 * .22), edge); paved = mix(paved, mix(joint, pebble, .8), far); b = mix(b, paved, c1 * (1. - rocky)); }
          diffuseColor.rgb = b; }
        { vec2 u = vQ.xz * .055 - vec2(uT * .032, uT * .011); float n = rq(u) * .65 + rq(u * 2.3) * .35; diffuseColor.rgb *= 1. - uClouds * smoothstep(.42, .66, n); }`)
  }
}
/** The buildings: every piece knows whether it is wall, roof or glass. Here they take the colours of the town, the tiles, the snow and the lights at night. */
export function dressBuildings(m: THREE.MeshStandardMaterial, u: U) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; attribute vec3 aWall, aRoof; varying float vPart, vOn; varying vec3 vL, vNo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position; vNo = normal; vPart = floor(part); vOn = step(.46, fract(sin(floor(part * 100. + .5) * 12.9898 + floor(instanceMatrix[3].x * 7. + .5) * 4.137 + floor(instanceMatrix[3].z * 7. + .5) * 7.713) * 437.5853)); vColor.rgb *= part > .5 && part < 1.5 ? aWall : part > 1.5 && part < 2.5 ? aRoof : vec3(1.);')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart, vOn; varying vec3 vL, vNo; uniform float uNight, uSnow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nn = normalize(vNo); float pane = step(2.5, vPart), litUp = step(.5, vOn), along = abs(nn.x) > abs(nn.z) ? vL.z : vL.x;
        if (pane > .5) { diffuseColor.rgb = mix(vec3(.3, .5, .66), vec3(.68, .86, .95), smoothstep(-.5, .9, sin((along + vL.y) * 5.))) * (1. - .5 * uNight); }
        else {
          if (vPart > 1.5 && nn.y > .2 && nn.y < .97) { float course = vL.y * 13., t = fract(course), col = fract(along * 7. + .5 * mod(floor(course), 2.)); diffuseColor.rgb *= .84 + .22 * smoothstep(0., .5, t) - .09 * step(col, .12); }  // tiles
          if (nn.y < .5) diffuseColor.rgb *= .84 + .16 * smoothstep(-.05, .35, vL.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .97, 1.), uSnow * smoothstep(.45, .7, nn.y) * .92);
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (vec3(1., .74, .36) * pane * litUp * .95 + diffuseColor.rgb * .05) * uNight;')
  }
}
