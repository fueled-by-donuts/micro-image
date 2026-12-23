"""score.py  Decode (sharp 0.35.3) and score every unscored /w/out/*/*.avif against its reference. Appends to /w/out/scores.tsv."""
import os,glob,subprocess,re,json
REFS=__import__("os").environ.get("REFS","/w/refs");OUT=__import__("os").environ.get("OUT","/w/out")
from concurrent.futures import ThreadPoolExecutor
T='/w/src-lib/libjxl/build/tools/'
S=OUT+'/scores.tsv'
done=set(l.split('\t')[0] for l in open(S)) if os.path.exists(S) else set()
todo=[f for f in sorted(glob.glob(OUT+'/*/*.avif')) if f[len(OUT)+1:] not in done]
def one(chunk):
    js='const s=require("/w/sharp/node_modules/sharp");s.concurrency(1);(async()=>{for(const f of JSON.parse(process.argv[1]))await s(f).removeAlpha().toColourspace("srgb").png({compressionLevel:1}).toFile(f+".png")})()'
    subprocess.run(['node','-e',js,json.dumps(chunk)],check=True)
    for f in chunk:
        ref=REFS+'/'+re.sub(r'-q\d+\.avif$','',os.path.basename(f))+'.png'
        a=subprocess.run([T+'ssimulacra2',ref,f+'.png'],capture_output=True,text=True).stdout.strip()
        b=subprocess.run([T+'butteraugli_main',ref,f+'.png'],capture_output=True,text=True).stdout
        m=re.search(r'3-norm: ([\d.]+)',b)
        open(S,'a').write(f'{f[len(OUT)+1:]}\t{a}\t{m.group(1) if m else "nan"}\n');os.remove(f+'.png')
with ThreadPoolExecutor(4) as p:list(p.map(one,[todo[i:i+10] for i in range(0,len(todo),10)]))
print('SCOREDONE',len(todo))
