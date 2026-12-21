// Rilievo delle mappe: quote dai "Terrain Tiles" (formato terrarium) dell'archivio pubblico AWS.
// I tasselli non stanno nel repository: scarica.mjs li mette in DEM (variabile d'ambiente, o ./dem).
import fs from 'fs';import zlib from 'zlib';import path from 'path';
export const DEM=process.env.DEM||'dem';
export const MAPS={
  med:{b:[3,29.5,37.5,47],bm:[8,30,37.5,46],z:6,zm:6}, ita:{b:[6.3,40.4,17.2,46.8],bm:[6.3,41.6,13.6,46.3],z:8,zm:8},
  gre:{b:[17.6,36.6,27.2,42.4],bm:[17.8,38.6,27.2,42.3],z:8,zm:8}, sic:{b:[12.1,36.55,16.3,38.95],bm:[12.3,36.6,16.7,38.75],z:9,zm:9},
  egy:{b:[25.5,29.6,36.6,35.6],bm:[26.6,29.9,36.4,35.6],z:8,zm:8}, gal:{b:[-4.6,43.2,9,52.15],bm:[-4.6,43,8.9,51.6],z:7,zm:7},
  est:{b:[33.3,33.4,43.6,39.3],bm:[34.4,33.9,42.4,38.9],z:8,zm:8}, wme:{b:[-9.8,33.2,16.5,45.5],bm:[-7.4,33.8,14.4,45],z:7,zm:7}};
export const FMT={d:[800,440],m:[440,520]};
export const mx=l=>(l+180)/360, my=l=>(1-Math.asinh(Math.tan(l*Math.PI/180))/Math.PI)/2;
export const lonOf=x=>x*360-180, latOf=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
/* stessa inquadratura di d3.geoMercator().fitExtent usata da gen2.mjs */
export function view(k,f){const[W,H]=FMT[f],b=(f==='m'&&MAPS[k].bm)||MAPS[k].b,x0=mx(b[0]),x1=mx(b[2]),y0=my(b[3]),y1=my(b[1]),s=Math.min(W/(x1-x0),H/(y1-y0));
  return{W,H,s,x0:(x0+x1)/2-W/2/s,y0:(y0+y1)/2-H/2/s,z:f==='m'?MAPS[k].zm:MAPS[k].z}}
export function tiles(x0,y0,x1,y1,z){const n=2**z,L=[];for(let x=Math.floor(x0*n);x<=Math.floor(x1*n);x++)for(let y=Math.floor(y0*n);y<=Math.floor(y1*n);y++)L.push([z,x,y]);return L}
export function png(f){const b=fs.readFileSync(f);let p=8,w,h,ct,id=[];while(p<b.length){const n=b.readUInt32BE(p),t=b.toString('latin1',p+4,p+8);if(t==='IHDR'){w=b.readUInt32BE(p+8);h=b.readUInt32BE(p+12);ct=b[p+17]}else if(t==='IDAT')id.push(b.subarray(p+8,p+8+n));p+=12+n}
  const c=ct===6?4:3,r=zlib.inflateSync(Buffer.concat(id)),st=w*c,o=Buffer.alloc(st*h);
  for(let y=0,q=0;y<h;y++){const ft=r[q++];for(let i=0;i<st;i++,q++){const a=i>=c?o[y*st+i-c]:0,u=y?o[(y-1)*st+i]:0,d=i>=c&&y?o[(y-1)*st+i-c]:0;let v=r[q];if(ft===1)v+=a;else if(ft===2)v+=u;else if(ft===3)v+=(a+u)>>1;else if(ft===4){const e=a+u-d,pa=Math.abs(e-a),pb=Math.abs(e-u),pc=Math.abs(e-d);v+=pa<=pb&&pa<=pc?a:pb<=pc?u:d}o[y*st+i]=v&255}}
  return{w,h,c,o}}
/* ai margini, dove manca il tassello fine, si usa il più vicino di livello inferiore */
export function avo(z,x,y){for(let k=z;k>=4;k--){if(fs.existsSync(path.join(DEM,`${k}_${x}_${y}.png`)))return[k,x,y];x>>=1;y>>=1}return null}
const MEM=new Map();function lett(t){const k=t.join('_');if(!MEM.has(k)){const{c,o}=png(path.join(DEM,k+'.png')),e=new Float32Array(65536);for(let q=0;q<65536;q++)e[q]=o[q*c]*256+o[q*c+1]+o[q*c+2]/256-32768;MEM.set(k,e)}return MEM.get(k)}
export function mosaico(x0,y0,x1,y1,z){const n=2**z,X0=Math.floor(x0*n),Y0=Math.floor(y0*n),nx=Math.floor(x1*n)-X0+1,ny=Math.floor(y1*n)-Y0+1,w=nx*256,h=ny*256,e=new Float32Array(w*h);
  for(const[,x,y]of tiles(x0,y0,x1,y1,z)){const T=avo(z,x,y);if(!T)throw Error(`manca il tassello ${z}_${x}_${y}`);if(T[0]<z){const d=2**(z-T[0]),q=lett(T),sx=(x-T[1]*d)*256,sy=(y-T[2]*d)*256;for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=Math.min(254.99,Math.max(0,(sx+i+.5)/d-.5)),v=Math.min(254.99,Math.max(0,(sy+j+.5)/d-.5)),a=u|0,b=v|0,f=u-a,g=v-b,p=b*256+a;e[((y-Y0)*256+j)*w+(x-X0)*256+i]=(q[p]*(1-f)+q[p+1]*f)*(1-g)+(q[p+256]*(1-f)+q[p+257]*f)*g}continue}
    const{c,o}=png(path.join(DEM,`${z}_${x}_${y}.png`));for(let j=0;j<256;j++)for(let i=0;i<256;i++){const q=(j*256+i)*c;e[((y-Y0)*256+j)*w+(x-X0)*256+i]=o[q]*256+o[q+1]+o[q+2]/256-32768}}
  const S=n*256,ox=X0*256,oy=Y0*256;
  return{w,h,e,at(x,y){const u=Math.min(w-1.001,Math.max(0,x*S-ox-.5)),v=Math.min(h-1.001,Math.max(0,y*S-oy-.5)),i=u|0,j=v|0,f=u-i,g=v-j,q=j*w+i;return(e[q]*(1-f)+e[q+1]*f)*(1-g)+(e[q+w]*(1-f)+e[q+w+1]*f)*g}}}
export function blur(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length);const pass=(s,d,n,m,sa,sb)=>{for(let j=0;j<m;j++){let S=0;for(let k=-r;k<=r;k++)S+=s[j*sb+Math.min(n-1,Math.max(0,k))*sa];for(let i=0;i<n;i++){d[j*sb+i*sa]=S/(2*r+1);S+=s[j*sb+Math.min(n-1,i+r+1)*sa]-s[j*sb+Math.max(0,i-r)*sa]}}};
  pass(a,t,w,h,1,w);pass(t,o,h,w,w,1);pass(o,t,w,h,1,w);pass(t,o,h,w,w,1);return o}
/* deflusso: riempimento delle conche a priorità, poi somma delle aree a monte */
export function deflusso(e,w,h,sea,add=[]){const N=w*h,F=new Float32Array(e),to=new Int32Array(N).fill(-1),done=new Uint8Array(N),ord=new Int32Array(N);let on=0;
  const hk=new Float32Array(N+1),hv=new Int32Array(N+1);let hn=0;const push=(k,v)=>{let i=hn++;while(i){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v},pop=()=>{const v=hv[0],k=hk[--hn],x=hv[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=x;return v};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*w+i;if(sea(q)||i===0||j===0||i===w-1||j===h-1){done[q]=1;push(F[q],q)}}
  while(hn){const q=pop();ord[on++]=q;const i=q%w,j=(q/w)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const x=i+a,y=j+b;if(x<0||y<0||x>=w||y>=h)continue;const p=y*w+x;if(done[p])continue;done[p]=1;to[p]=q;if(F[p]<=F[q])F[p]=F[q]+1e-3;push(F[p],p)}}
  const A=new Float32Array(N).fill(1);add.forEach(([q,v])=>A[q]+=v);for(let k=on-1;k>=0;k--){const q=ord[k];if(to[q]>=0)A[to[q]]+=A[q]}return{A,to}}
/* fiumi come linee ordinate dalla foce alla sorgente, ammorbidite */
export function linee(D,w,h,sea,thr,minLen){const{A,to}=D,N=w*h,up=new Map(),L=[];for(let q=0;q<N;q++)if(A[q]>thr&&!sea(q)&&to[q]>=0){const a=up.get(to[q]);a?a.push(q):up.set(to[q],[q])}
  const heads=[];for(const[k]of up)if(A[k]<=thr||sea(k)||to[k]<0)heads.push(k);
  while(heads.length){let q=heads.pop();const pts=[[q%w+.5,((q/w)|0)+.5,A[q]]];for(;;){const u=up.get(q);if(!u)break;u.sort((a,b)=>A[b]-A[a]);u.slice(1).forEach(()=>0);const n=u[0];for(const o of u.slice(1)){const br=[q];up.set(-o-2,[o]);heads.push(-o-2);br.length=0}q=n;pts.push([q%w+.5,((q/w)|0)+.5,A[q]])}
    if(pts[0][0]<0)pts.shift();if(pts.length>=minLen)L.push(pts)}
  return L.map(p=>{let r=p.filter((_,i)=>i%3===0||i===p.length-1);for(let k=0;k<3;k++){const n=[r[0]];for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1];n.push(a.map((v,m)=>v*.75+b[m]*.25),a.map((v,m)=>v*.25+b[m]*.75))}n.push(r[r.length-1]);r=n}return r})}
export function traccia(buf,w,h,pts,wd,al){for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/.5));for(let k=0;k<n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,r=wd(a[2]+(b[2]-a[2])*t)/2;for(let v=Math.floor(y-r-1);v<=y+r+1;v++)for(let u=Math.floor(x-r-1);u<=x+r+1;u++){if(u<0||v<0||u>=w||v>=h)continue;const d=Math.hypot(u+.5-x,v+.5-y),c=Math.min(1,Math.max(0,r+.5-d))*al;if(c>buf[v*w+u])buf[v*w+u]=c}}}}
/* maschera della terraferma dal tracciato vettoriale delle coste */
export function maschera(d,w,h,k){const m=new Float32Array(w*h),R=d.split('M').filter(Boolean).map(r=>r.replace('Z','').split('L').map(p=>p.split(',').map(v=>+v*k))),SS=4;
  for(let j=0;j<h*SS;j++){const y=(j+.5)/SS,X=[];for(const r of R)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];if((a[1]<=y)!==(b[1]<=y))X.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}X.sort((a,b)=>a-b);const o=((j/SS)|0)*w;for(let i=0;i+1<X.length;i+=2){const a=Math.max(0,X[i]),b=Math.min(w,X[i+1]);for(let u=Math.floor(a);u<b;u++)m[o+u]+=Math.max(0,Math.min(b,u+1)-Math.max(a,u))/SS}}return m}
export function dist(inn,w,h){const D=new Float32Array(w*h);for(let i=0;i<w*h;i++)D[i]=inn(i)?0:1e6;const rl=(q,p,c)=>{if(D[p]+c<D[q])D[q]=D[p]+c};for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*w+i;if(i)rl(q,q-1,1);if(j){rl(q,q-w,1);if(i)rl(q,q-w-1,1.414);if(i<w-1)rl(q,q-w+1,1.414)}}for(let j=h-1;j>=0;j--)for(let i=w-1;i>=0;i--){const q=j*w+i;if(i<w-1)rl(q,q+1,1);if(j<h-1){rl(q,q+w,1);if(i)rl(q,q+w-1,1.414);if(i<w-1)rl(q,q+w+1,1.414)}}return D}
export const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const rampa=(st,x)=>{if(x<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(x<st[i][0])return mix(st[i-1][1],st[i][1],(x-st[i-1][0])/(st[i][0]-st[i-1][0]));return st[st.length-1][1]};
export function scriviPng(f,w,h,rgb){const crcT=[...Array(256)].map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0}),crc=b=>{let c=~0;for(const v of b)c=crcT[(c^v)&255]^(c>>>8);return(~c)>>>0},ch=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4,'latin1');d.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+d.length)),8+d.length);return b};
  const r=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++){for(let i=0;i<w*3;i++)r[y*(w*3+1)+1+i]=rgb[y*w*3+i]}const H=Buffer.alloc(13);H.writeUInt32BE(w,0);H.writeUInt32BE(h,4);H[8]=8;H[9]=2;fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',H),ch('IDAT',zlib.deflateSync(r,{level:3})),ch('IEND',Buffer.alloc(0))]))}
