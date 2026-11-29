import numpy as np,subprocess,json
th=-4.5+0.15*np.arange(61);pr=np.exp(-.5*th**2);pr/=pr.sum()
rng=np.random.default_rng(5);k=20;a=rng.uniform(.65,2.5,k);b=rng.uniform(-1.5,1.5,k)
Y=(rng.random(k)<1/(1+np.exp(-a*(rng.normal()-b)))).astype(int)
lp=np.log(pr)+sum((np.log(1/(1+np.exp(-a[i]*(th-b[i])))) if Y[i] else np.log(1-1/(1+np.exp(-a[i]*(th-b[i]))))) for i in range(k))
w=np.exp(lp-lp.max());w/=w.sum();m=(w*th).sum();sd=np.sqrt((w*(th-m)**2).sum())
open('eap_case.json','w').write(json.dumps({'Y':Y.tolist(),'items':[{'a':float(x),'b':float(y)} for x,y in zip(a,b)]}));print('py',m,sd)
