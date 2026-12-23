"""analyse.py <baseline cfg> [cfg prefix...]  Matched-quality bytes and CPU against sharp 0.35.3 at effort 3, q50, 4:2:0.
Per reference: interpolate ln(bytes) and ln(cpu) on each config's quality sweep at the score sharp's own file gets. Geometric means over references."""
import sys,math,collections
REFS=__import__("os").environ.get("REFS","/w/refs");OUT=__import__("os").environ.get("OUT","/w/out")
from statistics import median
cpu={};size={}
for l in open(OUT+'/sweep.tsv'):
    c,n,q,u,_,b=l.split();cpu.setdefault((c,n,int(q)),[]).append(float(u));size[c,n,int(q)]=int(b)
import os
sc={}
for l in open(OUT+'/scores.tsv'):
    f,s,b=l.split();c,x=f.split('/');n,q=x[:-5].rsplit('-q',1);sc[c,n,int(q)]=(float(s),-float(b))
names=[l.split()[0] for l in open(REFS+'/list.tsv')]
photo={n for n in names if n.split('-')[0] in('hero','portrait','kodim01','kodim05','kodim07','kodim15','kodim19','kodim23','dirt','foliage','ice','neom','skin','lowlight')}
base=sys.argv[1]
def interp(pts,x):
    pts=sorted(pts)
    if not pts or x<pts[0][0] or x>pts[-1][0]:return None
    for a,b in zip(pts,pts[1:]):
        if a[0]<=x<=b[0]:
            t=(x-a[0])/(b[0]-a[0]) if b[0]>a[0] else 0
            return [math.exp(math.log(p)+t*(math.log(r)-math.log(p))) for p,r in zip(a[1:],b[1:])]
gm=lambda v:math.exp(sum(map(math.log,v))/len(v)) if v else float('nan')
cfgs=[]
for c,_,_ in cpu:
    if c not in cfgs and (len(sys.argv)<3 or any(c.startswith(p) for p in sys.argv[2:])):cfgs.append(c)
print('config | bytes@s2 | worst | photos | graphics | bytes@butter | cpu vs base | <=600w | 1200w | n')
for c in cfgs:
    R={0:{},1:{}};U={}
    for n in names:
        for m in(0,1):
            t=sc['sharp',n,50][m]
            r=interp([(sc[k][m],size[k],min(cpu[k])) for k in cpu if k[0]==c and k[1]==n and k in sc],t)
            if r:
                R[m][n]=r[0]/os.path.getsize(REFS+f'/{n}.sharp.avif')
                if m==0:U[n]=min(cpu[base,n,50])/r[1]
    g=lambda d,f:gm([v for k,v in d.items() if f(k)])
    if not R[0]:print(c,'no overlap');continue
    print(f"{c} | {g(R[0],lambda k:1):.3f} | {max(R[0].values()):.2f} | {g(R[0],lambda k:k in photo):.3f} | {g(R[0],lambda k:k not in photo):.3f} | {g(R[1],lambda k:1):.3f} | {g(U,lambda k:1):.2f}x | {g(U,lambda k:k.endswith('-400')):.2f}x | {g(U,lambda k:k.endswith('1200')):.2f}x | {len(R[0])}/{len(R[1])}")
