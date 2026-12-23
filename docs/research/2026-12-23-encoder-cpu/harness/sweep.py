"""sweep.py <configs file> [streams]  Encode every reference with every config and quality; append CPU and bytes to /w/out/<cfg>.tsv.
Config line: name <tab> henc binary <tab> encoder <tab> q,q,q <tab> env (or -) <tab> k=v k=v
Encodes run on one hardware thread per physical core (4 and 6)."""
import sys,os,subprocess,threading,queue
REFS=__import__("os").environ.get("REFS","/w/refs");OUT=__import__("os").environ.get("OUT","/w/out")
refs=[l.split() for l in open(REFS+'/list.tsv')]
jobs=queue.Queue()
for l in open(sys.argv[1]):
    if not l.strip() or l[0]=='#':continue
    name,b,enc,qs,env,kv=(l.rstrip('\n').split('\t')+[''])[:6]
    os.makedirs(OUT+'/'+name,exist_ok=True)
    for n,w,h in refs:
        for q in qs.split(','):
            jobs.put((name,b,enc,q,env,kv.split(),n,w,h))
lock=threading.Lock()
def work(core):
    while True:
        try:j=jobs.get_nowait()
        except queue.Empty:return
        name,b,enc,q,env,kv,n,w,h=j
        o=OUT+f'/{name}/{n}-q{q}.avif'
        if os.path.exists(o) :continue
        e=dict(os.environ)
        if env.startswith('AOMSF='):e['AOMSF']=env[6:]
        elif env!='-':e['HENC_SVT']=env
        r=subprocess.run(['taskset','-c',str(core),f'/w/h/henc-{b}',REFS+f'/{n}.rgb',w,h,o,enc,q,'2',*kv],capture_output=True,text=True,env=e)
        with lock:
            if r.returncode:print('FAIL',j,r.stderr[-200:],flush=True)
            else:open(OUT+'/sweep.tsv','a').write('\t'.join([name,n,q,*r.stdout.split()])+'\n')
ts=[threading.Thread(target=work,args=(c,)) for c in ([4,6] if len(sys.argv)<3 else [4])]
[t.start() for t in ts];[t.join() for t in ts];print('SWEEPDONE')
