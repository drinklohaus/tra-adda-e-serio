# Mettere online il sito

Per Claude Code: segui i passi in ordine, e chiedi prima di creare il repository o renderlo pubblico.

1. **Guardarlo in locale.** `node strumenti/controlla.mjs`, poi `python3 -m http.server 8000 -d sito`.
2. **Scegliere la licenza del codice** e leggere "Da verificare" in `LICENZE.md`. Con un account GitHub gratuito, GitHub Pages richiede un repository pubblico.
3. **Creare il repository.**
   ```
   git init -b main && git add . && git commit -m "Prima versione"
   gh repo create tra-adda-e-serio --public --source . --push
   gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow
   gh workflow run sito.yml
   ```
   Se la prima pubblicazione era partita prima di attivare Pages ed è fallita, l'ultimo comando la rilancia.
4. **Aprire le proposte.** `gh label create approvata --color 2b7440`, poi in `sito/config.js` scrivi `repo: "utente/tra-adda-e-serio"`.
5. **Anteprima dei link.** In `sito/index.html` metti in `og:image` l'indirizzo completo, per esempio `https://utente.github.io/tra-adda-e-serio/copertina.jpg`.
6. **Immagini d'epoca.** Ora esiste un contatto pubblico da dichiarare a Wikimedia:
   ```
   CONTATTO="https://github.com/utente/tra-adda-e-serio" python3 strumenti/immagini_storiche.py
   ```
   Lo script non è mai stato lanciato per intero: controlla il risultato a occhio.
7. **Provare tutto il giro** con una proposta finta: inviala, etichettala, guarda la scheda Actions, poi annulla il commit.
8. **Dominio proprio**, se serve: impostazioni di Pages, più il record DNS.
