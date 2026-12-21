// Scarica i tasselli di quota mancanti, a gruppi di 8, e si ferma alla prima anomalia.
// Ai margini delle inquadrature bastano tasselli di livello 6.
import fs from 'fs';import {MAPS,FMT,view,tiles,DEM,mx,my,avo} from './base.mjs';
import {VEDUTE} from './vedute.mjs';
const Q=new Set();for(const k in MAPS)for(const f in FMT){const v=view(k,f);tiles(v.x0,v.y0,v.x0+v.W/v.s,v.y0+v.H/v.s,v.z).forEach(t=>Q.add(t.join('_')))}
for(const v of Object.values(VEDUTE))tiles(mx(v.b[0]),my(v.b[3]),mx(v.b[2]),my(v.b[1]),v.z).forEach(t=>Q.add(t.join('_')));
const V=new Set();for(const v of Object.values(VEDUTE))tiles(mx(v.b[0]),my(v.b[3]),mx(v.b[2]),my(v.b[1]),v.z).forEach(t=>V.add(t.join('_')));
// le vedute vogliono il loro livello di dettaglio, alle mappe basta anche un tassello più largo
fs.mkdirSync(DEM,{recursive:true});const L=[...Q].filter(t=>V.has(t)?!fs.existsSync(`${DEM}/${t}.png`):!avo(...t.split('_').map(Number))).map(t=>{let[z,x,y]=t.split('_').map(Number);if(V.has(t))return t;while(z>6){z--;x>>=1;y>>=1}return`${z}_${x}_${y}`}).filter((t,i,a)=>a.indexOf(t)===i);console.log('servono',Q.size,'mancano',L.length);if(process.argv[2]==='conta')process.exit();
let stop=null,tot=0;while(L.length&&!stop){await Promise.all(L.splice(0,8).map(async t=>{const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${t.replaceAll('_','/')}.png`),b=Buffer.from(await r.arrayBuffer());if(!r.ok||b.length<100||b.readUInt32BE(0)!==0x89504e47){stop=`${t} http ${r.status}`;return}fs.writeFileSync(`${DEM}/${t}.png`,b);tot+=b.length}))}
console.log(stop?'ANOMALIA '+stop:'ok',(tot/1048576).toFixed(1)+' MB');
