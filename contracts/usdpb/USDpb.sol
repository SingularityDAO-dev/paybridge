// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title USDpb
 * @notice Paybridge stablecoin - backed by RWA and digital assets
 * @dev Mintable 1:1 against USDT via PSM
 */
contract USDpb is ERC20, AccessControl, Pausable {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    // PSM contract allowed to mint/burn
    address public psm;
    
    event PSMUpdated(address indexed oldPSM, address indexed newPSM);

    constructor() ERC20("Paybridge USD", "USDpb") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    function setPSM(address _psm) external onlyRole(DEFAULT_ADMIN_ROLE) {
        address oldPSM = psm;
        psm = _psm;
        _grantRole(MINTER_ROLE, _psm);
        _grantRole(BURNER_ROLE, _psm);
        emit PSMUpdated(oldPSM, _psm);
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) whenNotPaused {
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyRole(BURNER_ROLE) whenNotPaused {
        _burn(from, amount);
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    function decimals() public pure override returns (uint8) {
        return 6; // USDT compatibility
    }
}
