import { useState } from "react";

const DATES = ["Fin des inscriptions", "Début du dépôt", "Fin du dépôt", "Début de la révélation", "Fin de la révélation"];

export default function Admin({ w, election, run }) {
  const [title, setTitle] = useState("");
  const [dates, setDates] = useState(["", "", "", "", ""]);
  const [name, setName] = useState("");
  const [voters, setVoters] = useState("");

  const create = () => run("Élection créée", () =>
    w.em.createElection(title, ...dates.map((d) => Math.floor(new Date(d).getTime() / 1000))));

  return (
    <>
      <h2>Nouvelle élection</h2>
      <label>Titre<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {DATES.map((label, i) => (
        <label key={label}>{label}
          <input type="datetime-local" value={dates[i]}
            onChange={(e) => setDates(dates.map((d, j) => (j === i ? e.target.value : d)))} />
        </label>
      ))}
      <button disabled={!title || dates.includes("")} onClick={create}>Créer l’élection</button>

      {election?.phase === 1 && (
        <>
          <h2>Compléter « {election.title} »</h2>
          <label>Candidat<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button disabled={!name} onClick={() => run("Candidat ajouté", () => w.em.addCandidate(election.id, name))}>Ajouter le candidat</button>
          <label>Adresses des électeurs (une par ligne)
            <textarea rows="4" value={voters} onChange={(e) => setVoters(e.target.value)} />
          </label>
          <button disabled={!voters.trim()} onClick={() => run("Électeurs inscrits", () =>
            w.em.registerVoters(election.id, voters.split(/[\s,;]+/).filter(Boolean)))}>Inscrire les électeurs</button>
        </>
      )}
    </>
  );
}
