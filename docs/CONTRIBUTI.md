# I contributi

## Adesso: per mail

1. Chi conosce un luogo sceglie "Proponi una modifica" e compila. Si apre una mail già scritta, a cui può allegare le foto.
2. Chi cura la mappa legge la mail. Se va bene chiede a Claude di applicarla, oppure salva il testo in un file fuori dal repository e lancia `node strumenti/applica.mjs proposta.txt foto1.jpg`.
3. `node strumenti/controlla.mjs`, un'occhiata in locale, commit e push: il sito si ripubblica.

Nel sito entra solo quello che sta tra le righe con le parentesi quadre: mai l'indirizzo di chi scrive, e il nome solo se c'è una `[Firma]`. Le mail e gli allegati originali non vanno nel repository, che è pubblico.

Costa zero, non serve un account e non c'è un server da curare. I limiti: serve un programma di posta sul dispositivo (se manca, la pagina mostra testo e indirizzo da copiare), l'indirizzo di arrivo è pubblico, e anche le foto aspettano l'approvazione.

`proposta.yml` resta come seconda strada: una Issue con lo stesso testo, più l'etichetta `approvata`, entra nel sito da sola.

Prima di approvare: la fonte c'è? Le foto sono di chi le manda? Si riconosce qualcuno, o compare un indirizzo privato? Le foto dei telefoni possono contenere la posizione dello scatto: va tolta prima di applicarle.

## Dopo: un database con accesso via email

L'obiettivo resta quello deciso all'inizio: le modifiche ai testi passano dall'approvazione, le foto compaiono subito, senza passare da una mail. Serve un database con accesso via email, e si riscrive solo `sito/js/ponte.js`.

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
