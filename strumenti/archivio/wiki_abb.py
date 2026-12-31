import json,re,math,subprocess,time,difflib,unicodedata,urllib.parse as U,os,collections
P=json.load(open("sito/dati/punti.json"))+json.load(open("sito/dati/rogge.json"))
kx=math.cos(math.radians(45.4))*111320
o={}
for b in json.load(open("fonti/wd.json"))["results"]["bindings"]:
    x,y=map(float,b["c"]["value"][6:-1].split()); q=b["i"]["value"].split("/")[-1]
    e=o.setdefault(q,dict(q=q,n=b["iLabel"]["value"],p=(x,y),t=[],img=b.get("img",{}).get("value"),art=b.get("art",{}).get("value"))); e["t"].append(b.get("tLabel",{}).get("value") or "")
def nz(s):
    s=unicodedata.normalize("NFD",s.lower().replace("’","'")); s="".join(c if c.isalnum() else " " for c in s if not unicodedata.combining(c))
    return [w for w in s.split() if w not in("chiesa","di","del","della","dei","degli","delle","e","il","la","le","lo","s","ss","san","santa","santi","sant","beata","vergine","maria","ex","parrocchiale","vescovo","martire","martiri","apostolo","apostoli","abate","oratorio","santuario","palazzo","villa","castello","torre","roggia","fontanile","cascina","detta","complesso")]
G={"chiesa":("Chiesa","Oratorio","Cappella","Convento","Monastero"),"oratorio":("Chiesa","Oratorio","Cappella"),"santuario":("Chiesa","Oratorio"),"convento":("Convento","Chiesa","Monastero"),"abbazia":("Chiesa","Monastero","Convento"),"cappella":("Cappella","Chiesa"),"palazzo":("Palazzo","Villa","Palazzo fortificato"),"villa":("Villa","Palazzo"),"castello":("Castello","Casaforte"),"casaforte":("Casaforte","Torre","Castello"),"torre":("Torre",),"porta cittadina":("Porta","Mura"),"risorgiva":("f",),"corso d'acqua":("r",),"canale d'irrigazione":("r",),"flusso d'acqua":("r",),"fiume":("r",),"cascina":("c",)}
M={}
for x in P:
    if x.get("an") or x["k"]=="b": continue
    typ=x.get("t") if x["k"]=="l" else x["k"]; best=None
    for e in o.values():
        if not any(typ in v for t in e["t"] for k,v in G.items() if k in t): continue
        d=math.hypot((x["p"][0]-e["p"][0])*kx,(x["p"][1]-e["p"][1])*111320); A,B=set(nz(x["n"])),set(nz(e["n"])); s=len(A&B)/max(1,min(len(A),len(B))) if A and B else 0
        if x["k"]=="r":
            if A!=B: continue
            sc=0
        elif d<45 or(d<350 and s>=.99) or(d<120 and s>.4): sc=d-300*s
        else: continue
        if best is None or sc<best[0]: best=(sc,e["q"])
    if best: M[x["id"]]=best[1]
print("abbinati",len(M),collections.Counter(next(x for x in P if x["id"]==i).get("t") for i in M))
json.dump(dict(M=M,o={q:o[q] for q in set(M.values())}),open("fonti/abb.json","w"),ensure_ascii=False)
