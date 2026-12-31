import json,re,math,collections,unicodedata,hashlib
from shapely.geometry import *
from shapely.ops import linemerge,unary_union,nearest_points
from shapely.strtree import STRtree
from shapely import prepare
J=lambda f:json.load(open("dati/"+f))
per=shape(J("per.json")); pb=per.buffer(.0022); KX=math.cos(math.radians(45.4))*111320;KY=111320
def m(g):  # in metri
    return sum(math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY) for s in(g.geoms if hasattr(g,"geoms") else [g]) if s.geom_type=="LineString" for a,b in zip(s.coords,list(s.coords)[1:]))
def lines(g): return [s for s in(g.geoms if hasattr(g,"geoms") else [g]) if s.geom_type=="LineString" and len(s.coords)>1]
def nrm(s):
    s=re.sub(r"\([^)]*\)"," ",s or "") if re.sub(r"\([^)]*\)","",s or "").strip() else s
    s=unicodedata.normalize("NFD",(s or "").lower()); s="".join(c if c.isalnum() else " " for c in s if not unicodedata.combining(c))
    return " ".join(w for w in s.split() if w not in("roggia","rogge","cavo","canale","fontanile","fontana","font","colatore","colo","ramo","principale","derivatore","scolmatore","scaricatore","torrente","rio","fosso","naviglio","fiume","di","del","della","dei","delle","la","il","lo","e","sue","diramazioni","o","ex") and not w.isdigit())
def tit(s):
    s=re.sub(r"\s+"," ",(s or "").strip(" -_"))
    s=re.sub(r"\s+\d{3}-\d{3}\b","",s); s=re.sub(r"^FONT\.\s*","Fontanile ",s,flags=re.I)
    s=re.sub(r"\s*\((?:\d{3}-\d{3}|[A-Za-z]{1,2}\d+)\)","",s)
    s=re.sub(r"\s+[oO]\s+Rio Tormo|\s+O RIO TORMO","",s)
    if s.isupper() or s.islower() or s.startswith("FOSSO"): s=s.title()
    s=re.sub(r"\bIi\b","II",s)
    s=re.sub(r"'([A-Z])",lambda k:"'"+k[1].upper(),s)
    for a in("Di","Del","Della","Dei","Delle","Da","E","O","In","Al","Alla","A","Sue","Diramazioni","Ramo"): s=re.sub(rf"(?<=\s){a}(?=\s|$)",a.lower(),s)
    return re.sub(r"(?<=\s)D'",lambda k:"d'",s)
vuoto=lambda s:not s or not nrm(s) and not re.search("vacchelli",s or "",re.I) or bool(re.search(r"valorizz|non dispon|senza nome|innominat|sconosc|^n\.?d|anonim|privo",s or "",re.I)) or bool(re.fullmatch(r"[\W\d_a-z]{0,2}",s or ""))
SRC=[]
def add(src,x,n,**k):
    for p in x:
        if len(p)>1:
            l=LineString(p)
            if l.intersects(pb):
                for s in lines(l.intersection(pb)): SRC.append((src,None if vuoto(n) else n,s,k))
fu=lambda f:{"PREVALENTEMENTE IRRIGUO":"Soprattutto irrigua","IRRIGUO":"Irrigua","IRRIGUA":"Irrigua","PROMISCUO":"Irrigua e di scolo","PROMISCUA":"Irrigua e di scolo","DI BONIFICA":"Di bonifica","BONIFICA":"Di bonifica","PREVALENTEMENTE DI BONIFICA":"Soprattutto di bonifica","COLO":"Di scolo"}.get((f or "").upper(), (f or "").capitalize() if f and "NON" not in f.upper() else None)
ge=lambda g:None if not g or re.search("VALORIZZ|ALTRO CONSORZIO",g.upper()) else re.sub(r"\bDi\b","di",g.title()).replace("Consorzio di Bonifica","Consorzio di bonifica")
for f in J("r_rib.json"): a=f["attributes"]; add("rib",f["geometry"]["paths"],a["NOME_C_ACQ"],fu=fu(a["FUNZIONE"]),ge=ge(a["GESTIONE"]))
for f in J("r_rip.json"): a=f["attributes"]; add("rip",f["geometry"]["paths"],((a["TIPOLOGIA_CORSO_ACQUA"] or "").strip("() ")+" "+(a["NOME_PRINCIPALE_CORSO_ACQUA"] or "")).strip())
for f in J("r_sib.json"): a=f["attributes"]; add("sib",f["geometry"]["paths"],a["NOME_CANALE"],fu=fu(a["FUNZIONE"]),ge=ge(a["GESTORE"]))
for f in J("r_rim.json"): add("rim",f["geometry"]["paths"],f["attributes"].get("NOME_RIM"))
for x in J("acque_osm.json")["elements"]:
    t=x["tags"]
    if t.get("name") or t["waterway"]!="drain": add("osm",[[(p["lon"],p["lat"]) for p in x["geometry"]]],t.get("name") or t.get("alt_name"),nl=t.get("loc_name"))
print(collections.Counter((s,bool(n)) for s,n,_,_ in SRC))
fium=unary_union([LineString([(p["lon"],p["lat"]) for p in x["geometry"]]) for x in J("fiumi.json")["elements"] if x["tags"].get("name") in("Adda","Serio")]).buffer(.0004)
# nome completo di prefisso, se un'altra fonte lo riporta
pref={}
for s,n,_,_ in SRC:
    if n and re.match(r"(roggia|cavo|canale|colatore|fontanile|fontana|naviglio|torrente|rio|scolmatore|derivatore|fosso|colo)\b",n,re.I): pref.setdefault(nrm(n),collections.Counter())[re.match(r"\w+",n)[0].title()]+=1
def full(n):
    t=tit(n)
    if re.match(r"(roggia|roggi|cavo|canale|colatore|fontanile|fontana|naviglio|torrente|rio|scolmatore|derivatore|fosso|colo|fiume|ramo|bocchello|scaricatore|acqua|tormo|serio)\b",t,re.I): return t
    p=pref.get(nrm(n)); return (p.most_common(1)[0][0]+" "+t) if p else t
order={"rib":0,"sib":1,"rip":2,"rim":3,"osm":4}
SRC.sort(key=lambda r:(r[1] is None,order[r[0]]))
W=.00017 # circa 15 m
acc=[];TREE=None;buf=[]
def flush(batch):
    global TREE,buf
    buf+= [g.buffer(W) for g in batch]; TREE=STRtree(buf) if buf else None
import itertools
for key,grp in itertools.groupby(SRC,key=lambda r:(r[1] is None,order[r[0]])):
    nuovo=[]
    for s,n,g,k in grp:
        r=g.difference(fium)
        if TREE is not None and not r.is_empty:
            ix=TREE.query(r)
            if len(ix): r=r.difference(unary_union([buf[i] for i in ix]))
        for l in lines(linemerge(r) if r.geom_type=="MultiLineString" else r):
            L=m(l)
            if L>=(60 if n else 90) or (L>=.8*m(g) and L>25): acc.append([s,n,l,k]); nuovo.append(l)
    flush(nuovo); print(key,"tratti",len(nuovo),"km",round(sum(map(m,nuovo))/1000))
# raggruppa per nome e vicinanza
G=collections.defaultdict(list)
for a in acc:
    if a[1]: G[' '.join(dict.fromkeys(nrm(a[1]).split())) or a[1].lower()].append(a)
R=[]
for key,l in G.items():
    cl=[]
    for a in l:
        b=a[2].buffer(.006 if key in("sopra","sotto","mezzo","nuova","nuovo","vecchia","bosco","mulino","molino","comuna","") else .025); hit=[c for c in cl if any(b.intersects(x[2]) for x in c)]
        n=[a]+[x for c in hit for x in c]; cl=[c for c in cl if c not in hit]+[n]
    for c in cl:
        if re.fullmatch(r"(adda|serio)",key): continue
        nm=collections.Counter(); 
        for x in c: nm[full(x[1])]+=m(x[2])
        n=nm.most_common(1)[0][0]; n='Tormo' if set(key.split())=={'tormo'} else n; pick=lambda k:next(iter([v for v,_ in collections.Counter(x[3].get(k) for x in c if x[3].get(k)).most_common(1)]),None)
        g=unary_union([x[2] for x in c]); g=linemerge(g) if g.geom_type=="MultiLineString" else g
        R.append(dict(n=n,g=g,km=m(g)/1000,fu=pick("fu"),ge=pick("ge"),n2=pick("nl"),s=sorted({x[0] for x in c})))
an=unary_union([a[2] for a in acc if not a[1]]); an=linemerge(an) if an.geom_type=="MultiLineString" else an
for l in lines(an):
    if m(l)>=120: R.append(dict(n="Roggia senza nome",g=l,km=m(l)/1000,an=1))
R=[r for r in R if r["km"]>=.1]
base=J("../sito/dati/punti.json"); 
src=open("build.py").read(); i=src.index("com=[]"); j=src.index("def norm(s)")
kx,ky=KX,KY; exec(src[i:j])
T=lambda n:next((v for k,v in {"roggia":"Roggia","canale":"Canale","naviglio":"Naviglio","colatore":"Colatore","colo":"Colatore","fontanile":"Asta di fontanile","fontana":"Asta di fontanile","cavo":"Cavo","torrente":"Torrente","tormo":"Fiume"}.items() if n.lower().startswith(k)),"Corso d'acqua")
out=[];ids=collections.Counter()
for r in sorted(R,key=lambda r:(bool(r.get("an")),-r["km"])):
    g=r["g"].simplify(.00004); ls=[[[round(a,5),round(b,5)] for a,b in s.coords] for s in lines(g)]; ls=[l for l in ls if len(l)>1]
    if not ls: continue
    big=max(lines(r["g"]),key=lambda s:s.length); p=big.interpolate(.5,normalized=True)
    co=collections.Counter()
    for s in lines(r["g"]):
        for f_ in(.1,.5,.9): 
            q=s.interpolate(f_,normalized=True); co[comune((q.x,q.y))]+=s.length
    cs=[c for c,_ in co.most_common() if c]
    id="r"+hashlib.md5(f"{nrm(r['n'])}|{p.x:.3f}|{p.y:.3f}".encode()).hexdigest()[:8]; ids[id]+=1
    if ids[id]>1: id+=f"-{ids[id]}"
    x=dict(id=id,k="r",t="Roggia" if r.get("an") else T(r["n"]),n=r["n"],n2=r.get("n2"),p=[round(p.x,5),round(p.y,5)],c=cs[0] if cs else "",cc=", ".join(cs) if len(cs)>1 else None,km=round(r["km"],1) or .1,fu=r.get("fu"),ge=r.get("ge"),an=r.get("an"),l=ls)
    out.append({k:v for k,v in x.items() if v not in(None,"")})
open("sito/dati/rogge.json","w").write("[\n"+",\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in out)+"\n]")
N=[x for x in out if not x.get("an")]
print("ROGGE con nome",len(N),round(sum(x["km"] for x in N)),"km | senza nome",len(out)-len(N),round(sum(x["km"] for x in out if x.get("an"))),"km")
print([(x["n"],x["t"],x["km"]) for x in N[:45]]); print(collections.Counter(x["t"] for x in N)); print("corte",[(x["n"],x["km"]) for x in N[-25:]])
print([x["n"] for x in N if x["t"]=="Corso d'acqua"][:80])
# roggia piu vicina ai fontanili
tr=STRtree([r["g"] for r in R if not r.get("an")]); RN=[r for r in R if not r.get("an")]; c=0
for x in base:
    x.pop("rg",None)
    if x["k"]!="f": continue
    q=Point(x["p"]); i=tr.nearest(q); a=nearest_points(RN[i]["g"],q)[0]; d=math.hypot((a.x-q.x)*KX,(a.y-q.y)*KY)
    if d<150: x["rg"]=RN[i]["n"]; c+=1
print("fontanili con roggia entro 150 m",c)
open("sito/dati/punti.json","w").write("[\n"+",\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in base)+"\n]")
