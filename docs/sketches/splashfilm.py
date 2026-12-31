# Sketch for design 2 of docs/WHITEWATER.md: six splash shapes x twelve stages from flying beads. Not used by the game.
# The card is 1 wide and 1 high, y up; everything leaves at t=0; gravity is full. python3 splashfilm.py OUT.png
import numpy as np, sys
R=512; CELL=128; G=2.4; T=np.linspace(.10,1.0,12)
def noise(rng,shape,scale):            # smooth noise, periodic, about -1..1, on a grid of the sheet
    f=np.fft.fft2(rng.standard_normal(shape)); ky=np.fft.fftfreq(shape[0])[:,None]*shape[0]; kx=np.fft.fftfreq(shape[1])[None]*shape[1]
    k=np.hypot(ky,kx*1.0); g=np.exp(-((k-scale)/(.45*scale))**2); a=np.real(np.fft.ifft2(f*g)); return a/a.std()
def pick(a,u,w): n,m=a.shape; return a[(u*(n-1)).astype(int)%n,(w*(m-1)).astype(int)%m]
def field(rng,u,w,su,sw,scales,amps):  # push along the sheet that gathers it into threads: the slope of a noise
    A=np.zeros(u.size); B=np.zeros(u.size)
    for s,a in zip(scales,amps):
        p=noise(rng,(256,256),s); gu=np.roll(p,-1,0)-np.roll(p,1,0); gw=np.roll(p,-1,1)-np.roll(p,1,1); A+=a*pick(gu/gu.std(),u,w); B+=a*pick(gw/gw.std(),u,w)*sw
    return A*su,B
def shape(kind,rng,n=60000):
    u=rng.random(n); w=rng.random(n)**.8; z=np.zeros(n); fing=noise(rng,(256,256),{0:5,1:9,2:6,3:2,4:4,5:11}[kind])[:,0]; f1=np.interp(u*255,np.arange(256),fing); hi=noise(rng,(256,256),17)[:,3]; f2=np.interp(u*255,np.arange(256),hi)
    tall=np.clip(1+.26*f1+.12*f2,.35,1.6)
    if kind==0: a=(u-.5)*1.15; s=1.55*w*tall; x0=(u-.5)*.10; vx=np.sin(a)*s; vy=np.cos(a)*s; sc=(6,14,30); am=(.05,.035,.018)
    if kind==1: a=u*2*np.pi; s=w*tall; x0=.13*np.cos(a); z=.13*np.sin(a); vx=.42*np.cos(a)*(.4+.6*w); vy=1.15*s; z=z+0; sc=(8,18,34); am=(.05,.035,.018)
    if kind==2: s=w*tall; x0=(u-.5)*.62-.08; vx=.24*s+.10*(u-.5); vy=1.28*s; sc=(5,12,26); am=(.055,.045,.022)
    if kind==3: s=.25+.75*w; ph=w*13+3*np.sin(w*5); fat=.35+.65*np.clip(.5+.45*np.interp((w*1.0)*255,np.arange(256),noise(rng,(256,256),7)[:,9]),0,1.4); q=(u-.5)*fat; br=np.where(u<.5,0,np.pi); q=np.where(u<.5,u-.25,u-.75)*fat; x0=q*.03-.30; vx=.55*s+.10*q+.085*np.sin(ph*.8+br)*w; vy=1.35*s-.05*q-.04*np.sin(ph*.8+br)*w; sc=(6,14,30); am=(.018,.028,.022)
    if kind==4: a=u*2*np.pi; r=np.sqrt(w); c=rng.integers(0,11,n); ca=rng.uniform(-.75,.75,11)[c]; cs=rng.uniform(.55,1.15,11)[c]; co=rng.uniform(-.2,.2,11)[c]; a=ca+(u-.5)*.75; s=cs*w*tall; x0=co; vx=np.sin(a)*s*.8; vy=np.cos(a)*s*1.15; u=(u+c)/11.; sc=(12,22,38); am=(.05,.04,.02)
    if kind==5: s=w*tall; x0=(u-.5)*.86; vx=.10*s; vy=.72*s; sc=(9,20,38); am=(.05,.035,.018)
    du,dw=field(rng,u,w,1,1,sc,am)
    along=np.hypot(vx,vy)+1e-6; tx,ty=vx/along,vy/along; vx=vx+tx*dw-ty*du; vy=vy+ty*dw+tx*du
    y0=np.full(n,.04); depth=z
    # free drops: torn off the rim and the threads, many small, few large
    m={0:5200,1:5200,2:5000,3:2600,4:6500,5:5200}[kind]; i=rng.choice(n,m,p=(w**3+.05)/(w**3+.05).sum()); size=.00125*(1-rng.random(m))**(-1/2.5); size=np.minimum(size,.010); k=rng.random(m)
    D=dict(x0=x0[i],y0=y0[i],vx=vx[i]*(1+.22*k)+.055*rng.standard_normal(m)*(1+2*(rng.random(m)<.2)),vy=vy[i]*(1+.20*k)+.055*rng.standard_normal(m)*(1+2*(rng.random(m)<.2)),size=size,born=rng.random(m)*.6)
    return dict(x0=x0,y0=y0,vx=vx,vy=vy,m=np.full(n,{0:.8,1:.7,2:.8,3:.22,4:.7,5:.8}[kind])),D
fy=np.fft.fftfreq(R)[:,None]; fx=np.fft.rfftfreq(R)[None]
def blur(a,s): return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*s)**2*(fx**2+fy**2)),s=(R,R))
def splat(x,y,m):
    i=np.floor(x*R).astype(int); j=np.floor((1-y)*R).astype(int); ok=(i>=0)&(i<R)&(j>=0)&(j<R); return np.bincount(j[ok]*R+i[ok],(m*np.ones(x.size))[ok],R*R).reshape(R,R)
SHUT=.022                              # how long the shutter is open, in card time: a drop at full speed smears by about 3 cm on a metre
def stage(S,D,t,thin):
    h=np.zeros((R,R))
    for q in (-.5,-.25,0,.25,.5):
        s=t+q*SHUT; x=.5+S['x0']+S['vx']*s; y=S['y0']+S['vy']*s-.5*G*s*s; up=y>0; h+=splat(x[up],y[up],S['m'][up]/5)
    fine=np.maximum(blur(h,1.3),0); h=np.maximum(blur(h,2.1),0); drops=np.zeros((R,R)); b=D['born']<t
    for q0,q1 in ((0,.0016),(.0016,.0023),(.0023,.0035),(.0035,.0055),(.0055,.02)):
        k=b&(D['size']>=q0)&(D['size']<q1)
        if not k.any(): continue
        r=D['size'][k].mean()*R; g=0
        for q in np.linspace(-.5,.5,7):
            s=t+q*SHUT; Y=D['y0'][k]+D['vy'][k]*s-.5*G*s*s; g=g+splat((.5+D['x0'][k]+D['vx'][k]*s)[Y>0],Y[Y>0],1/7)
        g=blur(g,r*.7)*2*np.pi*(r*.7)**2; drops=np.maximum(drops,g*1.9)
    e=np.arange(R); foot=.035+.028*np.sin(e*.061+1)+.022*np.sin(e*.173+2)+.018*np.sin(e*.41); yy=(1-(e+.5)/R)[:,None]; keep=np.clip((yy-foot[None])/.10,0,1)
    edge=np.minimum(np.minimum(e,R-1-e)[None],e[:,None])/(.05*R); keep=np.minimum(keep,np.clip(edge,0,1)); need=thin/np.maximum(keep,1e-3)**1.3
    return h,fine,drops*(edge>.25)*(yy>.02),((h>need)|(drops>.62))&(edge>.25)&(yy>.02)
def light(h,fine,drops,mask):          # white by amount of water: thin is glassy, thick is white; big form from the pile, no bump on the grain
    big=blur(np.minimum(h,2.5),9); form=np.clip(.5+2.6*((np.roll(big,-6,0)-np.roll(big,6,0))*.8+(np.roll(big,-6,1)-np.roll(big,6,1))*.5),0,1)
    white=1-np.exp(-(2.6*fine)**1.05); grain=np.clip((fine-h)/(h+.25),-.6,.9); v=np.maximum(white,.9*np.clip(drops*.8,0,1)); v=v*(.70+.30*form)+.20*grain*white
    v=np.clip(v,0,1); lo=np.array([.30,.35,.37]); mid=np.array([.70,.75,.78]); hi=np.array([.97,.985,1.0]); v=v[...,None]
    return np.where(v<.5,lo+(mid-lo)*v*2,mid+(hi-mid)*(v*2-1))
if __name__=='__main__':
    from PIL import Image
    sheet=Image.new('RGB',(12*170,6*170)); np.random.seed(0)
    for k in range(6):
        rng=np.random.default_rng(100+k); S,D=shape(k,rng); thin=.16
        for j,t in enumerate(T):
            h,f,dr,m=stage(S,D,t,thin); c=light(h,f,dr,m); bg=np.array([.03,.16,.20])[None,None]*np.linspace(1.5,.8,R)[:,None,None]; im=np.where(m[...,None],c,bg)
            sheet.paste(Image.fromarray((im*255).astype('uint8')).resize((168,168),Image.LANCZOS),(j*170,k*170))
    sheet.save(sys.argv[1])
