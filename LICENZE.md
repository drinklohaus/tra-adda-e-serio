# Licenze e fonti

| Che cosa | Dove | Condizioni |
|---|---|---|
| Racconti | `sito/dati/pagine.json`, `contributi.json` | CC BY-SA 4.0: alcuni partono da Wikipedia, che ha questa licenza |
| Strade, percorsi, parte dei punti e delle acque | `sito/dati/` | © OpenStreetMap contributors, ODbL 1.0 |
| Fontanili, boschi, reticolo idrico, toponimi | `sito/dati/` | Geoportale della Lombardia: la licenza sta nella scheda di ogni dataset. **Da verificare**, vedi sotto |
| Foto dei fontanili 2009-2011 | escluse dal sito | Censimento dei fontanili, Regione Lombardia. Licenza non trovata: il sito non le mostra e il repository non le contiene |
| Volo GAI 1954-55 | non conservato | Istituto Geografico Militare. Letto in diretta dal servizio regionale |
| Ortofoto AGEA 2021 | non conservata | AGEA. Letta in diretta dal servizio regionale |
| Immagini dei luoghi, d'epoca e di oggi | `sito/i/` | Wikimedia Commons, ridotte di dimensione. Autore, licenza e fonte sono indicati una per una in `pagine.json` e sotto ogni immagine |
| Leaflet | `sito/lib/` | BSD 2-Clause |
| Overpass, Spectral | `sito/caratteri/` | SIL Open Font License 1.1 |
| Codice del sito | `sito/js/`, `sito/*.html`, `strumenti/` | MIT, testo in `LICENSE`. Vale solo per il codice, non per i dati, i racconti e le immagini |

## Da verificare prima di rendere pubblico il repository

1. **Dati del censimento dei fontanili.** La mappa li usa, ma la loro licenza non è stata trovata. Le note legali del Geoportale parlano di licenze diverse a seconda del dataset (IODL 2.0, Creative Commons, alcune non commerciali o senza opere derivate). Va letta nella scheda dei metadati oppure chiesta alla Regione. Le foto dello stesso censimento sono state tolte dal sito: le copie stanno in `foto-censimento/`, cartella esclusa da git, e non vanno rimesse senza una licenza che lo permetta. In `punti.json` restano solo i collegamenti agli originali.
2. **Volo GAI.** La Regione lo offre "in sola consultazione". Leggerlo in diretta è l'uso più prudente, ma una conferma scritta è meglio.
