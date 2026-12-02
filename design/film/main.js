// "Keep what you see" · a Glass Product Render hero loop for Media Saver (20 s, no sound, no text)
// Timeline at 120 BPM (beat 0.5 s, bar 2 s); every cut, sweep and pulse sits on the beat grid.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ei, ss, lerp, hash } from '/core/lib.js';
import { makeStudio } from './studio.js';
import { makeSaver, explode, setPulses, ACC_A, ACC_B } from './product.js';

const DUR = 20;
const T = {
  sweep1: [.5, 1.7], sweep2: [2.0, 3.2],
  arrive: [4.5, 5.5, 6.5, 7.5],          // each print lands inside the glass on a beat, and the arrow fires
  out: [8.0, 10.4], hover: 11.25, snap: 11.5,
  front: [12.0, 12.5, 13.0, 13.5, 14.0, 14.5, 15.0, 15.5],   // steady pulse on every beat in the hero shot
  fade: [19.3, 20],
};
const SAFELIGHT = new THREE.Color('#ff8a3d');   // the site's edge-code amber
const SHOTS = [[0, 4, 'dark'], [4, 8, 'prints'], [8, 12, 'explode'], [12, 16, 'front'], [16, 20, 'end']];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#000000');
const camera = new THREE.PerspectiveCamera(28, W / H, 1, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 2, ao: false });
post.bloom.strength = .2; post.bloom.threshold = 1.1; post.bloom.radius = .4;
post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .12; post.vig.uniforms.sat.value = 1.0;

const studio = makeStudio(renderer, scene);

const loader = new THREE.TextureLoader();
const photos = await Promise.all(['lake-dawn', 'desert-road', 'forest-falls', 'balloons'].map(n => loader.loadAsync(`photos/${n}.jpg`)));
photos.forEach(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
const saver = makeSaver(photos); scene.add(saver.root);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HOME = V(0, 22, 0);

// —— Light: arrow pulses (stem fires top → bottom, then both arms from the tip outward) ——
function arrowLight(t, mode) {
  const stem = [], arm = []; let flash = 0, base = 0;
  const fire = (t0, big) => {
    const dt = t - t0; if (dt < 0 || dt > 1.6) return;
    const A = big ? 11 : 8;
    stem.push({ p: dt / .42, w: .09, a: A * Math.exp(-dt / .9), h: clamp(dt * 1.2) });
    if (dt > .36) { const da = dt - .36; arm.push({ p: da / .3, w: .12, a: A * Math.exp(-da / .7), h: clamp(da * 1.4) }); }
    flash += (big ? 1.4 : 1) * Math.exp(-Math.max(0, dt - .38) / .16) * (dt > .3 ? 1 : 0);
  };
  if (mode === 1) base = .01 + .014 * (.5 + .5 * Math.sin(t * 2.4));   // standby breathing
  if (mode === 2) { T.arrive.forEach((a, i) => fire(a, i === 3)); base = .012 + flash * .04; }
  if (mode === 3) { T.front.forEach((a, i) => fire(a, i % 4 === 0)); base = .02 + flash * .05; }
  if (mode === 4) { base = .03 * (1 - seg(t, 16, 19)) + .012; }
  setPulses(saver.stem, stem, base); setPulses(saver.arm, arm, base);
  saver.glow.intensity = flash * 70; saver.glow.color.copy(ACC_A).lerp(ACC_B, clamp(flash * .4)).lerp(new THREE.Color('#ffffff'), .3);
  return flash;
}

// —— Prints: where each one is at time t (tile-local) ——
const STACK = i => V(0, 3.5, -1.6 - i * .55);
function placePrints(t, mode, e) {
  saver.prints.forEach((g, i) => {
    let p, rx = 0, ry = 0, rz = 0, vis = true;
    if (mode === 'empty') vis = false;
    else if (mode === 'fly') {
      const ta = T.arrive[i], u = seg(t, ta - 1.05, ta);
      if (u <= 0) vis = false;
      const k = eo(u), from = V(-95, 14 - i * 3, 26 + i * 4);
      p = from.clone().lerp(STACK(i), k); p.y += Math.sin(k * Math.PI) * 9;
      rx = (1 - k) * (.5 - i * .1); ry = (1 - k) * (1.1 + i * .15); rz = (1 - k) * (.35 - i * .2);
      // a soft settle after landing
      const after = t - ta; if (after > 0 && after < .5) p.z += Math.sin(after / .5 * Math.PI) * .25 * Math.exp(-after * 4);
    } else {
      p = STACK(i);
      const off = [-6, -11, -16, -21][i];
      p.z += off * e;
      const tx = Math.sin(i * 1.3 + 2) * .3, tz = Math.cos(i * 1.9 + 1) * .22;
      rx = tx * e; rz = tz * e;
    }
    g.visible = vis; if (!vis) return;
    g.position.copy(p); g.rotation.set(rx, ry, rz);
    // develop: a soft preview in flight, resolving into the original as the arrow fires on landing
    g.userData.dev.value = mode === 'fly' ? ss(seg(t, T.arrive[i] + .3, T.arrive[i] + 1.1)) : 1;
  });
}

const SW = (t, a, b) => { const u = seg(t, a, b); return u > 0 && u < 1 ? u : null; };
function frame(t) {
  const [t0, t1, name] = shotAt(t), u = seg(t, t0, t1);
  let pos, look = HOME.clone(), fov = 30, focus = HOME.clone(), aper = 260;
  const envO = { left: 1, right: 1, top: 1, front: .6, back: 1, key: 0 };
  let bg = .4, sweep = null, mode = 0, bloom = .18, spot = .03, caus = 0, backGlow = .15, e = 0;
  saver.root.position.copy(HOME); saver.root.rotation.set(0, 0, 0);

  switch (name) {
    case 'dark': {   // black; two sweeps draw the outline of the glass; the arrow breathes
      const amb = ss(seg(t, .9, 3.5));
      Object.assign(envO, { left: .08 * amb, right: .08 * amb, top: .04 * amb, front: 0, back: .14 * amb });
      const s1 = SW(t, ...T.sweep1), s2 = SW(t, ...T.sweep2);
      if (s1 != null) sweep = { x: lerp(-1, 1, s1), I: 6 * Math.sin(s1 * Math.PI), col: SAFELIGHT };
      if (s2 != null) sweep = { x: lerp(1, -1, s2), I: 6 * Math.sin(s2 * Math.PI), tilt: .25, col: SAFELIGHT };
      saver.root.rotation.y = -.42;
      pos = HOME.clone().add(V(34, 8, 104).lerp(V(28, 6, 92), eio(u))); fov = 30; aper = 150; bg = 0; spot = 0;
      backGlow = .05 * amb; mode = 1; placePrints(t, 'empty', 0); break;
    }
    case 'prints': {   // prints fly in from the left and land inside the glass, one per beat; the arrow fires on each
      saver.root.rotation.y = -.32;
      const az = lerp(-.34, -.18, eio(u));
      pos = HOME.clone().add(V(Math.sin(az) * 118, 12, Math.cos(az) * 118)); look = HOME.clone().add(V(-6, 0, 0)); fov = 33; aper = 120;
      bg = .55; mode = 2; caus = .5; placePrints(t, 'fly', 0); break;
    }
    case 'explode': {   // exploded view on a diagonal → held breath → snap on the beat → push in
      Object.assign(envO, { left: 1.4, right: 1.4, top: 1.5, front: .5, back: 1.6, key: 1.1 }); bg = .9;
      if (t < T.out[1]) e = eo(seg(t, ...T.out));
      else if (t < T.hover) e = 1 + .03 * seg(t, T.out[1], T.hover);
      else if (t < T.snap) e = 1.03 * (1 - ei(seg(t, T.hover, T.snap)));
      else e = 0;
      saver.root.rotation.set(-.08, .78, 0);   // explode axis about 40° to the line of sight
      explode(saver, e, (t - 8) * 1.2); placePrints(t, 'stack', e);
      const az = lerp(.18, .34, eio(seg(t, 8, 12))), push = eo(seg(t, T.snap, T.snap + .5));
      const d = lerp(150, 132, eio(u)) - 34 * push;
      pos = HOME.clone().add(V(Math.sin(az) * d, 16 - 5 * push, Math.cos(az) * d));
      look = HOME.clone().add(V(-6 * e, 0, -12 * e)); fov = 32; focus = HOME.clone().add(V(-2 * e, 0, -4 * e)); aper = lerp(60, 150, push);
      if (t >= T.snap) { const k = Math.exp(-(t - T.snap) / .08), fr = Math.floor(t * 24); pos.add(V(hash(fr) - .5, hash(fr + 9) - .5, 0).multiplyScalar(k * 2.2)); }
      mode = t >= T.snap ? 3 : 0; caus = t >= T.snap ? .6 : 0; backGlow = 0; break;
    }
    case 'front': {   // straight on, slight push: the arrow fires on every beat, rings spread over the floor
      saver.root.rotation.set(0, -.06 + t * .012, 0);
      pos = HOME.clone().add(V(4, 6, 104).lerp(V(2, 4, 94), eio(u))); look = HOME.clone().add(V(-2, 0, 0)); fov = 30; aper = 260;
      bg = .8; mode = 3; caus = .65; bloom = .26; spot = .05; backGlow = 0;
      placePrints(t, 'stack', 0); break;
    }
    case 'end': {   // slow pull back into negative space; the light cools to breathing, then black (the loop starts in black)
      saver.root.rotation.set(0, lerp(.1, .32, eio(u)), 0);
      const w = eio(u);
      pos = HOME.clone().add(V(lerp(6, 34, w), lerp(6, 14, w), lerp(86, 150, w))); fov = 30; aper = 160;
      bg = .8 * (1 - seg(t, 17, 19.5)); mode = 4; caus = .4 * (1 - seg(t, 16.5, 19)); backGlow = 0;
      Object.assign(envO, { left: lerp(1, .3, w), right: lerp(1, .3, w), top: lerp(1, .3, w), front: .3 * (1 - w), back: lerp(1.4, .5, w) });
      const s = SW(t, 16.0, 17.3); if (s != null) sweep = { x: lerp(-1, 1, s), I: 5 * Math.sin(s * Math.PI), tilt: -.2 };
      placePrints(t, 'stack', 0); break;
    }
  }
  if (name !== 'explode') explode(saver, 0);

  saver.setBackGlow(backGlow);
  scene.backgroundIntensity = bg; studio.U.uBgI.value = bg;
  const fl = arrowLight(t, mode);
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  const az = Math.atan2(camera.position.x, camera.position.z);
  if (sweep) sweep.az = az + Math.PI;
  studio.updateEnv(Object.assign(envO, { sweep: sweep || { I: 0 }, aura: { I: fl * .8, col: ACC_A } }));
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 14;
  post.bloom.strength = bloom + fl * .05;

  // Floor: caustic under the glass, a ring spreading from each fire
  const U = studio.U; U.uTime.value = t * .6; U.uSpot.value = spot;
  const swI = sweep ? sweep.I / 7 : 0, p = saver.root.position, h = p.y - studio.FLOOR.y;
  U.uC.value[0].set(p.x, p.z, 12 + h * .32, caus * (.35 + fl * .5) + swI * .5);
  U.uC.value[1].set(0, 0, 1, 0); U.uC.value[2].set(0, 0, 1, 0);
  for (const wv of U.uWave.value) wv.set(0, 0, 0, 0);
  let wi = 0;
  const hits = mode === 2 ? T.arrive : mode === 3 ? T.front.filter(x => name !== 'explode' || x >= T.snap) : [];
  if (mode === 3 && name === 'explode') hits.unshift(T.snap);
  for (const k of hits) {
    const dt = t - (k + .4); if (dt < 0 || dt > 2.2 || wi >= 12) continue;
    U.uWave.value[wi++].set(p.x, p.z, 8 + 52 * dt, .55 * Math.exp(-dt / .6));
  }
}

// —— 2D layer: only the fade in from black and the fade out to black (the loop seam) ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
function hud(t) {
  g.clearRect(0, 0, W, H);
  if (t < .5) { g.fillStyle = `rgba(0,0,0,${1 - ss(seg(t, 0, .5))})`; g.fillRect(0, 0, W, H); }
  const fo = seg(t, ...T.fade); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${ss(fo)})`; g.fillRect(0, 0, W, H); }
}

window.render = t => {
  frame(t);
  scene.updateMatrixWorld(); camera.updateMatrixWorld();
  studio.reflect(camera);
  post.composer.render();
  hud(t);
};
window.DUR = DUR;
window.EV = [];
window.READY = true;
