// Vedute oblique dei campi di battaglia, sul terreno reale.
// b: [ovest, sud, est, nord]; ex: rilievo accentuato; cam: per formato {t: punto mirato, az: direzione dello sguardo (gradi da nord),
// el: altezza dello sguardo (gradi), d: distanza (km), fov: apertura orizzontale, cy: quota del punto mirato nel riquadro}
export const VEDUTE={
  alesia:{b:[4.405,47.488,4.595,47.592],z:13,ex:2.1,clima:'verde',fiumi:900,cam:{d:{t:[4.497,47.535],az:18,el:35,d:14.6,fov:38,cy:.55},m:{t:[4.497,47.535],az:18,el:44,d:17,fov:30,cy:.5}}},
  gergovia:{b:[3.06,45.655,3.20,45.755],z:13,ex:1.7,clima:'verde',fiumi:900,cam:{d:{t:[3.1355,45.7125],az:-20,el:33,d:7.7,fov:40,cy:.57},m:{t:[3.1355,45.7125],az:-20,el:47,d:11.6,fov:30,cy:.53}}},
  filippi:{b:[24.13,40.93,24.36,41.09],z:12,ex:1.7,clima:'secco',fiumi:0,cam:{d:{t:[24.252,41.010],az:14,el:29,d:10.4,fov:40,cy:.56},m:{t:[24.253,41.012],az:14,el:38,d:12.6,fov:30,cy:.52}}},
  durazzo:{b:[19.36,41.16,19.68,41.40],z:12,ex:1.9,clima:'secco',mare:1,n:2600,cam:{d:{t:[19.537,41.262],az:68,el:38,d:23,fov:40,cy:.52},m:{t:[19.545,41.262],az:68,el:50,d:30,fov:30,cy:.54}}},
  farsalo:{b:[22.24,39.24,22.56,39.44],z:12,ex:1.9,clima:'secco',fiumi:900,cam:{d:{t:[22.407,39.350],az:8,el:35,d:11.5,fov:40,cy:.5},m:{t:[22.407,39.350],az:8,el:42,d:15.5,fov:30,cy:.52}}},
  azio:{b:[20.40,38.72,21.10,39.12],z:11,ex:2,clima:'secco',mare:1,cam:{d:{t:[20.678,38.940],az:20,el:45,d:27.5,fov:40,cy:.53},m:{t:[20.678,38.943],az:20,el:50,d:35,fov:30,cy:.52}}}
};
