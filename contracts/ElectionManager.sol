// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IElectionManager} from "./interfaces/IElectionManager.sol";

/// @title ElectionManager  —  Module de Rime EL HABCHI
/// @notice Configuration et gestion des scrutins : elections, candidats, inscriptions, phases.
/// @dev Ce contrat NE compte AUCUN vote. Le comptage appartient exclusivement a VotingSystem.
///      Les getters de consultation (IElectionManager) sont deja implementes car ils ne font
///      que lire le stockage ci-dessous. La logique d'ecriture (create/add/register) et le
///      calcul de phase sont a implementer (marques "TODO (Rime)").
contract ElectionManager is IElectionManager {
    // ------------------------------------------------------------------
    // Types & stockage
    // ------------------------------------------------------------------

    enum Phase {
        None,          // election inexistante
        Registration,  // inscription (avant commitStart)
        Commit,        // commitStart <= t < commitEnd
        Reveal,        // revealStart <= t < revealEnd
        Closed         // t >= revealEnd
    }

    struct Election {
        bool exists;
        string title;
        uint256 registrationDeadline;
        uint256 commitStart;
        uint256 commitEnd;
        uint256 revealStart;
        uint256 revealEnd;
        uint256 candidateCount;
    }

    struct Candidate {
        uint256 id;
        string name;
    }

    address public immutable admin;
    uint256 public electionCount;

    mapping(uint256 => Election) private _elections;
    mapping(uint256 => mapping(uint256 => Candidate)) private _candidates;
    mapping(uint256 => mapping(address => bool)) private _registered;

    // ------------------------------------------------------------------
    // Evenements
    // ------------------------------------------------------------------

    event ElectionCreated(uint256 indexed electionId, string title);
    event CandidateAdded(uint256 indexed electionId, uint256 indexed candidateId, string name);
    event VoterRegistered(uint256 indexed electionId, address indexed voter);

    // ------------------------------------------------------------------
    // Acces
    // ------------------------------------------------------------------

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // ------------------------------------------------------------------
    // Administration  —  A IMPLEMENTER PAR RIME
    // ------------------------------------------------------------------

    /// @notice Cree un scrutin et retourne son identifiant.
    /// @dev L'invariant chronologique ci-dessous est une decision d'equipe validee : NE PAS retirer.
    function createElection(
        string calldata title,
        uint256 registrationDeadline,
        uint256 commitStart_,
        uint256 commitEnd_,
        uint256 revealStart_,
        uint256 revealEnd_
    ) external onlyAdmin returns (uint256 electionId) {
        require(registrationDeadline > block.timestamp, "Deadline must be future");
        require(
            registrationDeadline <= commitStart_ &&
                commitStart_ < commitEnd_ &&
                commitEnd_ <= revealStart_ &&
                revealStart_ < revealEnd_,
            "Invalid election timeline"
        );

        electionId = ++electionCount; // les IDs commencent a 1

        _elections[electionId] = Election({
            exists: true,
            title: title,
            registrationDeadline: registrationDeadline,
            commitStart: commitStart_,
            commitEnd: commitEnd_,
            revealStart: revealStart_,
            revealEnd: revealEnd_,
            candidateCount: 0
        });

        emit ElectionCreated(electionId, title);
        return electionId;
    }

    /// @notice Ajoute un candidat (uniquement pendant la phase d'inscription).
    function addCandidate(uint256 electionId, string calldata name) external onlyAdmin {
        require(electionExists(electionId), "No election");
        require(getCurrentPhase(electionId) == Phase.Registration, "Registration closed");
        require(block.timestamp < _elections[electionId].registrationDeadline, "Registration closed");

        uint256 candidateId = _elections[electionId].candidateCount; // IDs continus a partir de 0
        _candidates[electionId][candidateId] = Candidate(candidateId, name);
        _elections[electionId].candidateCount++;

        emit CandidateAdded(electionId, candidateId, name);
    }

    /// @notice Inscrit un electeur (uniquement pendant la phase d'inscription).
    function registerVoter(uint256 electionId, address voter) external onlyAdmin {
        _registerVoter(electionId, voter);
    }

    /// @notice Inscrit plusieurs electeurs en une transaction (pratique pour la demo).
    function registerVoters(uint256 electionId, address[] calldata voters) external onlyAdmin {
        for (uint256 i = 0; i < voters.length; i++) {
            _registerVoter(electionId, voters[i]);
        }
    }

    function _registerVoter(uint256 electionId, address voter) private {
        require(electionExists(electionId), "No election");
        require(getCurrentPhase(electionId) == Phase.Registration, "Registration closed");
        require(block.timestamp < _elections[electionId].registrationDeadline, "Registration closed");
        require(voter != address(0), "Zero voter");

        _registered[electionId][voter] = true;
        emit VoterRegistered(electionId, voter);
    }

    /// @notice Derive la phase courante a partir de block.timestamp et des bornes de l'election.
    /// @dev Si commitEnd < revealStart, l'intervalle [commitEnd, revealStart) est etiquete Reveal ;
    ///      VotingSystem bloque de toute facon la revelation avant revealStart (double controle).
    function getCurrentPhase(uint256 electionId) public view returns (Phase) {
        Election storage e = _elections[electionId];
        if (!e.exists) {
            return Phase.None;
        }
        uint256 t = block.timestamp;
        if (t < e.commitStart) return Phase.Registration;
        if (t < e.commitEnd) return Phase.Commit;
        if (t < e.revealEnd) return Phase.Reveal;
        return Phase.Closed;
    }

    // ------------------------------------------------------------------
    // Consultation  —  IElectionManager (deja fonctionnel)
    // ------------------------------------------------------------------

    function electionExists(uint256 electionId) public view returns (bool) {
        return _elections[electionId].exists;
    }

    function isRegistered(uint256 electionId, address voter) external view returns (bool) {
        return _registered[electionId][voter];
    }

    function candidateExists(uint256 electionId, uint256 candidateId) external view returns (bool) {
        return candidateId < _elections[electionId].candidateCount;
    }

    function candidateCount(uint256 electionId) external view returns (uint256) {
        return _elections[electionId].candidateCount;
    }

    function commitStart(uint256 electionId) external view returns (uint256) {
        return _elections[electionId].commitStart;
    }

    function commitEnd(uint256 electionId) external view returns (uint256) {
        return _elections[electionId].commitEnd;
    }

    function revealStart(uint256 electionId) external view returns (uint256) {
        return _elections[electionId].revealStart;
    }

    function revealEnd(uint256 electionId) external view returns (uint256) {
        return _elections[electionId].revealEnd;
    }

    /// @notice Nom d'un candidat (utile au frontend). Hors interface.
    function getCandidate(uint256 electionId, uint256 candidateId)
        external
        view
        returns (uint256 id, string memory name)
    {
        Candidate storage c = _candidates[electionId][candidateId];
        return (c.id, c.name);
    }
}
