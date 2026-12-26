import { StrictMode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { connect, loadElections, PHASES } from "./web3";
import Admin from "./Admin";
import Voter from "./Voter";
import Verifier from "./Verifier";
import "./styles.css";

function App() {
  const [w, setW] = useState(null);
  const [elections, setElections] = useState([]);
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState("Électeur");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  const fail = (e) => setMessage(e.reason || e.shortMessage || e.message);
  const refresh = useCallback(async () => {
    if (!w) return;
    setElections(await loadElections(w));
    setVersion((v) => v + 1);
  }, [w]);

  useEffect(() => { refresh().catch(fail); }, [refresh]);
  useEffect(() => {
    const reload = () => window.location.reload();
    window.ethereum?.on("accountsChanged", reload);
    window.ethereum?.on("chainChanged", reload);
  }, []);

  async function run(success, send) {
    setBusy(true); setMessage("Confirmez dans MetaMask…");
    try {
      await (await send()).wait();
      setMessage(success);
      await refresh();
    } catch (e) { fail(e); }
    setBusy(false);
  }

  const election = elections.find((e) => String(e.id) === selected);
  const props = { w, election, run, version };

  return (
    <main>
      <h1>Votaris</h1>
      {!w ? <button onClick={() => connect().then(setW).catch(fail)}>Connecter MetaMask</button> : (
        <>
          <p><code>{w.address}</code></p>
          <nav>{["Électeur", "Vérificateur", "Administrateur"].map((t) => (
            <button key={t} className={t === tab ? "" : "secondary"} onClick={() => setTab(t)}>{t}</button>
          ))}</nav>
          <label>Élection
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">Choisir…</option>
              {elections.map((e) => <option key={String(e.id)} value={String(e.id)}>{e.title} ({PHASES[e.phase]})</option>)}
            </select>
          </label>
          <button className="secondary" onClick={() => refresh().catch(fail)}>Actualiser</button>
          <fieldset disabled={busy}>
            {tab === "Électeur" && <Voter {...props} />}
            {tab === "Vérificateur" && <Verifier {...props} />}
            {tab === "Administrateur" && <Admin {...props} />}
          </fieldset>
        </>
      )}
      <p role="status">{message}</p>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
