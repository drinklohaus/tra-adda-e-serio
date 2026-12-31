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
4. **Aprire le proposte.** In `sito/config.js` scrivi in `posta` l'indirizzo a cui ricevere le proposte. Sarà pubblico: meglio uno dedicato.
5. **Anteprima dei link.** In `sito/index.html` metti in `og:image` l'indirizzo completo, per esempio `https://utente.github.io/tra-adda-e-serio/copertina.jpg`.
6. **Immagini.** Fatto: 139 immagini da Wikimedia Commons, guardate una per una, stanno in `sito/i/`.
7. **Provare tutto il giro** con una proposta finta: inviala per mail, applicala come dice `CONTRIBUTI.md`, guarda il sito in locale, poi annulla la modifica.
8. **Dominio proprio**, se serve: impostazioni di Pages, più il record DNS.
