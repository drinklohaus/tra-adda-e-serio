// Applica una proposta approvata: dal testo di una mail, con le foto allegate se ci sono.
//   node strumenti/applica.mjs proposta.txt foto1.jpg foto2.jpg
// La usa anche .github/workflows/proposta.yml, quando metti l'etichetta "approvata" a una Issue con lo stesso testo.
import { readFileSync, writeFileSync } from "node:fs";
const S = new URL("../sito/", import.meta.url), J = f => JSON.parse(readFileSync(new URL("dati/" + f, S), "utf8"));
const [FILE, ...ALLEGATI] = process.argv.slice(2), stop = m => { console.error(m); process.exit(1) };
const { NUMERO = FILE ? String(Date.now()) : "" } = process.env, CORPO = FILE ? readFileSync(FILE, "utf8") : process.env.CORPO || "";
if (!/^\d+$/.test(NUMERO)) stop("Manca il numero della proposta.");
// I titoli sono quelli scritti da sito/js/ponte.js
const TITOLI = { "Nome sul posto": "nomev", "Il racconto": "testo", "Come sta oggi": "stato", "Data della visita": "data", "Che cos'è?": "q1", "Che cosa c'era prima?": "q2", "Perché esiste ancora?": "q3", "Chi se lo ricorda?": "q4", "Che cosa lo minaccia?": "q5", "Altre note": "nota" };
const ALTRI = ["Luogo", "Punto nuovo", "Che cos'è", "Tipo", "Coordinate", "Firma", "Fine"], pezzi = {}; let qui = null;
for (const riga of CORPO.normalize("NFC").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map(r => r.replace(/^(> ?)+/, "").trimEnd())) {
  const t = riga.trim().replace(/’/g, "'").match(/^\[(.+)\]$/)?.[1];
  if (t && (TITOLI[t] || ALTRI.includes(t))) { if (t === "Fine") break; if (t in pezzi) stop("Titolo ripetuto: " + t); pezzi[qui = t] = [] }
  else if (qui) pezzi[qui].push(riga);
}
// I programmi di posta spezzano le righe lunghe: dentro un paragrafo gli a capo diventano spazi
const leggi = t => (pezzi[t] || []).join("\n").trim().split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, " ")).join("\n\n");
const autore = leggi("Firma").replace(/\s+/g, " ").slice(0, 60) || null;
let d;
if (pezzi["Punto nuovo"]) d = { tipo: "punto", punto: { n: leggi("Punto nuovo"), k: leggi("Che cos'è")[0]?.toLowerCase(), t: leggi("Tipo"), p: leggi("Coordinate").split(",").map(Number).reverse() } };
else if (pezzi["Luogo"]) d = { tipo: "modifica", id: leggi("Luogo").split(/[,\s]+/).pop(), campi: Object.fromEntries(Object.entries(TITOLI).filter(([t]) => pezzi[t]).map(([t, c]) => [c, leggi(t) === "(da cancellare)" ? "" : leggi(t)])) };
else stop("Nel testo non trovo la proposta.");
// Dal testo di altri entrano solo i campi previsti, con una lunghezza massima.
const CAMPI = { nomev: 120, testo: 12000, stato: 60, data: 10, q1: 3000, q2: 3000, q3: 3000, q4: 3000, q5: 3000, nota: 3000 };
const con = J("contributi.json"), tutti = [...J("punti.json"), ...J("rogge.json"), ...J("percorsi.json").percorsi], ora = new Date().toISOString();
let id;
if (d.tipo === "punto") {
  const q = d.punto || {}, p = q.p;
  if (!"frbcl".includes(q.k) || q.k?.length !== 1 || typeof q.n !== "string" || !q.n.trim()) stop("Il punto nuovo non ha tipo o nome.");
  if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite) || p[0] < 9.3 || p[0] > 9.9 || p[1] < 45.1 || p[1] > 45.7) stop("Il punto nuovo è fuori dal territorio.");
  id = "p" + NUMERO; con.aggiunte[id] = { k: q.k, t: String(q.t || "").slice(0, 60), n: q.n.trim().slice(0, 120), p, uid: autore, creato: ora };
} else if (d.tipo === "modifica") {
  id = d.id; const x = tutti.find(x => x.id === id) || (Object.hasOwn(con.aggiunte, id) ? con.aggiunte[id] : null); if (typeof id !== "string" || !x) stop("Il luogo indicato non esiste.");
  const nuovi = Object.fromEntries(Object.entries(CAMPI).filter(([c]) => typeof d.campi?.[c] === "string").map(([c, n]) => [c, d.campi[c].trim().slice(0, n)]));
  if (nuovi.data && !/^\d{4}-\d\d-\d\d$/.test(nuovi.data)) delete nuovi.data;
  const prima = con.schede[id] || {}; con.schede[id] = { ...prima, ...nuovi, nome: x.n, tipo: x.k, agg: ora, autori: [...new Set([...(prima.autori || []), autore].filter(Boolean))] };
} else stop("Tipo di proposta sconosciuto.");
// Le foto: allegati salvati dalla mail, oppure trascinate nella Issue
const TIPI = b => b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b.subarray(1, 4).toString() === "PNG" ? "png" : b.subarray(8, 12).toString() === "WEBP" ? "webp" : null;
const foto = FILE ? ALLEGATI : [...new Set(CORPO.match(/https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}/g) || [])].slice(0, 12); let n = 0;
for (const u of foto) {
  const r = FILE ? null : await fetch(u); if (r && !r.ok) { console.warn("Foto saltata: " + u); continue }
  const b = r ? Buffer.from(await r.arrayBuffer()) : readFileSync(u), t = TIPI(b);
  if (!t || b.length > 10e6) { console.warn("Foto saltata, non è JPEG, PNG o WebP oppure supera i 10 MB: " + u); continue }
  const k = `u${NUMERO}-${++n}`; writeFileSync(new URL(`i/${k}.${t}`, S), b); con.foto[k] = { id, asset: `i/${k}.${t}`, dida: "", anno: "", di: autore || "", uid: autore, creato: ora };
}
writeFileSync(new URL("dati/contributi.json", S), JSON.stringify(con, null, 1) + "\n");
console.log(`Proposta ${NUMERO} applicata a ${id}${n ? `, con ${n} foto` : ""}.`);
