# Il Senato da Silla ad Augusto (79–27 a.C.)

Infografica interattiva in italiano, realizzata per **FocusAmerica**, sulla trasformazione del Senato romano dalla dittatura di Silla al principato di Augusto, in 26 sedute.

Per ogni seduta la pagina mostra:

- l'aula del Senato in 3D (three.js), con i senatori colorati per fazione che entrano, escono e cambiano schieramento;
- una vista piana di riserva quando il 3D non è disponibile;
- un'illustrazione animata: mappe storiche, grafici o scene (Silla, Catilina, il Rubicone, Gergovia, Alesia, Durazzo, Farsalo, Cesare e Cleopatra, le Idi di marzo, il funerale di Cesare, la morte di Cleopatra, lo scudo d'oro di Augusto);
- il testo della seduta, i protagonisti con i ritratti antichi, la composizione dell'aula e le fonti.

Navigazione:

- una minimappa sopra la linea del tempo mostra la composizione dell'aula in tutte le 26 sedute e si trascina per scorrere;
- quando i comandi escono dallo schermo compare una barra fluttuante con seduta precedente, riproduzione e seduta successiva;
- le frecce ← → sfogliano le sedute; ogni seduta ha un indirizzo diretto (`#seduta-13`), usato anche dai pulsanti di condivisione;
- aperta da sola (non incorporata), la pagina ha un'apertura a tutto schermo e, sopra i 1100 px, l'aula e le fazioni affiancate;
- in fondo, «Il quadro d'insieme» riassume in un grafico ad aree la composizione dell'aula in tutte le sedute, con tabella dei dati.

La pagina pubblicata è **`index.html`**, con ritratti, mappe e grafici incorporati. Le illustrazioni animate stanno in `data/viz-d.js` (desktop) e `data/viz-m.js` (telefono): la pagina scarica solo il formato che usa. Le figure dei senatori nell'aula 3D stanno in `data/aula-m.js` (leggere, circa 60 KB compressi) e `data/aula-d.js` (dettagliate, circa 200 KB compressi, scaricate solo su computer quando ci si avvicina ai banchi); marmi, pavimento e ornamenti sono disegnati dal codice, senza immagini. Le scene illustrate stanno in `img/scene/`, i fondali in rilievo delle mappe e delle battaglie in `img/mappe/`; si scaricano solo quando servono (con la seduta successiva in anticipo); se la pagina è incorporata altrove le prende da GitHub Pages. Accanto ci sono il favicon e l'immagine di anteprima per i social, richiamati dai meta tag Open Graph e X. Si può aprire direttamente nel browser o pubblicare con GitHub Pages.

## Struttura del repository

```
index.html            la pagina finale
og-image.jpg          anteprima 1200×630 per i link su X e sugli altri social
favicon.svg, favicon.ico, apple-touch-icon.png, icon-192.png
src/
  social/             favicon.svg, og.html e render.py, che rigenera anteprima e favicon
                      share.html: pulsanti di condivisione inseriti in fondo a index.html
  build.py            inserisce in index.html illustrazioni e immagini generate
  assets/             Augusto di Prima Porta, busto di Cesare, denario DICT PERPETVO (base64)
  aula/               figure.mjs, che modella le figure dei senatori e scrive data/aula-*.js
  mapgen/
    partA.mjs         proiezioni e mappe di base (Natural Earth via world-atlas)
    partB.mjs         grafici (Silla, censori, dibattito, triumvirati, voti)
    partC.mjs         motore delle mappe, confini delle province, sedute dal voto di Curione in poi, scena di Augusto
    partD.mjs         sedute dal 79 al 44 a.C. e scene illustrate (Rubicone, Cleopatra, Alesia, funerale, morte di Cleopatra…)
    terra/            rilievo: fondali delle mappe e vedute di Gergovia, Alesia, Durazzo, Farsalo, Filippi e Azio
    assemble.py       unisce le quattro parti nel generatore gen2.mjs
    package.json
```

I ritratti dei protagonisti sono già incorporati in `index.html` (variabile `FACES`).

## Rigenerare la pagina dai sorgenti

Servono Node.js 18 o successivo e Python 3.

```bash
cd src/mapgen
npm install
npm run build
```

Il comando assembla il generatore, produce le illustrazioni per desktop e per mobile (`viz.json`) e le inserisce in `index.html`. Testo delle sedute, dati dell'aula, stile e logica 3D si modificano direttamente in `index.html`; mappe, grafici e scene nei file `src/mapgen/part*.mjs`.

Le figure dei senatori si rigenerano a parte (circa mezzo minuto):

```bash
cd src/aula
npm install
npm run build
```

Il formato compatto è descritto in `figGeo`, dentro `index.html`. Il numero `?v=` dei file lo aggiorna `src/pagina/versione.py`.

### Rilievo delle mappe e battaglie

I fondali in `img/mappe/` sono già pronti: si rifanno solo se cambia un'inquadratura. In `src/mapgen/terra`:

- `scarica.mjs` prende le quote (Terrain Tiles, circa 470 riquadri, 43 MB) e le mette nella cartella indicata da `DEM`;
- `mappe.mjs med-d ita-m …` calcola i fondali delle mappe, `veduta.mjs alesia-d alesia2-d …` le vedute delle battaglie (`-d` computer, `-m` telefono; `PROVA=1` per una bozza rapida), in PNG nella cartella indicata da `OUT`;
- `opere.mjs` contiene accampamenti, linee d'assedio e città; `vedute.mjs` le inquadrature, che finiscono in `vedute.json` e servono anche a `partA.mjs` per collocare truppe e nomi.

I PNG vanno poi compressi in WebP (qualità 72, 1600×880 e 880×1040) con lo stesso nome in `img/mappe/`. Durante `npm run build` compare un avviso se una marcia via terra passa sul mare.

## Fonti storiche principali

Appiano, *Guerre civili*; Cesare, *La guerra gallica* e *La guerra civile*; Cassio Dione, *Storia romana*; Cicerone, *Catilinarie* ed epistolario; Plutarco, *Vite* (Cesare, Pompeo, Crasso, Catone, Cicerone, Bruto, Antonio); Sallustio, *La congiura di Catilina*; Svetonio, *Vite dei Cesari* (Cesare, Augusto); Tacito, *Annali*; *Res gestae divi Augusti*; epitomi di Livio.

Le ripartizioni dei senatori per fazione sono stime ragionate, indicate come tali nella pagina. Le scene illustrate sono ricostruzioni simboliche.

## Tecnologie

- [three.js](https://threejs.org/) r128 e OrbitControls, caricati da CDN
- d3-geo, topojson-client, topojson-simplify, polygon-clipping per le mappe
- Dati geografici [Natural Earth](https://www.naturalearthdata.com/) (pubblico dominio) tramite world-atlas; quote da Terrain Tiles (vedi CREDITS.md)
- Font Cinzel da Google Fonts

## Crediti delle immagini

Vedi [CREDITS.md](CREDITS.md).

## Aspetto della pagina

Il foglio di stile attivo è `src/pagina/v8.css`. Dopo ogni modifica va reinserito in `index.html` con `python src/pagina/monta.py`.

Prima di ogni pubblicazione, come ultimo passo, va lanciato `python src/pagina/versione.py`: firma immagini e dati (`?v=`) e aggiorna `versione.json`. È quel file che dice alle pagine rimaste in memoria nel browser di ricaricarsi.
