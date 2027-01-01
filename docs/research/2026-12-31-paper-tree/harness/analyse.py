# python3 analyse.py <rows.tsv>
import sys,csv,collections,statistics as st,math
import numpy as np
R=list(csv.DictReader(open(sys.argv[1]),delimiter="\t"))
C=collections.defaultdict(lambda:dict(q=[],b=[],s=[],h=[],sc={}))
for r in R:
    c=C[(r["image"],int(r["width"]))];c["kind"]=r["kind"];c["g"]=float(r["mgm"]);c["px"]=int(r["px"])
    if r["mode"]=="full": c["q"].append(int(r["q"]));c["b"].append(int(r["bytes"]));c["s"].append(float(r["score"]));c["h"].append(float(r["half"] or "nan"))
    else: c["sc"][float(r["mode"][5:])]=(int(r["bytes"]),float(r["score"]),float(r["half"]))
for c in C.values():
    o=np.argsort(c["q"]);
    for k in "qbsh": c[k]=np.array(c[k])[o]
at=lambda c,q,k:float(np.interp(q,c["q"],np.log(c[k]) if k=="b" else c[k]))
by=lambda c,q:math.exp(at(c,q,"b"))
def qfor(c,T,k="s"): return float(np.interp(T,np.maximum.accumulate(c[k]),c["q"]))
pc=lambda x,p:float(np.percentile(x,p))
for kind in ["photo","graphic"]:
    L=[(k,c) for k,c in C.items() if c["kind"]==kind]
    s=[at(c,56,"s") for _,c in L]
    print(f"\n== {kind} n={len(L)} images={len({k[0] for k,_ in L})} score@56 min {min(s):.1f} p10 {pc(s,10):.1f} med {st.median(s):.1f} p90 {pc(s,90):.1f} max {max(s):.1f}  slope/q {st.median([(at(c,59,'s')-at(c,53,'s'))/6 for _,c in L]):.2f}")
    def rep(name,qs):
        r=[by(c,q)/by(c,56) for (_,c),q in zip(L,qs)];ss=[at(c,q,"s") for (_,c),q in zip(L,qs)]
        print(f"{name:34s} bytes median {st.median(r):.3f} mean {np.mean(r):.3f} total {sum(by(c,q) for (_,c),q in zip(L,qs))/sum(by(c,56) for _,c in L):.3f} | score min {min(ss):.1f} p10 {pc(ss,10):.1f} med {st.median(ss):.1f} p90 {pc(ss,90):.1f} sd {np.std(ss):.2f} | q {min(qs):.0f}-{max(qs):.0f}")
    rep("fixed 56",[56]*len(L)); rep("fixed 50",[50]*len(L))
    for T in (pc(s,10),pc(s,25),st.median(s),np.mean(s)): rep(f"oracle target {T:.1f}",[qfor(c,T) for _,c in L])
    for fn,F in [("grad",lambda c:[1,math.log(c["g"])]),("grad+grad2",lambda c:[1,math.log(c["g"]),math.log(c["g"])**2]),("bpp@56",lambda c:[1,math.log(by(c,56)/c["px"])]),("grad+bpp",lambda c:[1,math.log(c["g"]),math.log(by(c,56)/c["px"])])]:
        y={T:[qfor(c,T) for _,c in L] for T in (pc(s,10),st.median(s))}
        for T,Y in y.items():
            q=[];
            for i,(k,c) in enumerate(L):
                tr=[j for j,(k2,_) in enumerate(L) if k2[0]!=k[0]]
                w=np.linalg.lstsq(np.array([F(L[j][1]) for j in tr]),np.array([Y[j] for j in tr]),rcond=None)[0]
                q.append(float(np.clip(np.dot(w,F(c)),30,72)))
            rep(f" predict {fn} T={T:.1f} r={np.corrcoef(q,Y)[0,1]:.2f}",q)
print("\n== density: 2x slot")
for kind in ["photo","graphic"]:
    L=[(k,c) for k,c in C.items() if c["kind"]==kind and k[1]>=800]
    one=[]  # score a 1x reader gets from the 1x file at q56
    for (n,w),c in L:
        d=C.get((n,w//2)); 
        if d: one.append(at(d,56,"s"))
    print(kind,len(L),"1x file q56 score on 1x screen, median",round(st.median(one),1))
    for q in (56,50,46,42,38,34,30,26): print(f"  2x file q{q}: bytes {st.median([by(c,q)/by(c,56) for _,c in L]):.2f}  native {st.median([at(c,q,'s') for _,c in L]):.1f}  seen-at-half {st.median([at(c,q,'h') for _,c in L]):.1f} (min {min(at(c,q,'h') for _,c in L):.1f})")
    for k in (.875,.75,.625,.5): print(f"  {2*k}x file q56: bytes {st.median([c['sc'][k][0]/by(c,56) for _,c in L]):.2f} native {st.median([c['sc'][k][1] for _,c in L]):.1f} half {st.median([c['sc'][k][2] for _,c in L]):.1f} | same bytes at full width: q {st.median([float(np.interp(math.log(c['sc'][k][0]),np.log(c['b']),c['q'])) for _,c in L]):.0f} native {st.median([at(c,float(np.interp(math.log(c['sc'][k][0]),np.log(c['b']),c['q'])),'s') for _,c in L]):.1f} half {st.median([at(c,float(np.interp(math.log(c['sc'][k][0]),np.log(c['b']),c['q'])),'h') for _,c in L]):.1f} wins {sum(at(c,float(np.interp(math.log(c['sc'][k][0]),np.log(c['b']),c['q'])),'s')>c['sc'][k][1] for _,c in L)}/{len(L)}")
