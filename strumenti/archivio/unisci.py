import json,math,subprocess,io,os,glob,shutil,collections,concurrent.futures as cf
from PIL import Image
exec(open("foto.py").read().split("jobs=[]")[0])
T=json.load(open("sito/dati/foto.json")); os.makedirs("sito/f",exist_ok=True); need=set()
for L,v in T.items():
    for t in v: x,y=map(int,t.split("_")); need.add((int(L),x//2,y//2))
print(collections.Counter(n[0] for n in need))
def tile(k,L,x,y):
    p=f"sito/foto/{k}/{L}/{x}_{y}.jpg"
    if os.path.exists(p): return Image.open(p)
    s=2*R/2**(L-2);b=(-R+x*s,R-(y+1)*s,-R+(x+1)*s,R-y*s)
    for t in range(4):
        r=subprocess.run(["curl","-s","-m","120","-G",U[k],"--data-urlencode","bbox=%f,%f,%f,%f"%b,"--data","bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image"],capture_output=True).stdout
        try: im=Image.open(io.BytesIO(r)); im.load(); return im
        except Exception: pass
    print("KO",k,L,x,y); return Image.new("RGB",(1024,1024),"#888")
def go(a):
    k,L,X,Y=a; m="L" if k=="54" else "RGB"; o=Image.new(m,(2048,2048)); 
    for i in(0,1):
        for j in(0,1): o.paste(tile(k,L,2*X+i,2*Y+j).convert(m),(i*1024,j*1024))
    p=f"sito/f/{k}-{L}-{X}_{Y}.jpg"; o.save(p,quality=46 if k=="54" else 54,optimize=True,progressive=True); return k,os.path.getsize(p)
S=collections.Counter()
with cf.ThreadPoolExecutor(5) as ex:
    for k,s in ex.map(go,[(k,)+n for k in U for n in sorted(need)]): S[k]+=s
print({k:round(v/1e6,1) for k,v in S.items()},len(need)*2)
json.dump({str(L):sorted(f"{x}_{y}" for l,x,y in need if l==L) for L in(12,14,16)},open("sito/dati/foto.json","w"),separators=(",",":"))
shutil.move("sito/foto","foto_orig")
