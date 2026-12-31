import json,re,math,collections
from shapely.geometry import *
from shapely.ops import linemerge,unary_union
from shapely.strtree import STRtree
J=lambda f:json.load(open(f)); per=shape(J("dati/per.json")); pb=per.buffer(.004); KX=math.cos(math.radians(45.4))*111320;KY=111320
L=lambda g:[s for s in(g.geoms if hasattr(g,"geoms") else [g]) if s.geom_type=="LineString" and len(s.coords)>1]
m=lambda g:sum(math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY) for s in L(g) for a,b in zip(s.coords,list(s.coords)[1:]))
src=open("build.py").read(); i=src.index("com=[]"); j=src.index("def norm(s)"); D="dati/"; kx,ky=KX,KY; _J=J; J=lambda f:json.load(open(D+f)); exec(src[i:j]); J=_J
P=J("sito/dati/punti.json"); R=[x for x in J("sito/dati/rogge.json") if not x.get("an")]
met=lambda g:__import__("shapely").transform(g,lambda c:c*[KX,KY])
G=[met(Polygon(x["g"][0]).buffer(0)) if x["k"]=="b" and x.get("g") else met(Point(x["p"])) for x in P]; T=STRtree(G)
GR=[met(MultiLineString(x["l"])) for x in R]; TR=STRtree(GR)
out=[]
for x in J("dati/percorsi.json")["elements"]:
    t=x["tags"]; n=t.get("name") or ""; ref=t.get("ref") or ""
    if re.search(r"Bicipolitana|Sistema Solare|Linea 5|Muzza|Lambro|Martesana|Laghi Sud|Rimembranze|Dopolavoro|San Pietro|Romilli",n): continue
    ws=[LineString([(p["lon"],p["lat"]) for p in q["geometry"] if p]) for q in x["members"] if q["type"]=="way" and q.get("geometry") and sum(1 for p in q["geometry"] if p)>1]
    if not ws: continue
    u=unary_union(ws); g=u.intersection(pb); g=linemerge(g) if g.geom_type=="MultiLineString" else g; km=m(g)/1000
    if km<1: print("fuori",n or ref,round(km,1)); continue
    pie=t["route"] in("hiking","foot","walking")
    fr=lambda k:re.sub(r"\s*\((?!Pandino|Palazzo|Crespi|Spino)[^)]*\)","",t.get(k) or "").strip()
    if pie and not n: n=f"Sentiero {ref}"+(f", {fr('from').split(',')[0]} – {fr('to').split(',')[0]}" if fr("from") and fr("to") else "")
    elif pie and ref: n=f"Sentiero {ref}, {n}"
    if not n: n=f"Ciclabile {ref}"+(", Capralba – Crema" if ref=="CR05" else "")
    n=n.replace("Iitinerario","Itinerario").replace(" - Ciclo-Turismo Parco del Serio",", Parco del Serio")
    if re.fullmatch(r"\d[SD]X, Parco del Serio",n): n="Percorso "+n
    gm=met(g); vi=collections.defaultdict(list)
    for i in T.query(gm.buffer(200)):
        d=G[i].distance(gm); k=P[i]["k"]
        if d<=(200 if k=="f" else 100 if k in "cb" else 80): vi[k].append((gm.project(Point(G[i].centroid)) if gm.geom_type=="LineString" else 0,P[i]["id"]))
    rg=[R[i]["n"] for i in TR.query(gm.buffer(20)) if GR[i].distance(gm)<20]
    co=[c for c,_ in collections.Counter(comune((s.interpolate(f,normalized=True).x,s.interpolate(f,normalized=True).y)) for s in L(g) for f in(.05,.35,.65,.95)).most_common() if c]
    big=max(L(g),key=lambda s:s.length); p=big.interpolate(.5,normalized=True); w=t.get("website") or ""
    d=dict(id=f"s{x['id']}",k="s" if pie else "w",n=n,rf=ref or None,p=[round(p.x,5),round(p.y,5)],c=co[0] if co else "",cc=", ".join(co) if len(co)>1 else None,km=round(km,1),cu=t.get("operator") if t.get("operator") and "Comune" not in t["operator"] else ("CAI Crema" if "caicrema" in w else None),w=w if w.startswith("https://") else None,da=None,
      dove=" – ".join(filter(None,[t.get("from"),t.get("to")])) or None,vf=[i for _,i in sorted(vi["f"])],vl=[i for _,i in sorted(vi["l"])],vc=[i for _,i in sorted(vi["c"])],vb=[i for _,i in sorted(vi["b"])],vr=sorted(set(rg)),l=[[[round(a,5),round(b,5)] for a,b in s.simplify(.00004).coords] for s in L(g)])
    out.append({k:v for k,v in d.items() if v not in(None,"",[])})
out.sort(key=lambda x:(x["k"],x["n"]))
for x in out: print(x["k"],x["n"],"|",x["km"],"km | font",len(x.get("vf",[])),"luoghi",len(x.get("vl",[])),"casc",len(x.get("vc",[])),"boschi",len(x.get("vb",[])),"rogge",len(x.get("vr",[])),"|",x.get("cu"))
cy=unary_union([LineString([(p["lon"],p["lat"]) for p in x["geometry"]]) for x in J("dati/ciclabili.json")["elements"] if len(x.get("geometry") or [])>1]).intersection(per.buffer(.0022)); cy=linemerge(cy)
allv=unary_union([LineString(s) for x in out for s in x["l"]]).buffer(.0001)
pi=[[[round(a,5),round(b,5)] for a,b in s.simplify(.00005).coords] for s in L(cy) if m(s)>60]
print("piste",len(pi),"km",round(sum(m(s) for s in L(cy))/1000)); tot=lambda k:round(m(unary_union([LineString(s) for x in out if x["k"]==k for s in x["l"]]))/1000)
print("km unici a piedi",tot("s"),"bici",tot("w"),len(out))
fu={i for x in out for i in x.get("vf",[])}; print("fontanili raggiunti",len(fu),"solo tuoi",sum(1 for x in P if x["id"] in fu and x.get("solo")))
open("sito/dati/percorsi.json","w").write('{"piste":'+json.dumps(pi,separators=(",",":"))+',\n"percorsi":[\n'+",\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in out)+"\n]}")
