// Media Saver in glass: the logo as a fictional object. A frosted back tile, a thick clear front tile with a
// satin rim, a light-guide download arrow inside it, and photo prints that fly in and stack inside the glass.
// Units: millimetres. glass(), frosted(), guideMat() and setPulses() are adapted from
// styles/glass-product/demo/product.js, Lemo-Opuscar (c) 2026 Lemomo (LemoLab), MIT License.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ACC_A = new THREE.Color('#8fe3a8');   // sage-mint: the accent, reserved for light
export const ACC_B = new THREE.Color('#74d4e4');   // drifts to cyan with age

export function glass(o = {}) {
  return new THREE.MeshPhysicalMaterial(Object.assign({
    color: '#ffffff', metalness: 0, roughness: .015, transmission: 1, thickness: 3, ior: 1.52,
    dispersion: 5, attenuationColor: new THREE.Color('#f2f8f4'), attenuationDistance: 160,
    specularIntensity: 1, envMapIntensity: 1.25,
  }, o));
}
export const frosted = (o = {}) => glass(Object.assign({ color: '#eef3ef', transmission: .84, roughness: .4, thickness: 7, dispersion: 1.5, envMapIntensity: 1.1 }, o));
const metal = (color, rough, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 1, roughness: rough, envMapIntensity: 1.2 }, o));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const WHITE = canvasTex(2, 2, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); });

// Light guide: dark polished acrylic with comet pulses travelling along uv.x
export function guideMat(key) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#141716', roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: '#ffffff', emissiveMap: WHITE, envMapIntensity: 1.4 });
  const U = { uP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, .1, 0, 0)) }, uBase: { value: .02 }, uA: { value: ACC_A }, uB: { value: ACC_B } };
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 uP[8]; uniform float uBase; uniform vec3 uA, uB;`)
      .replace('#include <emissivemap_fragment>', `{
        float x = vEmissiveMapUv.x; vec3 acc = uA * uBase;
        for (int i = 0; i < 8; i++) { vec4 P = uP[i]; if (P.z <= 0.) continue;
          float d = x - P.x, w = abs(P.y), s = sign(P.y + 1e-6), a = d * s;
          float head = exp(-a * a / (w * w * .25)), tail = a < 0. ? exp(a / (w * 4.)) * .55 : 0.;
          float k = max(head, tail);
          acc += (mix(uA, uB, P.w + (1. - head) * .25) * k + vec3(head * head * head * .35)) * P.z; }
        totalEmissiveRadiance = acc; }`);
  };
  m.customProgramCacheKey = () => 'guide-' + key;
  return m;
}
export function setPulses(mat, list, base = .02) {
  const U = mat.userData.U; U.uBase.value = base;
  for (let i = 0; i < 8; i++) { const p = list[i]; U.uP.value[i].set(p ? p.p : 0, p ? p.w : .1, p ? p.a : 0, p ? p.h : 0); }
}

// A rounded-rectangle outline as a closed tube (the satin rim around the front tile)
function roundRectPath(w, h, r, z = 0, n = 24) {
  const pts = [], cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .1);
}
// A print: rounded rectangle, photo on the front, a thin white border, glossy
function printGeo(w, h, r) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 8 });
  // UVs of the front face span the print 0..1
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  g.translate(0, 0, -.25); return g;
}

export const TILE = { w: 34, h: 40, d: 9, backW: 34, backH: 34 };

export function makeSaver(photoTex) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = [];
  // off: offset along the explode axis (local Z); rot: tilt while exploded
  const add = (obj, z, off, rot = [0, 0, 0]) => { const g = new THREE.Group(); g.add(obj); g.position.z = z; body.add(g); parts.push({ g, z, off, rot, x: obj.position.x, y: obj.position.y }); return g; };

  // Back tile: frosted glass, up and to the left, behind (the logo's outlined square), with a dim cool-white emitter inside
  const back = new THREE.Group();
  back.add(new THREE.Mesh(new RoundedBoxGeometry(TILE.backW, TILE.backH, 4, 6, 4.5), frosted({ thickness: 9, side: THREE.DoubleSide })));
  const backGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6f4ea') });
  const backGlow = new THREE.Mesh(new THREE.CircleGeometry(TILE.backW * .26, 64), backGlowMat); backGlow.position.z = -.6; back.add(backGlow);
  back.position.set(-9, 9, 0);
  add(back, -9, -26, [.12, -.25, .05]);

  // Satin metal rim around the front tile
  const rim = new THREE.Mesh(new THREE.TubeGeometry(roundRectPath(TILE.w + .9, TILE.h + .9, 6.4), 400, .55, 12, true), metal('#d8dcd8', .18));
  add(rim, TILE.d / 2 - .2, 22, [-.1, .2, 0]);

  // Front tile: thick clear glass (strong lensing of the prints behind and inside it)
  const front = new THREE.Mesh(new RoundedBoxGeometry(TILE.w, TILE.h, TILE.d, 8, 6), glass({ thickness: 10, dispersion: 2.2, side: THREE.DoubleSide }));
  add(front, 0, 12, [0, .3, .04]);

  // The download arrow: light guides inside the glass (stem top → bottom, then the two arms from the tip outward)
  const stemMat = guideMat('stem'), armMat = guideMat('arm');
  const arrow = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, 11, 0), new THREE.Vector3(0, -10, 0)), 64, 1.05, 16), stemMat);
  arrow.add(stem);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, -10.3, 0), new THREE.Vector3(sx * 8, -2.3, 0)), 48, 1.05, 16), armMat);
    arrow.add(arm);
  }
  const caps = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 12), stemMat); caps.position.y = 11; arrow.add(caps);
  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(1.06, 24, 12), armMat); tipCap.position.y = -10.3; arrow.add(tipCap);
  add(arrow, 1.2, 4, [0, -.2, 0]);

  // Inner glow: lights the rim and the prints when the arrow fires
  const glow = new THREE.PointLight(ACC_A.clone(), 0, 60, 2); glow.position.set(0, -2, 6); body.add(glow);

  // Prints: they fly in and stack inside the tile, behind the arrow (opaque, so the glass refracts them)
  // "Develop": every print arrives as Telegram's soft preview and resolves into the original.
  // The preview is the photo shrunk to 24 px and magnified back (linear filtering = blur),
  // desaturated and darkened; uDev blends it into the full photo in both the diffuse and the
  // emissive lookup (the print is lit from within like a lightbox transparency).
  const previewOf = (tex) => {
    const img = tex.image, w = 24, h = Math.max(1, Math.round(24 * img.height / img.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  };
  const prints = photoTex.map((tex, i) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#7a7a7a', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .8, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .5 });
    const U = { uPrev: { value: previewOf(tex) }, uDev: { value: 1 } };
    m.userData.U = U;
    const DEV = `vec4 devMix(vec4 full, vec2 uv) {
        vec4 p = texture2D(uPrev, uv); float l = dot(p.rgb, vec3(.299, .587, .114));
        p.rgb = mix(vec3(l), p.rgb, .25) * .55;
        return mix(p, full, smoothstep(0., 1., uDev)); }`;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uPrev; uniform float uDev;\n${DEV}`)
        .replace('#include <map_fragment>', `#ifdef USE_MAP
          vec4 sampledDiffuseColor = devMix(texture2D(map, vMapUv), vMapUv);
          diffuseColor *= sampledDiffuseColor;
        #endif`)
        .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
          vec4 emissiveColor = devMix(texture2D(emissiveMap, vEmissiveMapUv), vEmissiveMapUv);
          totalEmissiveRadiance *= emissiveColor.rgb;
        #endif`);
    };
    m.customProgramCacheKey = () => 'print-develop';
    const border = new THREE.MeshPhysicalMaterial({ color: '#d9d6cc', emissive: '#f4f2ea', emissiveIntensity: .18, roughness: .5, envMapIntensity: .6 });
    const g = new THREE.Group();
    const frame = new THREE.Mesh(printGeo(26, 18.5, 1.2), border); frame.position.z = -.05; g.add(frame);
    const img = new THREE.Mesh(printGeo(24, 16.5, .7), m); img.position.z = .2; g.add(img);
    g.userData.dev = U.uDev;
    root.add(g);
    return g;
  });

  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  const setBackGlow = I => { backGlowMat.color.set('#e6f4ea').multiplyScalar(I); backGlow.visible = I > .001; };
  return { root, body, parts, stem: stemMat, arm: armMat, glow, prints, setBackGlow };
}

// Exploded view along the tile's local Z: e 0..1, spin adds a little self-rotation while apart
export function explode(s, e, spin = 0) {
  s.parts.forEach((p, i) => {
    p.g.position.z = p.z + p.off * e;
    const tx = Math.sin(i * 1.7 + .4) * .3, tz = Math.cos(i * 2.3 + .9) * .25;
    p.g.rotation.set((p.rot[0] + tx) * e, p.rot[1] * e + spin * p.off * .004 * e, (p.rot[2] + tz) * e);
  });
}
