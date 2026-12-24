// Deploiement sur blockchain locale Hardhat.
// Ordre impose par la dependance VotingSystem -> ElectionManager :
//   1) deployer ElectionManager
//   2) deployer VotingSystem en lui passant l'adresse d'ElectionManager
//
// Lancement :
//   npx hardhat node                 (terminal 1)
//   npm run deploy:local             (terminal 2)

const hre = require("hardhat");

async function main() {
  const ElectionManager = await hre.ethers.getContractFactory("ElectionManager");
  const electionManager = await ElectionManager.deploy();
  await electionManager.waitForDeployment();
  const emAddress = await electionManager.getAddress();
  console.log("ElectionManager deploye a :", emAddress);

  const VotingSystem = await hre.ethers.getContractFactory("VotingSystem");
  const votingSystem = await VotingSystem.deploy(emAddress);
  await votingSystem.waitForDeployment();
  const vsAddress = await votingSystem.getAddress();
  console.log("VotingSystem   deploye a :", vsAddress);

  console.log("\nA reporter dans le frontend (frontend/src/config) :");
  console.log(JSON.stringify({ ElectionManager: emAddress, VotingSystem: vsAddress }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
