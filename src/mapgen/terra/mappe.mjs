// Fondali in rilievo delle mappe (PNG in OUT; si comprimono poi in WebP, qualità 72, dentro img/mappe).
//   DEM=<cartella tasselli> OUT=<cartella> node mappe.mjs med-d med-m ...
import fs from 'fs';import * as B from './base.mjs';
const {hex,mix,cl,sm,rampa}=B,OUT=process.env.OUT||'.',K=2,defs=JSON.parse(fs.readFileSync('../viz.json','utf8')).defs;
/* aggiunte di portata per i fiumi che entrano già grandi nell'inquadratura: [lon, lat, portata in celle] */
/* corso del Tamigi, dalla foce alla sorgente: il bacino è troppo piccolo per la soglia usata per i fiumi della Gallia */
const TAMIGI=[[0.95,51.49],[0.72,51.475],[0.5,51.485],[0.37,51.45],[0.24,51.47],[0.07,51.5],[-0.09,51.507],[-0.21,51.468],[-0.31,51.44],[-0.33,51.4],[-0.49,51.39],[-0.52,51.435],[-0.61,51.487],[-0.70,51.525],[-0.78,51.565],[-0.90,51.538],[-0.96,51.465],[-1.13,51.52],[-1.12,51.60],[-1.28,51.67],[-1.25,51.75],[-1.37,51.77],[-1.69,51.69],[-1.86,51.645],[-2.03,51.69]];
const inBox=(lo,la)=>lo>-2.4&&lo<1.1&&la>51.25&&la<52;
const CFG={med:{ex:15,thr:5200,add:[[31.2,29.3,9e4],[18.95,45.9,5e4],[8.0,47.5,2e4],[38.3,37.3,3e4]]},ita:{ex:6.5,thr:7000},gre:{ex:5.5,thr:7000},sic:{ex:3.6,thr:6500},egy:{ex:7,thr:26000,nilo:1},gal:{ex:9,thr:5200,add:[[9.0,47.7,1.5e4]],mano:[TAMIGI]},est:{ex:6,thr:15000,add:[[38.9,39.0,8e4]]},wme:{ex:13,thr:5200}};
const MARE=[[0,hex('#356877')],[60,hex('#2C5A69')],[200,hex('#214857')],[1000,hex('#17343F')],[3000,hex('#0F242D')],[5000,hex('#0B1B23')]];
const TEMP=[[0,hex('#55593C')],[150,hex('#5C5D3E')],[450,hex('#696142')],[900,hex('#786849')],[1600,hex('#8C7A5E')],[2300,hex('#A99C86')],[3200,hex('#DAD4C8')]];
const ARID=[[0,hex('#7B6646')],[200,hex('#846C48')],[600,hex('#8E744D')],[1200,hex('#977D58')],[2200,hex('#AC9777')],[3200,hex('#D3C6B0')]];
export function ombra(e,w,h,ex,mpp){const S=new Float32Array(w*h),L=[[-.62,-.62,.60,.62],[-.95,-.1,.45,.2],[.1,-.95,.45,.18]].map(l=>{const n=Math.hypot(l[0],l[1],l[2]);return[l[0]/n,l[1]/n,l[2]/n,l[3]]});
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=e[j*w+Math.max(0,i-1)],b=e[j*w+Math.min(w-1,i+1)],c=e[Math.max(0,j-1)*w+i],d=e[Math.min(h-1,j+1)*w+i],gx=(b-a)/2/mpp*ex,gy=(d-c)/2/mpp*ex,n=Math.hypot(gx,gy,1);let s=0;for(const l of L)s+=l[3]*Math.max(0,(-gx*l[0]-gy*l[1]+l[2])/n);S[j*w+i]=s}return S}
for(const id of process.argv.slice(2)){const[k,f]=id.split('-'),v=B.view(k,f),w=v.W*K,h=v.H*K,s=v.s*K,c=CFG[k],t0=Date.now();
  const M=B.mosaico(v.x0,v.y0,v.x0+v.W/v.s,v.y0+v.H/v.s,v.z),e=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)e[j*w+i]=M.at(v.x0+(i+.5)/s,v.y0+(j+.5)/s);
  const d=new RegExp(`id="fg-landp-${k}${f==='m'?'-m':''}" d="([^"]*)"`).exec(defs)[1],land=B.maschera(d,w,h,K),lat=j=>B.latOf(v.y0+(j+.5)/s),lon=i=>B.lonOf(v.x0+(i+.5)/s);
  const mpp=40075016/s*Math.cos(lat(h/2)*Math.PI/180),el=new Float32Array(w*h),sea=new Float32Array(w*h);for(let q=0;q<w*h;q++){el[q]=land[q]>.5?Math.max(e[q],k==='egy'||k==='med'?-30:0):0;sea[q]=land[q]>.5?0:Math.min(0,e[q])}
  const S1=ombra(el,w,h,c.ex,mpp),S2=ombra(B.blur(el,w,h,4),w,h,c.ex*1.8,mpp),Sm=ombra(B.blur(sea,w,h,2),w,h,c.ex*.5,mpp),mbl=B.blur(sea,w,h,5);
  const out=B.dist(q=>land[q]>.5,w,h),inn=B.dist(q=>land[q]<=.5,w,h),riv=new Float32Array(w*h),isSea=q=>land[q]<.5;
  if(!c.nilo){const add=(c.add||[]).map(a=>[Math.round((B.my(a[1])-v.y0)*s)*w+Math.round((B.mx(a[0])-v.x0)*s),a[2]]).filter(a=>a[0]>=0&&a[0]<w*h&&a[0]%w>2);const D=B.deflusso(el,w,h,isSea,add),L=B.linee(D,w,h,isSea,c.thr*(f==='m'?.8:1),34);(c.mano?L.filter(p=>!inBox(lon(p[p.length>>1][0]),lat(p[p.length>>1][1]))):L).forEach(p=>B.traccia(riv,w,h,p,a=>cl(1+.75*Math.log2(a/c.thr),1,5.2),.9));
    for(const n of c.mano||[]){let p=n.map((l,i)=>[(B.mx(l[0])-v.x0)*s,(B.my(l[1])-v.y0)*s,1-i/n.length]);for(let q=0;q<3;q++){const o=[p[0]];for(let i=0;i<p.length-1;i++)o.push(p[i].map((x,z)=>x*.75+p[i+1][z]*.25),p[i].map((x,z)=>x*.25+p[i+1][z]*.75));o.push(p[p.length-1]);p=o}B.traccia(riv,w,h,p,a=>2.2+2*a,1.1)}}
  if(k==='egy'||k==='med'){const N=[[[31.25,29.0],[31.2,29.6],[31.24,30.06],[31.1,30.2]],[[31.1,30.2],[30.82,30.5],[30.72,30.95],[30.5,31.2],[30.38,31.45]],[[31.1,30.2],[31.25,30.6],[31.35,31.0],[31.65,31.25],[31.84,31.5]]];for(const n of N){let p=n.map(l=>[(B.mx(l[0])-v.x0)*s,(B.my(l[1])-v.y0)*s,1]);for(let q=0;q<4;q++){const o=[p[0]];for(let i=0;i<p.length-1;i++)o.push(p[i].map((x,m)=>x*.75+p[i+1][m]*.25),p[i].map((x,m)=>x*.25+p[i+1][m]*.75));o.push(p[p.length-1]);p=o}B.traccia(riv,w,h,p,()=>n===N[0]?(k==='egy'?5:2.6):(k==='egy'?3.6:1.8),.95)}}
  const rgb=Buffer.alloc(w*h*3);let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let j=0;j<h;j++){const la=lat(j);for(let i=0;i<w;i++){const q=j*w+i,lo=lon(i),x=(i/w-.5),y=(j/h-.5);
    let m=rampa(MARE,-mbl[q]);m=m.map(u=>u*(.62+.5*Sm[q]/.62));const co=Math.exp(-out[q]/(9*K));m=mix(m,[86,140,146],co*.34);
    let ar=sm(37.5,32.5,la+(k==='est'||k==='med'&&lo>36?-(lo-36)*.6:0));if(la>30&&la<31.7&&lo>29.9&&lo<32.4&&el[q]<22&&(k==='egy'||k==='med'))ar*=1-.95*sm(1.25,.9,Math.abs(lo-31.1)/(.12+(la-30)*.98));if(la<=30.1&&Math.abs(lo-31.2)<.12&&el[q]<45)ar*=.25;
    let t=mix(rampa(TEMP,el[q]),rampa(ARID,el[q]),ar);const sh=S1[q]*.62+S2[q]*.38,g=cl(.16+1.32*sh,0,1.55);t=t.map((u,z)=>u*(g<1?mix([.60,.64,.74],[1,1,1],g)[z]*Math.pow(g,.85):1+(g-1)*[.95,.86,.70][z]));
    t=mix(t,[214,178,120],Math.exp(-inn[q]/(3.2*K))*.16);const r=riv[q]*.82;t=mix(t,[74,128,140],r);
    const a=land[q],vg=1-.42*Math.pow(cl((x*x*1.5+y*y*2.2)*1.5),1.4),n=(rn()-.5)*3.4;for(let z=0;z<3;z++)rgb[q*3+z]=cl((m[z]*(1-a)+t[z]*a)*vg*.86+n,0,255)}}
  B.scriviPng(`${OUT}/${id}.png`,w,h,rgb);console.log(id,w+'x'+h,Math.round(mpp)+' m/px',Date.now()-t0+' ms')}
