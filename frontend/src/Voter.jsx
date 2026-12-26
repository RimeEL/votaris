import { useEffect, useState } from "react";
import { commitment, newNonce, loadSecrets, saveSecret } from "./web3";

export default function Voter({ w, election, run, version }) {
  const [status, setStatus] = useState(null);
  const [choice, setChoice] = useState("");
  const id = election?.id;

  useEffect(() => {
    setStatus(null); setChoice("");
    if (!id) return;
    Promise.all([w.em.isRegistered(id, w.address), w.vs.hasCommitted(id, w.address), w.vs.hasRevealed(id, w.address)])
      .then(([registered, committed, revealed]) => setStatus({ registered, committed, revealed }));
  }, [w, id, version]);

  if (!election) return <p>Choisissez une élection.</p>;
  if (!status) return <p>Chargement…</p>;
  if (!status.registered) return <p>Ce compte n’est pas inscrit à cette élection.</p>;

  const commit = () => run("Engagement déposé", async () => {
    const nonce = newNonce();
    saveSecret(w, id, { candidate: Number(choice), nonce }); // avant l'envoi
    return w.vs.commitVote(id, commitment(w, id, choice, nonce));
  });

  const reveal = () => run("Vote révélé", async () => {
    const onChain = await w.vs.commitmentOf(id, w.address);
    const s = loadSecrets(w, id).find((x) => commitment(w, id, x.candidate, x.nonce) === onChain);
    if (!s) throw new Error("Secret introuvable dans ce navigateur. Importez votre sauvegarde.");
    return w.vs.revealVote(id, s.candidate, s.nonce);
  });

  const backup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(loadSecrets(w, id))], { type: "application/json" }));
    a.download = `votaris-election-${id}.json`;
    a.click();
  };

  const restore = async (file) => {
    if (!file) return;
    JSON.parse(await file.text()).forEach((s) => saveSecret(w, id, s));
  };

  return (
    <>
      {election.phase === 2 && !status.committed && (
        <>
          <h2>Déposer mon vote</h2>
          {election.candidates.map((c, i) => (
            <label key={i} className="choice">
              <input type="radio" name="c" checked={choice === String(i)} onChange={() => setChoice(String(i))} />{c}
            </label>
          ))}
          <button disabled={choice === ""} onClick={commit}>Déposer l’engagement</button>
        </>
      )}
      {status.committed && <p>Votre engagement est enregistré.{status.revealed && " Votre vote est révélé."}</p>}
      {election.phase === 3 && status.committed && !status.revealed && <button onClick={reveal}>Révéler mon vote</button>}
      {status.committed && !status.revealed && <button className="secondary" onClick={backup}>Télécharger ma sauvegarde</button>}
      {!status.revealed && <label>Importer une sauvegarde<input type="file" accept=".json" onChange={(e) => restore(e.target.files[0])} /></label>}
    </>
  );
}
