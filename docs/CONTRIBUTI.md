# I contributi

## Adesso: le Issue di GitHub

1. Chi conosce un luogo sceglie "Proponi una modifica": si apre una Issue già compilata, a cui può trascinare le foto.
2. Chi cura la mappa legge, e se va bene mette l'etichetta `approvata`.
3. `proposta.yml` applica la proposta, controlla i dati, chiude la Issue e ripubblica il sito.

Costa zero e non c'è un server da curare. Ha due limiti: serve un account GitHub, e anche le foto aspettano l'approvazione.

Prima di approvare: la fonte c'è? Le foto sono di chi le manda? Si riconosce qualcuno, o compare un indirizzo privato? Le foto dei telefoni possono contenere la posizione dello scatto.

## Dopo: chiunque, con la sola email

L'obiettivo resta quello deciso all'inizio: le modifiche ai testi passano dall'approvazione, le foto compaiono subito, e può partecipare anche chi non sa che cosa sia GitHub. Serve un database con accesso via email, e si riscrive solo `sito/js/ponte.js`.

Regole da far rispettare al database, non solo alla pagina:
- `schede` e `aggiunte`: leggono tutti, scrive solo chi cura la mappa.
- `proposte`: le crea chi è entrato, le legge l'autore e chi cura.
- `foto`: leggono tutti, le aggiunge chi è entrato, le toglie l'autore o chi cura. Solo immagini, con un limite di peso e di numero al giorno.
- L'identità dell'autore la mette il database, mai il modulo.

Foto visibili senza approvazione su un sito pubblico sono un rischio: chiederle solo a chi è entrato con la propria email è il minimo. Serve anche un modo rapido per segnalarle e toglierle.

Raccogliendo email servono un'informativa sulla privacy e un modo per cancellarsi.

Dove metterlo, a fine 2026:
- **Supabase**: accesso, database e foto insieme. Il piano gratuito ammette due progetti attivi e li mette in pausa dopo una settimana senza uso; quello a pagamento parte da 25 dollari al mese. Per mandare email a chi non è nel team serve un servizio SMTP proprio. Non mescolare i dati della mappa con quelli di altri lavori nello stesso progetto.
- **Cloudflare** (Pages, D1, R2): da valutare se si vuole restare a costo zero; c'è più codice da scrivere. Prezzi e limiti vanno verificati al momento.
