/* Senatori dell'aula 3D.
   Ogni figura è descritta come campo di distanza (SDF): corpo, toga con le pieghe, tunica, incarnato, capelli, calzari.
   Il campo diventa una superficie fitta (surface nets), si semplifica, riceve normali e occlusione ambientale
   e finisce in data/aula.js, che la pagina carica insieme a three.js.
   Unità: metri. Figure sedute: origine al centro del sedile, sguardo verso +z, sinistra della figura = +x.
   Figura in piedi: origine a terra. */
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier as MS, MeshoptEncoder as ME } from 'meshoptimizer';
await MS.ready; await ME.ready; MS.useExperimentalFeatures = true;

const { sin, cos, abs, min, max, sqrt, atan2, PI, floor, hypot, pow } = Math;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const h3 = (x, y, z) => hash(x + y * 57.3 + z * 113.9);
function noise(x, y, z) {
  const X = floor(x), Y = floor(y), Z = floor(z); let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), u), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}
/* tronco di cono arrotondato */
function cone(x, y, z, a, b, r0, r1) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9), 0, 1);
  return hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t);
}
function ell(x, y, z, c, r) {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2];
  const k0 = hypot(px, py, pz), k1 = hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1;
}
function rbox(x, y, z, c, h, r) {
  const qx = abs(x - c[0]) - h[0] + r, qy = abs(y - c[1]) - h[1] + r, qz = abs(z - c[2]) - h[2] + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
}
/* tubo lungo una curva di Catmull-Rom */
function curve(pts, n = 7) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2, 3].map(j => { const a = p0[j], b = p1[j], c = p2[j], d = p3[j]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) })) }
  }
  o.push(pts[pts.length - 1]); return o;
}
function tube(x, y, z, c) { let d = 9; for (let i = 0; i < c.length - 1; i++) d = min(d, cone(x, y, z, c[i], c[i + 1], c[i][3], c[i + 1][3])); return d }
/* piega: dorso tondo, valle stretta, ampiezza diversa da una piega all'altra */
const ridge = u => { const i = floor(u); return pow(abs(sin(PI * u)), .75) * (.45 + .55 * hash(i + .37)) };

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const nrm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* mano: palmo, quattro dita e pollice */
function hand(o, dir, up, side, curl) {
  const f = nrm(dir), s = nrm(crs(up, f)), u = crs(f, s), P = (a, b, c) => add(o, add(mul(f, a), add(mul(s, b), mul(u, c))));
  const seg = [[P(-.02, 0, 0), P(.035, 0, 0), .024, .027]];
  for (let i = 0; i < 4; i++) { const b = (i - 1.5) * .0165, L = [.036, .043, .041, .032][i]; seg.push([P(.045, b, .002), P(.045 + L, b * 1.05, -curl * .02), .0092, .0088], [P(.045 + L, b * 1.05, -curl * .02), P(.045 + L * (1.75 - curl * .5), b, -curl * .055), .0088, .0074]) }
  seg.push([P(.0, side * .024, -.004), P(.04, side * .047, -.012), .012, .009], [P(.04, side * .047, -.012), P(.064, side * .045, -.02), .009, .0078]);
  return seg;
}

function makeFigure(q) {
  const st = !!q.standing, oy = st ? .82 : 0, lx = q.lean?.[0] || 0, lz = q.lean?.[1] || 0;
  /* spostamento del busto: cresce dalla vita alle spalle */
  const S = p => { const k = clamp((p[1] - .1) / .5, 0, 1.6); return [p[0] + lx * k, p[1] + oy, p[2] + lz * k].concat(p.length > 3 ? [p[3]] : []) };
  const pelvis = [0, .11 + oy, -.03], chest = S([0, .46, -.02]), shL = S([.168, .555, -.025]), shR = S([-.168, .555, -.025]), neck = S([0, .61, -.03]);
  const HC = add(S([0, .751, .016]), q.headOff || [0, 0, 0]);
  const elL = S(q.elL || [.255, .29, .03]), haL = S(q.haL || [.1, .235, .26]), elR = S(q.elR), haR = S(q.haR);
  const kn = q.knees || [[.125, .085, .37], [-.125, .085, .37]], an = q.ankles || [[.1, -.335, .32], [-.105, -.335, .335]], hip = [[.09, .095 + oy, 0], [-.09, .095 + oy, 0]];
  const cy = cos(q.yaw || 0), sy = sin(q.yaw || 0), cp = cos(q.pitch || 0), sp = sin(q.pitch || 0);
  const HL = (x, y, z) => { x -= HC[0]; y -= HC[1]; z -= HC[2]; const a = cy * x - sy * z, b = sy * x + cy * z; return [a, cp * y + sp * b, -sp * y + cp * b] };
  const HW = p => { const y = cp * p[1] - sp * p[2], b = sp * p[1] + cp * p[2]; return [HC[0] + cy * p[0] + sy * b, HC[1] + y, HC[2] - sy * p[0] + cy * b] };

  const balteus = curve([[.13, .625, -.075, .03], [.135, .628, .03, .036], [.075, .53, .125, .038], [-.03, .4, .165, .04], [-.14, .285, .135, .04], [-.215, .235, .01, .04], [-.15, .3, -.16, .036], [.03, .47, -.175, .034], [.13, .62, -.1, .03]].map(S));
  const sinus = curve((st ? [[-.2, .2, .03, .035], [-.13, .02, .16, .04], [.03, -.07, .2, .042], [.16, .08, .17, .038], [.235, .27, .08, .032]]
    : [[-.215, .19, .03, .034], [-.15, .185, .2, .036], [-.01, .178, .275, .036], [.13, .21, .24, .034], [.225, .28, .1, .03]]).map(p => [p[0], p[1] + oy, p[2], p[3]]));
  const umbo = S([.055, .41, .165]);
  const S0 = S([.15, .67, 0]);
  const cutO = S([.055, .625, 0]), cutN = [-.794, .607];
  const hemY = st ? .1 : -.335;
  const hR = hand(haR, q.haRd || sub(haR, elR), q.haRu || [0, 1, 0], 1, q.curl ?? .7), hL = hand(haL, q.haLd || [-.8, -.1, .45], [0, 1, 0], -1, .8);

  function toga(x, y, z, folds) {
    /* corpo e gambe */
    let d = cone(x, y, z * 1.18, pelvis, chest, .172, .152);
    d = smin(d, ell(x, y, z, [0, pelvis[1] - .01, -.035], [.215, .14, .185]), .06);
    d = smin(d, cone(x, y, z, chest, shL, .1, .078), .06);
    d = smin(d, cone(x, y, z, S([-.04, .5, -.03]), S([-.15, .5, -.04]), .1, .08), .05);
    let leg = 9;
    for (let i = 0; i < 2; i++) { leg = smin(leg, cone(x, y, z, hip[i], kn[i], .1, .076), .05); leg = smin(leg, cone(x, y, z, kn[i], an[i], .076, .07), .04) }
    if (st) { leg = smin(leg, cone(x, y, z, [0, .8, 0], [.0, .16, 0], .15, .13), .14); }
    else { /* tessuto teso tra le ginocchia e davanti agli stinchi */
      leg = smin(leg, cone(x, y, z, [-.08, .06, .33], [.08, .06, .33], .07, .07), .07);
      leg = smin(leg, rbox(x, y, z, [0, -.14, .315], [.13, .2, .055], .05), .08);
      leg = smin(leg, rbox(x, y, z, [0, .02, .14], [.17, .07, .17], .06), .07);
    }
    d = smin(d, leg, .07);
    /* braccio sinistro avvolto nella toga e lembo che ne scende */
    d = smin(d, cone(x, y, z, shL, elL, .076, .068), .05);
    const wr = [mix(elL[0], haL[0], .8), mix(elL[1], haL[1], .8), mix(elL[2], haL[2], .8)];
    d = smin(d, cone(x, y, z, elL, wr, .07, .05), .035);
    const lm = [mix(elL[0], haL[0], .32) + .02, 0, mix(elL[2], haL[2], .3) + .01], ly1 = st ? .42 : -.2, ly0 = elL[1];
    const t = clamp((y - ly1) / (ly0 - ly1), 0, 1);
    d = smin(d, rbox(x - (1 - t) * .01, y, z, [lm[0], (ly0 + ly1) / 2, lm[2]], [.034, (ly0 - ly1) / 2 + .02, .085 + (1 - t) * .035], .03), .045);
    /* lembo sulla schiena */
    d = smin(d, rbox(x, y, z, S([.1, .36, -.155]), [.1, .25, .03], .028), .05);
    /* taglio diagonale che scopre la spalla destra */
    const pl = (x - cutO[0]) * cutN[0] + (y - cutO[1]) * cutN[1];
    d = smax(d, pl, .02);
    d = smin(d, tube(x, y, z, balteus), .022);
    d = smin(d, tube(x, y, z, sinus), .03);
    d = smin(d, ell(x, y, z, umbo, [.05, .075, .035]), .03);
    d = smax(d, hemY + .012 * sin(x * 21 + z * 9) - y, .015);
    if (!folds || d > .06 || d < -.06) return d;
    /* pieghe */
    const w1 = noise(x * 6, y * 6, z * 6) * .5, w2 = noise(x * 13 + 7, y * 13, z * 13) * .22, wb = w1 + w2;
    const yy = y - oy;
    const th = atan2(y - S0[1], hypot(x - S0[0], 0) * Math.sign(x - S0[0] || 1)), ang = atan2(x - S0[0], S0[1] - y);
    const fan = ridge(ang * 6.2 + (z > 0 ? 0 : 3.4) + wb * .7);
    const arm = ridge((z * .9 + (y - elL[1]) * .25) / .047 + wb * .6);
    let f, a;
    const wArm = sst(.03, -.01, cone(x, y, z, shL, elL, .06, .06)) + sst(.02, -.02, rbox(x, y, z, [lm[0], (ly0 + ly1) / 2, lm[2]], [.03, (ly0 - ly1) / 2, .1], .02));
    if (st) {
      const sk = ridge(ang * 9 + wb * .8 + z * 3), v = ridge((atan2(x, z + .0) * 1.9) + wb * .55);
      const lo = sst(.55, .2, y);
      f = mix(mix(fan, sk, sst(1.0, .75, y)), v, lo); a = .021;
    } else {
      const lap = sst(.24, .14, yy) * sst(.02, .12, z), sh = sst(.05, -.04, yy);
      const cat = ridge((z * .75 + x * x * 3.2 + .1 * x) / .062 + wb * .7);
      const kx = x > 0 ? kn[0][0] : kn[1][0], mid = sst(.085, .03, abs(x));
      const pleat = ridge(atan2(x - kx * .55, .1 + (.12 - yy)) * 7.2 + wb * .6), u = ridge((yy - x * x * 11) / .058 + wb * .5);
      f = mix(fan, cat, lap); f = mix(f, mix(pleat, u, mid * .75), sh);
      const k = min(hypot(x - kn[0][0], y - kn[0][1] - .03, z - kn[0][2]), hypot(x - kn[1][0], y - kn[1][1] - .03, z - kn[1][2]));
      a = .024 * (.28 + .7 * sst(.05, .14, k));
    }
    const wa = clamp(wArm, 0, 1); f = mix(f, arm, wa); a = mix(a, .017, wa);
    /* le pieghe si raccolgono sulla spalla senza spezzarsi */
    a *= .3 + .7 * sst(.07, .2, hypot(x - S0[0], y - S0[1] + .03, z));
    return d - a * (f - .45);
  }
  function tunic(x, y, z) {
    let d = cone(x, y, z * 1.18, pelvis, chest, .15, .142);
    d = smin(d, cone(x, y, z, shR, shL, .058, .062), .07);
    d = smin(d, cone(x, y, z, S([-.05, .5, -.02]), S([-.11, .49, -.02]), .095, .08), .05);
    const e = [mix(shR[0], elR[0], .86), mix(shR[1], elR[1], .86), mix(shR[2], elR[2], .86)];
    d = smin(d, cone(x, y, z, shR, e, .057, .062), .05);
    if (d < .05 && d > -.05) { const w = noise(x * 9, y * 9, z * 9) * .5; d -= .009 * (ridge(atan2(x + .02 - lx, .72 + oy - y) * 8.5 + w) - .4) }
    d = smax(d, cone(x, y, z, neck, HC, .062, .062) * -1, .012);
    /* sotto la toga, a sinistra, la tunica si ritira */
    d = smax(d, (x - cutO[0]) * -cutN[0] - (y - cutO[1]) * cutN[1] - .012, .01);
    return d;
  }
  /* volto: coordinate della testa, a = lato, b = altezza, c = avanti */
  const fc = { w: 1, nose: 1, age: .5, jaw: 1, ...q.face };
  function face(x, y, z) {
    const [a0, b, c] = HL(x, y, z), a = a0 / fc.w, m = abs(a);
    let d = cone(x, y, z, neck, HW([0, -.05, -.022]), .057, .05);
    if (hypot(a, b, c) > .25) return d;
    let h = ell(a, b, c, [0, .028, -.014], [.073, .088, .093]);
    h = smin(h, ell(a, b, c, [0, .04, .03], [.06, .042, .052]), .03);
    h = smin(h, ell(a, b, c, [0, -.022, .024], [.056, .06, .058]), .03);
    h = smin(h, cone(m, b, c, [.047 * fc.jaw, -.062, .004], [.014 * fc.jaw, -.1, .056], .017, .017), .028);
    h = smin(h, ell(a, b, c, [0, -.102, .062], [.018 * fc.jaw, .014, .014]), .018);
    h = smin(h, cone(m, b, c, [.034, -.019, .061], [.058, -.01, .02], .015, .012), .02);
    h = smax(h, -ell(m, b, c, [.086, .022, .046], [.015, .028, .024]), .02);
    h = smax(h, -ell(m, b, c, [.071, -.05, .052], [.012 + .005 * fc.age, .022, .018]), .03);
    h = smin(h, cone(m, b, c, [.009, .0215, .083], [.046, .02, .063], .0088, .0068), .012);
    h = smax(h, -ell(m, b, c, [.031, .002, .098], [.0175, .0112, .019]), .011);
    h = smin(h, cone(a, b, c, [0, .017, .083], [0, -.026, .1045 + .004 * fc.nose], .0074, .0096), .011);
    h = smin(h, ell(a, b, c, [0, -.004, .0945 + .0035 * fc.nose], [.0068, .011, .0075]), .008);
    h = smin(h, ell(a, b, c, [0, -.0295, .1055 + .004 * fc.nose], [.0105, .0098, .0105]), .006);
    h = smin(h, ell(m, b, c, [.0122, -.0335, .0935], [.0068, .0068, .0105]), .005);
    h = smax(h, -ell(m, b, c, [.0058, -.0425, .1005], [.0034, .0036, .0055]), .003);
    h = smin(h, ell(a, b, c, [0, -.061, .069], [.029, .024, .023]), .014);
    h = smin(h, ell(a, b, c, [0, -.0588, .0888], [.0205, .0046, .0072]), .005);
    h = smin(h, ell(a, b, c, [0, -.0698, .0875], [.0172, .0056, .0078]), .005);
    h = smax(h, -cone(m, b, c, [0, -.0642, .1], [.0225, -.0655, .085], .0019, .0016), .003);
    h = smax(h, -cone(m, b, c, [.0165, -.036, .097], [.0295, -.064, .083], .0016 + .002 * fc.age, .0016), .009);
    h = smax(h, -cone(m, b, c, [0, -.0835, .0895], [.013, -.082, .085], .0028, .002), .009);
    /* bulbo e palpebre, con la fessura a mandorla */
    const eb = hypot(m - .031, b - .002, c - .0705), op = (hypot((m - .031) / .0128, (b - .0016) / .0045) - 1) * .0045;
    h = smin(h, smax(eb - .0152, -op, .0012), .0035); h = min(h, eb - .0128);
    /* orecchio con la conca */
    let e = ell(m, b + (c + .01) * .22, c, [.0745, -.003, -.012], [.0085, .0275, .0165]); e = smax(e, -ell(m, b, c, [.085, -.001, -.008], [.0075, .016, .0092]), .005);
    h = smin(h, e, .006);
    if (b > .036 && c > .02) h += .0009 * fc.age * sin(b * 520) * sst(.036, .046, b) * sst(.082, .07, b);
    return smin(d, h * .95, .026);
  }
  function skin(x, y, z) {
    let h = cone(x, y, z, elR, haR, .04, .026);
    for (const s of hR) h = smin(h, cone(x, y, z, s[0], s[1], s[2], s[3]), .009);
    let g = 9; for (const s of hL) g = smin(g, cone(x, y, z, s[0], s[1], s[2], s[3]), .009);
    return min(h, g);
  }
  function hair(x, y, z) {
    const [a0, b, c] = HL(x, y, z), a = a0 / fc.w; if (hypot(a, b, c) > .3) return 1;
    let d = ell(a, b, c, [0, .027, -.016], [.0805, .097, .101]);
    /* ciocche corte pettinate in avanti */
    const w = noise(a * 22, b * 22, c * 22), an = atan2(a, c + .03), row = b * 24 + w * .9;
    d -= .0062 * (ridge(an * 6.5 + floor(row) * .5 + w * .5) * (.55 + .45 * abs(sin(PI * row))) - .35) + .0014 * noise(a * 75, b * 75, c * 75);
    const r = q.recede || 0, e = .0075 * ridge(a * 62 + .5) + .003 * noise(a * 50, 3, 1);
    d = smax(d, ((b - (.056 + r * .026) + e) * -.76 + (c - (.07 - r * .026)) * .65), .005);
    d = smax(d, -(b + .07 - .012 * noise(a * 40, 1, c * 40)), .008);
    d = smax(d, .024 - hypot((abs(a) - .083) * .8, b + .006, c + .004), .005);
    return d;
  }
  function shoe(x, y, z) {
    let d = 9; for (let i = 0; i < 2; i++) {
      const f = an[i], gy = st ? 0 : -.42, dx = i ? -.03 : .03, lift = q.lift?.[i] || 0;
      d = min(d, smin(cone(x, y, z, [f[0], f[1], f[2]], [f[0], gy + .055 + lift, f[2] - .01], .042, .04), cone(x, y, z, [f[0], gy + .042 + lift, f[2] - .03], [f[0] + dx, gy + .03, f[2] + .135], .04, .031), .035));
      d = smax(d, gy + .001 - y, .004);
    } return d;
  }
  if (q.vittoria) return vittoria(q, { HL, HC, face, neck, fw: fc.w });
  const parts = [{ id: 0, f: (x, y, z) => toga(x, y, z, true), h: .0088, tris: [2300, 780] }, { id: 1, f: tunic, h: .011, tris: [360, 130] }, { id: 2, f: face, h: .0027, tris: [1800, 360], w: .3, head: 1 }, { id: 2, f: skin, h: .005, tris: [520, 160] }, { id: 3, f: hair, h: .0036, tris: [760, 160], head: 1 }, { id: 4, f: shoe, h: .008, tris: [220, 80] }];
  if (q.scroll) { const [a, b] = q.scroll.map(S); parts.push({ id: 5, f: (x, y, z) => cone(x, y, z, a, b, .021, .021), h: .007, tris: [70, 36] }) }
  return { parts, HC, neck, fw: fc.w, an, gy: st ? 0 : -.42, bounds: st ? [[-.48, -.01, -.42], [.48, 1.82, .5]] : [[-.46, -.43, -.34], [.46, 1.02, .62]] };
}

/* La Vittoria della Curia, come sulle monete di Ottaviano: si posa sul globo, veste spinta indietro dal vento,
   corona nella destra protesa, palma sulla spalla sinistra. Globo, ali, corona e palma sono in index.html. */
function vittoria(q, { HL, HC, face, neck, fw }) {
  const shR = [-.148, 1.37, -.02], shL = [.148, 1.37, -.02], elR = [-.33, 1.41, .13], haR = [-.35, 1.62, .32], elL = [.255, 1.13, -.02], haL = [.2, 1.1, .21];
  const hip = [[-.075, .9, 0], [.082, .9, 0]], kn = [[-.082, .49, .085], [.1, .54, .15]], an = [[-.06, .1, .02], [.1, .17, -.06]];
  const hR = hand(haR, [-.05, .75, .5], [.3, .5, -.8], 1, .9), hL = hand(haL, [-.25, .25, .9], [.2, 1, 0], -1, 1.3);
  const legs = (x, y, z, g) => { let d = 9; for (let i = 0; i < 2; i++) { d = smin(d, cone(x, y, z, hip[i], kn[i], .092 + g, .062 + g), .03); d = smin(d, cone(x, y, z, kn[i], an[i], .062 + g, .04 + g), .03) } return d };
  function chiton(x, y, z) {
    /* busto */
    let d = ell(x, y, z, [0, .94, -.02], [.168, .135, .128]);
    d = smin(d, cone(x, y, z * 1.15, [0, .97, -.01], [0, 1.13, 0], .126, .108), .06);
    d = smin(d, ell(x, y, z, [0, 1.25, -.012], [.138, .14, .1]), .05);
    d = smin(d, ell(abs(x), y, z, [.062, 1.248, .066], [.05, .05, .044]), .028);
    d = smin(d, cone(x, y, z, shR, shL, .046, .046), .05);
    const w = noise(x * 7, y * 5, z * 7) * .5 + noise(x * 15 + 3, y * 9, z * 15) * .2;
    /* gonna: davanti aderisce alle gambe, dietro si gonfia */
    const t = clamp((1.0 - y) / .93, 0, 1), cz = -.03 - .3 * pow(t, 1.35), rx = .15 + .15 * pow(t, 1.2), rz = .115 + .16 * t;
    const an0 = atan2(x, -(z - cz)), back = sst(.1, -.1, z - cz * .55);
    let sk = (hypot(x / rx, (z - cz) / rz) - 1) * min(rx, rz) * .85;
    sk -= .052 * t * (ridge(an0 * 4.1 + 1.1 * t + w * .8) - .5) * (.35 + .65 * back) + .014 * (ridge(an0 * 9.7 - t + w) - .5);
    sk = smax(sk, z - (.075 - .16 * t), .05);
    sk = smax(sk, y - 1.02, .05);
    let lg = legs(x, y, z, .012);
    /* pieghe tese sulle cosce e a festone fra le gambe */
    if (abs(lg) < .06) lg -= .0085 * (ridge((y + abs(x) * .55 - z * .9) / .052 + w * .9) - .4) * sst(.95, .8, y) + .004;
    lg = smin(lg, smax(cone(x, y, z, [0, .8, .02], [.01, .2, -.05], .09, .1) - .016 * (ridge((y - 9 * (x - .01) * (x - .01)) / .075 + w * .6) - .5), .0 - 9, .01), .045);
    sk = smin(sk, lg, .035);
    const hem = .075 + .05 * t * back + .022 * sin(an0 * 8.2 + 1) + .02 * w; sk = smax(sk, hem - y, .012);
    /* orlo cavo: sotto la veste c'è ombra */
    if (y < .3) sk = smax(sk, -smax((hypot(x / (rx - .045), (z - cz) / (rz - .045)) - 1) * .14, y - .24, .03), .012);
    d = smin(d, sk, .05);
    /* rimbocco sopra i fianchi con l'orlo mosso */
    const s1 = clamp((1.125 - y) / .29, 0, 1), a2 = atan2(x, z + .03), ox = .128 + .085 * s1, oz = .105 + .07 * s1;
    let ov = (hypot(x / ox, (z + .012 + .035 * s1) / oz) - 1) * min(ox, oz) * .9; ov -= (.008 + .026 * s1) * (ridge(a2 * 6.3 + w * 1.1 + .4 * s1) - .5);
    ov = smax(ov, .845 + .028 * sin(a2 * 6.3 + .8) + .02 * sin(a2 * 2 + 2) + .05 * sst(.05, -.1, z) - y, .01); ov = smax(ov, y - 1.13, .02);
    d = smin(d, ov, .012);
    /* sbuffo sopra la cintura e pieghe che salgono alle fibule */
    if (y > 1.1 && d < .05) { const kx = abs(x) - .115, u = atan2(kx, 1.43 - y); d -= .0095 * (ridge(u * 6.4 + w * .9 + (z > 0 ? 0 : 1.7)) - .45) * sst(1.44, 1.36, y) * sst(1.13, 1.17, y) }
    const blt = hypot(hypot(x / 1.17, z + .004) - .1085, y - 1.132) ; d = min(d, hypot(max(abs(y - 1.132) - .009, 0), hypot(x / 1.17, z + .004) - .109) - .0085);
    /* scollo */
    d = smax(d, -ell(x, y, z, [0, 1.47, .055], [.092, .125, .1]), .018);
    d = smax(d, -cone(x, y, z, neck, HC, .058, .058), .012);
    d = smin(d, hypot(abs(x) - .118, y - 1.405, z - .012) - .014, .004);
    return d;
  }
  function pelle(x, y, z) {
    let r = smin(cone(x, y, z, shR, elR, .044, .035), cone(x, y, z, elR, haR, .036, .023), .02); for (const s of hR) r = smin(r, cone(x, y, z, ...s), .008);
    let l = smin(cone(x, y, z, shL, elL, .044, .035), cone(x, y, z, elL, haL, .036, .023), .02); for (const s of hL) l = smin(l, cone(x, y, z, ...s), .008);
    /* armille */
    const am = (a, b, k, r0) => { const p = [0, 1, 2].map(i => mix(a[i], b[i], k)), n = nrm(sub(b, a)), v = [x - p[0], y - p[1], z - p[2]], h = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; return hypot(hypot(v[0] - h * n[0], v[1] - h * n[1], v[2] - h * n[2]) - r0, max(abs(h) - .007, 0)) - .0055 };
    let d = min(r, l); d = smin(d, ell(x, y, z, [0, 1.37, -.012], [.12, .07, .072]), .03);
    return min(d, am(shR, elR, .6, .04), am(shL, elL, .6, .04), am(elR, haR, .84, .028), am(elL, haL, .84, .028));
  }
  function chioma(x, y, z) {
    const [a0, b, c] = HL(x, y, z), a = a0 / fw; if (hypot(a, b, c) > .32) return 1;
    let d = ell(a, b, c, [0, .03, -.018], [.0835, .096, .1]);
    const an = atan2(a, b + .02), w = noise(a * 20, b * 20, c * 20);
    d -= .0095 * (ridge(an * 5.4 + .55 * sin(c * 46 + abs(a) * 26) + w * .3) - .4) + .0025 * ridge(an * 17 + .8 * sin(c * 46));
    /* scriminatura */
    d += .008 * sst(.012, .002, abs(a)) * sst(.0, .05, c);
    d = smax(d, (b - .066 + 6 * a * a) * -.74 + (c - .068) * .67, .006);
    d = smax(d, -(b + .055 + c * .25), .012);
    d = smin(d, ell(a, b, c, [0, .012, -.128], [.042, .045, .044]) - .006 * ridge(atan2(a, b - .012) * 2.2 + hypot(a, b - .012) * 40), .014);
    d = smin(d, ell(abs(a), b, c, [.026, .137, .0], [.034, .023, .024]) - .003 * ridge(a * 70), .01);
    /* diadema */
    const q1 = (b - .072) * .93 + (c - .01) * -.36; return min(d, hypot(max(abs(q1) - .006 * sst(-.1, .08, c), 0), hypot(a * 1.17, (c + .016) * .98) - .093 + (b > .09 ? .01 : 0)) - .0045);
  }
  function piedi(x, y, z) { return min(smin(cone(x, y, z, an[0], [-.062, .045, .01], .034, .03), smin(cone(x, y, z, [-.062, .04, .02], [-.072, .018, .115], .028, .02), cone(x, y, z, [-.074, .017, .11], [-.074, .012, .15], .019, .011), .01), .02),
    smin(cone(x, y, z, an[1], [.1, .13, -.09], .033, .028), cone(x, y, z, [.1, .13, -.09], [.105, .045, -.035], .027, .016), .015)) }
  return { parts: [{ id: 0, f: chiton, h: .0085, tris: [5400, 2300] }, { id: 2, f: face, h: .0027, tris: [1700, 620], w: .3, head: 1 }, { id: 2, f: pelle, h: .005, tris: [900, 380] }, { id: 3, f: chioma, h: .0038, tris: [1300, 520], head: 1 }, { id: 4, f: piedi, h: .005, tris: [260, 120] }],
    HC, neck, an, fw, gy: -.5, bounds: [[-.5, -.01, -.62], [.42, 1.82, .5]] };
}

/* surface nets con salto dei blocchi lontani dalla superficie */
function mesh(f, bb, h) {
  const n = [0, 1, 2].map(i => Math.ceil((bb[1][i] - bb[0][i]) / h) + 1), N = n[0] * n[1] * n[2], g = new Float32Array(N).fill(1), B = 6;
  const id = (i, j, k) => i + n[0] * (j + n[1] * k), P = (i, a) => bb[0][a] + i * h;
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const c = f(P(I + B / 2, 0), P(J + B / 2, 1), P(K + B / 2, 2)), far = abs(c) > B * h * 1.05 + .05;
    for (let k = K; k < min(K + B, n[2]); k++) for (let j = J; j < min(J + B, n[1]); j++) for (let i = I; i < min(I + B, n[0]); i++) g[id(i, j, k)] = far ? Math.sign(c) : f(P(i, 0), P(j, 1), P(k, 2));
  }
  const vi = new Int32Array(N).fill(-1), pos = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { const q = g[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(q); if (q < 0) m |= 1 << c }
    if (!m || m === 255) continue; let x = 0, y = 0, z = 0, ct = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); ct++ }
    vi[id(i, j, k)] = pos.length / 3; pos.push(P(i + x / ct, 0), P(j + y / ct, 1), P(k + z / ct, 2));
  }
  const quad = (a, b, c, d, fl) => { if (min(a, b, c, d) < 0) return; fl ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d) };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = g[id(i, j, k)] < 0;
    if (a !== g[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !a);
    if (a !== g[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !a);
    if (a !== g[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !a);
  }
  return { pos, idx };
}
const grad = (f, x, y, z, e = .004) => nrm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
const RAYS = Array.from({ length: 72 }, (_, i) => { const u = (i + .5) / 72, r = sqrt(u), a = i * 2.39996; return [r * cos(a), r * sin(a), sqrt(1 - u)] });

function bake(name, q) {
  const F = makeFigure(q), lods = [{ v: [], i: [] }, { v: [], i: [] }], all = (x, y, z) => { let d = y - F.gy; for (const p of F.parts) d = min(d, p.f(x, y, z)); return d };
  /* campo complessivo campionato a 1 cm: basta per l'occlusione ed è molto più rapido */
  const gh = .01, g0 = F.bounds[0].map(v => v - .02), gn = F.bounds[1].map((v, i) => Math.ceil((v + .02 - g0[i]) / gh) + 1), G = new Float32Array(gn[0] * gn[1] * gn[2]);
  for (let k = 0, o = 0; k < gn[2]; k++) for (let j = 0; j < gn[1]; j++) for (let i = 0; i < gn[0]; i++) G[o++] = all(g0[0] + i * gh, g0[1] + j * gh, g0[2] + k * gh);
  const gs = (x, y, z) => { x = (x - g0[0]) / gh; y = (y - g0[1]) / gh; z = (z - g0[2]) / gh; const i = floor(x), j = floor(y), k = floor(z); if (i < 0 || j < 0 || k < 0 || i >= gn[0] - 1 || j >= gn[1] - 1 || k >= gn[2] - 1) return .06;
    const u = x - i, v = y - j, w = z - k, o = i + gn[0] * (j + gn[1] * k), A = gn[0], B = gn[0] * gn[1];
    return mix(mix(mix(G[o], G[o + 1], u), mix(G[o + A], G[o + A + 1], u), v), mix(mix(G[o + B], G[o + B + 1], u), mix(G[o + B + A], G[o + B + A + 1], u), v), w) };
  for (const p of F.parts) {
    const others = (x, y, z) => { let d = 9; for (const o of F.parts) if (o !== p) d = min(d, o.f(x, y, z)); return d };
    let bb = F.bounds; if (p.head) bb = [sub(F.HC, [.13, p.id === 2 ? .2 : .13, .15]), add(F.HC, [.13, .15, .15])];
    const M = mesh(p.f, bb, p.h), nv = M.pos.length / 3, hid = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) hid[i] = others(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]) < -.012 ? 1 : 0;
    const keep = []; for (let i = 0; i < M.idx.length; i += 3) { const a = M.idx[i], b = M.idx[i + 1], c = M.idx[i + 2]; if (!(hid[a] && hid[b] && hid[c])) keep.push(a, b, c) }
    if (!keep.length) continue;
    const pos = new Float32Array(M.pos), nor = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) nor.set(grad(p.f, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), i * 3);
    p.tris.forEach((tt, L) => {
      const [ind] = MS.simplifyWithAttributes(new Uint32Array(keep), pos, 3, nor, 3, Array(3).fill(p.w || .5), null, min(tt * 3, keep.length), 1, []);
      const map = new Map(), o = lods[L];
      for (const v of ind) {
        if (!map.has(v)) {
          const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], nn = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]];
          const t = nrm(abs(nn[1]) < .9 ? crs(nn, [0, 1, 0]) : crs(nn, [1, 0, 0])), b = crs(nn, t); let occ = 0;
          for (const r of RAYS) { const d = [0, 1, 2].map(k => t[k] * r[0] + b[k] * r[1] + nn[k] * r[2]); let s = .012, vis = 1; for (let k = 0; k < 22 && s < .55; k++) { const D = gs(x + d[0] * s, y + d[1] * s, z + d[2] * s); if (D < .0015) { vis = clamp(s / .55, 0, 1) * .5; break } s += max(D * .8, .008) } occ += vis }
          const head = p.id === 3 ? 1 : p.id === 2 && p.head ? sst(F.neck[1] + .005, F.neck[1] + .085, y) : 0;
          const foot = p.id === 4 ? (x > 0 ? 1 : -1) : 0;
          map.set(v, o.v.length); o.v.push([x, y, z, nn, occ / RAYS.length, p.id, head, foot]);
        }
        o.i.push(map.get(v));
      }
    });
  }
  console.log(name, lods.map(l => l.v.length + 'v/' + l.i.length / 3 + 't').join('  '));
  /* vertici riordinati per vicinanza, poi ogni canale in differenze (zigzag, lunghezza variabile): vedi figGeo in index.html */
  return { hc: [...F.HC.map(v => +v.toFixed(4)), q.yaw || 0, q.pitch || 0, F.fw], neck: [F.neck[0], F.neck[1] + .02, F.neck[2] + .01].map(v => +v.toFixed(4)), lods: lods.map(l => {
    const [map, n] = ME.reorderMesh(new Uint32Array(l.i), true, true), V = Array(n), B = [], w = v => { v = (v << 1) ^ (v >> 31); while (v > 127) { B.push(v & 127 | 128); v >>>= 7 } B.push(v) };
    l.v.forEach((v, i) => { if (map[i] < n) V[map[i]] = v });
    const I = []; for (let t = 0; t < l.i.length; t++) I.push(map[l.i[t]]);
    const chan = f => { let p = 0; for (const v of V) { const q = Math.round(f(v)); w(q - p); p = q } };
    for (let c = 0; c < 3; c++) chan(v => v[c] * 1800); for (let c = 0; c < 3; c++) chan(v => v[3][c] * 40); chan(v => v[4] * 63); chan(v => v[5]); chan(v => (v[6] || v[7] * .5) * 32);
    const T3 = []; for (let t = 0; t < I.length; t += 3) { const a = I.slice(t, t + 3), m = a.indexOf(min(...a)); T3.push([a[m], a[(m + 1) % 3], a[(m + 2) % 3]]) } T3.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let p = 0; for (const v of T3.flat()) { w(v - p); p = v }
    return { n, m: I.length, d: Buffer.from(B).toString('base64') } }) };
}

const POSES = {
  grembo: { face: { w: 1, nose: .6, age: .4 }, elR: [-.25, .29, .03], haR: [-.125, .2, .29], haRd: [.12, -.05, .5], curl: .5, yaw: .05, pitch: .06 },
  oratore: { face: { w: .96, nose: 1.5, age: 1, jaw: .92 }, elR: [-.27, .36, .17], haR: [-.25, .53, .36], haRd: [-.1, .55, .8], haRu: [0, .8, -.55], curl: .15, yaw: -.12, pitch: -.1, lean: [0, .03], recede: 1 },
  pensoso: { face: { w: 1.03, nose: .8, age: .8, jaw: 1.08 }, elR: [-.17, .235, .235], haR: [-.05, .588, .185], haRd: [.12, .8, -.12], haRu: [0, .1, 1], curl: 1.2, yaw: .1, pitch: .2, lean: [-.01, .08], haL: [-.02, .225, .27], elL: [.24, .28, .06], headOff: [0, -.012, .02], recede: .5 },
  rotolo: { face: { w: .98, nose: .3, age: .2, jaw: .95 }, elR: [-.25, .3, .06], haR: [-.075, .285, .3], haRd: [.6, .12, .4], elL: [.25, .3, .06], haL: [.105, .275, .3], haLd: [-.6, .12, .4], curl: 1.3, pitch: .3, headOff: [0, -.012, .018], scroll: [[-.1, .31, .345], [.12, .3, .345]] },
  voltato: { face: { w: 1.05, nose: 1.1, age: .9, jaw: 1.12 }, elR: [-.265, .3, .0], haR: [-.17, .195, .24], haRd: [.05, -.08, .5], curl: .4, yaw: -.75, pitch: .02, lean: [-.045, .0], recede: .8, knees: [[.12, .085, .37], [-.145, .085, .36]], ankles: [[.13, -.335, .34], [-.1, -.335, .27]] },
  vittoria: { vittoria: true, standing: true, face: { w: .93, nose: .35, age: 0, jaw: .82 }, elR: [-.25, .29, .03], haR: [-.1, .2, .3], yaw: -.16, pitch: .1 },
  inpiedi: { face: { w: 1, nose: 1, age: .5 }, standing: true, elR: [-.265, .27, -.03], haR: [-.235, .06, .1], haRd: [.02, -.8, .35], haRu: [1, 0, 0], curl: .6, elL: [.25, .3, .02], haL: [.17, .3, .26], haLd: [-.3, .05, .7], knees: [[.095, .5, .09], [-.095, .5, .0]], ankles: [[.095, .1, .13], [-.095, .13, -.15]], lift: [0, .03] }
};
/* una figura per thread */
if (!isMainThread) parentPort.postMessage(bake(workerData, POSES[workerData]));
else {
  const t = Date.now(), names = Object.keys(POSES), out = {}, only = process.argv.slice(2), old = {};
  /* con dei nomi come argomenti rifà solo quelle figure e tiene le altre */
  if (only.length) for (const z of ['d', 'm']) old[z] = JSON.parse(readFileSync(new URL('../../data/aula-' + z + '.js', import.meta.url), 'utf8').replace(/^[^]*?\.[dm]=/, '').replace(/;\s*$/, ''));
  const res = await Promise.all(names.map(k => only.length && !only.includes(k) ? null : new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: k }).on('message', ok).on('error', no))));
  names.forEach((k, i) => out[k] = res[i]);
  /* data/aula-d.js per gli schermi grandi, data/aula-m.js con figure più leggere per il telefono */
  ['d', 'm'].forEach((z, L) => {
    const js = '/* Generato da src/aula/figure.mjs: non modificare a mano. */\n(window.__fgAula=window.__fgAula||{}).' + z + '=' + JSON.stringify(Object.fromEntries(names.map(k => [k, !out[k] ? old[z][k] : { neck: out[k].neck, hc: out[k].hc, ...out[k].lods[L] }]))) + ';\n';
    writeFileSync(new URL('../../data/aula-' + z + '.js', import.meta.url), js);
    console.log('data/aula-' + z + '.js', (js.length / 1024).toFixed(0) + ' KB,', (gzipSync(js).length / 1024).toFixed(0) + ' KB compressi');
  });
  console.log(((Date.now() - t) / 1000).toFixed(1) + ' s');
}
