// Ivan Chisov, Jan 1942: Il-4 navigator, fighters, closed parachute, 7,000 m fall,
// snow ravine slide, cushion analogy, cavalry rescue, recovery. Uplifting:
// no graphic injury detail. update(id, f, camera) poses everything (pure).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, rep, ctex, planksHD, grassHD, cloudHD, facadeHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, POND_AT, camAt, smooth, clamp01, FOREGROUND, ShotDef, ivanAt, horseX } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 62, el: 16 }, 2: { az: 150 }, 3: { az: 150 }, 4: { az: 150 }, 5: { az: 150 },
  6: { az: 145 }, 7: { az: 150 }, 8: { az: 145 }, 9: { az: 150 }, 10: { az: 150 },
  11: { az: 145 }, 12: { az: 58, el: 14 }, 13: { az: 58, el: 14 }, 14: { az: 58, el: 14 }, 15: { az: -55, el: 10 },
};
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private town = new THREE.Group(); private station = new THREE.Group();
  private fields = new THREE.Group(); private snowSet = new THREE.Group();
  private hospital = new THREE.Group(); private airline = new THREE.Group();
  private memorial = new THREE.Group(); private park = new THREE.Group();
  private b17 = new THREE.Group(); private b17b = new THREE.Group(); private b17c = new THREE.Group();
  private wingTip = new THREE.Group(); private props: THREE.Group[] = [];
  private turret = new THREE.Group(); private train = new THREE.Group();
  private panes: { m: THREE.Mesh; d: number }[] = [];
  private shards: THREE.Mesh[] = []; private flak: THREE.Mesh[] = [];
  private puffs: THREE.Group[] = []; private smoke: THREE.Mesh[] = [];
  private tornChute = new THREE.Group(); private snowMound: THREE.Mesh | null = null;
  private spray: THREE.Mesh[] = []; private steam: THREE.Mesh[] = [];
  private ravine = new THREE.Group(); private pack = new THREE.Group();
  private horses: { g: THREE.Group; legs: THREE.Group[]; tail: THREE.Mesh }[] = [];
  private spray2: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // materials
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4"), stone = M("stoneGrey", "#b8ab94");
    const brick = M("stationBrick", "#c9a37e");
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7e8894", specular: "#d8dde2", shininess: 45 }), 0.15);
    const steelD = M("steelDark", "#3d444c"), wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glass = twoTone(new THREE.MeshPhongMaterial({ color: "#9fd4e8", specular: "#ffffff", shininess: 90, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0.1);
    const glassSolid = M("glassSolid", "#7fb6c9");
    const olive = M("sovietGreen", "#4e6e4a"), oliveD = M("sovietGreenD", "#3c5a3e"), belly = M("bellyGrey", "#a8b0a4");
    const black = M("nearBlack", "#23262e"), red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a");

    // ---------- town / coast ground ----------
    {
      const G = this.town, b = new Batch();
      b.add(quadUp(-260, 260, -260, 160, 90, 70, -0.35), lam("townGround", () => ({ map: grassHD() })));
      b.add(quadUp(-260, 260, -150, -58, 60, 16, -0.2), M("seaBlue", "#2f7fa3"));
      b.add(quadUp(-70, 70, -20, 22, 24, 8, -0.05), M("stationYard", "#9a8f7a"));
      b.build(G);
      const cols = ["#e8d9b8", "#d9b48f", "#c9d4dc", "#e3c2a8", "#d8cfae", "#cbb7a0"];
      for (let i = 0; i < 16; i++) {
        const x = -52 + i * 6.8 + ((i * 37) % 3), z = -27 - ((i * 29) % 3) * 5, h = 4.5 + ((i * 41) % 4);
        if (Math.abs(x) < 20 && z > -30) continue;
        const houseG = new THREE.Group(); houseG.position.set(x, 0, z);
        houseG.add(bx(M("house" + (i % 6), cols[i % 6]), -2.4, 0, -2, 2.4, h, 2));
        const rf = mesh(new THREE.ConeGeometry(3.6, 2.2, 4), lam("roofSlate" + (i % 2), () => ({ map: roofHD(i % 2 ? "#8f97a8" : "#a34a3a", i % 2 === 1) })), 0, h + 1.1, 0);
        rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.85); houseG.add(rf);
        for (const wx of [-1.3, 1.3]) houseG.add(bx(glassSolid, wx - 0.45, h * 0.45, 2, wx + 0.45, h * 0.45 + 1.1, 2.12));
        G.add(houseG);
      }
      // harbour cranes + grey U-boat pen blocks far behind (Saint-Nazaire context)
      for (const cx of [-38, -24, 30, 44]) {
        const cr = new THREE.Group(); cr.position.set(cx, 0, -52);
        cr.add(bx(steelD, -0.35, 0, -0.35, 0.35, 13, 0.35));
        cr.add(bx(steelD, -0.25, 12.4, -0.25, 9, 13, 0.25));
        cr.add(bx(steelD, 7.6, 8.5, -0.12, 7.85, 12.4, 0.12));
        G.add(cr);
      }
      for (const px of [-14, 8]) G.add(bx(M("penGrey", "#8a8f94"), px - 9, 0, -56, px + 9, 5.5, -46));
      const tb = new Batch();
      for (let i = 0; i < 18; i++) {
        const x = -46 + i * 5.4, z = i % 2 ? 17 : -19 - ((i * 31) % 6);
        if (Math.abs(x) < 22 && z > 0) continue;
        prop(tb, kit, i % 3 ? "tree_oak" : "tree_fat", x, 0, z, 6 + (i % 4));
      }
      tb.build(G);
      R.add(G);
    }
    // ---------- fields far below (sky shots) ----------
    {
      const G = this.fields;
      const cols = ["#eef4fb", "#dfeaf6", "#f6f9fc", "#d3e2f2", "#e8f0f8", "#cfe0f0", "#f2f6fa"];
      for (let i = 0; i < 42; i++) {
        const x = -150 + (i % 7) * 46, z = -130 + Math.floor(i / 7) * 42;
        const p = mesh(new THREE.PlaneGeometry(48, 44), M("field" + (i % 7), cols[i % 7]), x, -34, z);
        p.rotation.x = -Math.PI / 2; p.castShadow = false; G.add(p);
      }
      const river = mesh(new THREE.PlaneGeometry(340, 13), M("riverIce", "#a8d0e8"), 0, -33.8, -58);
      river.rotation.x = -Math.PI / 2; river.rotation.z = 0.16; river.castShadow = false; G.add(river);
      const sea = mesh(new THREE.PlaneGeometry(360, 90), M("seaSnow", "#e2ecf6"), 0, -33.9, -150);
      sea.rotation.x = -Math.PI / 2; sea.castShadow = false; G.add(sea);
      for (let i = 0; i < 26; i++) { // tiny town blocks below
        const x = -60 + ((i * 47) % 120), z = -46 + ((i * 31) % 44);
        G.add(bx(M("tinyTown" + (i % 4), ["#8a6a4c", "#77573e", "#96755a", "#6b4f38"][i % 4]), x - 2, -34, z - 1.6, x + 2, -31.8, z + 1.6));
      }
      R.add(G);
    }
    // ---------- Saint-Nazaire station: glass barrel roof ----------
    {
      const G = this.station;
      G.add(bx(M("ballast", "#6e6252"), -19, -0.1, -9.5, 19, 0.12, 9.5));
      for (const pz of [-6.8, 6.8]) {
        G.add(bx(stone, -18, 0, pz - 2.1, 18, 0.55, pz + 2.1));
        G.add(bx(white, -18, 0.55, pz + (pz > 0 ? -2.1 : 1.85), 18, 0.62, pz + (pz > 0 ? -1.85 : 2.1)));
      }
      for (const tz of [-3.3, 3.3]) for (const dz of [-0.75, 0.75])
        G.add(bx(steel, -18.5, 0.22, tz + dz - 0.09, 18.5, 0.34, tz + dz + 0.09));
      for (let x = -18; x <= 18; x += 1.5) for (const tz of [-3.3, 3.3])
        G.add(bx(wood, x - 0.32, 0.1, tz - 1.15, x + 0.32, 0.22, tz + 1.15));
      // back wall with arched windows; front low wall + columns (interior stays visible)
      G.add(bx(brick, -18, 0, -10.1, 18, 7.2, -9.5));
      for (let x = -15; x <= 15; x += 5) {
        G.add(bx(glassSolid, x - 1.25, 2.2, -9.52, x + 1.25, 6.2, -9.42));
        const arch = mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 18, 1, false, 0, Math.PI), glassSolid, x, 6.2, -9.47);
        arch.rotation.x = Math.PI / 2; arch.rotation.z = 0; G.add(arch);
      }
      G.add(bx(brick, -18, 0, 9.5, 18, 2.5, 10.1));
      for (let x = -17; x <= 17; x += 4.25) G.add(bx(steel, x - 0.22, 2.5, 9.58, x + 0.22, 7.2, 10.02));
      for (const ex of [-18, 18]) { // end walls with a big train arch opening
        G.add(bx(brick, ex - 0.3, 0, -10, ex + 0.3, 7.2, -5.4));
        G.add(bx(brick, ex - 0.3, 0, 5.4, ex + 0.3, 7.2, 10));
        G.add(bx(brick, ex - 0.3, 5.6, -5.4, ex + 0.3, 7.2, 5.4));
        G.add(bx(cream, ex - 0.36, 7.2, -10.2, ex + 0.36, 7.7, 10.2));
      }
      // glass barrel roof panes + ribs + purlins
      const roofY = (z: number) => 7.2 + (1 - (z / 9.8) ** 2) * 5.3;
      for (let ix = 0; ix < 12; ix++) for (let iz = 0; iz < 7; iz++) {
        const x = -16.5 + ix * 3, z = -8.4 + iz * 2.8;
        const pane = mesh(new THREE.PlaneGeometry(2.86, 3.05), glass, x, roofY(z), z);
        pane.rotation.x = -Math.PI / 2 + Math.atan2(roofY(z + 1.4) - roofY(z - 1.4), 2.8);
        pane.castShadow = false;
        this.panes.push({ m: pane, d: Math.hypot(x, z * 0.8) });
        G.add(pane);
      }
      for (let x = -18; x <= 18; x += 4.5) for (let iz = 0; iz < 7; iz++) {
        const z = -8.4 + iz * 2.8;
        const rib = bx(steelD, x - 0.14, -0.14, -1.55, x + 0.14, 0.14, 1.55);
        rib.position.set(0, roofY(z) + 0.06, z);
        rib.rotation.x = Math.atan2(roofY(z - 1.4) - roofY(z + 1.4), 2.8);
        G.add(rib);
      }
      for (let iz = 0; iz < 8; iz++) {
        const z = -9.8 + iz * 2.8;
        G.add(bx(steelD, -18, roofY(z) - 0.1, z - 0.11, 18, roofY(z) + 0.12, z + 0.11));
      }
      // clock, sign board (blank), benches, lamps, luggage
      const clock = mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.18, 24), white, 0, 6.4, -9.35);
      clock.rotation.x = Math.PI / 2; G.add(clock);
      G.add(bx(black, -0.07, 6.4, -9.22, 0.07, 7.25, -9.16));
      const hand = bx(black, -0.06, -0.06, -0.03, 0.75, 0.06, 0.03); hand.position.set(0, 6.4, -9.19); hand.rotation.z = -0.7; G.add(hand);
      G.add(bx(cream, -5.5, 4.6, -9.45, 5.5, 5.7, -9.3));
      G.add(bx(steelD, -5.5, 5.55, -9.44, 5.5, 5.7, -9.29));
      for (const bxPos of [[-11, 6.8], [11, 6.8], [-11, -6.8], [11, -6.8]] as const) {
        G.add(bx(planks, bxPos[0] - 1.7, 1.05, bxPos[1] - 0.4, bxPos[0] + 1.7, 1.22, bxPos[1] + 0.4));
        G.add(bx(steelD, bxPos[0] - 1.5, 0.55, bxPos[1] - 0.3, bxPos[0] - 1.3, 1.05, bxPos[1] + 0.3));
        G.add(bx(steelD, bxPos[0] + 1.3, 0.55, bxPos[1] - 0.3, bxPos[0] + 1.5, 1.05, bxPos[1] + 0.3));
      }
      for (const lx of [-12, -4, 4, 12]) {
        G.add(bx(steelD, lx - 0.05, 8.6, -0.05, lx + 0.05, 11.6, 0.05));
        const lamp = mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffe2a8" }), lx, 8.35, 0);
        lamp.castShadow = false; G.add(lamp);
      }
      for (let i = 0; i < 8; i++)
        G.add(bx(M("crate" + (i % 3), ["#a97c50", "#8a6a44", "#7d8c46"][i % 3]), -14 + i * 3.7, 0.55, 7.9, -12.6 + i * 3.7, 1.6, 9.0));
      // train on the back track
      const T = this.train; T.position.set(-2, 0, -3.3);
      const locoM = M("locoGreen", "#2e5a44"), coachM = M("coachTeal", "#2f5f6a");
      T.add(bx(locoM, 4, 1.0, -1.25, 11.5, 3.1, 1.25));
      const boiler = mesh(new THREE.CylinderGeometry(1.05, 1.05, 5.6, 18), black, 9.4, 2.5, 0);
      boiler.rotation.z = Math.PI / 2; T.add(boiler);
      T.add(bx(locoM, 4.2, 3.1, -1.35, 6.6, 5.0, 1.35));
      T.add(bx(glassSolid, 4.5, 3.9, 1.35, 6.3, 4.7, 1.44));
      T.add(mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.5, 12), black, 11.6, 4.1, 0));
      T.add(bx(red, 11.9, 0.7, -1.2, 12.5, 1.7, 1.2));
      for (let c = 0; c < 2; c++) {
        const cx = -3.5 - c * 10.5;
        T.add(bx(coachM, cx - 4.8, 1.1, -1.3, cx + 4.8, 3.9, 1.3));
        T.add(bx(M("coachRoof", "#4a3a34"), cx - 5.0, 3.9, -1.45, cx + 5.0, 4.35, 1.45));
        for (let wI = 0; wI < 6; wI++)
          T.add(bx(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), cx - 4 + wI * 1.6, 2.5, 1.3, cx - 3.1 + wI * 1.6, 3.4, 1.38));
      }
      for (const wx of [5.5, 8.5, 11, -7, -2, -17.5, -12.5]) for (const wz of [-0.95, 0.95]) {
        const wheel = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.22, 16), black, wx, 0.72, wz);
        wheel.rotation.x = Math.PI / 2; T.add(wheel);
      }
      G.add(T);
      R.add(G);
    }
    // ---------- B-17 builder ----------
    const buildB17 = (main: boolean) => {
      const B = new THREE.Group();
      const fus = mesh(new THREE.CylinderGeometry(1.55, 1.15, 19, 20), olive);
      fus.rotation.z = Math.PI / 2; B.add(fus);
      const nose = mesh(new THREE.SphereGeometry(1.5, 20, 14), glassSolid, 9.6, -0.1, 0);
      nose.scale.set(1.25, 0.95, 0.95); B.add(nose);
      const cockpit = mesh(new THREE.SphereGeometry(1.15, 18, 12), glassSolid, 6.4, 1.15, 0);
      cockpit.scale.set(1.7, 0.75, 0.95); B.add(cockpit);
      const tailCone = mesh(new THREE.CylinderGeometry(1.15, 0.4, 5.5, 16), olive, -11.8, 0.35, 0);
      tailCone.rotation.z = Math.PI / 2 - 0.1; B.add(tailCone);
      const fin = bx(olive, -14.6, 0.4, -0.16, -11.2, 4.6, 0.16); fin.rotation.z = 0.22; B.add(fin);
      B.add(bx(olive, -14.4, 0.9, -4.6, -12.2, 1.18, 4.6));
      // wings: inner both sides; outer right (z+) is the detachable tip on the main plane
      B.add(bx(olive, -2.6, -0.18, -13, 2.6, 0.18, main ? 6.5 : 13));
      if (main) {
        const tip = this.wingTip;
        tip.add(bx(olive, -2.3, -0.15, 6.5, 2.3, 0.15, 13));
        tip.add(bx(red, -2.3, -0.16, 12.4, 2.3, 0.16, 13));
        B.add(tip);
      }
      B.add(bx(belly, -2.4, -0.34, -6, 2.4, -0.16, 6));
      for (const ez of [-4.8, 4.8]) {
        const nac = mesh(new THREE.CylinderGeometry(0.78, 0.68, 4.6, 14), oliveD, 1.6, -0.35, ez);
        nac.rotation.z = Math.PI / 2; B.add(nac);
        const propG = new THREE.Group(); propG.position.set(4.05, -0.35, ez);
        for (let bl = 0; bl < 3; bl++) {
          const blade = bx(black, -0.06, -1.5, -0.13, 0.06, 1.5, 0.13);
          blade.rotation.x = (bl * Math.PI) / 3; propG.add(blade);
        }
        propG.add(mesh(new THREE.SphereGeometry(0.34, 12, 10), yellow));
        const disc = mesh(new THREE.CircleGeometry(1.58, 24),
          new THREE.MeshBasicMaterial({ color: "#dfe8ee", transparent: true, opacity: 0.12, side: THREE.DoubleSide }), 0, 0, 0);
        disc.rotation.y = Math.PI / 2; disc.castShadow = false; propG.add(disc);
        B.add(propG); if (main) this.props.push(propG);
      }
      // ball turret under the belly + twin guns
      const tur = main ? this.turret : new THREE.Group();
      tur.position.set(0.8, -1.95, 0); tur.visible = false; // Il-4: no ball turret
      tur.add(mesh(new THREE.SphereGeometry(1.05, 18, 14), oliveD));
      const turGlass = mesh(new THREE.SphereGeometry(0.72, 16, 12), glassSolid, 0.45, -0.15, 0);
      turGlass.scale.set(0.8, 0.85, 0.9); tur.add(turGlass);
      for (const gz of [-0.32, 0.32]) {
        const gun = mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 8), black, 1.35, -0.35, gz);
        gun.rotation.z = Math.PI / 2 - 0.25; tur.add(gun);
      }
      B.add(tur);
      for (const sz of [-1.58, 1.58]) { // Soviet red star on the fuselage
        const shape = new THREE.Shape();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 0.38 : 0.95;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (k === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
        }
        shape.closePath();
        const starM = mesh(new THREE.ShapeGeometry(shape), red, -5.5, 0.25, sz);
        if (sz < 0) starM.rotation.y = Math.PI;
        starM.castShadow = false; B.add(starM);
      }
      B.add(bx(black, 3.4, 1.5, -0.3, 5.2, 2.15, 0.3)); // top turret
      B.traverse((o) => { o.frustumCulled = false; });
      return B;
    };
    this.b17 = buildB17(true); this.b17b = buildB17(false); this.b17c = buildB17(false);
    this.b17b.scale.setScalar(0.82); this.b17c.scale.setScalar(0.7);
    R.add(this.b17, this.b17b, this.b17c);
    // flak bursts + smoke + cloud puffs + glass shards + torn parachute
    for (let i = 0; i < 16; i++) {
      const f = mesh(new THREE.SphereGeometry(0.9 + ((i * 37) % 10) / 9, 10, 8),
        new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? "#ff9a3a" : "#3a3f46", transparent: true, opacity: 0.85 }));
      f.castShadow = false; f.visible = false; f.layers.set(NOINK); this.flak.push(f); R.add(f);
    }
    for (let i = 0; i < 14; i++) {
      const sm = mesh(new THREE.SphereGeometry(1.1 + ((i * 31) % 10) / 6, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#555a60", transparent: true, opacity: 0.4 }));
      sm.castShadow = false; sm.visible = false; sm.layers.set(NOINK); this.smoke.push(sm); R.add(sm);
    }
    for (let i = 0; i < 12; i++) {
      const P = new THREE.Group();
      const cm = M("cloudPuff", "#f4f6fa");
      for (let k = 0; k < 5; k++) {
        const s = mesh(new THREE.SphereGeometry(1.6 + ((k * 41 + i * 13) % 10) / 5, 14, 10), cm,
          (k - 2) * 1.9, ((k * 29) % 3) * 0.55, ((k * 17) % 3 - 1) * 0.8);
        s.scale.y = 0.62; s.castShadow = false; P.add(s);
      }
      P.visible = false; this.puffs.push(P); R.add(P);
    }
    for (let i = 0; i < 42; i++) {
      const sh = mesh(new THREE.PlaneGeometry(0.55 + ((i * 37) % 10) / 14, 0.4 + ((i * 53) % 10) / 16),
        new THREE.MeshBasicMaterial({ color: "#cfeef8", transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      sh.castShadow = false; sh.visible = false; sh.layers.set(NOINK); this.shards.push(sh); R.add(sh);
    }
    {
      const C = this.tornChute;
      const canopyM = M("chuteCream", "#f2ead8");
      for (let i = 0; i < 3; i++) {
        const flap = mesh(new THREE.SphereGeometry(1.15, 14, 8, i * 1.9, 1.55, 0, Math.PI / 2.4), i === 1 ? red : canopyM, 0, 0, 0);
        flap.scale.y = 0.6; flap.rotation.z = i * 0.35 - 0.3; C.add(flap);
      }
      for (const a of [0.4, 2.2, 4.0]) {
        const line = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 5), steelD, Math.cos(a) * 0.55, -1.15, Math.sin(a) * 0.55);
        line.rotation.z = Math.cos(a) * 0.45; line.rotation.x = -Math.sin(a) * 0.45; C.add(line);
      }
      C.add(bx(M("chutePack", "#7a6a4a"), -0.5, -2.75, -0.35, 0.5, -2.05, 0.35));
      C.visible = false; R.add(C);
    }
    // ---------- snow analogy at PARK ----------
    {
      const b = new Batch();
      b.add(quadUp(POND_AT[0] - 30, POND_AT[0] + 30, POND_AT[2] - 30, POND_AT[2] + 30, 15, 15, 0.01),
        lam("parkGrass", () => ({ map: grassHD() })));
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        prop(b, kit, i % 3 ? "tree_cone" : "tree_oak", POND_AT[0] + Math.cos(a) * 17, 0, POND_AT[2] + Math.sin(a) * 15, 7 + (i % 4));
      }
      for (const dx of [-8, -4.5, 5.5, 9]) prop(b, kit, "hedge", POND_AT[0] + dx, 0, POND_AT[2] + 11.5, 1.5);
      b.build(this.park); R.add(this.park);
      const G = this.snowSet; G.position.set(POND_AT[0], 0, POND_AT[2]);
      const snowM = M("snowWhite", "#f6f9fc");
      const ground = mesh(new THREE.CylinderGeometry(10.5, 11.5, 0.5, 28), snowM, 0, 0.05, 3);
      ground.scale.z = 0.72; G.add(ground);
      this.snowMound = mesh(new THREE.SphereGeometry(2.7, 22, 16), snowM, 2.6, 0.1, 4.6);
      this.snowMound.scale.set(1.25, 0.52, 1); G.add(this.snowMound);
      const ice = bx(twoTone(new THREE.MeshPhongMaterial({ color: "#a8d8ee", specular: "#ffffff", shininess: 95 }), 0.1),
        -7.6, 0.28, 2.2, -2.2, 0.85, 6.4);
      G.add(ice);
      G.add(bx(white, -7.6, 0.85, 2.2, -2.2, 0.98, 2.65));
      // little greenhouse behind (the roof analogy made literal)
      const GH = new THREE.Group(); GH.position.set(-6.8, 0, 9.5); GH.rotation.y = 0.35;
      GH.add(bx(cream, -2.6, 0, -1.8, 2.6, 0.5, 1.8));
      for (const [px, pz] of [[-2.5, -1.7], [2.5, -1.7], [-2.5, 1.7], [2.5, 1.7], [0, -1.7], [0, 1.7]] as const)
        GH.add(bx(steelD, px - 0.09, 0.5, pz - 0.09, px + 0.09, 3.1, pz + 0.09));
      for (const sgn of [-1, 1]) {
        const pane = mesh(new THREE.PlaneGeometry(5.3, 2.5), glass, 0, 3.85, sgn * 0.95);
        pane.rotation.x = sgn * 0.72; pane.castShadow = false; GH.add(pane);
        const wall = mesh(new THREE.PlaneGeometry(5.3, 2.6), glass, 0, 1.8, sgn * 1.78);
        wall.castShadow = false; GH.add(wall);
      }
      for (let i = 0; i < 6; i++) {
        const plant = mesh(new THREE.ConeGeometry(0.42, 1.1, 8), M("ghPlant", "#4c9a37"), -2 + i * 0.8, 1.05, (i % 2 ? 0.7 : -0.7));
        GH.add(plant);
      }
      G.add(GH);
      for (let i = 0; i < 12; i++) {
        const sp = mesh(new THREE.SphereGeometry(0.3 + ((i * 37) % 10) / 22, 10, 8),
          new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9 }));
        sp.castShadow = false; sp.visible = false; sp.layers.set(NOINK); this.spray.push(sp); G.add(sp);
      }
      R.add(G);
    }
    // ---------- hospital ----------
    {
      const G = this.hospital;
      G.add(bx(M("hospFloor", "#cbbfa6"), -13, -0.25, -7, 13, 0, 9));
      G.add(bx(cream, -13, 0, -7.4, 13, 8.5, -6.8));
      G.add(bx(white, -13, 5.9, -6.85, 13, 6.25, -6.75));
      for (const wx of [-8.5, 0, 8.5]) {
        G.add(bx(glassSolid, wx - 1.7, 3.2, -6.85, wx + 1.7, 6.9, -6.72));
        G.add(bx(white, wx - 0.09, 3.2, -6.78, wx + 0.09, 6.9, -6.7));
        G.add(bx(white, wx - 1.7, 4.95, -6.78, wx + 1.7, 5.13, -6.7));
      }
      // red cross sign
      G.add(bx(white, 4.6, 6.7, -6.8, 6.6, 8.3, -6.62));
      G.add(bx(red, 5.35, 6.95, -6.66, 5.85, 8.05, -6.58));
      G.add(bx(red, 4.95, 7.3, -6.66, 6.25, 7.7, -6.58));
      // bed with teal blanket + pillow
      const bed = new THREE.Group(); bed.position.set(-0.6, 0, -1.2); bed.rotation.y = 0.12;
      bed.add(bx(steel, -3.4, 0.75, -1.25, 3.4, 1.05, 1.25));
      bed.add(bx(white, -3.35, 1.05, -1.2, 3.35, 1.42, 1.2));
      bed.add(bx(M("blanketTeal", "#3e7d86"), -0.6, 1.42, -1.28, 3.4, 1.72, 1.28));
      bed.add(bx(white, -3.25, 1.42, -0.95, -1.7, 1.85, 0.95));
      bed.add(bx(steel, -3.55, 0.4, -1.3, -3.35, 2.5, 1.3));
      bed.add(bx(steel, 3.35, 0.4, -1.3, 3.55, 2.0, 1.3));
      for (const [lx, lz] of [[-3.2, -1.05], [3.2, -1.05], [-3.2, 1.05], [3.2, 1.05]] as const)
        bed.add(bx(steelD, lx - 0.11, 0, lz - 0.11, lx + 0.11, 0.75, lz + 0.11));
      G.add(bed);
      G.add(bx(planks, -5.6, 0, -2.2, -4.2, 1.5, -0.9)); // side table
      G.add(mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.85, 12), glassSolid, -4.9, 1.95, -1.55)); // water jug
      const chair = new THREE.Group(); chair.position.set(5.6, 0, 0.6); chair.rotation.y = -0.5;
      chair.add(bx(planks, -0.85, 1.05, -0.8, 0.85, 1.25, 0.8));
      chair.add(bx(planks, -0.85, 1.25, -0.95, 0.85, 3.1, -0.75));
      for (const [lx, lz] of [[-0.7, -0.65], [0.7, -0.65], [-0.7, 0.65], [0.7, 0.65]] as const)
        chair.add(bx(wood, lx - 0.1, 0, lz - 0.1, lx + 0.1, 1.05, lz + 0.1));
      G.add(chair);
      for (const lx of [-6, 6]) { // curtain rails + curtains
        G.add(bx(steel, lx - 2.6, 5.6, -3.4, lx + 2.6, 5.78, -3.28));
        G.add(bx(M("curtain", "#a8c8bc"), lx - 2.6, 1.2, -3.42, lx - 1.2, 5.6, -3.26));
      }
      R.add(G);
    }
    // ---------- airline ----------
    {
      const G = this.airline;
      G.add(bx(M("tarmac", "#5a6068"), -34, -0.3, -16, 34, 0, 16));
      for (let x = -30; x <= 30; x += 6) G.add(bx(white, x - 1.6, 0.01, 7.6, x + 1.6, 0.09, 8.15));
      G.add(bx(yellow, -34, 0.01, -6.4, 34, 0.09, -5.9));
      const A = new THREE.Group(); A.position.set(1, 3.4, -2); A.rotation.y = 0.42;
      const fus = mesh(new THREE.CylinderGeometry(1.9, 1.6, 21, 22), white);
      fus.rotation.z = Math.PI / 2; A.add(fus);
      const nose = mesh(new THREE.SphereGeometry(1.9, 20, 14), white, 10.5, 0, 0);
      nose.scale.set(1.35, 1, 1); A.add(nose);
      A.add(bx(M("airlineBlue", "#2c6aa8"), -10.4, -0.55, 1.78, 10.2, 0.15, 1.94));
      for (let i = 0; i < 11; i++) A.add(bx(glassSolid, -8.6 + i * 1.75, 0.55, 1.82, -7.9 + i * 1.75, 1.2, 1.96));
      A.add(bx(glassSolid, 10.9, 0.7, 0.9, 12.2, 1.45, 1.7));
      A.add(bx(M("airlineBlue", "#2c6aa8"), -2.0, -0.5, -10.5, 1.7, -0.18, 10.5));
      for (const ez of [-5.2, 5.2]) {
        const eng = mesh(new THREE.CylinderGeometry(0.85, 0.75, 3.2, 16), steel, 1.8, -1.5, ez);
        eng.rotation.z = Math.PI / 2; A.add(eng);
      }
      const fin = bx(M("airlineBlue", "#2c6aa8"), -11.8, 1.2, -0.18, -8.6, 5.4, 0.18);
      fin.rotation.z = 0.3; A.add(fin);
      A.add(bx(white, -11.6, 1.4, -4.4, -9.8, 1.68, 4.4));
      for (const [wx, wz] of [[8.5, 0], [-0.5, -1.7], [-0.5, 1.7]] as const) {
        A.add(bx(steelD, wx - 0.14, -3.1, wz - 0.14, wx + 0.14, -1.4, wz + 0.14));
        const wheel = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14), black, wx, -3.15, wz);
        wheel.rotation.x = Math.PI / 2; A.add(wheel);
      }
      // boarding stairs
      const stairs = new THREE.Group(); stairs.position.set(7.6, 0, 3.4); stairs.rotation.y = 0.5;
      for (let i = 0; i < 6; i++) stairs.add(bx(steel, -0.9, i * 0.52, i * 0.55, 0.9, i * 0.52 + 0.18, i * 0.55 + 0.7));
      A.add(stairs);
      G.add(A);
      // terminal + tower behind
      G.add(bx(cream, -26, 0, -15, -6, 6.5, -10));
      G.add(bx(glassSolid, -25.4, 2.2, -10.05, -6.6, 5.4, -9.9));
      G.add(bx(M("termRoof", "#8f97a8"), -26.6, 6.5, -15.6, -5.4, 7.1, -9.4));
      G.add(bx(stone, 15.2, 0, -14.2, 17.2, 12, -12.2));
      G.add(bx(glassSolid, 14.4, 12, -15, 18, 14.2, -11.4));
      G.add(bx(steelD, 14.2, 14.2, -15.2, 18.2, 14.7, -11.2));
      R.add(G);
    }
    // ---------- memorial (in front of the station) ----------
    {
      const G = this.memorial; G.position.set(0.4, 0.55, 5.0);
      G.add(bx(stone, -1.7, 0, -0.55, 1.7, 2.7, 0.55));
      G.add(bx(cream, -1.35, 0.45, 0.55, 1.35, 2.3, 0.68));
      G.add(bx(steelD, -2.1, -0.55, -1.1, 2.1, 0.02, 1.5));
      const wreath = mesh(new THREE.TorusGeometry(0.85, 0.24, 10, 24), M("wreathGreen", "#3f6b3a"), 0, 1.55, 0.85);
      G.add(wreath);
      const cols = ["#e2453c", "#f4f1ea", "#e8b93a", "#c25a7a"];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        G.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), M("memFl" + (i % 4), cols[i % 4]),
          Math.cos(a) * 0.85, 1.55 + Math.sin(a) * 0.85, 1.05));
      }
      for (let i = 0; i < 10; i++)
        G.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), M("memFl" + (i % 4), cols[i % 4]), -1.8 + i * 0.4, 0.18, 1.25));
      for (const lx of [-4.6, 4.6]) {
        G.add(bx(steelD, lx - 0.11, -0.55, 0.6, lx + 0.11, 3.6, 0.82));
        const lamp = mesh(new THREE.SphereGeometry(0.34, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffe2a8" }), lx, 3.85, 0.71);
        lamp.castShadow = false; G.add(lamp);
      }
      R.add(G);
    }

    // ---------- snow ravine, village, cavalry horses, closed pack ----------
    {
      const G = this.ravine;
      const snowM = M("ravineSnow", "#f2f7fc"), snowSh = M("ravineShadow", "#c7dbf2"), snowMid = M("ravineMid", "#e2edf8");
      const ground = mesh(new THREE.PlaneGeometry(220, 160), snowM, 0, -0.05, -20);
      ground.rotation.x = -Math.PI / 2; ground.castShadow = false; G.add(ground);
      // distant hills + frozen river
      for (const [hx, hz, hs] of [[-46, -58, 34], [8, -66, 42], [52, -54, 30]] as const) {
        const hill = mesh(new THREE.SphereGeometry(hs, 20, 12), snowMid, hx, -hs * 0.72, hz);
        hill.scale.y = 0.55; hill.castShadow = false; G.add(hill);
      }
      const river = mesh(new THREE.PlaneGeometry(200, 9), M("frozenRiver", "#a9d2ea"), 0, 0.02, -34);
      river.rotation.x = -Math.PI / 2; river.rotation.z = 0.08; river.castShadow = false; G.add(river);
      // the ravine slope: high back-left lip sliding down to front-right bottom
      const slope = mesh(new THREE.BoxGeometry(10, 0.8, 20), snowM, -3, 2.5, -3.2);
      slope.rotation.set(0.45, 0, -0.16); G.add(slope);
      const track = mesh(new THREE.BoxGeometry(3.2, 0.22, 19), snowSh, -2.8, 2.95, -3.0);
      track.rotation.set(0.45, 0, -0.16); G.add(track);
      for (let i = 0; i < 16; i++) { // banks flanking the channel
        const u = i / 15, bx0 = -8 + u * 9, bz0 = -11 + u * 15, by0 = 6.2 - u * 5.8;
        for (const side of [-1, 1]) {
          const bank = mesh(new THREE.SphereGeometry(1.7 + ((i * 37) % 10) / 8, 14, 10), i % 2 ? snowMid : snowM,
            bx0 + side * (4.8 + ((i * 29) % 3)), by0 - 0.9, bz0 + side * 1.2);
          bank.scale.set(1.25, 0.5, 1); G.add(bank);
        }
      }
      for (let i = 0; i < 26; i++) { // snow drifts
        const d = mesh(new THREE.SphereGeometry(1.1 + ((i * 41) % 10) / 5, 12, 9), i % 3 ? snowM : snowMid,
          -30 + ((i * 53) % 62), -0.25, -24 + ((i * 37) % 40));
        d.scale.set(1.5, 0.42, 1); if (Math.abs(d.position.x) < 9 && d.position.z > -13 && d.position.z < 9) d.position.x += 16;
        G.add(d);
      }
      // pine forest with snow caps
      const pineM = M("pineGreen", "#2e5a44"), pineD = M("pineDark", "#24473a"), trunkM = M("trunkBrown", "#5a4030");
      const pine = (x: number, z: number, h: number) => {
        const T = new THREE.Group(); T.position.set(x, 0, z);
        T.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, h * 0.3, 8), trunkM, 0, h * 0.15, 0));
        for (let k = 0; k < 3; k++) {
          const r = h * (0.30 - k * 0.075), y = h * (0.34 + k * 0.24);
          T.add(mesh(new THREE.ConeGeometry(r, h * 0.42, 12), k % 2 ? pineD : pineM, 0, y, 0));
          const cap = mesh(new THREE.ConeGeometry(r * 0.72, h * 0.16, 12), snowM, 0, y + h * 0.13, 0);
          cap.castShadow = false; T.add(cap);
        }
        G.add(T);
      };
      for (let i = 0; i < 30; i++) {
        const x = -38 + ((i * 47) % 78), z = -30 + ((i * 31) % 34);
        if (Math.abs(x) < 13 && z > -16) continue;
        pine(x, z, 4.5 + ((i * 37) % 5));
      }
      pine(-13.5, 6, 7.5); pine(14.5, 4, 8); pine(-16, -4, 6.5); pine(17, -7, 7);
      // log village huts with snow roofs + warm windows
      const hut = (x: number, z: number, sc: number, ry: number) => {
        const H = new THREE.Group(); H.position.set(x, 0, z); H.scale.setScalar(sc); H.rotation.y = ry;
        H.add(bx(M("hutLog", "#7d5c3e"), -2.6, 0, -1.9, 2.6, 2.6, 1.9));
        for (let ly = 0.45; ly < 2.6; ly += 0.55) H.add(bx(M("hutLogD", "#68492e"), -2.65, ly, 1.9, 2.65, ly + 0.12, 1.98));
        const roof = mesh(new THREE.ConeGeometry(3.9, 2.0, 4), M("hutRoof", "#8a4a3a"), 0, 3.6, 0);
        roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.82); H.add(roof);
        const snowRoof = mesh(new THREE.ConeGeometry(3.95, 1.1, 4), snowM, 0, 4.15, 0);
        snowRoof.rotation.y = Math.PI / 4; snowRoof.scale.set(1.15, 1, 0.82); H.add(snowRoof);
        for (const wx of [-1.4, 1.4]) H.add(bx(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), wx - 0.42, 1.25, 1.9, wx + 0.42, 2.05, 2.0));
        H.add(bx(M("hutDoor", "#54382a"), -0.45, 0, 1.9, 0.45, 1.9, 2.0));
        H.add(bx(stone, 1.5, 3.4, -0.7, 2.1, 5.0, -0.1));
        G.add(H);
      };
      hut(-17, -14, 1.15, 0.25); hut(-9.5, -17, 1.3, -0.1); hut(10, -16, 1.25, -0.3); hut(18, -13, 1.05, 0.15); hut(1, -20, 1.4, 0.05);
      // fence + haystacks
      for (let i = 0; i < 9; i++) G.add(bx(wood, -20 + i * 2.2, 0, 9.5, -19.8 + i * 2.2, 1.15, 9.7));
      G.add(bx(wood, -20, 0.85, 9.55, -2.2, 1.0, 9.65));
      for (const [hx, hz] of [[-15, 2], [16.5, -2]] as const) {
        G.add(mesh(new THREE.ConeGeometry(1.9, 3.0, 12), M("hay", "#d9b36a"), hx, 1.5, hz));
        G.add(mesh(new THREE.ConeGeometry(1.35, 1.2, 12), snowM, hx, 2.85, hz));
      }
      R.add(G);
      // cavalry horses (facing +x; legs gallop in update)
      const horseCols = ["#9a6c48", "#6e5138", "#b08158", "#a8adb4"];
      for (let i = 0; i < 4; i++) {
        const H = new THREE.Group();
        const coat = M("horse" + i, horseCols[i]), dark = M("horseDark", "#33261e");
        const body = mesh(new THREE.SphereGeometry(1, 18, 13), coat, 0, 1.62, 0);
        body.scale.set(1.65, 0.78, 0.66); H.add(body);
        const neck = bx(coat, -0.32, -0.85, -0.30, 0.32, 0.85, 0.30);
        neck.position.set(1.55, 2.25, 0); neck.rotation.z = -0.62; H.add(neck);
        const head = bx(coat, -0.75, -0.26, -0.27, 0.75, 0.26, 0.27);
        head.position.set(2.35, 2.95, 0); head.rotation.z = -0.38; H.add(head);
        H.add(bx(dark, 2.95, 2.62, -0.20, 3.25, 2.92, 0.20)); // muzzle
        for (const ez of [-0.16, 0.16]) H.add(mesh(new THREE.ConeGeometry(0.13, 0.42, 8), coat, 1.95, 3.42, ez));
        const mane = bx(dark, -0.14, -0.95, -0.10, 0.14, 0.95, 0.10);
        mane.position.set(1.28, 2.45, 0); mane.rotation.z = -0.62; H.add(mane);
        const tail = mesh(new THREE.ConeGeometry(0.30, 1.7, 10), dark, -1.85, 1.75, 0);
        tail.rotation.z = 2.75; H.add(tail);
        H.add(bx(M("saddleBlanket", "#a83a3a"), -0.62, 2.18, -0.72, 0.62, 2.38, 0.72));
        H.add(bx(M("saddle", "#6b4a30"), -0.48, 2.38, -0.5, 0.48, 2.62, 0.5));
        const legs: THREE.Group[] = [];
        for (const [lx, lz] of [[1.15, -0.38], [1.15, 0.38], [-1.15, -0.38], [-1.15, 0.38]] as const) {
          const leg = new THREE.Group(); leg.position.set(lx, 1.35, lz);
          leg.add(mesh(new THREE.CylinderGeometry(0.15, 0.11, 1.35, 10), coat, 0, -0.62, 0));
          leg.add(bx(dark, -0.14, -1.38, -0.13, 0.20, -1.22, 0.13));
          H.add(leg); legs.push(leg);
        }
        H.traverse((o) => { o.frustumCulled = false; });
        H.visible = false; this.horses.push({ g: H, legs, tail }); R.add(H);
      }
      // closed parachute pack (never opens)
      const P = this.pack;
      P.add(bx(M("packKhaki", "#7a7a52"), -0.62, -0.72, -0.34, 0.62, 0.72, 0.34));
      P.add(bx(M("packFlap", "#656544"), -0.66, 0.28, 0.34, 0.66, 0.76, 0.44));
      for (const sx of [-0.38, 0.38]) P.add(bx(M("packStrap", "#4a3a28"), sx - 0.09, -0.74, 0.34, sx + 0.09, 0.74, 0.46));
      P.add(mesh(new THREE.TorusGeometry(0.20, 0.05, 8, 16), steel, 0.45, -0.15, 0.48));
      P.visible = false; R.add(P);
      for (let i = 0; i < 18; i++) {
        const sp = mesh(new THREE.SphereGeometry(0.28 + ((i * 37) % 10) / 20, 10, 8),
          new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.92 }));
        sp.castShadow = false; sp.visible = false; sp.layers.set(NOINK); this.spray2.push(sp); R.add(sp);
      }
    }
    for (let i = 0; i < 10; i++) { // train steam
      const st = mesh(new THREE.SphereGeometry(0.7 + ((i * 37) % 10) / 9, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#f4f1ea", transparent: true, opacity: 0.45 }));
      st.castShadow = false; st.visible = false; st.layers.set(NOINK); this.steam.push(st); R.add(st);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- story state ----
    const skyShot = [2, 4, 5, 6, 7, 8].includes(id);
    this.fields.visible = skyShot;
    this.town.visible = false; this.station.visible = false;
    this.ravine.visible = [1, 3, 9, 10, 12, 13, 15].includes(id);
    this.park.visible = false; this.snowSet.visible = id === 11;
    this.hospital.visible = id === 14; this.airline.visible = false;
    this.memorial.visible = false;
    this.tornChute.visible = id === 6; // a distant open canopy: the target Ivan refused to be
    // Il-4 poses (b17b/c: formation mates in 2, small fast fighters in 4/6)
    this.b17.visible = [1, 2, 4, 5, 15].includes(id);
    this.b17b.visible = id === 2 || id === 4 || id === 6;
    this.b17c.visible = id === 2 || id === 4;
    this.wingTip.position.set(0, 0, 0); this.wingTip.rotation.set(0, 0, 0);
    const bob = Math.sin(t * 1.1) * 0.22;
    this.b17.scale.setScalar(1);
    if (id === 1) { this.b17.position.set(-24 + tau * 2.0, 29, -42); this.b17.rotation.set(0.05, -0.15, 0.02); this.b17.scale.setScalar(0.7); }
    if (id === 2) { this.b17.position.set(-3 + (tau - 3.98) * 0.85, 17 + bob, -5); this.b17.rotation.set(0.07, -0.52, 0.02); }
    if (id === 4) { this.b17.scale.setScalar(0.82);
      const shake = tau > 14.706 ? Math.sin(t * 42) * 0.09 * Math.max(0, 1 - (tau - 14.706) / 1.8) : 0;
      const drop = smooth((tau - 14.706) / 2.2);
      this.b17.position.set(-1 + (tau - 12.93) * 0.55, 16.4 - 1.6 * drop + bob * 0.6 + shake, -0.5);
      this.b17.rotation.set(0.08 + 0.22 * drop + shake, -0.48, 0.03 + 0.18 * drop);
    }
    if (id === 5) { const k = smooth((tau - 16.86) / 3.98);
      this.b17.position.set(1 + 7 * k, 15.4 + 3.4 * k, -3 - 6 * k);
      this.b17.rotation.set(0.12 + 0.3 * k, -0.5 - 0.3 * k, 0.2 * k); }
    if (id === 15) { this.b17.position.set(-20 + (tau - 53.32) * 6.5, 24, -40); this.b17.rotation.set(0.04, -0.18, 0.02); this.b17.scale.setScalar(0.72); }
    if (id === 2) {
      this.b17b.scale.setScalar(0.82); this.b17c.scale.setScalar(0.7);
      this.b17b.position.set(-17 + (tau - 3.98) * 0.85, 20.5 + Math.sin(t * 1.1 + 2) * 0.2, -19);
      this.b17b.rotation.set(0.07, -0.52, 0.02);
      this.b17c.position.set(13 + (tau - 3.98) * 0.85, 21.5 + Math.sin(t * 1.1 + 4) * 0.2, -25);
      this.b17c.rotation.set(0.07, -0.52, 0.02);
    }
    if (id === 4) { // fighters slash past the bomber
      this.b17b.scale.setScalar(0.4); this.b17c.scale.setScalar(0.36);
      const k1 = ((tau - 12.93) * 0.42) % 1, k2 = ((tau - 12.93) * 0.36 + 0.45) % 1;
      this.b17b.position.set(26 - 52 * k1, 19.5 - 3 * k1, -13);
      this.b17b.rotation.set(0, Math.PI - 0.5, 0.25);
      this.b17c.position.set(-28 + 54 * k2, 13.5 + 4 * k2, -17);
      this.b17c.rotation.set(0, -0.45, -0.2);
    }
    if (id === 6) { this.b17b.scale.setScalar(0.38);
      this.b17b.position.set(-24 + ((tau - 20.84) * 9) % 52, 21, -26);
      this.b17b.rotation.set(0.05, -0.5, 0.15);
      this.tornChute.position.set(3.5, 16.5 - (tau - 20.84) * 0.85, -6);
      this.tornChute.rotation.set(Math.sin(t * 1.8) * 0.14, 0, Math.cos(t * 1.5) * 0.14);
      this.tornChute.scale.setScalar(1.35);
    }
    for (const p of this.props) p.rotation.x = t * 34;
    // flak around the bomber (shot 4)
    this.flak.forEach((fl, i) => {
      fl.visible = id === 4;
      if (!fl.visible) return;
      const cyc = ((t * 0.55 + i / 16) % 1);
      const bx0 = this.b17.position.x, by0 = this.b17.position.y;
      fl.position.set(bx0 - 14 + ((i * 53) % 29), by0 - 5 + ((i * 37) % 11), -9 + ((i * 29) % 12));
      const sc2 = 0.28 + cyc * 0.85;
      fl.scale.set(sc2, sc2 * 0.82, sc2);
      (fl.material as THREE.MeshBasicMaterial).opacity = 0.62 * (1 - cyc * 0.75);
    });
    // smoke from the crippled bomber (4-5)
    this.smoke.forEach((sm, i) => {
      sm.visible = (id === 4 && tau > 14.7) || id === 5;
      if (!sm.visible) return;
      const cyc = ((t * 0.5 + i / 14) % 1);
      const src = this.b17.position;
      sm.position.set(src.x - 2 - cyc * 13, src.y + cyc * 2.6, src.z + Math.sin(i * 2.4) * 1.3);
      const sc2 = 0.4 + cyc * 1.15;
      sm.scale.set(sc2, sc2 * 0.8, sc2);
      (sm.material as THREE.MeshBasicMaterial).opacity = 0.3 * (1 - cyc);
    });
    // 3D cloud puffs: rushing up past the fall (6-8), drifting in sky shots
    this.puffs.forEach((P, i) => {
      P.visible = skyShot || id === 1;
      if (!P.visible) return;
      if (id === 6 || id === 7 || id === 8) {
        const cyc = ((t * 0.34 + i / 12) % 1);
        P.position.set((i % 2 ? -1 : 1) * (9 + ((i * 47) % 13)), 2 + cyc * 30, -12 + ((i * 31) % 14));
        P.scale.setScalar(0.62 + (i % 3) * 0.22);
      } else if (id === 1) {
        P.position.set(-26 + ((i * 53) % 54), 21 + ((i * 37) % 9), -32 + ((i * 29) % 16));
        P.scale.setScalar(1.15);
      } else {
        P.position.set(-36 + ((i * 61 + Math.floor(t * 2.2)) % 74), 4.5 + ((i * 37) % 7), -26 + ((i * 29) % 14));
        P.scale.setScalar(0.85);
      }
    });
    for (const p of this.panes) p.m.visible = false;
    this.shards.forEach((sh) => { sh.visible = false; });
    this.steam.forEach((st) => { st.visible = false; });
    // cavalry horses: patrol (3), gallop-in rescue (13), standing (15)
    this.horses.forEach((H, i) => {
      H.g.visible = (id === 3 && i < 3) || id === 13 || (id === 15 && i < 3);
      if (!H.g.visible) return;
      let amp = 1;
      if (id === 3) { H.g.position.set(-16 + i * 5 + (tau - 8.47) * 2.6, Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.22, 3 - (i % 2) * 3); H.g.scale.setScalar(1.05); H.g.rotation.y = 0; }
      if (id === 13) { amp = 1 - smooth((tau - 49.3) / 1.3);
        H.g.position.set(horseX(i, tau), Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.22 * amp, 9.0 - (i % 2) * 2.8); H.g.scale.setScalar(1.12); H.g.rotation.y = 0; }
      if (id === 15) { amp = 0.06; H.g.position.set(5.2 + i * 3.6, 0, 7.5 - (i % 2) * 2.4); H.g.rotation.y = Math.PI + 0.25; H.g.scale.setScalar(1.12); }
      H.legs.forEach((leg, li) => { leg.rotation.z = Math.sin(t * 7 + i * 1.7 + (li % 2) * Math.PI + (li > 1 ? 0.7 : 0)) * 0.62 * amp; });
      H.tail.rotation.x = Math.sin(t * 3.1 + i * 2.2) * 0.22;
      H.g.rotation.z = Math.sin(t * 7 + i * 1.7) * 0.035 * amp;
    });
    // closed pack rides on Ivan's back; left in the snow at the rescue/callback
    {
      const [ix, iy, iz, iroll] = ivanAt(id, tau);
      this.pack.visible = [1, 5, 6, 7, 8, 9, 10, 12, 13, 15].includes(id);
      if (id === 13) { this.pack.position.set(1.6, 0.55, 10.4); this.pack.rotation.set(-0.5, 0.4, 0.2); this.pack.scale.setScalar(0.85); }
      else if (id === 15) { this.pack.position.set(-3.4, 0.55, 7.6); this.pack.rotation.set(-0.5, 0.4, 0.2); this.pack.scale.setScalar(0.85); }
      else if (this.pack.visible) {
        const sc = id === 1 ? 2.6 : id === 10 || id === 12 ? 1.7 : 2.0;
        this.pack.position.set(ix, iy + 1.28 * sc, iz - 0.85);
        this.pack.rotation.set(0, 0, iroll); this.pack.scale.setScalar(sc * 0.30);
      }
      // snow spray: ravine strike + slide trail + replay
      const burst = id === 9 ? (tau - 32.644) / 1.1 : -1;
      const trail = id === 10 || id === 12;
      this.spray2.forEach((sp, i) => {
        if (burst >= 0 && burst < 1) {
          const ang = (i / 18) * Math.PI * 2;
          sp.visible = true;
          sp.position.set(-6 + Math.cos(ang) * (0.6 + burst * 4.2), 7.1 + Math.sin(burst * Math.PI) * 2.6, -5 + Math.sin(ang) * (0.5 + burst * 3));
          (sp.material as THREE.MeshBasicMaterial).opacity = 0.92 * (1 - burst);
        } else if (trail) {
          const cyc = ((t * 1.6 + i / 18) % 1);
          sp.visible = true;
          sp.position.set(ix - cyc * 3.2 + Math.sin(i * 2.7) * 0.8, iy + 0.5 + Math.sin(cyc * Math.PI) * 1.7, iz - cyc * 3.4 + Math.cos(i * 2.1) * 0.8);
          (sp.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - cyc);
        } else sp.visible = false;
      });
    }
    // cushion analogy: mound squashes on landing, spray bursts
    if (id === 11 && this.snowMound) {
      const land = smooth((tau - 41.55) / 0.55), rec = smooth((tau - 42.9) / 1.2);
      const sq = 1 - 0.34 * land + 0.16 * rec;
      this.snowMound.scale.set(1.25 * (2 - sq) * 0.92, 0.52 * sq, 2 - sq > 1 ? 1.08 : 1);
      this.spray.forEach((sp, i) => {
        const u = clamp01((tau - 41.6) / 0.95);
        sp.visible = u > 0 && u < 1;
        if (!sp.visible) return;
        const ang = (i / 12) * Math.PI * 2;
        sp.position.set(2.6 + Math.cos(ang) * (1 + u * 3.4), 1.7 + Math.sin(u * Math.PI) * 2.1, 5.6 + Math.sin(ang) * (0.8 + u * 2.4));
        (sp.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u);
      });
    } else this.spray.forEach((sp) => { sp.visible = false; });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
