# Fills a 2x box with a 1x to 1.75x file at quality 56, enlarged by Pillow, and adds the scores to rows.tsv.
# Pillow and not sharp: sharp enlarges with a half-pixel shift.
#   SHARP=<path to sharp> SOURCES=<the same folders> python3 scale.py     after sweep.mjs, in the same folder
import csv,subprocess,os,json,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
JS='''const s=require(process.env.SHARP);
(async()=>{const [r,w,q,sub,o]=process.argv.slice(1);const b=await s(r).resize({width:+w}).avif({quality:+q,effort:3,chromaSubsampling:sub}).toBuffer();require("fs").writeFileSync(o+".avif",b);await s(b).removeAlpha().toColourspace("srgb").png({compressionLevel:1}).toFile(o+".png")})()'''
R=[r for r in csv.DictReader(open("rows.tsv"),delimiter="\t")]
keep=[r for r in R if r["mode"]=="full"]
todo=[dict(r,mode=f"scale{k}") for r in keep if r["q"]=="56" and int(r["width"])>=800 for k in (.5,.625,.75,.875)]
sc=lambda a,b:float(subprocess.run(["ssimulacra2",a,b],capture_output=True,text=True,check=True).stdout.split()[-1])
def f(r):
    k=float(r["mode"][5:]);w=int(r["width"]);ref=f"w/{r['image']}-{w}.png";o=f"w/{r['image']}-{w}-k{k}"
    sub="4:4:4" if (r["image"] in S444) else "4:2:0"; q=56-(sub=="4:4:4")
    subprocess.run(["node","-e",JS,ref,str(round(w*k)),str(q),sub,o],check=True)
    im=Image.open(ref);u=Image.open(o+".png").convert("RGB").resize(im.size,Image.BICUBIC);u.save(o+"u.png")
    h=(im.width//2,im.height//2);im.convert("RGB").resize(h,Image.BOX).save(o+"rh.png");u.resize(h,Image.BOX).save(o+"uh.png")
    r=dict(r,bytes=os.path.getsize(o+".avif"),score=sc(ref,o+"u.png"),half=sc(o+"rh.png",o+"uh.png"))
    for e in (".avif",".png","u.png","rh.png","uh.png"): os.remove(o+e)
    return r
META='const s=require(process.env.SHARP),fs=require("fs");(async()=>{for(const d of process.env.SOURCES.split(","))for(const f of fs.readdirSync(d)){if(!/\\.(jpg|png)$/.test(f))continue;const m=await s(d+"/"+f).metadata();if(m.chromaSubsampling!=="4:2:0")console.log(f.split(".")[0])}})()'
S444=set(subprocess.run(["node","-e",META],capture_output=True,text=True,check=True).stdout.split())
with ThreadPoolExecutor(7) as p: new=list(p.map(f,todo))
with open("rows.tsv","w") as g:
    c=list(R[0]);g.write("\t".join(c)+"\n")
    for r in sorted(keep+new,key=lambda r:(r["image"],int(r["width"]),r["mode"],int(r["q"]))): g.write("\t".join(str(r[x]) for x in c)+"\n")
