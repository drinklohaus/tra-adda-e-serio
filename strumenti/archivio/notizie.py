import json,re
o=json.load(open("fonti/lbc.json")); P={x["id"]:x for x in json.load(open("sito/dati/punti.json"))}
R={}
def f(t,k):
    m=re.search(r"\n\s*"+k+r":?\s*(.+?)(?=\n[^\n:]{3,45}:|\n\s*[A-ZÀÈ ,/\[\]\d\-]{8,}\n|\Z)",t,re.S); return re.sub(r"\s+"," ",m[1]).strip() if m else ""
for i,t in o.items():
    t=re.sub(r"\n\s*\n+","\n",t); N=[]
    for b in re.split(r"\n\s*NOTIZIA(?: \[\d+ / \d+\])?\s*\n",t)[1:]:
        n=re.search(r"\n\s*Notizia:?\s*(.*?)(?=\n\s*CRONOLOGIA|\n\s*[A-Z]{5,}[ A-Z]*\n)",b,re.S); n=re.sub(r"\s+"," ",n[1]).strip() if n else ""; s=f("\n"+b,"Notizia sintetica"); r=f("\n"+b,"Riferimento")
        ds=re.findall(r"Data: ([^\n]+)",b)[:2]; se=re.findall(r"Secolo: (?:sec\. )?([^\n]+)",b)[:1]; v="-".join(dict.fromkeys(ds)) or (se[0] if se else "")
        N.append(f"[{v}|{r[:28]}|{s[:40]}] {n}")
    d=re.search(r"\n\s*(?:Notizie storiche|DESCRIZIONE|Descrizione)\s*\n?(.{80,}?)(?=\n\s*[A-Z]{6,}[ A-Z]*\n)",t,re.S)
    nm=f(t,"Denominazione"); nsd=re.search(r"\n\s*NOTIZIE STORICHE\s*\n\s*Codice lingua: ITA\s*\n\s*Notizie storiche\s*\n(.*?)(?=\n\s*[A-Z]{6,}[ A-Z]*\n)",t,re.S)
    R[i]=dict(n=nm,N=N,d=re.sub(r"\s+"," ",(nsd[1] if nsd else "")).strip(),cs=f(t,"Stato di conservazione"),k=P[i]["k"],pn=P[i]["n"],c=P[i].get("c"),bib=re.findall(r"Autore: ([^\n]+)\n\s*Titolo[^\n]*: ([^\n]+)",t)[:3])
json.dump(R,open("fonti/notizie.json","w"),ensure_ascii=False)
