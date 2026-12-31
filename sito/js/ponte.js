// Il ponte tra la mappa e chi custodisce i contributi.
// mappa.js chiede quattro servizi: db, user, assets, downloads. Oggi le schede approvate stanno in
// dati/contributi.json e le proposte diventano Issue su GitHub. Per passare a un database vero
// basta riscrivere questo file: mappa.js non cambia. Vedi docs/CONTRIBUTI.md.
{
const TAS = window.TAS || {}, file = fetch("dati/contributi.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw Error(r.status); return r.json() });
file.catch(() => {});

const blocco = d => "```json\n" + JSON.stringify(d, null, 1) + "\n```";
function apriProposta(d) {
  const titolo = d.tipo === "punto" ? "Punto nuovo: " + d.punto.n : "Modifica: " + d.id;
  const testa = "Se vuoi aggiungere delle foto, trascinale qui sotto: solo foto tue o che hai il permesso di usare.\n\n\n\nQuello che segue lo legge il sito, lascialo com'è.\n\n";
  const base = "https://github.com/" + TAS.repo + "/issues/new?title=" + encodeURIComponent(titolo) + "&body=";
  let url = base + encodeURIComponent(testa + blocco(d));
  if (url.length > 7500) { // GitHub rifiuta indirizzi troppo lunghi: il testo passa dagli appunti
    navigator.clipboard?.writeText(blocco(d)).catch(() => {});
    url = base + encodeURIComponent(testa + "La proposta è lunga: è già negli appunti, incollala qui.");
  }
  const w = window.open(url, "_blank"); // va aperta subito, dentro il clic, o il browser la blocca
  if (!w) throw Error("scheda bloccata");
  w.opener = null;
}

const db = {
  doc: percorso => ({
    async set(d) { if (!percorso.startsWith("proposte/")) throw Error("sola lettura"); const { uid, creato, ...p } = d; apriProposta(p) },
    async delete() { throw Error("sola lettura") }
  }),
  collection: nome => ({
    onSnapshot(ok, ko) { file.then(f => ok({ docs: Object.entries(f[nome] || {}).map(([id, d]) => ({ id, data: () => d })) })).catch(e => ko?.(e)); return () => {} }
  })
};
const user = {
  isOwner: async () => false, id: async () => null, can: async () => !!TAS.repo,
  profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: i }])) // gli autori sono nomi utente GitHub
};
const downloads = { async save({ filename, data }) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
} };
window.claude = { use: async n => ({ db, user, downloads })[n] ?? null }; // stesso nome che usava la prima versione della mappa
}
