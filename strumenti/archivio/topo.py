import json,subprocess,concurrent.futures as cf
M="https://www.cartografia.servizirl.it/arcgis2/rest/services/BaseMap/dbtr/MapServer/identify"
x0,y0,x1,y1=9.44,45.24,9.74,45.545; nx,ny=8,8; O={}
def g(ij):
    i,j=ij;a,b,c,d=x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,x0+(x1-x0)*(i+1)/nx,y0+(y1-y0)*(j+1)/ny
    for _ in range(3):
        try:
            r=json.loads(subprocess.run(["curl","-s","-m","60","-G",M,"--data-urlencode","f=json","--data-urlencode",'geometry={"xmin":%f,"ymin":%f,"xmax":%f,"ymax":%f}'%(a,b,c,d),"--data","geometryType=esriGeometryEnvelope&sr=4326&layers=all:50,51&tolerance=0&returnGeometry=true&imageDisplay=600,400,96","--data-urlencode",f"mapExtent={a},{b},{c},{d}"],capture_output=True,text=True).stdout)
            return r["results"]
        except Exception as e: pass
    print("KO",ij); return []
with cf.ThreadPoolExecutor(4) as ex:
    for rs in ex.map(g,[(i,j) for i in range(nx) for j in range(ny)]):
        if len(rs)>=500: print("pieno",len(rs))
        for r in rs:
            a=r["attributes"]; O[a["OBJECTID_1"]]=dict(attributes=dict(DTIPO_CTR=a["TIPO"],NOME=a["NOME"]),geometry=r["geometry"])
json.dump(list(O.values()),open("dati/topo.json","w")); import collections; print(len(O),collections.Counter(v["attributes"]["DTIPO_CTR"] for v in O.values()))
