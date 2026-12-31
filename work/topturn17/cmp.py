import json,random,sys,collections
random.seed(3); A,B=sys.argv[1:3] if len(sys.argv)>2 else ('t482','tnew'); d=sys.argv[3] if len(sys.argv)>3 else 'out'
def rd(f):
  D=collections.defaultdict(list)
  try:
    for l in open(f):
      if l.startswith('TRY'): r=json.loads(l[4:]); D[r['w']].append(r)
  except FileNotFoundError: pass
  return D
tot=collections.defaultdict(list)
def ci(v):
  b=sorted(sum(random.choice(v) for _ in v)/len(v) for _ in range(4000)); return sum(v)/len(v),b[100],b[3900]
for w in ('perfect','hand','search'):
 for law in ('bite','press'):
  for p in ('steamer','sunset','rincon'):
   a,b=rd(f'{d}/{w}-{p}-{law}-{A}.txt'),rd(f'{d}/{w}-{p}-{law}-{B}.txt'); v=[]
   for k in a:
    if k in b: v.append(sum(r['how']=='MADE' for r in b[k])/len(b[k])-sum(r['how']=='MADE' for r in a[k])/len(a[k]))
   if not v: continue
   tot[w,law]+=v; m=ci(v); print(f"{w:8s}{law:6s}{p:8s} waves {len(v)}  made {B}-{A}: {100*m[0]:+.0f} ({100*m[1]:+.0f},{100*m[2]:+.0f})")
  if tot[w,law]: m=ci(tot[w,law]); print(f"{w:8s}{law:6s}ALL      {100*m[0]:+.1f} ({100*m[1]:+.1f},{100*m[2]:+.1f})")
