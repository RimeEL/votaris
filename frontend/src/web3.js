import { ethers } from "ethers";

const EM_ABI = [
  "function admin() view returns (address)",
  "function electionCount() view returns (uint256)",
  "function getCurrentPhase(uint256) view returns (uint8)",
  "function candidateCount(uint256) view returns (uint256)",
  "function getCandidate(uint256,uint256) view returns (uint256,string)",
  "function isRegistered(uint256,address) view returns (bool)",
  "function createElection(string,uint256,uint256,uint256,uint256,uint256) returns (uint256)",
  "function addCandidate(uint256,string)",
  "function registerVoters(uint256,address[])",
  "event ElectionCreated(uint256 indexed electionId, string title)",
];
const VS_ABI = [
  "function commitVote(uint256,bytes32)",
  "function revealVote(uint256,uint256,bytes32)",
  "function commitmentOf(uint256,address) view returns (bytes32)",
  "function hasCommitted(uint256,address) view returns (bool)",
  "function hasRevealed(uint256,address) view returns (bool)",
  "function getResults(uint256) view returns (uint256[])",
  "function getUnrevealedVotes(uint256) view returns (uint256)",
  "event Revealed(uint256 indexed electionId, address indexed voter, uint256 indexed candidateId)",
];

export const PHASES = ["Inexistante", "Inscription", "Dépôt", "Révélation", "Clôturée"];

export async function connect() {
  if (!window.ethereum) throw new Error("Installez MetaMask.");
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const { chainId } = await provider.getNetwork();
  const { VITE_ELECTION_MANAGER: emAddr, VITE_VOTING_SYSTEM: vsAddr } = import.meta.env;
  if (!emAddr || !vsAddr) throw new Error("Copiez .env.example vers .env.");
  if ((await provider.getCode(emAddr)) === "0x") throw new Error("Contrats introuvables : vérifiez le réseau et le déploiement.");
  return {
    address: await signer.getAddress(), chainId, vsAddr,
    em: new ethers.Contract(emAddr, EM_ABI, signer),
    vs: new ethers.Contract(vsAddr, VS_ABI, signer),
  };
}

export const newNonce = () => ethers.hexlify(crypto.getRandomValues(new Uint8Array(32)));

export const commitment = (w, id, candidate, nonce) =>
  ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ["uint256", "address", "uint256", "address", "uint256", "bytes32"],
    [w.chainId, w.vsAddr, id, w.address, candidate, nonce]));

// Toutes les tentatives sont gardées : un nouvel essai n'écrase jamais un secret.
const key = (w, id) => `votaris:${w.chainId}:${w.vsAddr}:${id}:${w.address}`;
export const loadSecrets = (w, id) => JSON.parse(localStorage.getItem(key(w, id)) || "[]");
export const saveSecret = (w, id, s) =>
  localStorage.setItem(key(w, id), JSON.stringify([...loadSecrets(w, id), s]));

export async function loadElections({ em }) {
  const events = await em.queryFilter(em.filters.ElectionCreated(), 0);
  return Promise.all(events.map(async (e) => {
    const id = e.args.electionId;
    const n = Number(await em.candidateCount(id));
    const candidates = await Promise.all(
      Array.from({ length: n }, async (_, i) => (await em.getCandidate(id, i))[1]));
    return { id, title: e.args.title, phase: Number(await em.getCurrentPhase(id)), candidates };
  }));
}
