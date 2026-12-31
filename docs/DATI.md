# I dati

Coordinate sempre `[longitudine, latitudine]` in WGS84.

**`punti.json`**: elenco di fontanili (`k:"f"`), boschi (`"b"`), cascine (`"c"`), luoghi antichi (`"l"`).
`id`, `k`, `n` nome, `n2` altro nome, `t` tipo, `c` comune, `p` punto, `u` scheda di origine.
Fontanili: `st` stato nel censimento, `dr` data del rilievo, `acq` acqua, `al` come sale, `ve` vegetazione, `ac` accesso, `lo` località, `rg` roggia vicina, `ft`/`fa` collegamenti alle foto originali di testa e asta, che il sito non mostra, `solo` presente solo nella mappa di partenza.
Boschi: `ha` ettari, `g` poligono, `pr` da guardare per primo. Cascine e luoghi: `cat` è nel catalogo regionale, `da` datazione, `sc` conservazione, `us` uso.

**`rogge.json`**: `l` tracciato a più linee, `km`, `cc` comuni attraversati, `fu` funzione, `ge` gestore, `an` senza nome.

**`percorsi.json`**: `percorsi` (`k:"s"` a piedi, `"w"` in bici; `cu` chi lo cura, `w` pagina, `rf` sigla; `vf`, `vl`, `vc`, `vb` id di quello che si incontra, `vr` nomi delle rogge) e `piste`, le altre ciclabili disegnate in sottofondo.

**`base.json`**: perimetro, fiumi, strade, ferrovie, comuni, parchi, centri abitati.

**`pagine.json`**: i racconti, per id. `t` paragrafi, `f` fonti `{t,u}`, `im` immagini `{s file, t didascalia, a autore e licenza, u fonte, h 1 se d'epoca}`, `st` immagini d'epoca solo collegate, `cat` nome diverso nel catalogo regionale.

**`contributi.json`**: quello che scrivono le persone, dopo l'approvazione. Lo modifica `applica.mjs`.
- `schede[id]`: `nomev` nome sul posto, `testo` (se c'è, sostituisce il racconto di `pagine.json`), `stato`, `data`, `q1`…`q5`, `nota`, `autori`, `agg`. Le cinque domande: che cos'è, che cosa c'era prima, perché esiste ancora, chi se lo ricorda, che cosa lo minaccia.
- `aggiunte[id]`: punti nuovi. `foto[id]`: foto caricate.

Limiti noti: gli abbinamenti tra la mappa di partenza e il censimento sono per distanza e nome, qualche errore è possibile. "Rogge maggiori" vuol dire con un nome, non con più acqua. Il lato nord del perimetro è una linea provvisoria.
