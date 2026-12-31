"""Scarica le immagini d'epoca da Wikimedia Commons e le mette nelle pagine.

Wikimedia chiede che ogni programma dichiari un contatto. Prima di lanciarlo:
    export CONTATTO="https://github.com/utente/tra-adda-e-serio"
    python3 strumenti/immagini_storiche.py
Le immagini finiscono in sito/i/ e passano da "st" (solo collegamento) a "im" (immagine), con h=1.
"""
import html, json, os, re, sys, time, urllib.error, urllib.request

RADICE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sito")
FORMATI = (1280, 960, 500, 330, 250)  # le uniche larghezze ammesse per le anteprime


def anteprima(pagina):
    """Dall'HTML della pagina del file ricava l'indirizzo dell'anteprima più grande ammessa."""
    m = re.search(r"\(([\d,. ]+) × ([\d,. ]+) pixels", pagina)
    o = re.search(r'(?:https:)?(//upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[^"?\s]+)', pagina)
    if not m or not o:
        return None
    largo, orig = int(re.sub(r"\D", "", m[1])), "https:" + html.unescape(o[1])
    w = next((w for w in FORMATI if w < largo), None)
    return orig.replace("/commons/", "/commons/thumb/") + f"/{w}px-" + orig.rsplit("/", 1)[1] if w else orig


def prendi(url, contatto):
    q = urllib.request.Request(url, headers={"User-Agent": f"TraAddaESerio/1.0 (mappa non commerciale; {contatto})"})
    with urllib.request.urlopen(q, timeout=60) as r:
        corpo, tipo = r.read(), r.headers.get_content_type()
    time.sleep(3)
    return corpo, tipo


def main():
    contatto = os.environ.get("CONTATTO", "")
    if not re.match(r"https://\S+$|\S+@\S+$", contatto):
        sys.exit("Imposta CONTATTO con un indirizzo web o un'email a cui Wikimedia possa scrivere.")
    f = os.path.join(RADICE, "dati", "pagine.json")
    pagine, fatti = json.load(open(f, encoding="utf8")), {}
    for id_, g in pagine.items():
        resta = []
        for s in g.get("st", []):
            u = s["u"]
            try:
                if u not in fatti:
                    a = anteprima(prendi(u, contatto)[0].decode("utf8", "ignore").replace("&#95;", "_"))
                    corpo, tipo = prendi(a, contatto) if a else (b"", "")
                    if not tipo.startswith("image/"):
                        raise ValueError("nessuna immagine")
                    nome = f"i/s{len(fatti) + 1:02d}." + {"image/jpeg": "jpg", "image/png": "png", "image/gif": "gif"}.get(tipo, "webp")
                    open(os.path.join(RADICE, nome), "wb").write(corpo)
                    fatti[u] = nome
                    print("ok", s["t"])
                g.setdefault("im", []).append(dict(s=fatti[u], t=s["t"], a=s["a"], u=u, h=1))
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    sys.exit(f"Wikimedia chiede di aspettare ({e.headers.get('retry-after', '?')} secondi). Riprova più tardi: non è stato salvato niente.")
                resta.append(s); print("saltata", s["t"], e.code)
            except ValueError as e:
                resta.append(s); print("saltata", s["t"], e)
        g.pop("st", None)
        if resta:
            g["st"] = resta
    json.dump(pagine, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print(len(fatti), "immagini scaricate")


if __name__ == "__main__":
    main()
