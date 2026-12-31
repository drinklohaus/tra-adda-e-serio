// Controlla i dati prima di pubblicare. Uso: node strumenti/controlla.mjs
import { readFileSync, existsSync } from "node:fs";
const S = new URL("../sito/", import.meta.url), J = f => JSON.parse(readFileSync(new URL("dati/" + f, S), "utf8"));
const errori = [], no = (ok, m) => { if (!ok) errori.push(m) };
const punti = J("punti.json"), rogge = J("rogge.json"), { percorsi, piste } = J("percorsi.json"), pagine = J("pagine.json"), con = J("contributi.json"); J("base.json");
const tutti = [...punti, ...rogge, ...percorsi], ids = new Set();
for (const x of tutti) { no(!ids.has(x.id), "id doppio: " + x.id); ids.add(x.id); no("frbclsw".includes(x.k), "tipo sconosciuto: " + x.id); no(x.p?.length === 2 && x.p[0] > 9.3 && x.p[0] < 9.9 && x.p[1] > 45.1 && x.p[1] < 45.7, "coordinate fuori zona: " + x.id) }
for (const p of percorsi) for (const k of ["vf", "vl", "vc", "vb"]) for (const i of p[k] || []) no(ids.has(i), `percorso ${p.id}: manca ${i}`);
no(Array.isArray(piste), "percorsi.json: mancano le piste");
for (const [i, g] of Object.entries(pagine)) {
  no(ids.has(i), "pagina senza luogo: " + i);
  if (g.t) { no(g.t.every(t => typeof t === "string" && t.trim()), "paragrafo vuoto: " + i); if (!g.f?.length) console.warn("avviso, racconto senza fonte: " + i) }
  for (const f of [...(g.f || []), ...(g.st || [])]) no(!f.u || f.u.startsWith("https://"), `collegamento non valido in ${i}: ${f.u}`);
  for (const m of g.im || []) { no(existsSync(new URL(m.s, S)), `foto mancante in ${i}: ${m.s}`); no(m.a, "foto senza autore: " + i) }
}
for (const i of Object.keys(con.aggiunte)) ids.add(i);
for (const i of Object.keys(con.schede)) no(ids.has(i), "scheda senza luogo: " + i);
for (const f of Object.values(con.foto)) { no(ids.has(f.id), "foto senza luogo: " + f.asset); no(existsSync(new URL(f.asset, S)), "foto mancante: " + f.asset) }
if (errori.length) { console.error(errori.slice(0, 30).join("\n") + `\n${errori.length} errori`); process.exit(1) }
console.log(`Tutto a posto: ${tutti.length + Object.keys(con.aggiunte).length} luoghi, ${Object.values(pagine).filter(g => g.t).length} racconti, ${Object.keys(con.schede).length} schede compilate.`);
