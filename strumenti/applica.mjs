// Applica una proposta approvata. La chiama .github/workflows/proposta.yml quando metti l'etichetta "approvata".
// A mano: CORPO="$(gh issue view 12 --json body -q .body)" AUTORE=nome NUMERO=12 node strumenti/applica.mjs
import { readFileSync, writeFileSync } from "node:fs";
const S = new URL("../sito/", import.meta.url), J = f => JSON.parse(readFileSync(new URL("dati/" + f, S), "utf8"));
const { CORPO = "", AUTORE = "", NUMERO = "" } = process.env, stop = m => { console.error(m); process.exit(1) };
if (!/^\d+$/.test(NUMERO)) stop("Manca il numero della proposta.");
const autore = /^[A-Za-z0-9-]{1,39}$/.test(AUTORE) ? AUTORE : null;
const m = CORPO.replace(/\r/g, "").match(/```json\n([\s\S]*?)\n```/); if (!m) stop("Nel testo non trovo il blocco con la proposta.");
let d; try { d = JSON.parse(m[1]) } catch { stop("Il blocco della proposta è rovinato.") }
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
// Le foto trascinate nella Issue
const foto = [...new Set(CORPO.match(/https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}/g) || [])].slice(0, 12); let n = 0;
for (const u of foto) {
  const r = await fetch(u), t = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[r.headers.get("content-type")?.split(";")[0]];
  if (!r.ok || !t) { console.warn("Foto saltata: " + u); continue }
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > 10e6) { console.warn("Foto troppo grande, saltata: " + u); continue }
  const k = `u${NUMERO}-${++n}`; writeFileSync(new URL(`i/${k}.${t}`, S), b); con.foto[k] = { id, asset: `i/${k}.${t}`, dida: "", anno: "", di: autore || "", uid: autore, creato: ora };
}
writeFileSync(new URL("dati/contributi.json", S), JSON.stringify(con, null, 1) + "\n");
console.log(`Proposta ${NUMERO} applicata a ${id}${n ? `, con ${n} foto` : ""}.`);
