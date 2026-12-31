import json,re,glob,os
import testi_a,testi_b,testi_c
T={**testi_a.T,**testi_b.T,**testi_c.T}
P={x["id"]:x for f in("punti.json","rogge.json") for x in json.load(open("sito/dati/"+f))}
A=json.load(open("fonti/abb.json")); R=json.load(open("fonti/notizie.json"))
W={v["t"]:v for v in json.load(open("fonti/wiki_raw.json")).values()}
M=dict(A["M"]); M.pop("r98aba8e0",None)
wq=lambda i:(A["o"].get(M.get(i),{}) or {}).get("art")
xt={"r1719b194":["https://it.wikipedia.org/wiki/Rino_(roggia)"],"rd18183d8":["https://it.wikipedia.org/wiki/Canale_Vacchelli","https://it.wikipedia.org/wiki/Moso_(Crema)"],"re444b7d7":["https://it.wikipedia.org/wiki/Roggia_Acqua_Rossa"],"l24534d55":["https://it.wikipedia.org/wiki/Riserva_naturale_Palata_Menasciutto"],"lbce966f9":["https://it.wikipedia.org/wiki/Duomo_di_Crema"],"l792aa90c":["https://it.wikipedia.org/wiki/Santuario_di_Santa_Maria_della_Croce"],"l7c7ee88a":["https://it.wikipedia.org/wiki/Pieve_di_Palazzo_Pignano","https://it.wikipedia.org/wiki/Duomo_di_Crema"],"r1f54ccb1":["https://it.wikipedia.org/wiki/Parco_del_Fiume_Tormo"],"c2d419fa4":["https://it.wikipedia.org/wiki/Lago_Gerundo"],"led4f21df":["https://it.wikipedia.org/wiki/Moso_(Crema)"],"lff291a76":["https://it.wikipedia.org/wiki/Santuario_di_Santa_Maria_del_Fonte_presso_Caravaggio"]}
adf={"f679":"el-ri","mf5ca1b92":"laghet","m2c2333a5":"naval","mde011667":"scomparso","f641":"fracavalla","f808":"bus-de-valent","f811":"buschett","f809":"fasola","f810":"falcona","f652":"smerdarolo","f814":"valle-dellorto","f813":"doverola","m101e9931":"san-rocco","m1953efac":"pomina","m7de0e520":"monasterolo","m56b46683":"cantoniera","m0dafa03f":"cantoniera","f640":"alipranda","f642":"i-fontanili","la6c43412":"el-ri","f812":"stella","m738c00ab":"gina"}
O={}
for i in set(T)|set(adf):
    F=[];x=P[i]
    for u in ([wq(i)] if wq(i) else [])+xt.get(i,[]):
        if u not in [f["u"] for f in F]: F.append(dict(t="Wikipedia, "+re.sub("_"," ",__import__("urllib.parse").parse.unquote(u.split("/wiki/")[1]))+" (CC BY-SA)",u=u))
    if x.get("u"): F.append(dict(t="Lombardia Beni Culturali, scheda del bene",u=x["u"]))
    if i in adf: F.append(dict(t="Amici dei Fontanili di Dovera",u=f"https://amicideifontanili.webnode.page/{adf[i]}/"))
    O[i]=dict(f=F)
    if i in T: O[i]["t"]=T[i].split("\n\n")
    if i in T and not F: print("SENZA FONTE",i,x["n"])
# nome in catalogo diverso: va detto
import difflib
n=lambda t:re.sub(r"(cascina|- complesso|\W)","",(t or "").lower())
for i,r in R.items():
    if r["n"] and r["pn"].startswith("Cascina") and (difflib.SequenceMatcher(None,n(r["pn"]),n(r["n"])).ratio()<.75 or i=="cf3107b3a"): O.setdefault(i,dict(f=[dict(t="Lombardia Beni Culturali, scheda del bene",u=P[i]["u"])]))["cat"]=re.sub(" - complesso","",r["n"])
json.dump(O,open("fonti/pagine_testi.json","w"),ensure_ascii=False)
print(len(O),sum("t" in v for v in O.values()),{k:v["cat"] for k,v in O.items() if "cat" in v})
