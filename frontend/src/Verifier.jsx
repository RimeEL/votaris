import { useEffect, useState } from "react";

export default function Verifier({ w, election, version }) {
  const [data, setData] = useState(null);
  const id = election?.id;
  const closed = election?.phase === 4;

  useEffect(() => {
    setData(null);
    if (!id || !closed) return;
    Promise.all([w.vs.getResults(id), w.vs.getUnrevealedVotes(id), w.vs.queryFilter(w.vs.filters.Revealed(id), 0)])
      .then(([results, unrevealed, events]) => setData({
        results, unrevealed, events,
        recount: results.map((_, i) => events.filter((e) => Number(e.args.candidateId) === i).length),
      }));
  }, [w, id, closed, version]);

  if (!election) return <p>Choisissez une élection.</p>;
  if (!closed) return <p>Les résultats seront visibles après la clôture.</p>;
  if (!data) return <p>Chargement…</p>;
  const same = data.results.every((r, i) => Number(r) === data.recount[i]);

  return (
    <>
      <h2>Résultats</h2>
      <table>
        <thead><tr><th>Candidat</th><th>Contrat</th><th>Recompté</th></tr></thead>
        <tbody>{election.candidates.map((c, i) => (
          <tr key={i}><td>{c}</td><td>{String(data.results[i])}</td><td>{data.recount[i]}</td></tr>
        ))}</tbody>
      </table>
      <p>{same ? "Le recompte correspond au contrat." : "Écart entre le recompte et le contrat."} Votes non révélés : {String(data.unrevealed)}.</p>
      <h2>Votes révélés</h2>
      <ul>{data.events.map((e) => (
        <li key={e.transactionHash}><code>{e.args.voter}</code> : {election.candidates[Number(e.args.candidateId)]}</li>
      ))}</ul>
    </>
  );
}
