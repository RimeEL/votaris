// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IElectionManager} from "./interfaces/IElectionManager.sol";

/// @title VotingSystem  —  Module de Sanaa AJRIR
/// @notice Mecanisme Commit-Reveal, prevention du double vote, comptage et publication
///         des resultats. C'est le SEUL contrat qui detient les compteurs de votes.
/// @dev Depend de IElectionManager en LECTURE SEULE. Peut etre developpe et teste
///      entierement contre MockElectionManager, sans attendre le contrat de Rime.
contract VotingSystem {
    // ------------------------------------------------------------------
    // Stockage
    // ------------------------------------------------------------------

    IElectionManager public immutable elections;

    // electionId => voter => engagement cryptographique
    mapping(uint256 => mapping(address => bytes32)) public commitmentOf;
    mapping(uint256 => mapping(address => bool)) public hasCommitted;
    mapping(uint256 => mapping(address => bool)) public hasRevealed;

    // electionId => candidateId => nombre de votes reveles
    mapping(uint256 => mapping(uint256 => uint256)) private _voteCount;

    // Compteurs globaux par election
    mapping(uint256 => uint256) public committedCount; // nb d'engagements deposes
    mapping(uint256 => uint256) public revealedCount;  // nb de votes reveles

    // ------------------------------------------------------------------
    // Evenements
    // ------------------------------------------------------------------

    event Committed(uint256 indexed electionId, address indexed voter, bytes32 commitment);
    event Revealed(uint256 indexed electionId, address indexed voter, uint256 indexed candidateId);

    // ------------------------------------------------------------------
    // Construction
    // ------------------------------------------------------------------

    constructor(address electionManager) {
        require(electionManager != address(0), "EM address zero");
        elections = IElectionManager(electionManager);
    }

    // ------------------------------------------------------------------
    // Commitment canonique  (DOIT etre identique cote frontend / Aya)
    // ------------------------------------------------------------------

    /// @notice Calcule l'engagement attendu pour un vote.
    /// @dev Lie au reseau (chainid), au contrat (address(this)), a l'election, a l'electeur,
    ///      au candidat et au nonce secret -> bloque le rejeu inter-reseaux / inter-contrats /
    ///      inter-elections. Le nonce DOIT etre un alea de 256 bits (bytes32).
    function computeCommitment(
        uint256 electionId,
        address voter,
        uint256 candidateId,
        bytes32 nonce
    ) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                block.chainid,
                address(this),
                electionId,
                voter,
                candidateId,
                nonce
            )
        );
    }

    // ------------------------------------------------------------------
    // Commit / Reveal  —  A IMPLEMENTER PAR SANAA
    // ------------------------------------------------------------------

    /// @notice Depose un engagement (le candidat reste secret a ce stade).
    function commitVote(uint256 electionId, bytes32 commitment) external {
        // TODO (Sanaa):
        //  - require(elections.electionExists(electionId), "No election");
        //  - require(elections.isRegistered(electionId, msg.sender), "Not registered");
        //  - require phase Commit :
        //      block.timestamp >= elections.commitStart(electionId) &&
        //      block.timestamp <  elections.commitEnd(electionId)
        //  - require(!hasCommitted[electionId][msg.sender], "Already committed"); // 1 seul depot, pas de modif
        //  - commitmentOf[electionId][msg.sender] = commitment;
        //  - hasCommitted[electionId][msg.sender] = true;
        //  - committedCount[electionId]++ ;
        //  - emit Committed(electionId, msg.sender, commitment);
        revert("TODO: commitVote");
    }

    /// @notice Revele un vote : le contrat recalcule le hash et le compare a l'engagement.
    function revealVote(uint256 electionId, uint256 candidateId, bytes32 nonce) external {
        // TODO (Sanaa):
        //  - require phase Reveal :
        //      block.timestamp >= elections.revealStart(electionId) &&
        //      block.timestamp <  elections.revealEnd(electionId)
        //  - require(hasCommitted[electionId][msg.sender], "No commit");
        //  - require(!hasRevealed[electionId][msg.sender], "Already revealed");
        //  - require(elections.candidateExists(electionId, candidateId), "Bad candidate");
        //  - bytes32 expected = computeCommitment(electionId, msg.sender, candidateId, nonce);
        //  - require(expected == commitmentOf[electionId][msg.sender], "Bad reveal"); // mauvais nonce/candidat
        //  - hasRevealed[electionId][msg.sender] = true;
        //  - revealedCount[electionId]++ ;
        //  - _voteCount[electionId][candidateId]++ ;
        //  - emit Revealed(electionId, msg.sender, candidateId);
        revert("TODO: revealVote");
    }

    // ------------------------------------------------------------------
    // Resultats  —  disponibles UNIQUEMENT apres revealEnd
    // ------------------------------------------------------------------

    /// @notice Resultats officiels : tableau indexe par candidateId (0..candidateCount-1).
    function getResults(uint256 electionId) external view returns (uint256[] memory results) {
        require(block.timestamp >= elections.revealEnd(electionId), "Results not available yet");

        uint256 n = elections.candidateCount(electionId);
        results = new uint256[](n);
        // TODO (Sanaa): remplir le tableau depuis _voteCount.
        // for (uint256 i = 0; i < n; i++) {
        //     results[i] = _voteCount[electionId][i];
        // }
    }

    /// @notice Nombre de votes engages mais jamais reveles (exclus du resultat).
    function getUnrevealedVotes(uint256 electionId) external view returns (uint256) {
        return committedCount[electionId] - revealedCount[electionId];
    }

    /// @notice Nombre de votes pour un candidat (consultable apres revealEnd uniquement).
    function votesFor(uint256 electionId, uint256 candidateId) external view returns (uint256) {
        require(block.timestamp >= elections.revealEnd(electionId), "Results not available yet");
        return _voteCount[electionId][candidateId];
    }
}
