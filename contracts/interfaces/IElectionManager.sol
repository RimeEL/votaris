// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IElectionManager
/// @notice Interface FIGEE — seul point de communication entre ElectionManager (Rime)
///         et VotingSystem (Sanaa). Ne pas modifier sans accord de l'equipe.
/// @dev VotingSystem consomme cette interface en lecture seule. Aucune fonction
///      d'ecriture n'est exposee : la dependance est strictement unidirectionnelle
///      (VotingSystem -> ElectionManager).
interface IElectionManager {
    /// @notice Verifie qu'une election existe.
    function electionExists(uint256 electionId) external view returns (bool);

    /// @notice Verifie qu'un electeur est inscrit a une election.
    function isRegistered(uint256 electionId, address voter) external view returns (bool);

    /// @notice Verifie qu'un candidat existe pour une election.
    function candidateExists(uint256 electionId, uint256 candidateId) external view returns (bool);

    /// @notice Nombre de candidats d'une election (IDs continus : 0..candidateCount-1).
    function candidateCount(uint256 electionId) external view returns (uint256);

    /// @notice Debut de la phase de depot (Commit), en timestamp Unix.
    function commitStart(uint256 electionId) external view returns (uint256);

    /// @notice Fin de la phase de depot (Commit), en timestamp Unix.
    function commitEnd(uint256 electionId) external view returns (uint256);

    /// @notice Debut de la phase de revelation (Reveal), en timestamp Unix.
    function revealStart(uint256 electionId) external view returns (uint256);

    /// @notice Fin de la phase de revelation (Reveal), en timestamp Unix.
    function revealEnd(uint256 electionId) external view returns (uint256);
}
