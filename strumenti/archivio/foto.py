import json,math,subprocess,io,os,sys,concurrent.futures as cf
from shapely.geometry import shape,box
from shapely.ops import transform
from PIL import Image
R=20037508.342789244
per=shape(json.load(open("dati/per.json"))).buffer(.003)
f=lambda x,y,z=None:(x*R/180, math.log(math.tan((90+y)*math.pi/360))/math.pi*R)
pm=transform(lambda x,y:tuple(zip(*[f(a,b) for a,b in zip(x,y)])) if hasattr(x,"__iter__") else f(x,y),per)
B="https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/"
U={"54":B+"Lombardia_GAI_UTM32N/MapServer/export","21":B+"Ortofoto2021/ImageServer/exportImage"}
jobs=[]
for L in(12,14,16):
    s=2*R/2**(L-2); x0,y0,x1,y1=pm.bounds
    for x in range(int((x0+R)//s),int((x1+R)//s)+1):
        for y in range(int((R-y1)//s),int((R-y0)//s)+1):
            b=(-R+x*s,R-(y+1)*s,-R+(x+1)*s,R-y*s)
            if box(*b).intersects(pm): jobs+= [(k,L,x,y,b) for k in U]
print(len(jobs))
def go(j):
    k,L,x,y,b=j; p=f"sito/foto/{k}/{L}/{x}_{y}.jpg"
    if os.path.exists(p): return 0
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for t in range(4):
        r=subprocess.run(["curl","-s","-m","120","-G",U[k],"--data-urlencode","bbox=%f,%f,%f,%f"%b,"--data","bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image"],capture_output=True).stdout
        try:
            im=Image.open(io.BytesIO(r)); im.load(); im=im.convert("L" if k=="54" else "RGB"); im.save(p,quality=52 if k=="54" else 58,optimize=True,progressive=True); return os.path.getsize(p)
        except Exception as e: pass
    print("KO",j[:4],flush=True); return 0
n=0
with cf.ThreadPoolExecutor(5) as ex:
    for i,s in enumerate(ex.map(go,jobs)):
        n+=s
        if i%40==0: print(i,round(n/1e6,1),"MB",flush=True)
print("fine",round(n/1e6,1))
json.dump({str(L):sorted({f"{x}_{y}" for k,l,x,y,b in jobs if l==L}) for L in(12,14,16)},open("sito/dati/foto.json","w"),separators=(",",":"))
