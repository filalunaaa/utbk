import json,numpy as np
from scipy.optimize import minimize
import importlib.util,sys
spec=importlib.util.spec_from_file_location('v1','v1_py.py')
src=open('v1_py.py').read().split("th61,pr61")[0]; exec(src)
th,pr=make_grid(-4.5,4.5,.15)
bad={2002:6,2004:2,2007:16,2023:12}
for s,j in bad.items():
    D=json.load(open(f'fail_{s}.json'));k=20;m=Model(D['rows'],th,pr)
    for amax in (5,50):
        bnds=[(-200,200)]*k+[(.05,amax)]*k;fun=lambda x:(-m.ll(x),-m.grad(x))
        o=minimize(fun,np.concatenate([np.zeros(k),np.ones(k)]),jac=True,method='L-BFGS-B',bounds=bnds,options={'maxiter':20000,'ftol':1e-15,'gtol':1e-9})
        a=o.x[k:];b=-o.x[:k]/a
        print(f"seed {s} failing item #{j} (1-based) true a={D['items'][j-1]['a']:.2f}: amax={amax} a_hat={a[j-1]:.3f} | items with a_hat>4.5 (1-based): {[int(i)+1 for i in np.where(a>4.5)[0]]}")
