// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../contracts/core/USDpb.sol";
import "../contracts/core/SOLV.sol";
import "../contracts/core/VEST.sol";

contract USDpbTest is Test {
    USDpb usdpb;
    address admin = address(1);
    address minter = address(2);
    address user = address(3);

    function setUp() public {
        vm.prank(admin);
        usdpb = new USDpb();
    }

    function test_Deployment() public {
        assertEq(usdpb.name(), "Paybridge USD");
        assertEq(usdpb.symbol(), "USDpb");
        assertEq(usdpb.decimals(), 6);
    }

    function test_SetPSM() public {
        vm.prank(admin);
        usdpb.setPSM(minter);
        
        assertTrue(usdpb.hasRole(usdpb.MINTER_ROLE(), minter));
        assertTrue(usdpb.hasRole(usdpb.BURNER_ROLE(), minter));
    }

    function test_MintBurn() public {
        // Setup PSM
        vm.prank(admin);
        usdpb.setPSM(minter);

        // Mint
        vm.prank(minter);
        usdpb.mint(user, 1000e6);
        assertEq(usdpb.balanceOf(user), 1000e6);

        // Burn
        vm.prank(minter);
        usdpb.burn(user, 500e6);
        assertEq(usdpb.balanceOf(user), 500e6);
    }
}

contract SOLVTest is Test {
    USDpb usdpb;
    SOLV solv;
    address admin = address(1);
    address user = address(2);

    function setUp() public {
        vm.startPrank(admin);
        usdpb = new USDpb();
        usdpb.setPSM(admin); // Admin as minter for testing
        solv = new SOLV(address(usdpb));
        vm.stopPrank();

        // Give user some USDpb
        vm.prank(admin);
        usdpb.mint(user, 10000e6);
    }

    function test_MintSOLV() public {
        vm.startPrank(user);
        usdpb.approve(address(solv), 1000e6);
        solv.mint(1000e6);
        vm.stopPrank();

        assertEq(solv.balanceOf(user), 1000e6);
        assertEq(solv.principal(user), 1000e6);
    }

    function test_YieldAccrual() public {
        // Mint SOLV
        vm.startPrank(user);
        usdpb.approve(address(solv), 1000e6);
        solv.mint(1000e6);
        vm.stopPrank();

        // Fast forward 1 year
        vm.warp(block.timestamp + 365 days);

        // Check accrued yield
        uint256 yield = solv.accruedYield(user);
        // At 5% APY, should be approx 50 USDpb (minus some for precision)
        assertGt(yield, 49e6);
        assertLt(yield, 51e6);
    }
}

contract VESTTest is Test {
    USDpb usdpb;
    VEST vest;
    address admin = address(1);
    address user = address(2);

    function setUp() public {
        vm.startPrank(admin);
        usdpb = new USDpb();
        usdpb.setPSM(admin);
        vest = new VEST(address(usdpb));
        vest.grantRole(vest.ISSUER_ROLE(), admin);
        vm.stopPrank();

        vm.prank(admin);
        usdpb.mint(user, 10000e6);
    }

    function test_CreateTerm() public {
        vm.prank(admin);
        uint256 termId = vest.createTerm(90 days, 1000); // 10% APY

        assertEq(termId, 0);
        
        (uint256 maturity, uint256 couponRateBPS,,) = vest.terms(termId);
        assertEq(couponRateBPS, 1000);
        assertEq(maturity, block.timestamp + 90 days);
    }

    function test_MintRedeemVEST() public {
        // Create term
        vm.prank(admin);
        uint256 termId = vest.createTerm(90 days, 1000);

        // Mint VEST
        vm.startPrank(user);
        usdpb.approve(address(vest), 1000e6);
        vest.mint(termId, 1000e6);
        vm.stopPrank();

        assertGt(vest.balanceOf(user), 0);

        // Fast forward past maturity
        vm.warp(block.timestamp + 91 days);

        // Redeem
        uint256 balance = vest.balanceOf(user);
        vm.prank(user);
        vest.redeem(termId);

        // Should receive more than principal (principal + coupon)
        assertGt(usdpb.balanceOf(user), 10000e6);
    }
}
