import {calibrate2PL,THETA_NODES,PRIOR} from './core_prod.ts';import {sx2ItemFit,chiSquareSurvival} from './sx2.ts';
import {genData,summaries} from './gen.mjs';import fs from 'fs';
const out=[];
for(const [name,seed,N,k] of [['A',3001,500,20],['B',3002,300,15],['C',3003,1000,25]]){
  const d=genData({seed,N,k});const r=calibrate2PL(d.rows,summaries(d.rows,k),true);
  const fit=sx2ItemFit(d.rows,r.rawItems,THETA_NODES,PRIOR,5);
  out.push({name,rows:d.rows,items:r.rawItems,nodes:THETA_NODES,prior:PRIOR,js:fit.items});
}
out.push({name:'chi2',cases:[[0.5,1],[3.84,1],[10,4],[25,12],[60,30],[5,17],[40,7],[1e-6,2],[120,40]].map(([x,df])=>({x,df,js:chiSquareSurvival(x,df)}))});
fs.writeFileSync('sx2_check_data.json',JSON.stringify(out));console.log('ok');
