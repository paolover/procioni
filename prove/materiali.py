import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import random
T='/home/claude/mrdoob/three.js/examples/textures/'
O='/home/claude/procioni/web/img/'
rng=np.random.default_rng(7); random.seed(7)
def fbm(n,beta=1.8,lo=1,hi=9e9,ax=1,ay=1):
    fx=np.fft.fftfreq(n)*n; k=np.hypot(fx[None]*ax,fx[:,None]*ay); k[0,0]=1
    a=k**-beta; a[(k<lo)|(k>hi)]=0; a[0,0]=0
    r=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*a).real
    return (r-r.mean())/r.std()
def nrm(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    l=np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l,dy/l,1/l],-1)*.5+.5
def save(a,f,q=86): Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(O+f,quality=q)
def mix(a,b,t): return a+(b-a)*t[...,None]
c=lambda *v:np.array(v)/255.
n=512
# intonaco (chiaro: viene tinto casa per casa)
h=fbm(n,1.1,4)*.5+fbm(n,2.2)*.6
st=np.clip(fbm(n,1.8)*.5+.2,0,1); col=np.ones((n,n,3))*.9; col=mix(col,c(196,178,150),st*.35); col*=(1+h*.03)[...,None]
save(col,'intonaco.webp'); save(nrm(h,.35),'intonaco_n.webp')
# tegole (coppi): 8 colonne x 8 file
y,x=np.mgrid[0:n,0:n]/n
cols,rows=8,8; u=x*cols; v=y*rows; row=np.floor(v); fu=u%1; fv=v%1; ci=np.floor(u)
arch=np.sqrt(np.clip(1-((fu-.5)/.5)**2,0,1)); h=arch*.8+fv*.45
rr=rng.random((rows,cols)); tone=rr[row.astype(int),ci.astype(int)]
col=mix(np.ones((n,n,3))*c(150,72,44),c(198,120,80),tone); col=mix(col,c(120,104,84),np.clip(fbm(n,1.6)*.4,0,.55))
ao=np.clip(arch*1.5,.25,1)*np.clip((fv)*7,.45,1); col*=ao[...,None]*(1+fbm(n,.8)*.05)[...,None]
save(col,'tetto.webp'); save(nrm(h+fbm(n,1)*.02,7),'tetto_n.webp')
# pietra: voronoi periodico
P=rng.random((70,2)); d=np.full((2,n,n),9.); idx=np.zeros((n,n),int)
for i,(a,b) in enumerate(P):
    dx=np.abs(x-a);dx=np.minimum(dx,1-dx);dy=np.abs(y-b);dy=np.minimum(dy,1-dy);q=np.hypot(dx,dy*1.5)
    m=q<d[0]; d[1]=np.where(m,d[0],np.minimum(d[1],q)); idx=np.where(m,i,idx); d[0]=np.where(m,q,d[0])
e=np.clip((d[1]-d[0])*28,0,1); t=rng.random(70)[idx]
col=mix(np.ones((n,n,3))*c(118,112,102),c(182,170,148),t); col*=(1+fbm(n,1.1)*.09)[...,None]; col=mix(np.ones((n,n,3))*c(92,84,72),col,e)
save(col,'pietra.webp'); save(nrm(np.sqrt(e)+fbm(n,1.2)*.06,3.2),'pietra_n.webp')
# legno: assi verticali, chiaro (tinto)
g=fbm(n,1.3,1,9e9,1,14); b=(x*4)%1; pi=np.floor(x*4).astype(int); gap=np.clip(np.minimum(b,1-b)*40,0,1)
col=np.ones((n,n,3))*.82; col*=(1+g*.09+(np.array([.05,-.06,.02,-.02])[pi]))[...,None]; col*=(.35+.65*gap)[...,None]
save(col,'legno.webp'); save(nrm(gap*.6+g*.07,3),'legno_n.webp')
# ghiaia / terra battuta
P=rng.random((900,2)); hh=np.zeros((n,n)); cc=np.ones((n,n,3))*c(142,118,88)*(1+fbm(n,1.3)*.1)[...,None]
Y,X=np.mgrid[0:n,0:n]
for a,b in P:
    r=rng.uniform(2,8); ax,by=int(a*n),int(b*n); R=int(r)+2; ys=np.arange(by-R,by+R+1)%n; xs=np.arange(ax-R,ax+R+1)%n
    yy,xx=np.mgrid[-R:R+1,-R:R+1]; k=np.clip(1-(xx**2+(yy*1.25)**2)/r**2,0,1); s=rng.uniform(.75,1.12)
    reg=np.ix_(ys,xs); hh[reg]=np.maximum(hh[reg],np.sqrt(k)*r/8); al=(k>0)[...,None]*.85
    cc[reg]=cc[reg]*(1-al)+al*c(176,158,130)*s*(.55+.45*np.sqrt(k))[...,None]
save(cc,'ghiaia.webp')
# erba (foto CC-BY opengameart), toni accordati al panorama
im=Image.open(T+'terrain/grasslight-big.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS)
a=np.asarray(im)/255.; lum=a.mean(-1,keepdims=True); a=lum+(a-lum)*.72; a=a*np.array([1.12,1.02,.95]); save(a,'erba.webp',80)
# panorama
im=Image.open(T+'equirectangular/spruit_sunrise_4k.hdr.jpg').convert('RGB'); im.save(O+'cielo.jpg',quality=80,optimize=True)
im.resize((512,256),Image.LANCZOS).save(O+'luce.jpg',quality=90)
# ciuffo di foglie con alfa
S=1024; im=Image.new('RGBA',(S,S),(70,92,34,0)); 
def leaf(cx,cy,ang,L,colr):
    pts=[]
    for k in range(13): t=k/12; pts.append((t*L, np.sin(np.pi*t**.8)*L*.27))
    for k in range(12,-1,-1): t=k/12; pts.append((t*L,-np.sin(np.pi*t**.8)*L*.27))
    ca,sa=np.cos(ang),np.sin(ang); q=[(cx+px*ca-py*sa,cy+px*sa+py*ca) for px,py in pts]
    d=ImageDraw.Draw(im); d.polygon(q,fill=colr+(255,)); d.line([(cx,cy),(cx+L*.95*ca,cy+L*.95*sa)],fill=tuple(min(255,int(v*1.35)) for v in colr)+(255,),width=4)
for k in range(230):
    r=(k/230)**.0; rad=S*.40*np.sqrt(random.random()); an=random.random()*6.283; f=.45+.55*k/230*random.uniform(.8,1.15)
    leaf(S/2+rad*np.cos(an),S/2+rad*np.sin(an),an+random.uniform(-1,1),random.uniform(75,125),(int(118*f),int(150*f),int(52*f)))
im.resize((512,512),Image.LANCZOS).save(O+'foglie.webp',quality=88)
