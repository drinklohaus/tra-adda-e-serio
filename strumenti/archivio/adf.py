import re,html,subprocess,json,time
def get(u):
    return subprocess.run(["curl","-s","-L","-A","Mozilla/5.0","-m","40",u],capture_output=True).stdout.decode("utf8","ignore")
B="https://amicideifontanili.webnode.page"
def txt(s):
    s=re.sub(r"<(script|style|noscript).*?</\1>"," ",s,flags=re.S); m=re.search(r'<main.*?</main>|<div id="content.*',s,re.S); s=m[0] if m else s
    s=re.sub(r"<(br|/p|/h\d|/li|/tr|/div)[^>]*>","\n",s); s=html.unescape(re.sub(r"<[^>]+>","",s)); return re.sub(r"[ \t]+"," ",re.sub(r"\s*\n\s*","\n",s)).strip()
h=get(B+"/i-fontanili/"); L=sorted(set(re.findall(r'href="(/[a-z0-9\-]+/)"',h))|set(re.findall(r'href="'+B+r'(/[a-z0-9\-]+/)"',h))); print(L)
o={}
for l in L:
    t=get(B+l); o[l]=dict(t=txt(t),img=re.findall(r'(?:src|href)="(https?://[^"]+\.(?:jpe?g|png)[^"]*)"',t,re.I)[:20]); time.sleep(.4)
json.dump(o,open("fonti/adf/pagine.json","w"),ensure_ascii=False)
for l,v in o.items(): print("=====",l,len(v["img"])); print(v["t"][:1300])
