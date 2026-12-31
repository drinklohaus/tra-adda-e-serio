// Il ponte tra la mappa e chi custodisce i contributi.
// mappa.js chiede quattro servizi: db, user, assets, downloads. Oggi le schede approvate stanno in
// dati/contributi.json e le proposte partono per mail, dal programma di posta di chi le scrive. Per passare a un database vero
// basta riscrivere questo file: mappa.js non cambia. Vedi docs/CONTRIBUTI.md.
{
const TAS = window.TAS || {}, file = fetch("dati/contributi.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw Error(r.status); return r.json() });
file.catch(() => {});

const posta = (TAS.posta || []).every(Boolean) && TAS.posta?.length === 2 ? TAS.posta.join("@") : "";
// I titoli tra parentesi quadre li rilegge strumenti/applica.mjs: se ne cambi uno, cambialo anche lì.
const TITOLI = { nomev: "Nome sul posto", testo: "Il racconto", stato: "Come sta oggi", data: "Data della visita", q1: "Che cos'è?", q2: "Che cosa c'era prima?", q3: "Perché esiste ancora?", q4: "Chi se lo ricorda?", q5: "Che cosa lo minaccia?", nota: "Altre note" };
function preparaMail(d) {
  const q = d.punto, pezzi = q
    ? [["Punto nuovo", q.n], ["Che cos'è", { f: "Fontanile", r: "Roggia", b: "Bosco", c: "Cascina", l: "Luogo antico" }[q.k]], ["Tipo", q.t], ["Coordinate", q.p[1] + ", " + q.p[0]]]
    : [["Luogo", d.luogo + ", " + d.id], ...Object.entries(d.campi).map(([c, v]) => [TITOLI[c], v || "(da cancellare)"])];
  if (d.firma) pezzi.push(["Firma", d.firma]);
  const testo = pezzi.filter(p => p[1]).map(p => `[${p[0]}]\n${p[1]}`).join("\n\n") + "\n\n[Fine]\n";
  const testa = "Se hai delle foto, allegale a questa mail: solo foto tue o che hai il permesso di usare.\nLascia come sono le righe tra parentesi quadre: servono a mettere la proposta sulla mappa.\n\n";
  const fai = corpo => "mailto:" + posta + "?subject=" + encodeURIComponent("Tra Adda e Serio: " + (q ? q.n : d.luogo)) + "&body=" + encodeURIComponent(corpo.replace(/\r?\n/g, "\r\n"));
  let url = fai(testa + testo);
  // Alcuni programmi, soprattutto su Windows, tagliano gli indirizzi lunghi: il testo passa dagli appunti
  const lunga = url.length > (/Windows/.test(navigator.userAgent) ? 1900 : 8000);
  if (lunga) url = fai("Incolla qui la proposta: è già negli appunti.\n\n");
  return { url, testo, lunga, a: posta };
}

const db = {
  doc: percorso => ({
    async set(d) { if (!percorso.startsWith("proposte/")) throw Error("sola lettura"); const m = preparaMail(d);
      if (m.lunga) navigator.clipboard?.writeText(m.testo).catch(() => {});
      location.href = m.url; return m },
    async delete() { throw Error("sola lettura") }
  }),
  collection: nome => ({
    onSnapshot(ok, ko) { file.then(f => ok({ docs: Object.entries(f[nome] || {}).map(([id, d]) => ({ id, data: () => d })) })).catch(e => ko?.(e)); return () => {} }
  })
};
const user = {
  isOwner: async () => false, id: async () => null, can: async () => !!posta,
  profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: i }])) // gli autori sono le firme scelte da chi propone
};
const downloads = { async save({ filename, data }) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
} };
window.claude = { use: async n => ({ db, user, downloads })[n] ?? null }; // stesso nome che usava la prima versione della mappa
}
