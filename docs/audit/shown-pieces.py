# Checks the split of "goes for" that SHOWN.md proposes: bankRef - cross = F[edge*set] + (F[cross+lead] - cross). Data: the doubter's rides (../senses-doubt)
import numpy as np, json, warnings; warnings.simplefilter('ignore')
P='../senses-doubt/'; D=57.29578
def q(x): return '%.1f / %.1f'%tuple(np.nanpercentile(np.abs(x)*D,[50,90]))
def F(x,r,y0,step,sub):   # two equal poles at 5 /s; row rate 120/step
    y=np.empty(len(x)); v=0; h=1/120/sub
    for i in range(len(x)):
        if i==0 or r[i]!=r[i-1]: y[i]=y0[i]; v=0; continue
        a=y[i-1]
        for _ in range(step*sub): v+=(25*(x[i]-a)-10*v)*h; a+=v*h
        y[i]=a
    return y
for f in ['sb','s_accel','s_line','s_tilt','s_curve','mv','pi']:
    ix={n:i for i,n in enumerate(json.load(open(P+f+'.json')))}; A=np.fromfile(P+f+'.bin',dtype=np.float32).reshape(-1,len(ix)).astype(float)
    for step in ([1,2] if f in('sb','mv') else [2]):
        B=A[::step]; c=lambda n:B[:,ix[n]]; r=c('r'); e=c('edge')*c('set'); lead=np.clip(.5*c('crossV'),-.35,.35); s=c('cross')+lead
        ye=F(e,r,e,step,4); ys=F(s,r,c('bankRef')-e,step,4); ok=(c('help')<.02)&(c('t')>1.2)&np.isfinite(c('cross'))&np.isfinite(e)
        hz=120//step; st=ok.copy(); still=np.zeros(len(r)); 
        for i in range(1,len(r)): still[i]=still[i-1]+1 if r[i]==r[i-1] and abs(e[i]-e[i-1])<1e-4 else 0
        k=ok&(still>.8*hz); shown=c('bankRef')-c('cross')-lead
        print(f,hz,'Hz n',ok.sum(),'| sum vs bankRef',q((ye+ys-c('bankRef'))[ok]),'| wait of the wish',q((e-ye)[ok]),'| slope left',q((ys-c('cross'))[ok]),'| shown today vs F',q((shown-ye)[ok]),'| still thumb n',k.sum(),'today off wish',q((shown-e)[k]),'F off wish',q((ye-e)[k]))
