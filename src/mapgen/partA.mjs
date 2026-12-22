import fs from 'fs';
import * as d3 from 'd3-geo';
import * as topojson from 'topojson-client';
import * as simp from 'topojson-simplify';
import pc from 'polygon-clipping';
import { OPERE } from './terra/opere.mjs';

let W = 800, H = 440, FS = 1, MOB = false, SUF = '';
const f1 = v => Math.round(v * 10) / 10;
const T10 = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-10m.json'));
const T50 = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));

const MAPS = {
  med: { b: [3, 29.5, 37.5, 47.0], bm: [8, 30, 37.5, 46], t: T50, w: 0.0008 },
  ita: { b: [6.3, 40.4, 17.2, 46.8], bm: [6.3, 41.6, 13.6, 46.3], t: T10, w: 0.00012 },
  gre: { b: [17.6, 36.6, 27.2, 42.4], bm: [17.8, 38.6, 27.2, 42.3], t: T10, w: 0.00012 },
  sic: { b: [12.1, 36.55, 16.3, 38.95], bm: [12.3, 36.6, 16.7, 38.75], t: T10, w: 0.00003 },
  egy: { b: [25.5, 29.6, 36.6, 35.6], bm: [26.6, 29.9, 36.4, 35.6], t: T50, w: 0.0003 },
  gal: { b: [-4.6, 43.2, 9.0, 52.15], bm: [-4.6, 43.0, 8.9, 51.6], t: T50, w: 0.0003 },
  est: { b: [33.3, 33.4, 43.6, 39.3], bm: [34.4, 33.9, 42.4, 38.9], t: T50, w: 0.0003 },
  wme: { b: [-9.8, 33.2, 16.5, 45.5], bm: [-7.4, 33.8, 14.4, 45], t: T50, w: 0.0006 }
};

const C = { ott: '#D99A12', ant: '#C8373A', rep: '#2667B0', sex: '#5E93C8', lep: '#6454C8', sen: '#23845D', ink: '#2B2420' };
const P = {}, LAND = {};
const VEDUTE = JSON.parse(fs.readFileSync('terra/vedute.json', 'utf8'));
/* colori delle mappe: i sorgenti restano nei toni diurni, qui si traducono nell'atlante notturno
   (campiture scure, testi e frecce schiariti fino a un contrasto leggibile) */
const NIGHT = { '#FBF6EA': '#120E0C', '#FBF8F2': '#120E0C', '#F3EAD4': '#120E0C', '#2B2420': '#F6EEE0', '#7A1F2B': '#F0907E', '#8E1B24': '#F5A796', '#9C8768': '#CDBA92', '#6E8A84': '#86AEB4', '#6F6356': '#CDBFAB', '#8C6A4A': '#CDAE7A', '#7A5A3A': '#CDB48C', '#3A2614': '#000000', '#8A6208': '#F2C050', '#9A6A08': '#F2C050', '#1E5A8A': '#8FC6F0', '#2F6A9E': '#8FC6F0', '#2A5E96': '#8FC6F0', '#1D6B4A': '#7CD6AC', '#6F5A3A': '#DDCBA4', '#8C7A5A': '#C4AE80', '#3A78B8': '#6FB2F2', '#D99A12': '#F0B432', '#C8373A': '#F0625C', '#2667B0': '#6AA9F2', '#5E93C8': '#7DB6E6', '#6454C8': '#A79BF5', '#23845D': '#5CC79A', '#2F7FB8': '#5AA6F2', '#7F77DD': '#A9A2F8', '#8E6FB8': '#C6A6F0', '#E0663A': '#F58A5E', '#C99A0A': '#F2C050' };
const night = s => s.replace(/#[0-9A-F]{6}/g, h => NIGHT[h] || h);
/* Douglas-Peucker: toglie i punti che spostano la costa di meno di `e` unità, invisibili ma da ridisegnare a ogni fotogramma */
function sfoltisci(R, e) {
  if (R.length < 8) return R;
  const tieni = new Uint8Array(R.length), m = R.length >> 1, pila = [[0, m], [m, R.length - 1]]; tieni[0] = tieni[m] = tieni[R.length - 1] = 1;
  while (pila.length) { const [a, b] = pila.pop(); if (b - a < 2) continue; const p = R[a], dx = R[b][0] - p[0], dy = R[b][1] - p[1], L = dx * dx + dy * dy; let q = -1, mx = e * e;
    for (let i = a + 1; i < b; i++) { const t = L ? Math.max(0, Math.min(1, ((R[i][0] - p[0]) * dx + (R[i][1] - p[1]) * dy) / L)) : 0, d = (R[i][0] - p[0] - t * dx) ** 2 + (R[i][1] - p[1] - t * dy) ** 2; if (d > mx) { mx = d; q = i; } }
    if (q > 0) { tieni[q] = 1; pila.push([a, q], [q, b]); } }
  return R.filter((_, i) => tieni[i]);
}
let defs = '';
function buildMaps() {
defs = SUF ? '' : `<radialGradient id="fg-ptv" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient><radialGradient id="fg-fumo"><stop offset="0" stop-color="#2E2826" stop-opacity=".72"/><stop offset=".55" stop-color="#453C38" stop-opacity=".4"/><stop offset="1" stop-color="#5A504A" stop-opacity="0"/></radialGradient><radialGradient id="fg-brace"><stop offset="0" stop-color="#FFC060" stop-opacity=".95"/><stop offset=".4" stop-color="#F0702A" stop-opacity=".6"/><stop offset="1" stop-color="#C8381A" stop-opacity="0"/></radialGradient><radialGradient id="fg-polvere"><stop offset="0" stop-color="#D8C39A" stop-opacity=".5"/><stop offset="1" stop-color="#C8B08A" stop-opacity="0"/></radialGradient><radialGradient id="fg-alone"><stop offset=".45" stop-color="#E0452E" stop-opacity=".55"/><stop offset="1" stop-color="#E0452E" stop-opacity="0"/></radialGradient><radialGradient id="fg-vign" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#050303" stop-opacity="0"/><stop offset="1" stop-color="#050303" stop-opacity=".5"/></radialGradient><linearGradient id="fg-vt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0A09" stop-opacity=".8"/><stop offset=".5" stop-color="#0E0A09" stop-opacity=".42"/><stop offset="1" stop-color="#0E0A09" stop-opacity="0"/></linearGradient><linearGradient id="fg-vb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0A09" stop-opacity="0"/><stop offset=".42" stop-color="#0E0A09" stop-opacity=".66"/><stop offset="1" stop-color="#0E0A09" stop-opacity=".94"/></linearGradient><linearGradient id="fg-ve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0A09"/><stop offset=".35" stop-color="#0E0A09" stop-opacity=".62"/><stop offset="1" stop-color="#0E0A09" stop-opacity="0"/></linearGradient><g id="fg-sword"><path d="M0,-15 L2.3,4.5 L-2.3,4.5 Z" fill="#E2DFD7" stroke="#5E5A52" stroke-width=".8" stroke-linejoin="round"/><path d="M0,-11 L0,3.5" stroke="#A8A49B" stroke-width=".8"/><rect x="-5.5" y="4.5" width="11" height="2.4" rx="1" fill="#C99A3A" stroke="#6B4A1E" stroke-width=".5"/><rect x="-1.3" y="6.9" width="2.6" height="5" fill="#5A3A22"/><circle cx="0" cy="13.4" r="1.9" fill="#C99A3A" stroke="#6B4A1E" stroke-width=".5"/></g>`;
for (const [k, m] of Object.entries(MAPS)) {
  const [x0, y0, x1, y1] = (MOB && m.bm) || m.b;
  const proj = d3.geoMercator().fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [[x0, y0], [x1, y1], [x0, y1], [x1, y0]] });
  P[k] = proj;
  const topo = simp.presimplify(JSON.parse(JSON.stringify(m.t)));
  const st = simp.simplify(topo, m.w);
  const land = topojson.feature(st, st.objects.land);
  const geoms = land.type === 'FeatureCollection' ? land.features.map(f => f.geometry) : [land.geometry];
  const polys = [];
  geoms.forEach(g => { if (g.type === 'Polygon') polys.push(g.coordinates); else if (g.type === 'MultiPolygon') g.coordinates.forEach(c => polys.push(c)); });
  const tl = proj.invert([-10, -10]), br = proj.invert([W + 10, H + 10]);
  const X0 = tl[0], X1 = br[0], Y0 = br[1], Y1 = tl[1], pad = 0.05;
  const box = [[[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0]]];
  const cand = polys.filter(pl => { const r = pl[0]; let a = 1e9, b = -1e9, c = 1e9, e = -1e9; r.forEach(([lo, la]) => { a = Math.min(a, lo); b = Math.max(b, lo); c = Math.min(c, la); e = Math.max(e, la); }); return !(b < X0 || a > X1 || e < Y0 || c > Y1); });
  const clipped = cand.length ? pc.intersection(box, cand) : [];
  let d = ''; LAND[k] = [];
  clipped.forEach(pl => pl.forEach(ring => { const tutti = ring.map(ll => proj(ll)); LAND[k].push(tutti); const pts = sfoltisci(tutti, MOB ? .2 : .15); let prev = ''; ring.length && (d += 'M' + pts.map(p => { const q = f1(p[0]) + ',' + f1(p[1]); const out = q === prev ? '' : q; prev = q; return out; }).filter(Boolean).join('L') + 'Z'); }));
  const lp = `#fg-landp-${k}${SUF}`;
  // solo la sagoma della terra (ritagli e filo della costa): il fondale è il rilievo, img/mappe
  defs += `<path id="fg-landp-${k}${SUF}" d="${d}" fill-rule="evenodd"/><clipPath id="fg-land-${k}${SUF}"><use href="${lp}" clip-rule="evenodd"/></clipPath>`
  console.error(k + SUF, Math.round(d.length / 1024) + 'KB');
}
/* vedute oblique dei campi di battaglia: camera e quote da terra/vedute.json, così frecce e scritte poggiano sul terreno */
for (const k of Object.keys(VEDUTE)) if (k.endsWith(MOB ? '-m' : '-d')) {
  const c = VEDUTE[k], n = c.n, mx = l => (l + 180) / 360, my = l => (1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2;
  const zat = (x, y) => { const u = Math.min(n - 1.001, Math.max(0, x / c.lx * n - .5)), v = Math.min(n - 1.001, Math.max(0, y / c.ly * n - .5)), i = u | 0, j = v | 0, p = u - i, g = v - j, q = j * n + i; return (c.z[q] * (1 - p) + c.z[q + 1] * p) * (1 - g) + (c.z[q + n] * (1 - p) + c.z[q + n + 1] * p) * g; };
  P[k.slice(0, -2)] = (ll, h = 0) => { const x = (mx(ll[0]) - c.X0) * c.ms, y = (my(ll[1]) - c.Y0) * c.ms, v = [x - c.O[0], y - c.O[1], zat(x, y) + h - c.O[2]], dot = a => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], s = dot(c.fw); return [W / 2 + c.F * dot(c.rt) / s, c.cy - c.F * dot(c.up) / s, c.D / s]; };
}
}
