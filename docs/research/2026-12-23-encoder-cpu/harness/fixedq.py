"""fixedq.py  What a visitor gets if only the encoder changes: libaom main against sharp 0.35.3, both at speed 6, q50. Reads REFS and OUT."""
import os
REFS=os.environ.get('REFS','/w/refs');OUT=os.environ.get('OUT','/w/out')
sc={l.split('\t')[0]:tuple(map(float,l.split('\t')[1:])) for l in open(OUT+'/scores.tsv')}
print('image | bytes sharp | bytes aom main | SSIMULACRA2 sharp | main | butteraugli 3-norm sharp | main')
A=[]
for l in open(REFS+'/list.tsv'):
    n=l.split()[0];a,b=f'sharp/{n}-q50.avif',f'aommain-s6-iq/{n}-q50.avif'
    x,y=os.path.getsize(f'{OUT}/{a}'),os.path.getsize(f'{OUT}/{b}');A.append((x,y,*sc[a],*sc[b]))
    print(f'{n} | {x} | {y} | {sc[a][0]:.2f} | {sc[b][0]:.2f} | {sc[a][1]:.3f} | {sc[b][1]:.3f}')
n=len(A);print(f"all | {sum(a[0] for a in A)} | {sum(a[1] for a in A)} | {sum(a[2] for a in A)/n:.2f} | {sum(a[4] for a in A)/n:.2f} | {sum(a[3] for a in A)/n:.3f} | {sum(a[5] for a in A)/n:.3f}")
