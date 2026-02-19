// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../contracts/core/USDpb.sol";
import "../contracts/core/SOLV.sol";
import "../contracts/core/VEST.sol";
import "../contracts/psm/PegStabilityModule.sol";
import "../contracts/risk/CreditEnforcer.sol";
import "../contracts/lending/LendingMarket.sol";

/**
 * @title DeployPaybridge
 * @notice Full protocol deployment script
 */
contract DeployPaybridge is Script {
    // Mock USDT for testing (replace with mainnet address)
    address public usdt;
    
    // Deployed contracts
    USDpb public usdpb;
    SOLV public solv;
    VEST public vest;
    PegStabilityModule public psm;
    CreditEnforcer public enforcer;
    LendingMarket public lending;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        vm.startBroadcast(deployerPrivateKey);

        // Deploy core tokens
        console.log("Deploying USDpb...");
        usdpb = new USDpb();
        console.log("USDpb:", address(usdpb));

        console.log("Deploying SOLV...");
        solv = new SOLV(address(usdpb));
        console.log("SOLV:", address(solv));

        console.log("Deploying VEST...");
        vest = new VEST(address(usdpb));
        console.log("VEST:", address(vest));

        // Deploy PSM (mock USDT for now)
        console.log("Deploying PSM...");
        // For testing, deploy a mock USDT or use existing
        // usdt = address(new MockUSDT());
        // psm = new PegStabilityModule(address(usdpb), usdt);
        // console.log("PSM:", address(psm));
        // usdpb.setPSM(address(psm));

        // Deploy Credit Enforcer
        console.log("Deploying Credit Enforcer...");
        // Need oracle address - deploy mock or use existing
        // enforcer = new CreditEnforcer(
        //     address(usdpb),
        //     address(solv),
        //     address(vest),
        //     oracle
        // );
        // console.log("Credit Enforcer:", address(enforcer));

        // Deploy Lending Market
        console.log("Deploying Lending Market...");
        lending = new LendingMarket(address(usdpb));
        console.log("Lending Market:", address(lending));

        // Grant roles
        usdpb.grantRole(usdpb.MINTER_ROLE(), address(lending));

        vm.stopBroadcast();

        // Write deployment addresses
        string memory json = "{}";
        json = vm.serializeAddress(json, "USDpb", address(usdpb));
        json = vm.serializeAddress(json, "SOLV", address(solv));
        json = vm.serializeAddress(json, "VEST", address(vest));
        json = vm.serializeAddress(json, "LendingMarket", address(lending));
        
        vm.writeFile("./deployments/latest.json", json);
        console.log("Deployment complete!");
    }
}
