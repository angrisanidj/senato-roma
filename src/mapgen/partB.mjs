const CAP = 'font-family:\'Cinzel\',\'Trajan Pro\',Georgia,serif';
const F = v => f1(v * FS);
/* Scene dipinte (illustrazioni generate con IA, 1280×720, incorporate da build.py come #fg-pt-<key>).
   kf: [[percentuale, fuocoX, fuocoY, zoom], ...] fuoco in frazioni dell'immagine, zoom >= 1 rispetto al riempimento. */
const PT_W = 1280, PT_H = 720;
let PTN = 0;
function painted(key, kf, dur, o = {}) {
  const base = Math.max(W / PT_W, H / PT_H), name = 'fgpt' + (PTN++) + (MOB ? 'm' : 'd');
  const fr = kf.map(([p, fx, fy, z]) => {
    const s = base * z, tx = Math.min(0, Math.max(W - s * PT_W, W / 2 - s * fx * PT_W)), ty = Math.min(0, Math.max(H - s * PT_H, H * (o.cy || .5) - s * fy * PT_H));
    return `${p}%{transform:translate(${f1(tx)}px,${f1(ty)}px) scale(${Math.round(s * 10000) / 10000})}`;
  }).join('');
  let g = `<style>@keyframes ${name}{${fr}}</style><rect width="${W}" height="${H}" fill="#120A08"/>`;
  g += `<g style="animation-name:${name};animation-duration:${dur}s;animation-timing-function:${o.ease || 'cubic-bezier(.35,.05,.25,1)'};animation-delay:${o.delay || 0}s;animation-fill-mode:both"><use href="#fg-pt-${key}"/></g>`;
  g += `<rect width="${W}" height="${H}" fill="url(#fg-ptv)" pointer-events="none"/>`;
  if (!o.nolabel) g += `<text x="${W - (MOB ? 10 : 14)}" y="${H - (o.bh != null ? o.bh : (MOB ? 58 : 44)) - (MOB ? 8 : 8)}" text-anchor="end" fill="#FFFFFF" fill-opacity=".62" style="font-size:${F(MOB ? 9.4 : 9.5)}px;letter-spacing:.04em;paint-order:stroke;stroke:#000;stroke-opacity:.35;stroke-width:2px">Illustrazione generata con IA</text>`;
  return g;
}
/* ---------- Idi di marzo: scena ---------- */
