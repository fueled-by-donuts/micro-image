"""shipped.py <out.tsv> <rounds> name=lib ...  AVIF encodes of every reference through the real sharp 0.35.3 addon, stock libvips against replacements (LD_PRELOAD). Fresh process each, alternated."""
import sys,os,subprocess
from statistics import median
out,rounds,*ls=sys.argv[1:];ls=[l.split('=') for l in ls]
refs=[l.split()[0] for l in open('/w/refs/list.tsv')]
T={n:[] for n,_ in ls};H={}
for r in range(int(rounds)):
    acc=dict.fromkeys(T,0)
    for i in refs:
        o=[ls[(k+r)%len(ls)] for k in range(len(ls))]
        for n,p in (o if r%2 else o[::-1]):
            env=dict(os.environ)
            if p:env['LD_PRELOAD']=p
            c,w,b,s=subprocess.run(['taskset','-c','4','node','/w/h/sharpcpu.cjs','/w/sharp/node_modules/sharp',i,'2'],capture_output=True,text=True,env=env,check=True).stdout.split()
            acc[n]+=float(c);H.setdefault((n,i),set()).add(s+b);open(out,'a').write(f'{r}\t{n}\t{i}\t{c}\t{b}\t{s}\n')
    for n in T:T[n].append(acc[n])
f=ls[0][0];print('libvips | cpu ms, 20 images | factor | per-round range | rounds faster | outputs equal to stock | outputs stable')
for n in T:
    q=[a/b for a,b in zip(T[f],T[n])];print(f"{n} | {median(T[n]):.0f} | {median(q):.2f}x | {min(q):.2f}-{max(q):.2f} | {sum(x>1 for x in q)}/{rounds} | {sum(H[n,i]==H[f,i] for i in refs)}/20 | {all(len(H[n,i])==1 for i in refs)}")
