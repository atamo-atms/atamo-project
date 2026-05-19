// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/Ownable2StepUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract SecureToken is
    Initializable,
    ERC20Upgradeable,
    PausableUpgradeable,
    Ownable2StepUpgradeable,
    UUPSUpgradeable
{
    string public constant TOKEN_NAME = "ATAMO";
    string public constant TOKEN_SYMBOL = "ATMS";
    uint256 public constant MAX_SUPPLY = 200_000_000;

    uint256 public constant PROPOSAL_DELAY = 2 days;
    uint256 public constant PROPOSAL_EXPIRY = 30 days;

    address private _timelock;

    modifier onlyTimelock() {
        require(msg.sender == _timelock, "Not timelock");
        _;
    }

    // ===== Upgrade commit tracking =====
    bytes32 public lastUpgradeCommitHash;
    uint256 public lastUpgradeRequestTimestamp;
    uint256 public upgradeNonce;

    // New: upgrade must be explicitly approved before UUPS upgrade.
    bool public upgradeApproved;
    address public approvedUpgradeImplementation;

    event TimelockSet(address timelock);
    event UpgradeRequested(bytes32 commitHash, uint256 nonce);
    event UpgradeApproved(address implementation);
    event UpgradeConsumed(address implementation);

    function initialize(address timelock_) public initializer {
        require(timelock_ != address(0), "Timelock zero");

        __ERC20_init(TOKEN_NAME, TOKEN_SYMBOL);
        __Pausable_init();

        __Ownable_init(timelock_);
        __Ownable2Step_init();
        __UUPSUpgradeable_init();

        _timelock = timelock_;

        emit TimelockSet(timelock_);
    }

    function timelock() external view returns (address) {
        return _timelock;
    }

    // Prevent permanent loss of ownership
    function renounceOwnership() public pure override {
        revert("Renounce disabled");
    }

    // ===== Pause control =====
    function pause() external onlyTimelock {
        _pause();
    }

    function unpause() external onlyTimelock {
        _unpause();
    }

    // ===== Minting =====
    function mintByTimelock(address to, uint256 amountBaseUnits)
        external
        onlyTimelock
        whenNotPaused
    {
        require(
            totalSupply() + amountBaseUnits <= MAX_SUPPLY * 10 ** decimals(),
            "Max supply exceeded"
        );

        _mint(to, amountBaseUnits);
    }

    // ===== Upgrade Commit =====

    function requestUpgrade(bytes32 commitHash) external onlyTimelock {
        require(commitHash != bytes32(0), "Commit zero");
        require(lastUpgradeCommitHash == bytes32(0), "Upgrade already pending");
        require(!upgradeApproved, "Upgrade already approved");

        lastUpgradeCommitHash = commitHash;
        lastUpgradeRequestTimestamp = block.timestamp;

        emit UpgradeRequested(commitHash, upgradeNonce);
    }

    function approveUpgrade(
        address newImplementation,
        string calldata secret,
        uint256 nonce
    ) external onlyTimelock {
        require(newImplementation != address(0), "Implementation zero");
        require(nonce == upgradeNonce, "Bad nonce");
        require(lastUpgradeCommitHash != bytes32(0), "No upgrade pending");
        require(!upgradeApproved, "Upgrade already approved");

        require(
            keccak256(abi.encode(newImplementation, secret, nonce)) ==
                lastUpgradeCommitHash,
            "Commit mismatch"
        );

        require(
            block.timestamp >= lastUpgradeRequestTimestamp + PROPOSAL_DELAY &&
                block.timestamp <= lastUpgradeRequestTimestamp + PROPOSAL_EXPIRY,
            "Timing invalid"
        );

        lastUpgradeCommitHash = bytes32(0);
        lastUpgradeRequestTimestamp = 0;
        upgradeNonce++;

        upgradeApproved = true;
        approvedUpgradeImplementation = newImplementation;

        emit UpgradeApproved(newImplementation);
    }

    // ===== ENFORCED upgrade authorization =====

    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyTimelock
    {
        require(upgradeApproved, "Upgrade not approved");
        require(
            newImplementation == approvedUpgradeImplementation,
            "Implementation not approved"
        );

        upgradeApproved = false;
        approvedUpgradeImplementation = address(0);

        emit UpgradeConsumed(newImplementation);
    }

    uint256[48] private __gap;
}