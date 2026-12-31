import json,re,math,collections,unicodedata,difflib,hashlib
from shapely.geometry import *
from shapely.ops import linemerge,unary_union,nearest_points,substring
from shapely.strtree import STRtree
D="dati/"; J=lambda f:json.load(open(D+f))
kx=math.cos(math.radians(45.4))*111320; ky=111320
dist=lambda a,b:math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky)
# --- perimetro
riv={}
for x in J("fiumi.json")["elements"]:
    n=x["tags"].get("name")
    if n in("Adda","Serio"): riv.setdefault(n,[]).append(LineString([(p["lon"],p["lat"]) for p in x["geometry"]]))
def main(l):
    m=linemerge(l); return max(m.geoms,key=lambda g:g.length) if hasattr(m,"geoms") else m
A,S=main(riv["Adda"]),main(riv["Serio"])
conf=Point(S.coords[-1]); cut=lambda l,p:l.project(Point(p))
nA=(9.527,45.512); nS=(9.700,45.505)
ad=substring(A,cut(A,nA),cut(A,conf)); se=substring(S,cut(S,nS),cut(S,conf))
nord=[(9.551,45.517),(9.60,45.508),(9.648,45.533),(9.688,45.533)]
per=Polygon(list(ad.coords)+list(se.coords)[::-1]+nord[::-1]).buffer(0)
if per.geom_type!="Polygon": per=max(per.geoms,key=lambda g:g.area)
km2=per.area*kx*ky/1e6; print("km2",round(km2,1),per.bounds)
perb=per.buffer(0.0022)
IN=lambda p:perb.contains(Point(p))
# --- comuni
com=[]
for r in J("comuni.json")["elements"]:
    ls=[LineString([(p["lon"],p["lat"]) for p in m["geometry"]]) for m in r["members"] if m["type"]=="way" and m.get("role") in("outer","") and m.get("geometry") and len(m["geometry"])>1]
    from shapely.ops import polygonize
    ps=list(polygonize(unary_union(ls)))
    if ps: com.append((r["tags"]["name"],unary_union(ps)))
    else: print("comune aperto",r["tags"].get("name"))
def comune(p):
    q=Point(p)
    for n,g in com:
        if g.contains(q): return n
    return ""
print("comuni",len(com))
def norm(s):
    s=unicodedata.normalize("NFD",(s or "").lower()); s="".join(c for c in s if c.isalnum() or c==" ")
    return " ".join(w for w in s.split() if w not in("cascina","cascine","cascinetta","cna","c","na","fontana","fontanile","di","del","della","la","il","lo","san","santa","s","fontanili","delle","dei","le"))
sim=lambda a,b:(lambda x,y:1.0 if x and x==y else difflib.SequenceMatcher(None,x,y).ratio() if x and y else 0)(norm(a),norm(b))
def tit(s):
    s=re.sub(r"\s+"," ",(s or "").strip())
    if not s: return s
    if s.isupper(): s=s.title()
    s=re.sub(r"'([A-Z])",lambda m:"'"+m[1],s)
    for a in("Di","Del","Della","Dei","Delle","D'","Da","E","Dell'","Con","In"): s=re.sub(rf"(?<=\s){a}(?=[\s])|(?<=\s){a}(?<=')",a.lower(),s)
    s=re.sub(r"^(C\.?na|Cna|C\.Na)\s+","Cascina ",s,flags=re.I); return s
rd=lambda p:[round(p[0],5),round(p[1],5)]
hid=lambda k,n,p:k+hashlib.md5(f"{norm(n)}|{p[0]:.4f}|{p[1]:.4f}".encode()).hexdigest()[:8]
P=[]
# --- fontanili: Regione + mappa di Alberto
reg=[]
nd=lambda v:None if v is None or str(v).strip() in("","no data","NESSUNO","NESSUNA") else str(v).strip()
low=lambda v:nd(v) and nd(v).capitalize().replace("/",", ").replace("arborea","alberi").replace("arbustiva","arbusti").replace("Arborea","Alberi").replace("Arbustiva","Arbusti").replace("erbacea","erba").replace("Erbacea","Erba")
for f in J("font.json")["features"]:
    a=f["attributes"]; p=(f["geometry"]["x"],f["geometry"]["y"])
    lk=lambda k:(a.get(k) or "").strip() if (a.get(k) or "").strip().startswith("https://") else None
    dr=(a["DATA_RILIE"] or "").strip()
    m=re.match(r"(\d\d)/(\d\d)/(\d\d)$",dr); dr=f"{m[1]}/{m[2]}/20{m[3]}" if m else dr
    d=dict(k="f",n=tit(a["NOME"]) or "Senza nome",p=p,cod=a["COD_FONTE"],st=low(a["STATO"]),dr=dr,acq=low(a["DATI_IDRO"]),lu=a["LUNG_M_"] or None,al=low(a["ALIMENT"]),ve=low(a["VEG_INTORN"]),us=low(a["DEST_ACQUA"]),ac=low(a["ACCESSO"]),nt=low(a["NOTE"]),lo=tit(a["LOCALIT"]),ft=lk("LINK_TESTA"),fa=lk("LINK_ASTA"),id="f"+str(a["COD_FONTE"]))
    reg.append(d)
mio=[]
for x in J("mymaps.json"):
    lon,lat=map(float,x["c"].split(",")[:2]); mio.append((x["n"].strip(),(lon,lat)))
print("mappa Alberto",len(mio),"nel perimetro",sum(IN(p) for _,p in mio),"| regione nel perimetro",sum(IN(r["p"]) for r in reg))
cand=[]
for i,(n,p) in enumerate(mio):
    for j,r in enumerate(reg):
        dd=dist(p,r["p"]); s=sim(n,r["n"])
        if dd<120 or(dd<450 and s>.55) or(dd<1200 and s>.85): cand.append((dd-400*s,i,j))
ui,uj=set(),set()
for _,i,j in sorted(cand):
    if i in ui or j in uj: continue
    ui.add(i);uj.add(j); reg[j]["mio"]=1
    if norm(mio[i][0])!=norm(reg[j]["n"]) and mio[i][0]: reg[j]["n2"]=mio[i][0]
print("abbinati",len(ui))
fo=[r for r in reg if IN(r["p"])]
for i,(n,p) in enumerate(mio):
    if i in ui: continue
    for r in reg:
        dd=dist(p,r["p"]); s_=max(sim(n,r["n"]),sim(n,r.get("n2","")))
        if dd<60 or(dd<300 and s_>.8): ui.add(i); r["mio"]=1; break
print("dopo doppioni",len(ui))
ex=[(n,p) for i,(n,p) in enumerate(mio) if i not in ui and IN(p)]
for n,p in ex: fo.append(dict(k="f",n=n or "Senza nome",p=p,mio=1,solo=1,id=hid("m",n,p)))
print("fontanili totali",len(fo),"solo Alberto",len(ex),"solo Regione",sum(1 for r in fo if not r.get("mio")))
P+=fo
# --- catalogo architetture
arch=[]
for a in J("arch.json"):
    try:p=(float(a["coordinata_x"]),float(a["coordinata_y"]))
    except: continue
    if IN(p): arch.append(dict(t=a.get("tipo_architettura"),n=a.get("denominazione") or "",p=p,da=a.get("datazione"),sc=a.get("stato_conserv"),us=a.get("uso_attuale"),u=(a.get("url") or "").replace("http://","https://"),comp=a.get("denominazione_bene_complesso")))
print("architetture",len(arch),collections.Counter(a["t"] for a in arch).most_common(30))
# --- cascine
cas=[]
for f in J("topo.json"):
    a=f["attributes"]
    if a["DTIPO_CTR"]!="Cascina" or not f.get("geometry") or not f["geometry"].get("points"): continue
    pt=f["geometry"]["points"]; p=(sum(q[0] for q in pt)/len(pt),sum(q[1] for q in pt)/len(pt))
    if IN(p): cas.append(dict(k="c",n=tit(a["NOME"]) or "Cascina senza nome",p=p,src="r"))
print("cascine regione",len(cas))
osm={}
for fn in("cascine1.json","cascine2.json"):
    for x in J(fn)["elements"]:
        t=x["tags"]; n=t.get("name"); c=x.get("center") or x; p=(c["lon"],c["lat"])
        if not n or not IN(p): continue
        if t.get("place") in("farm","isolated_dwelling") or re.match(r"(Cascin|Cassin|C\.na)",n): osm[(n,round(p[0],3),round(p[1],3))]=(n,p,t)
add=0
for n,p,t in osm.values():
    if t.get("amenity") or t.get("shop") : continue
    b=[c for c in cas if dist(c["p"],p)<130 or(dist(c["p"],p)<600 and sim(c["n"],n)>.75)]
    if not b: cas.append(dict(k="c",n=n,p=p,src="o")); add+=1
print("aggiunte da OSM",add,"totale",len(cas))
usa=set()
for i,a in enumerate(arch):
    if a["t"] in("cascina","casa a corte","stalla","stalla-fienile","barchessa","casale","portico","pollaio"):
        b=sorted((dist(c["p"],a["p"])-300*sim(c["n"],a["n"]),j) for j,c in enumerate(cas) if dist(c["p"],a["p"])<200 or(dist(c["p"],a["p"])<700 and sim(c["n"],a["n"])>.7))
        if b:
            c=cas[b[0][1]]
            if "u" not in c: c.update(da=a["da"],sc=a["sc"],us=a["us"],u=a["u"],cat=1)
        elif a["t"]=="cascina": cas.append(dict(k="c",n=re.sub(r" - complesso$","",a["n"]) or "Cascina",p=a["p"],src="s",da=a["da"],sc=a["sc"],us=a["us"],u=a["u"],cat=1))
        usa.add(i)
for c in cas: c["id"]=hid("c",c["n"],c["p"])
print("cascine",len(cas),"in catalogo",sum(1 for c in cas if c.get("cat")))
P+=cas
# --- luoghi: mulini, chiese, castelli, santelle, opere idrauliche
lu=[]
G={"mulino":"Mulino","chiesa":"Chiesa","oratorio":"Oratorio","cappella":"Cappella","convento":"Convento","monastero":"Monastero","castello":"Castello","torre":"Torre","casaforte":"Casaforte","villa":"Villa","palazzo":"Palazzo","palazzo fortificato":"Palazzo fortificato","filanda":"Filanda","ponte":"Ponte","mura difensive":"Mura","porta fortificata":"Porta","ghiacciaia":"Ghiacciaia","lavatoio":"Lavatoio","centrale elettrica":"Centrale elettrica","linificio e canapificio":"Linificio","caseificio":"Caseificio","diga":"Opera idraulica","impianto idrovoro":"Opera idraulica","borgo":"Borgo","acquedotto":"Acquedotto"}
for a in arch:
    if a["t"] in G: lu.append(dict(k="l",t=G[a["t"]],n=re.sub(r" - complesso$","",a["n"]) or G[a["t"]],p=a["p"],da=a["da"],sc=a["sc"],us=a["us"],u=a["u"],cat=1))
H={"wayside_shrine":"Santella","wayside_cross":"Croce","castle":"Castello","archaeological_site":"Sito archeologico","ruins":"Rudere","lavoir":"Lavatoio","manor":"Villa","palace":"Palazzo","tower":"Torre","church":"Chiesa"}
def addl(t,n,p,**k):
    if not IN(p): return
    for l in lu:
        dd=dist(l["p"],p)
        if dd<60 and l["t"]==t or dd<250 and sim(l["n"],n)>.7 or dd<45 and t in("Chiesa","Oratorio","Castello","Villa"): return
    lu.append(dict(k="l",t=t,n=n or t,p=p,**k))
for x in J("storia_osm.json")["elements"]:
    t=x["tags"]; c=x.get("center") or x
    if "lat" not in c: continue
    p=(c["lon"],c["lat"]); h=t.get("historic")
    if t.get("man_made")=="watermill" or t.get("building")=="watermill" or re.match(r"(ex )?mulino",t.get("name","").lower()) and not (t.get("amenity") or t.get("highway") or t.get("shop") or t.get("waterway")): addl("Mulino",t.get("name"),p)
    elif h in H: addl(H[h],t.get("name"),p)
    elif t.get("waterway") in("dam","weir") and t.get("name"): addl("Opera idraulica",t.get("name"),p)
for x in J("chiese.json")["elements"]:
    t=x["tags"]; c=x.get("center") or x
    if t.get("religion","christian")!="christian": continue
    addl("Chiesa",t["name"],(c["lon"],c["lat"]))
for l in lu: l["id"]=hid("l",l["t"]+l["n"],l["p"])
print("luoghi",len(lu),collections.Counter(l["t"] for l in lu).most_common())
P+=lu
# --- boschi
bo=[]
PR={"Querco-carpineto":1,"Querceto di farnia":1,"Alneto di ontano nero":1}
for b in J("boschi_rl.json"):
    try: g=Polygon(b["g"][0],b["g"][1:]).buffer(0)
    except Exception: continue
    if g.is_empty or not perb.intersects(g): continue
    if not perb.contains(g.representative_point()): continue
    ha=g.area*kx*ky/1e4
    if ha<.25: continue
    bo.append([b["t"],g,ha])
print("poligoni bosco",len(bo),round(sum(b[2] for b in bo)),"ha")
# unisci poligoni contigui dello stesso tipo
B=[]
for t in {b[0] for b in bo}:
    u=unary_union([b[1].buffer(.00006) for b in bo if b[0]==t]).buffer(-.00006)
    for g in(u.geoms if hasattr(u,"geoms") else [u]):
        ha=g.area*kx*ky/1e4
        if ha>=.3: B.append((t,g,ha))
ex_=[(f["attributes"].get("NOME_MN"),Polygon(f["g"][0])) if False else None for f in []]
os_n=[]
for x in J("boschi_osm.json")["elements"]:
    if x["tags"].get("name") and x.get("geometry") and len(x["geometry"])>3: os_n.append((x["tags"]["name"],Polygon([(q["lon"],q["lat"]) for q in x["geometry"]]).buffer(0)))
bosch=[]
for t,g,ha in B:
    c=g.representative_point(); p=(c.x,c.y); nm=next((n for n,q in os_n if q.intersects(g) and q.intersection(g).area>.3*g.area),None)
    s=g.simplify(.00005)
    rings=[[rd(q) for q in s.exterior.coords]] if s.geom_type=="Polygon" else [[rd(q) for q in max(s.geoms,key=lambda z:z.area).exterior.coords]]
    bosch.append(dict(k="b",t=t,n=nm or f"{t}",p=p,ha=round(ha,1),pr=PR.get(t,0),g=rings,id=hid("b",t,p)))
print("boschi",len(bosch),collections.Counter(b["t"] for b in bosch).most_common(),"ha pregiati",round(sum(b["ha"] for b in bosch if b["pr"]),1),"ha tot",round(sum(b["ha"] for b in bosch)))
print("nomi bosco",[b["n"] for b in bosch if b["n"]!=b["t"]][:40])
P+=bosch
for x in P: x["c"]=comune(x["p"]); x["p"]=rd(x["p"])
ids=collections.Counter(x["id"] for x in P); dup=[i for i,c in ids.items() if c>1]; print("id doppi",len(dup))
seen=collections.Counter()
for x in P:
    if ids[x["id"]]>1: seen[x["id"]]+=1; x["id"]+=f"-{seen[x['id']]}" if seen[x["id"]]>1 else ""
P=[{k:v for k,v in x.items() if v not in(None,"",0)} for x in P]
print("comuni dei punti",collections.Counter(x.get("c") for x in P if x["k"]=="f").most_common(50))
# --- sfondo
def clip(l,tol):
    g=l.intersection(per.buffer(.012)).simplify(tol); return [[rd(q) for q in s.coords] for s in(g.geoms if hasattr(g,"geoms") else [g]) if s.geom_type=="LineString" and len(s.coords)>1]
base=dict(per=[rd(q) for q in per.simplify(.00008).exterior.coords],fiumi=[],rogge=[],strade=[],ferrovie=[],comuni=[],parchi=[],centri=[])
g=collections.defaultdict(list)
for x in J("fiumi.json")["elements"]: g[x["tags"].get("name","")].append(LineString([(p["lon"],p["lat"]) for p in x["geometry"]]))
for n,l in g.items():
    if n=="Roggia Murata": continue
    c=clip(unary_union(l) if len(l)==1 else linemerge(l),.00005)
    if c: base["fiumi"].append(dict(n=n,l=c))
g=collections.defaultdict(list)
for x in J("rogge_osm.json")["elements"]:
    if x.get("geometry"): g[x["tags"]["name"]].append(LineString([(p["lon"],p["lat"]) for p in x["geometry"]]))
for n,l in g.items():
    m=linemerge(l) if len(l)>1 else l[0]
    c=[]
    for q in(m.geoms if hasattr(m,"geoms") else [m]):
        q=q.intersection(perb).simplify(.00008)
        for s in(q.geoms if hasattr(q,"geoms") else [q]):
            if s.geom_type=="LineString" and len(s.coords)>1: c.append([rd(z) for z in s.coords])
    if c: base["rogge"].append(dict(n=n,l=c))
for x in J("strade.json")["elements"]:
    c=clip(LineString([(p["lon"],p["lat"]) for p in x["geometry"]]),.0001)
    if c: base["strade"].append([1 if x["tags"]["highway"] in("motorway","trunk","primary") else 2,c])
for x in J("ferrovie.json")["elements"]: base["ferrovie"]+=clip(LineString([(p["lon"],p["lat"]) for p in x["geometry"]]),.0001)
for n,q in com:
    if q.intersects(per):
        b=q.boundary; base["comuni"]+=clip(b,.0002)
for f in J("topo.json"):
    a=f["attributes"]
    if a["DTIPO_CTR"]=="Comune" and f.get("geometry",{}).get("points"):
        pt=f["geometry"]["points"][0]
        if per.buffer(.01).contains(Point(pt)): base["centri"].append([tit(a["NOME"]),rd(pt)])
nm=lambda a:a.get("NOME_MN") or a.get("NOME_RS") or a.get("NOME_PA") or a.get("NOME_PLIS")
sn=set()
for f in J("protette.json"):
    n=nm(f["a"])
    if not n or not f["g"]: continue
    q=unary_union([Polygon(r).buffer(0) for r in f["g"] if len(r)>3])
    if not q.intersects(per) or n in("Parco Agricolo Sud Milano","Parco dell'Adda Nord"): continue
    q=q.simplify(.0001); base["parchi"].append(dict(n="El Buschett" if n=="EL BUSCHETT" else n,l=f["l"],g=[[rd(z) for z in s.exterior.coords] for s in(q.geoms if hasattr(q,"geoms") else [q])]))
print("parchi",[(p["n"],p["l"]) for p in base["parchi"]]); print("centri",len(base["centri"]),"rogge",len(base["rogge"]))
json.dump(P,open("sito/dati/punti.json","w"),ensure_ascii=False,separators=(",",":"))
open("sito/dati/punti.json","w").write("[\n"+",\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in P)+"\n]")
open("sito/dati/base.json","w").write(json.dumps(base,ensure_ascii=False,separators=(",",":")))
json.dump(mapping(per),open("dati/per.json","w"))
print(collections.Counter(x["k"] for x in P))
