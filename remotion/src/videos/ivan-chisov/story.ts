// Ivan Chisov, Jan 1942. Timed to words.json (209 words, 56.728 s, 1702 frames).
export const FPS = 30;
export const TOTAL = 1702;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 32.644; // struck ravine edge (kick)
export const HIT = 14.706; // bomber crippled (kick)
export const FLAK = 13.611; // fighters attacked
export const PATCH = 27.582; // Luckily
export const KETTLE = 39.278; // cushion analogy
// Ivan's card position per shot, shared by cast.ts (body) and world.ts (closed pack + snow spray)
export const ivanAt = (id: number, tau: number): [number, number, number, number] => {
  const u = (a: number, b: number) => smooth((tau - a) / (b - a));
  switch (id) {
    case 1: { const k = u(0, 3.98); return [0, 16.5 - 6.5 * k * k, 0, Math.sin(tau * 2.2) * 0.14]; }
    case 5: { const k = u(17.1, 20.84); return [-1 - 3.5 * k, 15.2 - 6.2 * k * k, 3, 0.35 * k + Math.sin(tau * 3) * 0.1]; }
    case 6: return [0, 14.4 + Math.sin(tau * 1.7) * 0.35, 0, Math.sin(tau * 1.9) * 0.15];
    case 7: { const k = u(24.59, 27.58); return [0, 15 - 3.6 * k, 0, Math.sin(tau * 2) * 0.12]; }
    case 8: { const k = u(27.58, 32.49); return [0, 13.5 - 4.5 * k * k, 0, 0.25 * k + Math.sin(tau * 1.6) * 0.1]; }
    case 9: { const k = u(32.49, 32.75); const b = Math.sin(Math.min(1, Math.max(0, (tau - 32.75) / 1.4)) * Math.PI);
      return [-3.5 - 2.5 * k, 10.5 - 3.7 * k * k + 0.7 * b, -3 - 2 * k, -0.4 * k]; }
    case 10: { const k = u(36.23, 39.28); return [-6 + 7.5 * k, 6.6 - 5.9 * k + Math.sin(k * 9) * 0.35 * (1 - k), -5 + 8.5 * k, Math.sin(k * 12) * 0.55 * (1 - k * 0.6)]; }
    case 12: { const k = u(42.86, 46.63); return [-5 + 5.5 * k, 5.9 - 4.8 * k + Math.sin(k * 7) * 0.25 * (1 - k), -4 + 6 * k, Math.sin(k * 10) * 0.4 * (1 - k * 0.6)]; }
    case 13: return [-0.8, 0.55, 10, 0];
    case 15: return [-1.2, 0, 7, 0];
    default: return [0, 14, 0, 0];
  }
};
// cavalry horse x positions (shot 13 gallop-in; shot 3 distant patrol; shot 15 standing)
export const horseX = (i: number, tau: number) => -17 + i * 3.4 + 13.5 * smooth((tau - 46.63) / 3.4);
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 119, light: "golden", crowd: "none", tau: (t) => t },
  { id: 2, a: 119, b: 254, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 254, b: 388, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 388, b: 506, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 506, b: 625, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 625, b: 737, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 737, b: 827, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 827, b: 974, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 974, b: 1087, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1087, b: 1178, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1178, b: 1286, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1286, b: 1399, light: "golden", crowd: "none", tau: (t) => t },
  { id: 13, a: 1399, b: 1522, light: "golden", crowd: "none", tau: (t) => t },
  { id: 14, a: 1522, b: 1599, light: "golden", crowd: "none", tau: (t) => t },
  { id: 15, a: 1599, b: 1702, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 11: 8, 12: 8, 14: 8, 15: 8 };
export const FLASH_AT = 119;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera (bridge grammar: glides 18-40 f, creeping holds, rolls) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });


const S1a=(f:number)=>dolly([12,17.5,25],[0,11,0],pushK(f,0,0.0018),{fov:47});
const S1b=(f:number)=>dolly([10,15,24],[0,9.5,0],pushK(f,60,0.0018),{fov:44,roll:0.035});
const S2a=(f:number)=>dolly([-18,24,48],[0,16,-4],pushK(f,119,0.0018),{fov:46});
const S2b=(f:number)=>dolly([16,21,42],[1,16,-2],pushK(f,190,0.0018),{fov:44,roll:0.035});
const S3a=(f:number)=>dolly([-15,6,27],[2,2.5,-6],pushK(f,254,0.0018),{fov:46});
const S3b=(f:number)=>dolly([15,6.5,28],[0,2.5,-6],pushK(f,325,0.0018),{fov:44,roll:-0.035});
const S4a=(f:number)=>dolly([-26,15,44],[2,15.5,0],pushK(f,388,0.0018),{fov:45});
const S4b=(f:number)=>dolly([-18,13.5,37],[1,15,0],pushK(f,450,0.0018),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([16,20,34],[-1,13.5,0],pushK(f,506,0.0018),{fov:46});
const S5b=(f:number)=>dolly([10,15,26],[-3,10.5,2],pushK(f,568,0.0018),{fov:44,roll:0.04});
const S6a=(f:number)=>dolly([8,19,21],[0,15,0],pushK(f,625,0.0016),{fov:44});
const S6b=(f:number)=>dolly([-7,17.5,19],[0,14.6,0],pushK(f,682,0.0016),{fov:43,roll:-0.04});
const S7a=(f:number)=>dolly([11,18,25],[0,13.5,0],pushK(f,737,0.0016),{fov:44});
const S7b=(f:number)=>dolly([-8,15,21],[0,12,0],pushK(f,784,0.0016),{fov:43,roll:-0.035});
const S8a=(f:number)=>dolly([9,16,22],[0,12,0],pushK(f,827,0.0016),{fov:44});
const S8b=(f:number)=>dolly([-7,13,19],[0,10,0],pushK(f,905,0.0016),{fov:43,roll:0.035});
const S9a=(f:number)=>dolly([14,13,28],[-3,7.5,-3],pushK(f,974,0.0018),{fov:46});
const S9b=(f:number)=>dolly([8,10,22],[-5,6.8,-4],pushK(f,1032,0.0018),{fov:44,roll:0.035});
const S10a=(f:number)=>dolly([10,7.5,22],[-2,3.6,-1],pushK(f,1087,0.0018),{fov:45});
const S10b=(f:number)=>dolly([8,6,20],[1,2,2.5],pushK(f,1135,0.0018),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([POND_AT[0]-2,4.4,POND_AT[2]-10.5],[POND_AT[0],1.7,POND_AT[2]+4.5],pushK(f,1178,0.0016),{fov:44});
const S11b=(f:number)=>dolly([POND_AT[0]+2,4.4,POND_AT[2]-10.5],[POND_AT[0],1.7,POND_AT[2]+4.5],pushK(f,1235,0.0016),{fov:44,roll:0.035});
const S12a=(f:number)=>dolly([10,7.5,21],[-2,3.6,-1],pushK(f,1286,0.0016),{fov:45});
const S12b=(f:number)=>dolly([-9,6.5,20],[0,2.4,1.5],pushK(f,1345,0.0016),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([8,5.5,22],[0,2.2,5],pushK(f,1399,0.0016),{fov:45});
const S13b=(f:number)=>dolly([-9,4.8,20],[0,2,5.5],pushK(f,1465,0.0016),{fov:43,roll:0.03});
const S14a=(f:number)=>dolly([6,4,12],[0,2.4,0],pushK(f,1522,0.0016),{fov:44});
const S14b=(f:number)=>dolly([-6,4,12.5],[0,2.3,0],pushK(f,1562,0.0016),{fov:42,roll:0.03});
const S15a=(f:number)=>zoom([8,5.8,21],[0.5,2.4,3],46,pushK(f,1599,0.0016));
const S15b=(f:number)=>dolly([6,5,18],[0.5,2.2,3.5],pushK(f,1652,0.0016),{fov:43,roll:-0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:60,dur:26,s:S1b}],
 2:[{f:119,s:S2a},{f:190,dur:26,s:S2b}],
 3:[{f:254,s:S3a},{f:325,dur:26,s:S3b}],
 4:[{f:388,s:S4a},{f:450,dur:26,s:S4b}],
 5:[{f:506,s:S5a},{f:568,dur:26,s:S5b}],
 6:[{f:625,s:S6a},{f:682,dur:26,s:S6b}],
 7:[{f:737,s:S7a},{f:784,dur:26,s:S7b}],
 8:[{f:827,s:S8a},{f:905,dur:26,s:S8b}],
 9:[{f:974,s:S9a},{f:1032,dur:26,s:S9b}],
 10:[{f:1087,s:S10a},{f:1135,dur:26,s:S10b}],
 11:[{f:1178,s:S11a},{f:1235,dur:26,s:S11b}],
 12:[{f:1286,s:S12a},{f:1345,dur:26,s:S12b}],
 13:[{f:1399,s:S13a},{f:1465,dur:26,s:S13b}],
 14:[{f:1522,s:S14a},{f:1562,dur:26,s:S14b}],
 15:[{f:1599,s:S15a},{f:1652,dur:26,s:S15b}],
};

const KICKS: [number, number][] = [[FLAK, 0.7], [HIT, 1.0], [EXPLODE, 1.0]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
 {f:0,cInf:0},{f:119,cInf:0},{f:254,cInf:0},{f:388,cInf:5,focus:()=>[0,15.5,0]},
 {f:506,cInf:0},{f:625,cInf:9,focus:()=>[0,15,0]},{f:737,cInf:8,focus:()=>[0,13,0]},
 {f:827,cInf:9,focus:()=>[0,11,0]},{f:974,cInf:0},{f:1087,cInf:5,focus:()=>[0,3,1]},
 {f:1178,cInf:10,focus:()=>[POND_AT[0],1.8,POND_AT[2]+4]},
 {f:1286,cInf:5,focus:()=>[0,3,1]},{f:1399,cInf:7,focus:()=>[1,2,3]},{f:1522,cInf:9,focus:()=>[0,2.5,0]},{f:1599,cInf:6,focus:()=>[0,3,1]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
