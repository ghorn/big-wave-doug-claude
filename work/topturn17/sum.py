import json,sys,collections
for fn in sys.argv[1:]:
  T=[];ns=0
  for l in open(fn):
    if l.startswith('TRY'): T.append(json.loads(l[4:]))
    if l.startswith('NOSTART'): ns+=1
  c=collections.Counter()
  for r in T: c[r['how'] if r['how']!='FELL' else r['phase']+':'+r['reason']]+=1
  M=[r for r in T if r['how']=='MADE']; m=lambda k:sum(r[k] for r in M)/max(1,len(M))
  print(f"{fn:42s} n {len(T)} nostart {ns} waves {len({r['w'] for r in T})} made {len(M)} ({100*len(M)/max(1,len(T)):.0f}%) in waves {len({r['w'] for r in M})} turned {m('turned'):.0f} speed {m('v0'):.1f}->{m('v1'):.1f} |",dict(c.most_common()))
