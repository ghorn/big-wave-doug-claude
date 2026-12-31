import json,collections as C
D={}
for T in('base18','dev18'):
  J=[x for p in('jaws','teahupoo','steamer') for x in json.load(open(f'ba-{T}-{p}.json')) if x.get('body') and 'fell' not in x and x['kind']=='surf']
  D[T]={(x['p'],round(x['t'],3),round(x['v'],3)):x for x in J}
K=set(D['base18'])&set(D['dev18']); print({t:len(d) for t,d in D.items()},'same start',len(K))
for T in D:
  R=[D[T][k] for k in K]; W=[x for x in R if x['tall']>.8]; m=lambda f:sum(map(f,R))/len(R)
  hd=[x for x in R if x['body']['up']<-.2]; print(T,'head down',len(hd),'of them meant',sum(x['move']in('dive','spear','through') for x in hd),'on ground hd',sum(bool(x.get('bed')) for x in hd),'ground',sum(bool(x.get('bed')) for x in R),'| sea',sum(x['body']['seaward']>.3 for x in W),'beach',sum(x['body']['seaward']<-.3 for x in W),'of',len(W),'| blow %.1f >15 %d near %.2f'%(m(lambda x:x['bump']),sum(x['bump']>15 for x in R),m(lambda x:x['near'])),'| up after %.1f carried %.0f most %.0f'%(m(lambda x:x['ends']),m(lambda x:x['carried']),max(x['carried'] for x in R)),C.Counter(x['move'] for x in R).most_common())
print(sorted(next(iter(D['dev18'].values()))))
print('unmeant head down, now:')
for k in sorted(K,key=lambda k:D['dev18'][k]['v']):
  x=D['dev18'][k]
  if x['body']['up']<-.2: print(' ',k[0],x['move'],'v %.0f spin %.1f tilt %.2f depth %.1f up %.2f at %.2f s, dev: %s %.2f'%(x['v'],x['spin'],x['tilt'],x['depth'] if 'depth' in x else -1,x['body']['up'],x['body']['u'],D['base18'][k]['move'],D['base18'][k]['body']['up']))
