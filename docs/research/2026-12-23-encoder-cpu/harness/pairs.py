"""pairs.py <out.tsv> <rounds> <reps> <cases file> <variants file>
Alternated fresh-process runs of req.cjs. case: file width format. variant: name <tab> ENV=V ENV=V <tab> extra argv <tab> cpu list.
Order rotates each round. Prints the median per variant and, against the first variant, the median ratio and how many rounds agree."""
import sys,os,subprocess
from statistics import median
out,rounds,reps,cf,vf=sys.argv[1:6]
cases=[l.split() for l in open(cf) if l.strip()]
vs=[(l.rstrip('\n').split('\t')+['','',''])[:4] for l in open(vf) if l.strip()]
R={}
for r in range(int(rounds)):
    for c in cases:
        for i in range(len(vs)):
            v=vs[(i+r)%len(vs)] if r%2==0 else vs[(r-i)%len(vs)]
            env=dict(os.environ);env.update(kv.split('=',1) for kv in v[1].split())
            p=subprocess.run(['taskset','-c',v[3] or '4','node','/w/h/req.cjs',*c,reps,*v[2].split()],capture_output=True,text=True,env=env)
            if p.returncode:sys.exit(p.stderr)
            cpu,wall,size,sha=p.stdout.split()
            R.setdefault((*c,v[0]),[]).append((float(cpu),float(wall),int(size),sha))
            open(out,'a').write('\t'.join([str(r),*c,v[0],cpu,wall,size,sha])+'\n')
print('case | variant | cpu ms | wall ms | bytes | cpu factor | rounds faster | same bytes as first | stable')
for c in cases:
    b=R[(*c,vs[0][0])]
    for v in vs:
        x=R[(*c,v[0])]
        print(' '.join(c),'|',v[0],'|',f"{median(a[0] for a in x):.1f} | {median(a[1] for a in x):.1f} | {x[0][2]} | {median(p[0]/q[0] for p,q in zip(b,x)):.2f}x | {sum(q[0]<p[0] for p,q in zip(b,x))}/{len(x)} | {x[0][3]==b[0][3]} | {len(set(a[3] for a in x))==1}")
