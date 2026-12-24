// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IElectionManager} from "../interfaces/IElectionManager.sol";

/// @title MockElectionManager
/// @notice Implementation SIMULEE de IElectionManager, pour que Sanaa (VotingSystem),
///         Aya (frontend) et Hiba (securite) travaillent SANS attendre le vrai
///         ElectionManager de Rime.
/// @dev Toutes les donnees sont configurables a la main. A n'utiliser QUE pour les tests.
contract MockElectionManager is IElectionManager {
    struct MockElection {
        bool exists;
        uint256 candidateCount;
        uint256 commitStart;
        uint256 commitEnd;
        uint256 revealStart;
        uint256 revealEnd;
        mapping(address => bool) registered;
    }

    mapping(uint256 => MockElection) private _elections;

    /// @notice Cree / reconfigure une election fictive en un appel.
    function configureElection(
        uint256 electionId,
        uint256 candidateCount_,
        uint256 commitStart_,
        uint256 commitEnd_,
        uint256 revealStart_,
        uint256 revealEnd_
    ) external {
        MockElection storage e = _elections[electionId];
        e.exists = true;
        e.candidateCount = candidateCount_;
        e.commitStart = commitStart_;
        e.commitEnd = commitEnd_;
        e.revealStart = revealStart_;
        e.revealEnd = revealEnd_;
    }

    /// @notice Inscrit (ou desinscrit) un electeur fictif.
    function setRegistered(uint256 electionId, address voter, bool status) external {
        _elections[electionId].registered[voter] = status;
    }

    // --- IElectionManager (lecture) ---

    function electionExists(uint256 electionId) external view returns (bool) {
        return _elections[electionId].exists;
    }

    function isRegistered(uint256 electionId, address voter) external view returns (bool) {
        return _elections[electionId].registered[voter];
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
}
