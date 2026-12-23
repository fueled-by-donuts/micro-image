"""hpairs.py <out.tsv> <rounds> <build>...  Alternated fresh-process encodes of every reference at the shipped settings (speed 6, q50), one libaom build against another.
Prints CPU summed over references per round, the ratio to the first build, rounds won, and whether every output hash repeats."""
import sys,subprocess,hashlib
from statistics import median
out,rounds,*bs=sys.argv[1:]
refs=[l.split() for l in open('/w/refs/list.tsv')]
T={b:[] for b in bs};H={}
for r in range(int(rounds)):
    acc=dict.fromkeys(bs,0)
    for n,w,h in refs:
        o=[bs[(i+r)%len(bs)] for i in range(len(bs))]
        for b in (o if r%2 else o[::-1]):
            u=float(subprocess.run(['taskset','-c','4',f'/w/h/henc-{b}',f'/w/refs/{n}.rgb',w,h,'/tmp/hp.avif','aom','50','1','speed=6'],capture_output=True,text=True,check=True).stdout.split()[0])
            acc[b]+=u;H.setdefault((b,n),set()).add(hashlib.sha256(open('/tmp/hp.avif','rb').read()).hexdigest()[:12])
            open(out,'a').write(f'{r}\t{b}\t{n}\t{u}\n')
    for b in bs:T[b].append(acc[b])
print('build | cpu ms, 20 images | factor | rounds faster | outputs equal to first | outputs stable')
for b in bs:print(f"{b} | {median(T[b]):.0f} | {median(x/y for x,y in zip(T[bs[0]],T[b])):.2f}x | {sum(y<x for x,y in zip(T[bs[0]],T[b]))}/{rounds} | {sum(H[b,n]==H[bs[0],n] for n,_,_ in refs)}/20 | {all(len(H[b,n])==1 for n,_,_ in refs)}")
