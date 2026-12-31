import re,html,json,glob,os
def clean(f):
    s=open(f,encoding="utf8",errors="ignore").read(); s=re.sub(r"<(script|style).*?</\1>","",s,flags=re.S); t=html.unescape(re.sub(r"<[^>]+>","\n",s)); return re.sub(r"[ \t]+"," ",re.sub(r"\s*\n\s*","\n",t))
if __name__=="__main__":
    fs=sorted(glob.glob("fonti/lbc/*.html")); t=clean(fs[3]); i=t.find("NOTIZIE STORICHE"); print(len(fs),t[t.find("CODICI"):][:300],"\n....\n",t[i:i+1800]); print(re.findall(r"[^\n]*(?:licen|Creative|CC BY|riproduz)[^\n]*",t,re.I)[:5])
