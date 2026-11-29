import {genData} from './gen.mjs';import fs from 'fs';
for(const s of [2002,2004,2007,2023]){const d=genData({seed:s,N:300,k:20,aLo:.65,aHi:3.5,bLo:-2.5,bHi:2.5});fs.writeFileSync(`fail_${s}.json`,JSON.stringify({rows:d.rows,items:d.items}));}
