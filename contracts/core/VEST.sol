// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "./USDpb.sol";

/**
 * @title VEST
 * @notice Term-based fixed yield token
 * @dev Fixed maturity with scheduled coupon payments
 */
contract VEST is ERC20, AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
    bytes32 public constant CONFIG_ROLE = keccak256("CONFIG_ROLE");

    USDpb public usdpb;

    struct Term {
        uint256 maturity;      // Unix timestamp when term ends
        uint256 couponRateBPS; // Coupon rate in basis points
        uint256 faceValue;     // Principal + total coupon
        bool redeemed;
    }

    mapping(uint256 => Term) public terms;
    mapping(address => mapping(uint256 => uint256)) public userTermBalance;
    uint256 public nextTermId;
    
    // Coupon schedule: monthly, quarterly, yearly
    enum CouponFrequency { MONTHLY, QUARTERLY, YEARLY }
    CouponFrequency public couponFrequency;

    uint256 public constant BPS_DENOMINATOR = 10000;
    uint256 public maxDuration = 365 days;

    event TermCreated(uint256 indexed termId, uint256 maturity, uint256 couponRateBPS);
    event VESTMinted(address indexed user, uint256 indexed termId, uint256 amount);
    event VESTRedeemed(address indexed user, uint256 indexed termId, uint256 amount);
    event CouponPaid(address indexed user, uint256 indexed termId, uint256 amount);

    constructor(address _usdpb) ERC20("Paybridge Term", "VEST") {
        usdpb = USDpb(_usdpb);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        couponFrequency = CouponFrequency.MONTHLY;
    }

    function setMaxDuration(uint256 _duration) external onlyRole(CONFIG_ROLE) {
        maxDuration = _duration;
    }

    /**
     * @notice Create a new term offering
     * @param duration Duration in seconds
     * @param couponRateBPS Annual coupon rate in basis points
     */
    function createTerm(
        uint256 duration,
        uint256 couponRateBPS
    ) external onlyRole(ISSUER_ROLE) returns (uint256 termId) {
        require(duration <= maxDuration, "Duration exceeds max");
        
        termId = nextTermId++;
        uint256 maturity = block.timestamp + duration;
        
        // Face value = principal + total coupon (simple interest)
        uint256 totalCoupon = (1000000 * couponRateBPS * duration) / (BPS_DENOMINATOR * 365 days);
        uint256 faceValue = 1000000 + totalCoupon; // Base 1 USDpb

        terms[termId] = Term({
            maturity: maturity,
            couponRateBPS: couponRateBPS,
            faceValue: faceValue,
            redeemed: false
        });

        emit TermCreated(termId, maturity, couponRateBPS);
    }

    /**
     * @notice Mint VEST for a specific term
     */
    function mint(uint256 termId, uint256 usdpbAmount) external {
        Term storage term = terms[termId];
        require(term.maturity > 0, "Term does not exist");
        require(block.timestamp < term.maturity, "Term matured");

        // Transfer USDpb
        usdpb.transferFrom(msg.sender, address(this), usdpbAmount);

        // Calculate VEST tokens (1 USDpb = 1 VEST at face value ratio)
        uint256 vestAmount = (usdpbAmount * 1000000) / term.faceValue;

        userTermBalance[msg.sender][termId] += vestAmount;
        _mint(msg.sender, vestAmount);

        emit VESTMinted(msg.sender, termId, vestAmount);
    }

    /**
     * @notice Redeem VEST after maturity for face value
     */
    function redeem(uint256 termId) external {
        Term storage term = terms[termId];
        require(block.timestamp >= term.maturity, "Term not matured");
        require(!term.redeemed, "Already redeemed");

        uint256 balance = userTermBalance[msg.sender][termId];
        require(balance > 0, "No VEST balance");

        // Calculate payout at face value
        uint256 payout = (balance * term.faceValue) / 1000000;

        userTermBalance[msg.sender][termId] = 0;
        _burn(msg.sender, balance);

        usdpb.transfer(msg.sender, payout);

        emit VESTRedeemed(msg.sender, termId, payout);
    }

    /**
     * @notice Claim coupon payments during term
     * (Simplified - in production would track claim timestamps)
     */
    function claimCoupon(uint256 termId) external {
        // Coupon logic would go here
        // Track last claim, calculate accrued coupon, transfer USDpb
    }

    function decimals() public view override returns (uint8) {
        return usdpb.decimals();
    }
}
