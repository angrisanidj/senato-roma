/* ================= TAVOLE SCENICHE =================
   Le nove tavole con dati e testi disegnati sopra una scena dipinta.
   Regole comuni: scena a tutto campo (sul telefono in alto), titolo in alto a sinistra,
   testi avorio su velo scuro; dove si contano i senatori, un punto = un senatore. */
const NT = { bg: '#0E0A09', ink: '#F6EEE0', soft: '#CDBFAB', dim: '#9A8D7C', gold: '#E6BE6A', rose: '#F0A08E' };
const SER = "font-family:'EB Garamond',Georgia,serif;font-variant-numeric:lining-nums";
const MG = () => MOB ? 20 : 32;
function scr(x, y, t, o = {}) {
  return `<text${o.d != null ? ' class="pop"' : ''} x="${f1(x)}" y="${f1(y)}"${o.a ? ` text-anchor="${o.a}"` : ''} fill="${o.c || NT.ink}" style="${o.d != null ? `animation-delay:${(+o.d).toFixed(2)}s;` : ''}${o.ser ? SER + ';' : ''}font-size:${f1(o.s || 13)}px${o.w ? `;font-weight:${o.w}` : ''}${o.it ? ';font-style:italic' : ''}${o.halo ? `;paint-order:stroke;stroke:${NT.bg};stroke-width:4px;stroke-linejoin:round` : ''}"${o.x || ''}>${t}</text>`;
}
/* scena dipinta: riempie l'altezza h (tutta la tavola su desktop, la parte alta sul telefono) */
function art(key, kf, dur, o = {}) {
  const h = o.h || H, dy = o.dy || 0, base = Math.max(W / PT_W, (h - dy) / PT_H), name = 'fgar' + (PTN++) + (MOB ? 'm' : 'd');
  const fr = kf.map(([p, fx, fy, z]) => { const s = base * z, x = Math.min(0, Math.max(W - s * PT_W, W / 2 - s * fx * PT_W)), y = Math.min(dy, Math.max(h - s * PT_H, h / 2 + dy - s * fy * PT_H)); return `${p}%{transform:translate(${f1(x)}px,${f1(y)}px) scale(${Math.round(s * 10000) / 10000})}`; }).join('');
  let g = `<style>@keyframes ${name}{${fr}}</style><rect width="${W}" height="${H}" fill="${NT.bg}"/><g style="animation:${name} ${dur}s cubic-bezier(.3,.1,.2,1) both"><use href="#fg-pt-${key}"/></g>`;
  if (h < H) g += `<rect y="${h - 120}" width="${W}" height="121" fill="url(#fg-vb)"/><rect y="${h}" width="${W}" height="${H - h}" fill="${NT.bg}"/>`;
  else if (o.low !== 0) g += `<rect y="${H - (o.low || 230)}" width="${W}" height="${o.low || 230}" fill="url(#fg-vb)"/>`;
  if (o.top !== 0) g += dy ? `<rect width="${W}" height="${dy + 1}" fill="${NT.bg}"/><rect y="${dy}" width="${W}" height="64" fill="url(#fg-ve)"/>` : `<rect width="${W}" height="${MOB ? 120 : 130}" fill="url(#fg-vt)"/>`;
  return g + (o.nolabel ? '' : scr(W - (MOB ? 12 : 16), o.ly || H - (MOB ? 8 : 9), 'Illustrazione generata con IA', { a: 'end', s: MOB ? 12 : 9.5, c: '#FFFFFF', x: ' fill-opacity=".55"' }));
}
function ttl(t, sub) {
  const m = MG(), s = MOB ? Math.min(29, 29 * (W - 2 * m) / (tw(t, 29, 'n') * .86)) : 29;
  return scr(m, MOB ? 40 : 50, t, { ser: 1, s, w: 500 }) + (sub ? scr(m, MOB ? 62 : 73, sub, { s: MOB ? 14.5 : 14, c: NT.soft }) : '');
}
/* punti: un punto = un senatore. Un solo tracciato per colonna di gruppo, leggerissimo */
function dots(n, x0, y0, rows, sp, col, d0, o = {}) {
  const r = o.r || sp * .36, cols = Math.ceil(n / rows), ch = o.chunk || 5; let s = '';
  for (let c = 0; c < cols; c += ch) {
    let d = '';
    for (let k = c * rows; k < Math.min(n, (c + ch) * rows); k++) d += `M${f1(x0 + Math.floor(k / rows) * sp)} ${f1(y0 + (k % rows) * sp)}h.01`;
    s += `<path${d0 == null ? '' : ` class="pop" style="animation-delay:${(d0 + c / ch * (o.step || .06)).toFixed(2)}s"`} d="${d}" fill="none" stroke="${col}" stroke-width="${f1(r * 2)}" stroke-linecap="round"${o.op ? ` stroke-opacity="${o.op}"` : ''}/>`;
  }
  return s;
}
/* voci in colonna: filetto del colore di fazione, nome, due o tre righe */
function voce(x, y, col, name, lines, d, o = {}) {
  const c = o.a === 'middle', ns = o.ns || (MOB ? 19 : 20), ls = o.ls || (MOB ? 14.5 : 13.5), lh = ls * 1.32;
  let g = `<g class="pop" style="animation-delay:${d.toFixed(2)}s"><rect x="${f1(c ? x - 14 : x)}" y="${f1(y - ns - 8)}" width="28" height="3" fill="${col}"/>` + scr(x, y, name, { ser: 1, s: ns, w: 600, a: o.a });
  lines.forEach((l, i) => { g += scr(x, y + 5 + lh * (i + .85), l, { s: ls, c: NT.soft, a: o.a }); });
  return g + '</g>';
}
const LUX = { pop: '#F58A5E', opt: '#5CC79A', pomp: '#5AA6F2', ces: '#F0625C', tri: '#A9A2F8', ott: '#F0B432', ant: '#F0625C', lep: '#A79BF5', rep: '#6AA9F2' };

function chartSulla() {
  const m = MG();
  let s = art('silla', MOB ? [[0, .82, .4, 1.12], [100, .66, .45, 1]] : [[0, .8, .35, 1.35], [100, .5, .5, 1]], 5, { h: MOB ? 300 : H, low: 190, ly: MOB ? 512 : 22 });
  s += ttl('Il Senato di Silla', MOB ? '82–79 a.C.: l\'assemblea raddoppia' : '82–79 a.C. · il dittatore raddoppia l\'assemblea');
  const sp = MOB ? 8.1 : 7.4, rows = 6, y0 = MOB ? 334 : 352, x0 = m + sp * .36, xm = x0 + 50 * sp;
  if (!MOB) {
    s += dots(300, x0, y0, rows, sp, NT.ink, .5) + dots(300, xm + 4, y0, rows, sp, LUX.ott, 1.6);
    s += scr(m, 336, 'circa 300', { ser: 1, s: 24, w: 600, d: .5 }) + scr(m + 98, 336, 'prima di Silla', { s: 14, c: NT.soft, d: .5 });
    s += scr(xm, 336, '+ circa 300', { ser: 1, s: 24, w: 600, c: LUX.ott, d: 1.6 }) + scr(xm + 116, 336, 'cavalieri scelti da lui (Appiano, I 100)', { s: 14, c: NT.soft, d: 1.6 });
    s += scr(m, 420, 'Da ora i 20 questori eletti ogni anno entrano di diritto in Senato.', { s: 15, w: 500, d: 3.0 }) + scr(W - m, 420, 'un punto, un senatore', { s: 12.5, c: NT.dim, a: 'end', d: .5 });
  } else {
    s += scr(m, y0 - 14, 'circa 300', { ser: 1, s: 22, w: 600, d: .4 }) + scr(m + 92, y0 - 14, 'prima di Silla', { s: 14.5, c: NT.soft, d: .4 }) + scr(W - m, y0 - 14, 'un punto, un senatore', { s: 12.5, c: NT.dim, a: 'end', d: .4 });
    s += dots(300, x0, y0, rows, sp, NT.ink, .5);
    const y1 = y0 + 6 * sp + 34; s += scr(m, y1 - 14, '+ circa 300', { ser: 1, s: 22, w: 600, c: LUX.ott, d: 1.6 }) + scr(m + 110, y1 - 14, 'scelti tra i cavalieri', { s: 14.5, c: NT.soft, d: 1.6 }) + dots(300, x0, y1, rows, sp, LUX.ott, 1.6);
    s += scr(m, y1 + 6 * sp + 18, 'I 20 questori annui entrano di diritto', { s: 14.5, w: 500, d: 3 });
  }
  return s;
}

function chartCensors() {
  /* il papiro della scena è vuoto: i 600 nomi sono disegnati qui, uno per senatore */
  let s = art('censori', MOB ? [[0, .3, .5, 1.02], [100, .3, .5, 1]] : [[0, .3, .5, 1.12], [100, .5, .5, 1]], 3.2, { low: 0, nolabel: 1, top: MOB ? 0 : 1 });
  const DK = '#3A2A1C', RED = '#A8232B';
  const cols = 20, rows = 30, sx = MOB ? 36 : 66, sy = MOB ? 116 : 78, gx = MOB ? 18.6 : 12.4, gy = MOB ? 7.5 : 10.2, bw = MOB ? 14.5 : 9.6;
  const Rn = (a => () => { a = (a * 9301 + 49297) % 233280; return a / 233280; })(11), picks = [];
  while (picks.length < 64) { const k = Math.floor(Rn() * 600); if (!picks.includes(k)) picks.push(k); }
  let names = '', hit = '';
  const pos = i => { const c = i % cols, r = Math.floor(i / cols); return [f1(sx + c * gx), f1(sy + r * gy), f1(bw * (.6 + ((i * 37) % 10) / 25))]; };
  for (let i = 0; i < 600; i++) { const p = pos(i); names += `M${p[0]} ${p[1]}h${p[2]}`; }
  picks.forEach((k, i) => { const p = pos(k); hit += `<path class="strike" pathLength="1" d="M${f1(p[0] - 2)} ${f1(p[1] + 1)}l${f1(p[2] + 4)} -2" stroke="${RED}" stroke-width="${MOB ? 2.6 : 2.4}" stroke-linecap="round" style="animation-delay:${(1.0 + i * .045).toFixed(2)}s"/>`; });
  const all = `<g class="pop" style="animation-delay:.3s"><path d="${names}" stroke="${DK}" stroke-width="${MOB ? 2 : 1.8}" stroke-opacity=".62" stroke-linecap="round" fill="none"/></g><g fill="none">${hit}</g>`;
  if (!MOB) {
    s += `<g class="pop" style="animation-delay:.2s"><text x="${sx}" y="54" fill="${DK}" style="${CAP};font-size:13px;font-weight:600;letter-spacing:.22em">ALBVM SENATORIVM</text></g>` + all;
    const x0 = 336;
    s += `<text x="${x0}" y="142" fill="${RED}" style="${SER};font-size:84px;font-weight:600;letter-spacing:-.03em" data-count="64" data-delay="1" data-dur="2900">0</text>`;
    s += scr(x0, 166, 'nomi cancellati', { ser: 1, s: 19, w: 600, c: DK }) + scr(x0, 184, 'su circa 600', { s: 13.5, c: '#5E4B38' }) + scr(x0, 200, '(epitome di Livio, 98)', { s: 12, c: '#5E4B38' });
    ['Non si eleggevano', 'censori dall\'86 a.C.', 'Un segno accanto al', 'nome, la nota, ed è', 'fuori dal Senato.'].forEach((l, i) => { s += scr(x0, 244 + i * 18, l, { s: 13.5, c: DK, d: .7 }); });
    s += `<rect x="470" width="${W - 470}" height="150" fill="url(#fg-vt)"/>` + scr(W - 32, 48, 'La revisione dei censori', { ser: 1, s: 27, w: 500, a: 'end' }) + scr(W - 32, 70, '70 a.C. · Gellio Publicola e Lentulo Clodiano', { s: 13.5, c: NT.soft, a: 'end' });
    s += `<rect class="pop" x="480" y="262" width="${W - 480}" height="178" fill="url(#fg-vb)" style="animation-delay:4.2s"/>`;
    s += voce(512, 350, LUX.ces, 'Tra gli espulsi, Lentulo Sura', ['Console nel 71, fuori nel 70. Rientra da pretore', 'nel 63, tra i capi della congiura di Catilina:', 'sarà giustiziato il 5 dicembre.'], 4.4, { ns: 19, ls: 13 });
    s += scr(W - 16, 18, 'Illustrazione generata con IA', { a: 'end', s: 9.5, c: '#FFFFFF', x: ' fill-opacity=".55"' });
  } else {
    s += scr(34, 58, 'La revisione dei censori', { ser: 1, s: 27, w: 600, c: DK }) + scr(34, 80, '70 a.C.: l\'albo del Senato viene ripulito', { s: 14, c: '#5E4B38' }) + all;
    s += `<text x="34" y="402" fill="${RED}" style="${SER};font-size:62px;font-weight:600;letter-spacing:-.03em" data-count="64" data-delay="1" data-dur="2900">0</text>` + scr(104, 382, 'nomi cancellati su circa 600', { ser: 1, s: 18.5, w: 600, c: DK }) + scr(104, 401, '(epitome di Livio, 98)', { s: 13.5, c: '#5E4B38' });
    s += scr(34, 428, 'Tra loro Lentulo Sura: nel 63 sarà tra i capi', { s: 14.5, c: DK, d: 4.4 }) + scr(34, 446, 'della congiura di Catilina.', { s: 14.5, c: DK, d: 4.4 });
    s += scr(W - 40, 470, 'Illustrazione generata con IA', { a: 'end', s: 12, c: '#5E4B38' });
  }
  return s;
}

function chartDebate() {
  const id = 'fgDb' + (MOB ? 'm' : 'd'), m = MG();
  let s = art('catilina', MOB ? [[0, .3, .4, 1.15], [30, .3, .4, 1.1], [48, .8, .5, 1.1], [62, .8, .5, 1.1], [80, .3, .4, 1.1], [100, .42, .5, 1]] : [[0, .5, .5, 1], [28, .5, .5, 1.02], [46, .85, .55, 1.28], [60, .85, .55, 1.28], [78, .24, .35, 1.28], [92, .3, .4, 1.2], [100, .5, .5, 1]], 9, { h: MOB ? 290 : H, dy: MOB ? 64 : 58, low: 215, ly: MOB ? 512 : 22 });
  s += ttl('Che fare dei congiurati?', MOB ? '5 dicembre 63 a.C., tempio della Concordia' : '5 dicembre 63 a.C., tempio della Concordia · il dibattito sui complici di Catilina');
  const x0 = m, x1 = W - m, y = MOB ? 300 : 316, X = t => f1(x0 + (x1 - x0) * t);
  s += `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${LUX.ces}"/><stop offset=".5" stop-color="#8A7E70"/><stop offset="1" stop-color="${LUX.pomp}"/></linearGradient></defs>`;
  s += scr(x0, y - 14, 'Morte', { ser: 1, s: MOB ? 18 : 19, w: 600 }) + scr(x1, y - 14, 'Prigionia a vita', { ser: 1, s: MOB ? 18 : 19, w: 600, a: 'end' }) + `<rect x="${x0}" y="${y - 1.5}" width="${x1 - x0}" height="3" rx="1.5" fill="url(#${id}g)"/>`;
  s += `<style>@keyframes ${id}{0%{transform:translateX(${X(.5)}px)}14%{transform:translateX(${X(.08)}px)}28%{transform:translateX(${X(.08)}px)}46%{transform:translateX(${X(.8)}px)}62%{transform:translateX(${X(.8)}px)}80%{transform:translateX(${X(.1)}px)}100%{transform:translateX(${X(.1)}px)}}</style>`;
  s += `<g style="animation:${id} 7s ease-in-out .3s both"><g transform="translate(0 ${y})"><circle r="9" fill="${NT.ink}" stroke="${NT.bg}" stroke-width="3"/>${scr(0, 25, 'l\'aula', { s: MOB ? 13.5 : 12.5, a: 'middle', halo: 1 })}</g></g>`;
  const V4 = [[1.0, '#E9DCC5', 'Silano', ['Console designato:', 'propone la morte.'], 'console designato: la morte'], [2.9, LUX.ces, 'Cesare', ['Prigionia a vita e confisca:', 'molti cambiano idea.'], 'prigionia e confisca: molti lo seguono'], [5.2, LUX.opt, 'Catone', ['Il suo discorso ribalta', 'l\'aula: si vota la morte.'], 'ribalta l\'aula: si vota la morte'], [6.6, '#8A7E70', 'La sera stessa', ['Cinque congiurati strangolati', 'nel carcere Tulliano.'], 'cinque strangolati nel Tulliano']];
  if (!MOB) { const cw = (W - 2 * m) / 4; V4.forEach((v, i) => { s += voce(m + i * cw, 372, v[1], v[2], v[3], v[0], { ns: 19, ls: 13 }); }); s += scr(m, 430, 'Presiede Cicerone, console. Fonti: Sallustio 50–55; Plutarco, Cicerone 20–22', { s: 11.5, c: NT.dim, d: .3 }); }
  else { V4.forEach((v, i) => { const yy = 349 + i * 39.5; s += `<g class="pop" style="animation-delay:${v[0]}s"><rect x="${m}" y="${yy - 14}" width="3" height="32" fill="${v[1]}"/>${scr(m + 13, yy, v[2], { ser: 1, s: 18.5, w: 600 })}${scr(m + 13, yy + 17, v[4], { s: 14, c: NT.soft })}</g>`; }); s += scr(m, 512, 'Sallustio 50–55; Plutarco', { s: 11.5, c: NT.dim, d: .3 }); }
  return s;
}

/* i due triumvirati: tre uomini, un filo d'oro che li lega */
function terzetto(key, title, sub, who, nodo, coda, kf) {
  const m = MG(), h = MOB ? 286 : H;
  let s = art(key, kf, 6, { h, dy: MOB ? 60 : key === 'accordo' ? 66 : 48, low: 200, ly: MOB ? 512 : 22 }) + ttl(title, sub);
  if (!MOB) {
    const X = [.17, .5, .83].map(f => W * f), y = 306;
    s += `<path class="dr" pathLength="1" d="M${X[0]} ${y}H${X[2]}" stroke="${NT.gold}" stroke-width="1.6" fill="none" style="animation-delay:.5s"/>`;
    who.forEach((w, i) => { s += `<circle class="pop" cx="${X[i]}" cy="${y}" r="5.5" fill="${w[1]}" stroke="${NT.bg}" stroke-width="2.5" style="animation-delay:${(.5 + i * .35).toFixed(2)}s"/>`;
      s += `<g class="pop" style="animation-delay:${(.6 + i * .35).toFixed(2)}s">${scr(X[i], y + 30, w[0], { ser: 1, s: 22, w: 600, a: 'middle' })}${w[2].map((l, j) => scr(X[i], y + 50 + j * 17, l, { s: 13.5, c: NT.soft, a: 'middle' })).join('')}</g>`; });
    s += scr(nodo[1] === 'sx' ? (X[0] + X[1]) / 2 : X[1], y - 13, nodo[0], { ser: 1, s: 17, it: 1, c: NT.gold, a: 'middle', d: 2.6, halo: 1 });
    s += scr(W / 2, 418, coda[0], { s: 13.5, c: NT.ink, a: 'middle', d: 3.4 });
  } else {
    who.forEach((w, i) => { const y = 322 + i * 45; s += `<g class="pop" style="animation-delay:${(.5 + i * .4).toFixed(2)}s"><rect x="${m}" y="${y - 15}" width="3" height="35" fill="${w[1]}"/>${scr(m + 13, y, w[0], { ser: 1, s: 20, w: 600 })}${scr(m + 13, y + 18, w[3], { s: 14.5, c: NT.soft })}</g>`; });
    s += scr(m, 460, nodo[0], { ser: 1, s: 17.5, it: 1, c: NT.gold, d: 2.6 }) + coda[1].map((l, i) => scr(m, 480 + i * 17, l, { s: 13.5, c: NT.ink, d: 3.4 })).join('');
  }
  return s;
}
function chartTriumv() {
  return terzetto('accordo', 'Il primo triumvirato', '60–59 a.C. · un accordo privato fra tre uomini', [
    ['Pompeo', LUX.pomp, ['Terre ai veterani e ratifica', 'dei suoi atti in Oriente'], 'terre ai veterani, ratifica in Oriente'],
    ['Cesare', LUX.ces, ['Il consolato del 59', 'e poi il comando in Gallia'], 'il consolato del 59 e poi la Gallia'],
    ['Crasso', LUX.tri, ['Uno sconto agli appaltatori', 'delle tasse d\'Asia'], 'sconto agli appaltatori d\'Asia']],
    [MOB ? 'Giulia, figlia di Cesare, sposa Pompeo' : 'Giulia, figlia di Cesare, sposa Pompeo', 'sx'], ['Il collega Bibulo si chiude in casa a osservare il cielo: le leggi passano lo stesso.', ['Il collega Bibulo si chiude in casa a osservare', 'il cielo: le leggi passano lo stesso.']],
    MOB ? [[0, .5, .4, 1.25], [100, .5, .5, 1]] : [[0, .5, .38, 1.3], [100, .5, .5, 1]]);
}
function chartTriumv2() {
  return terzetto('isolotto', 'Il secondo triumvirato', MOB ? 'lex Titia, 27 novembre 43 a.C.' : 'Lex Titia, 27 novembre 43 a.C. · una magistratura legale, per cinque anni', [
    ['Antonio', LUX.ant, ['La Gallia Cisalpina', 'e la Gallia Comata'], 'Gallia Cisalpina e Gallia Comata'],
    ['Ottaviano', LUX.ott, ['Africa, Sicilia e Sardegna,', 'poi la guerra a Sesto Pompeo'], 'Africa, Sicilia e Sardegna'],
    ['Lepido', LUX.lep, ['La Gallia Narbonense', 'e le province di Spagna'], 'Gallia Narbonense e le Spagne']],
    [MOB ? 'Le proscrizioni: circa 300 senatori' : 'Le proscrizioni: circa 300 senatori', 'c'], ['Tra le vittime Cicerone, ucciso il 7 dicembre 43: Antonio ne pretende la testa e le mani.', ['Tra le vittime Cicerone, ucciso', 'il 7 dicembre 43 su ordine di Antonio.']],
    MOB ? [[0, .5, .35, 1.3], [100, .5, .5, 1]] : [[0, .5, .34, 1.45], [100, .5, .46, 1.02]]);
}

function chart58() {
  const m = MG();
  let s = art('esilio', MOB ? [[0, .85, .3, 1.2], [100, .8, .5, 1]] : [[0, .85, .3, 1.5], [45, .6, .4, 1.15], [100, .5, .5, 1]], 6, { h: MOB ? 280 : H, low: 220, ly: MOB ? 512 : 22 });
  s += ttl('Roma, 58 a.C.', MOB ? 'il Senato perde le sue voci' : 'Cesare parte, Clodio resta: il Senato perde le sue due voci più forti');
  const R = [[LUX.pop, 'Clodio, tribuno', ['Alleato di Cesare: grano', 'gratuito alla plebe, bande', 'di quartiere. La piazza è sua.'], 'grano gratuito e bande: la piazza è sua'],
    [LUX.opt, 'Cicerone, in esilio', ['Una legge colpisce chi ha', 'ucciso cittadini senza', 'processo. La casa è demolita.'], 'colpito da una legge, casa demolita'],
    [LUX.opt, 'Catone, a Cipro', ['Un incarico che non può', 'rifiutare: annettere l\'isola.', 'Resta lontano fino al 56.'], 'ad annettere l\'isola, fino al 56'],
    [LUX.ces, 'Cesare, in Gallia', ['Aspetta che Cicerone parta,', 'poi raggiunge le legioni:', 'comando di cinque anni.'], 'dalle legioni, per cinque anni']];
  if (!MOB) { const cw = (W - 2 * m) / 4; R.forEach((v, i) => { s += voce(m + i * cw, 330, v[0], v[1], v[2], .4 + i * 1.1, { ns: 19.5, ls: 13.2 }); }); s += scr(m, 418, 'Cicerone rientra solo nel settembre 57, richiamato dal voto del popolo.', { s: 14, w: 500, d: 5 }); }
  else { R.forEach((v, i) => { const y = 312 + i * 45; s += `<g class="pop" style="animation-delay:${(.4 + i * 1.1).toFixed(2)}s"><rect x="${m}" y="${y - 15}" width="3" height="35" fill="${v[0]}"/>${scr(m + 13, y, v[1], { ser: 1, s: 20, w: 600 })}${scr(m + 13, y + 18, v[3], { s: 14.5, c: NT.soft })}</g>`; }); s += scr(m, 494, 'Cicerone rientra solo nel settembre 57', { s: 14.5, w: 500, d: 5 }); }
  return s;
}

function chartVote() {
  /* la discessio: i senatori si spostano verso chi sostengono. 370 + 22 + 208 = 600 punti */
  const m = MG(), rows = MOB ? 12 : 6, sp = MOB ? 7.4 : 7, r0 = sp * .36, FAV = '#A9CF6A', CON = '#F08A4E', NEU = '#8F8575';
  let s = art('divisione', MOB ? [[0, .5, .5, 1.25], [45, .25, .6, 1.1], [100, .55, .55, 1]] : [[0, .5, .5, 1.3], [100, .5, .5, 1]], 5.5, { h: MOB ? 300 : H, low: 190, ly: MOB ? 512 : 22 });
  s += ttl('La mozione di Curione', MOB ? '1 dicembre 50 a.C.' : '1 dicembre 50 a.C. · Cesare e Pompeo depongano entrambi il comando');
  const cF = Math.ceil(370 / rows), cA = Math.ceil(208 / rows), cC = Math.ceil(22 / rows), y0 = MOB ? 362 : 358, g = (W - 2 * m - 2 * r0 - (cF + cA + cC - 3) * sp) / 2;
  const xF = m + r0, xA = xF + (cF - 1) * sp + g, xC = xA + (cA - 1) * sp + g;
  s += dots(370, xF, y0, rows, sp, NEU, .3, { step: 0 }) + dots(370, xF, y0, rows, sp, FAV, 1.3, { step: MOB ? .12 : .07, chunk: 3 });
  s += dots(208, xA, y0, rows, sp, NEU, .3, { step: 0, op: .55, r: sp * .24 }) + dots(22, xC, y0, rows, sp, CON, 1.6, { step: .1, chunk: 1 });
  const num = (x, y, n, a, d) => `<text x="${f1(x)}" y="${y}"${a ? ` text-anchor="${a}"` : ''} fill="${NT.ink}" style="${SER};font-size:${MOB ? 40 : 46}px;font-weight:600;letter-spacing:-.02em" data-count="${n}" data-delay="${d}" data-dur="1300">0</text>`;
  if (!MOB) {
    s += num(m, 342, 370, '', 1.3) + scr(m + 84, 326, 'favorevoli', { ser: 1, s: 19, w: 600, d: 1.3 }) + scr(m + 84, 342, 'ne bastavano 197', { s: 13, c: NT.soft, d: 2.2 });
    s += num(W - m, 342, 22, 'end', 1.6) + scr(W - m - 54, 342, 'contrari', { ser: 1, s: 19, w: 600, a: 'end', d: 1.6 });
    s += scr(xA - 2, 342, '208 assenti o non votanti', { s: 13, c: NT.soft, d: .4 });
    const k = 196, xk = xF + (Math.floor(k / rows) + .5) * sp; s += `<path class="pop" d="M${f1(xk)} ${y0 - 7}V${f1(y0 + rows * sp)}" stroke="${NT.ink}" stroke-width="1.4" style="animation-delay:2.2s"/>` + scr(xk, y0 + rows * sp + 13, '197: maggioranza dei 392 votanti', { s: 12, c: NT.soft, a: 'middle', d: 2.2 });
    s += scr(W - m, y0 + rows * sp + 13, 'un punto, un senatore', { s: 12, c: NT.dim, a: 'end', d: .4 });
  } else {
    s += num(m, 346, 370, '', 1.3) + scr(m + 74, 330, 'favorevoli', { ser: 1, s: 19, w: 600, d: 1.3 }) + scr(m + 74, 346, 'ne bastavano 197', { s: 13.5, c: NT.soft, d: 2.2 });
    s += num(W - m, 346, 22, 'end', 1.6) + scr(W - m - 47, 346, 'contrari', { ser: 1, s: 19, w: 600, a: 'end', d: 1.6 });
    s += scr(m, y0 + rows * sp + 16, '208 assenti o non votanti (punti piccoli)', { s: 13.5, c: NT.soft, d: .4 }) + scr(m, y0 + rows * sp + 34, 'Un punto, un senatore', { s: 13, c: NT.dim, d: .4 });
  }
  const X = MOB ? W / 2 : 452, Y = MOB ? 222 : 232;
  s += `<g class="stamp" style="animation-delay:3.6s"><g transform="rotate(-5 ${X} ${Y})"><rect x="${X - 112}" y="${Y - 29}" width="224" height="58" fill="#7A1F2B" fill-opacity=".94" stroke="#F0C9B8" stroke-width="1.2"/>${scr(X, Y - 2, 'Seduta sciolta', { ser: 1, s: 25, w: 600, a: 'middle' })}${scr(X, Y + 17, 'dal console Marcello', { s: 13.5, a: 'middle', c: '#F3D9CC' })}</g></g>`;
  return s;
}

function chartBalance() {
  const cx = MOB ? W / 2 : 408, py = MOB ? 134 : 158, arm = MOB ? 118 : 142, drop = MOB ? 74 : 74, id = 'fgBa' + (MOB ? 'm' : 'd'), G = NT.gold;
  let s = art('tellus', MOB ? [[0, .5, .4, 1.4], [100, .5, .5, 1]] : [[0, .5, .45, 1.4], [100, .5, .5, 1]], 5, { h: MOB ? 316 : H, dy: MOB ? 66 : 54, low: 200, ly: MOB ? 512 : 22 });
  s += ttl('Il compromesso del 17 marzo', MOB ? '44 a.C., tempio di Tellus' : '44 a.C., tempio di Tellus · due giorni dopo le Idi');
  s += `<style>@keyframes ${id}p{0%{transform:rotate(9deg)}30%{transform:rotate(-7deg)}55%{transform:rotate(4deg)}78%{transform:rotate(-1.5deg)}100%{transform:rotate(0)}}</style>`;
  s += `<g class="pop" style="animation-delay:.2s"><path d="M${cx} ${py - 16}V${py + drop + 34}M${cx - 26} ${py + drop + 34}h52" stroke="${G}" stroke-width="2.4" fill="none" stroke-linecap="round"/><g class="sbeam" style="transform-origin:${cx}px ${py}px"><path d="M${cx - arm} ${py}Q${cx} ${py - 9} ${cx + arm} ${py}" stroke="${G}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  [-1, 1].forEach(q => { const x = cx + q * arm; s += `<g style="transform-origin:${x}px ${py}px;animation:${id}p 3.2s ease-in-out .3s both"><path d="M${x} ${py}L${x - 30} ${py + drop}M${x} ${py}L${x + 30} ${py + drop}" stroke="${G}" stroke-width="1" stroke-opacity=".8"/><path d="M${x - 36} ${py + drop}A36 22 0 0 0 ${x + 36} ${py + drop}Z" fill="${G}"/></g>`; });
  s += `<circle cx="${cx}" cy="${py - 4}" r="4.5" fill="${G}"/></g></g>`;
  if (!MOB) {
    s += `<g class="pop" style="animation-delay:.9s">${scr(cx - arm, 300, 'Amnistia ai cesaricidi', { ser: 1, s: 21, w: 600, a: 'middle', halo: 1 })}${scr(cx - arm, 320, 'proposta di Cicerone', { s: 13.5, c: NT.soft, a: 'middle', halo: 1 })}</g>`;
    s += `<g class="pop" style="animation-delay:1.5s">${scr(cx + arm, 300, 'Atti di Cesare confermati', { ser: 1, s: 21, w: 600, a: 'middle', halo: 1 })}${scr(cx + arm, 320, 'richiesta di Antonio', { s: 13.5, c: NT.soft, a: 'middle', halo: 1 })}</g>`;
    s += scr(cx, 402, 'Nessuno vince: la partita si sposta fuori.', { ser: 1, s: 22, it: 1, c: NT.gold, a: 'middle', d: 3.2 });
  } else {
    s += voce(20, 390, LUX.rep, 'Amnistia ai cesaricidi', ['proposta di Cicerone'], .9, { ns: 21 }) + voce(20, 452, LUX.ant, 'Atti di Cesare confermati', ['richiesta di Antonio'], 1.5, { ns: 21 });
    s += scr(20, 496, 'Nessuno vince: si va allo scontro fuori.', { ser: 1, s: 17.5, it: 1, c: NT.gold, d: 3.2 });
  }
  return s;
}

function chartSize() {
  /* asse del tempo proporzionale agli anni e scala dei senatori che parte da zero */
  const pts = [[81, 'Silla', 600, 'circa 600'], [45, 'Cesare', 900, 'circa 900'], [32, 'rottura con Antonio', 1050, 'oltre 1.000'], [28, 'prima revisione', 860, 'circa 860'], [18, 'seconda revisione', 600, 'circa 600']];
  const L = MOB ? 44 : 78, R = MOB ? 34 : 66, top = MOB ? 118 : 112, bot = MOB ? 372 : 322, X = y => f1(L + (81 - y) * (W - L - R) / 63), Y = v => f1(bot - v * (bot - top) / 1100), id = 'fgSz' + (MOB ? 'm' : 'd');
  let s = art('albo', [[0, .5, .8, 1.3], [100, .5, .56, 1]], 5, { low: 90, ly: MOB ? 512 : 22 });
  s += `<rect width="${W}" height="${bot}" fill="${NT.bg}" fill-opacity=".62"/><rect y="${bot}" width="${W}" height="60" fill="url(#fg-vt)" fill-opacity=".62"/>`;
  s += ttl('Quanti erano i senatori', MOB ? 'le guerre civili lo gonfiano' : 'Le guerre civili gonfiano il Senato, poi Augusto lo riporta a 600');
  [0, 300, 600, 900].forEach(v => { s += `<path d="M${L - 8} ${Y(v)}H${W - (MOB ? 14 : 28)}" stroke="#fff" stroke-opacity="${v ? .13 : .45}"/>` + scr(L - 14, Y(v) + 4, v, { s: MOB ? 13 : 12, c: NT.soft, a: 'end' }); });
  [80, 70, 60, 50, 40, 30, 20].forEach(y => { s += `<path d="M${X(y)} ${bot}v5" stroke="#fff" stroke-opacity=".45"/>`; if (!MOB || y % 20 === 0) s += scr(X(y), bot + 19, y, { s: MOB ? 13 : 12, c: NT.soft, a: 'middle', halo: 1 }); });
  s += scr(W - (MOB ? 14 : 28), bot + 19, 'a.C.', { s: MOB ? 13 : 12, c: NT.soft, a: 'end', halo: 1 });
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[2])).join('');
  s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NT.gold}" stop-opacity=".42"/><stop offset="1" stop-color="${NT.gold}" stop-opacity=".04"/></linearGradient></defs><path class="pop" d="${d}L${X(18)} ${bot}L${X(81)} ${bot}Z" fill="url(#${id})" style="animation-delay:2.2s;animation-duration:1.2s"/><path class="dr" pathLength="1" d="${d}" fill="none" stroke="${NT.gold}" stroke-width="2.4" stroke-linejoin="round" style="animation-delay:.2s;animation-duration:2.4s"/>`;
  const at = MOB ? [[2, -34, 'start'], [-4, -32, 'end'], [-2, -32, 'middle'], [10, -24, 'start'], [22, 34, 'end']] : [[0, -34, 'start'], [-6, -32, 'end'], [-6, -32, 'middle'], [14, -16, 'start'], [38, 32, 'end']];
  pts.forEach((p, i) => { const x = X(p[0]), y = Y(p[2]), a = at[i], dl = (.2 + (81 - p[0]) / 63 * 2.2).toFixed(2);
    s += `<g class="pop" style="animation-delay:${dl}s"><circle cx="${x}" cy="${y}" r="5.5" fill="${i === 4 ? NT.ink : NT.gold}" stroke="${NT.bg}" stroke-width="2.5"/>${scr(x + a[0], y + a[1], p[3], { ser: 1, s: MOB ? 19 : 21, w: 600, a: a[2], halo: 1 })}${scr(x + a[0], y + a[1] + 16, MOB ? p[0] + ' a.C.' : p[0] + ' a.C., ' + p[1], { s: MOB ? 13 : 12.5, c: NT.soft, a: a[2], halo: 1 })}</g>`; });
  return s;
}
