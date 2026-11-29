import {calibrate2PL} from './core_prod.ts';
import {genData,summaries} from './gen.mjs';
import fs from 'fs';
const configs=[
 {name:'N300_k10',seed:1101,N:300,k:10},
 {name:'N500_k20',seed:1102,N:500,k:20},
 {name:'N300_k30',seed:1103,N:300,k:30},
 {name:'N500_k20_miss15',seed:1104,N:500,k:20,missing:0.15},
 {name:'N1000_k20',seed:1105,N:1000,k:20},
 {name:'N300_k34',seed:1106,N:300,k:34},
];
const out=[];
for(const c of configs){
  const d=genData(c);const sm=summaries(d.rows,c.k);
  const t0=performance.now();const r=calibrate2PL(d.rows,sm);const ms=performance.now()-t0;
  const rec={config:c,converged:r.converged,iterations:r.iterations,logLikelihood:r.logLikelihood,failure:r.failure,
    se_status:r.standardErrors.status,se_reason:r.standardErrors.reason||null,se_work:r.standardErrors.work||null,ms:Math.round(ms),
    trueItems:d.items,rawItems:r.rawItems,se:r.diagnostics.map(x=>({se_a:x.se_a,se_b:x.se_b})),rows:d.rows};
  fs.writeFileSync(`data_${c.name}.json`,JSON.stringify(rec));
  out.push({name:c.name,converged:r.converged,iter:r.iterations,se:r.standardErrors.status,reason:r.standardErrors.reason||'',work:r.standardErrors.work,ms:Math.round(ms)});
}
console.table(out);
