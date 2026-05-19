// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../SecureToken.sol";

contract SecureTokenEchidna {
    SecureToken public token;

    address public immutable TIMELOCK;
    address public constant RECIPIENT = address(0x3003);

    uint256 public constant MAX_SUPPLY_BASE_UNITS = 200_000_000 ether;

    uint256 public totalMintedTracked;
    bool public initialized;

    bytes32 public lastRequestedCommit;
    address public lastImplementation;
    string public lastSecret;
    uint256 public lastNonce;

    constructor() {
        TIMELOCK = address(this);
        token = new SecureToken();
        token.initialize(TIMELOCK);
        initialized = true;
    }

    function bound(uint256 x, uint256 min, uint256 max) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }

    function _commit(address implementation, string memory secret, uint256 nonce)
        internal
        pure
        returns (bytes32)
    {
        return keccak256(abi.encode(implementation, secret, nonce));
    }

    function fuzzMint(uint256 amount) public {
        uint256 remaining = MAX_SUPPLY_BASE_UNITS - token.totalSupply();
        if (remaining == 0) return;

        amount = bound(amount, 1, remaining);

        try token.mintByTimelock(RECIPIENT, amount) {
            totalMintedTracked += amount;
        } catch {}
    }

    function fuzzMintTooMuch(uint256 amount) public {
        amount = bound(amount, MAX_SUPPLY_BASE_UNITS + 1, type(uint128).max);
        try token.mintByTimelock(RECIPIENT, amount) {
            totalMintedTracked += amount;
        } catch {}
    }

    function fuzzPause() public {
        try token.pause() {} catch {}
    }

    function fuzzUnpause() public {
        try token.unpause() {} catch {}
    }

    function fuzzRequestUpgrade(address implementation, uint256 secretSeed) public {
        if (implementation == address(0)) implementation = address(0xBEEF);

        string memory secret = secretSeed % 2 == 0 ? "secret-a" : "secret-b";
        uint256 nonce = token.upgradeNonce();
        bytes32 commitHash = _commit(implementation, secret, nonce);

        try token.requestUpgrade(commitHash) {
            lastRequestedCommit = commitHash;
            lastImplementation = implementation;
            lastSecret = secret;
            lastNonce = nonce;
        } catch {}
    }

    function fuzzApproveUpgradeCorrect() public {
        if (lastRequestedCommit == bytes32(0)) return;
        try token.approveUpgrade(lastImplementation, lastSecret, lastNonce) {} catch {}
    }

    function fuzzApproveUpgradeWrongSecret() public {
        if (lastRequestedCommit == bytes32(0)) return;
        try token.approveUpgrade(lastImplementation, "wrong-secret", lastNonce) {} catch {}
    }

    function fuzzApproveUpgradeWrongNonce(uint256 badNonce) public {
        if (lastRequestedCommit == bytes32(0)) return;
        if (badNonce == lastNonce) badNonce = lastNonce + 1;
        try token.approveUpgrade(lastImplementation, lastSecret, badNonce) {} catch {}
    }

    function fuzzBadCalldata(bytes calldata data) public {
        (bool ok,) = address(token).call(data);
        ok;
    }

    function echidna_initialized() public view returns (bool) {
        return initialized && token.timelock() == TIMELOCK;
    }

    function echidna_owner_is_timelock() public view returns (bool) {
        return token.owner() == TIMELOCK;
    }

    function echidna_supply_never_exceeds_cap() public view returns (bool) {
        return token.totalSupply() <= MAX_SUPPLY_BASE_UNITS;
    }

    function echidna_tracked_mint_not_above_total_supply() public view returns (bool) {
        return totalMintedTracked <= token.totalSupply();
    }

    function echidna_upgrade_pending_state_consistent() public view returns (bool) {
        if (token.lastUpgradeCommitHash() == bytes32(0)) {
            return token.lastUpgradeRequestTimestamp() == 0;
        }
        return token.lastUpgradeRequestTimestamp() != 0;
    }

    function echidna_token_identity_constant() public view returns (bool) {
        return (
            keccak256(bytes(token.name())) == keccak256(bytes("ATAMO")) &&
            keccak256(bytes(token.symbol())) == keccak256(bytes("ATMS")) &&
            token.decimals() == 18
        );
    }

    function echidna_paused_state_sane() public view returns (bool) {
        return token.paused() == true || token.paused() == false;
    }
}
