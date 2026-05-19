// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ATMSParticipationVault
/// @notice ATMS staking, penalty-funded rewards, on-chain proposal registry, weighted support, proposal lifecycle, and execution-link tracking.
/// @dev Compatible with existing SecureToken.sol, Timelock.sol, and TokenActionRecorder.sol without requiring changes.
///      This contract is the participation/governance registry layer. It does not execute protocol actions directly.
contract ATMSParticipationVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS = 10_000;
    uint256 public constant PRECISION = 1e18;

    uint256 public constant REWARD_ELIGIBILITY_AGE = 30 days;
    uint256 public constant MAX_ACTIVE_LOTS = 5;

    uint256 public constant MAX_METADATA_URI_BYTES = 512;
    uint256 public constant MAX_SIGNAL_URI_BYTES = 512;
    uint256 public constant MAX_TITLE_BYTES = 120;

    uint256 public constant MIN_SUPPORT_WINDOW = 1 days;
    uint256 public constant MAX_SUPPORT_WINDOW = 180 days;
    uint256 public constant DEFAULT_PROPOSAL_COOLDOWN = 1 days;

    uint256 public constant PENALTY_LT_10_DAYS_BPS = 800;
    uint256 public constant PENALTY_LT_20_DAYS_BPS = 500;
    uint256 public constant PENALTY_LT_30_DAYS_BPS = 200;

    uint256 public constant MULTIPLIER_30_TO_365_BPS = 10_000;
    uint256 public constant MULTIPLIER_365_PLUS_BPS = 12_000;

    // "ether" here means 18-decimal token base units, not ETH.
    uint256 public constant TIER1_CAP = 100_000 ether;
    uint256 public constant TIER2_CAP = 500_000 ether;

    uint256 public constant STAKE_TIER1_BPS = 10_000;
    uint256 public constant STAKE_TIER2_BPS = 8_000;
    uint256 public constant STAKE_TIER3_BPS = 5_000;

    error ZeroAddress();
    error ZeroAmount();
    error ZeroHash();
    error EmptyURI();
    error URITooLong();
    error TitleTooLong();
    error UnsupportedURI();
    error LengthMismatch();
    error InvalidLot();
    error InvalidRequest();
    error InvalidProposal();
    error InvalidStatus();
    error InvalidWindow();
    error InvalidThreshold();
    error InsufficientStake();
    error WouldFallBelowMinimumStake();
    error LotAmountTooLarge();
    error CooldownNotFinished();
    error ProposalCooldownActive();
    error RequestAlreadyWithdrawn();
    error NothingToWithdraw();
    error NothingToClaim();
    error ForeignTokenRecoveryBlocked();
    error NotController();
    error NoParticipationRights();
    error NoSupportWeight();
    error SupportClosed();
    error MaxActiveLotsReached();
    error ProposalAlreadyExists();
    error ProposalDoesNotExist();
    error AlreadyLinked();
    error AlreadyFinalized();
    error NotFinalized();

    IERC20 public immutable token;
    address public immutable controller;
    uint256 public immutable minimumStake;
    uint256 public immutable cooldownPeriod;
    uint256 public immutable supportThreshold;
    uint256 public immutable proposalCreationCooldown;

    mapping(address => uint256) public activeStake;
    mapping(address => uint256) public pendingWithdrawalBalance;

    uint256 public totalActiveStaked;
    uint256 public totalPendingWithdrawal;

    uint256 public rewardPoolBalance;
    uint256 public undistributedPenaltyRewards;
    uint256 public accRewardPerShare;
    uint256 public totalRewardShares;

    mapping(address => uint256) public rewardShares;
    mapping(address => uint256) public rewardDebt;
    mapping(address => uint256) public accruedRewards;

    struct StakeHistory {
        uint256 totalStakedEver;
        uint256 totalRequestedForUnstakeEver;
        uint256 totalWithdrawnEver;
        uint256 totalPenaltyPaidEver;
        uint256 totalRewardsClaimedEver;
        uint256 proposalsCreatedEver;
        uint256 proposalsSupportedEver;
        uint256 lastStakeTime;
        uint256 lastFullExitTime;
        uint256 lastProposalCreatedAt;
    }

    mapping(address => StakeHistory) public histories;

    struct StakeLot {
        uint256 originalAmount;
        uint256 remainingAmount;
        uint64 startTime;
        uint64 closedTime;
    }

    mapping(address => StakeLot[]) public stakeLots;
    mapping(address => uint256) public activeLotCount;

    struct PendingWithdrawalRequest {
        uint256 lotId;
        uint256 grossAmount;
        uint256 penaltyAmount;
        uint64 requestedAt;
        uint64 unlockTime;
        bool withdrawn;
    }

    mapping(address => PendingWithdrawalRequest[]) public pendingRequests;

    struct SignalRecord {
        address account;
        bytes32 signalHash;
        bytes32 metadataHash;
        string metadataURI;
        uint64 timestamp;
    }

    uint256 public signalCount;
    mapping(uint256 => SignalRecord) public signals;

    enum ProposalCategory {
        GENERAL_SIGNAL,
        TOKEN_GOVERNANCE,
        TREASURY,
        PARAMETER_CHANGE,
        ECOSYSTEM,
        UPGRADE,
        OTHER
    }

    enum ProposalStatus {
        NONE,
        ACTIVE,
        SUPPORT_REACHED,
        CLOSED,
        LINKED_TO_EXECUTION,
        EXECUTED,
        CANCELLED,
        EXPIRED,
        REJECTED
    }

    struct GovernanceProposal {
        uint256 id;
        ProposalCategory category;
        ProposalStatus status;
        address creator;
        bytes32 proposalHash;
        bytes32 metadataHash;
        string metadataURI;
        string title;
        uint64 createdAt;
        uint64 supportStart;
        uint64 supportEnd;
        uint64 finalizedAt;
        uint256 supportWeight;
        uint256 supporterCount;
        uint256 finalSupportWeight;
        uint256 finalSupporterCount;
        uint256 threshold;
        uint256 linkedGovernanceProposalId;
        bytes32 linkedTimelockOperationId;
        bool exists;
    }

    uint256 public proposalCount;
    mapping(uint256 => GovernanceProposal) private _proposals;
    mapping(bytes32 => uint256) public proposalIdOfHash;
    mapping(address => uint256[]) private _proposalIdsByCreator;

    struct ProposalSupportPosition {
        uint256 supportWeight;
        uint64 firstSupportedAt;
        uint64 updatedAt;
        bool exists;
    }

    mapping(uint256 => mapping(address => ProposalSupportPosition)) public supportOf;
    mapping(address => uint256[]) private _proposalIdsSupportedByUser;

    event Staked(address indexed account, uint256 indexed lotId, uint256 amount, uint256 newTotalActiveStake);

    event UnstakeRequested(
        address indexed account,
        uint256 indexed requestId,
        uint256 indexed lotId,
        uint256 grossAmount,
        uint256 penaltyReserved,
        uint256 unlockTime
    );

    event Withdrawn(address indexed account, uint256 indexed requestId, uint256 grossAmount, uint256 penaltyAmount, uint256 netAmount);
    event RewardsClaimed(address indexed account, uint256 amount);
    event Checkpoint(address indexed account, uint256 newRewardShares);

    event PenaltyAddedToPool(uint256 penaltyAmount, uint256 totalRewardPoolBalance);
    event UndistributedPenaltyStored(uint256 penaltyAmount, uint256 totalUndistributed);
    event UndistributedPenaltyFlushed(uint256 amountFlushed);

    event SignalSubmitted(
        uint256 indexed id,
        address indexed account,
        bytes32 indexed signalHash,
        bytes32 metadataHash,
        string metadataURI
    );

    event GovernanceProposalCreated(
        uint256 indexed id,
        address indexed creator,
        bytes32 indexed proposalHash,
        ProposalCategory category,
        bytes32 metadataHash,
        string metadataURI,
        string title,
        uint256 threshold,
        uint256 supportEnd
    );

    event ProposalSupportSubmitted(
        uint256 indexed proposalId,
        address indexed account,
        bytes32 indexed proposalHash,
        uint256 supportWeight
    );

    event ProposalSupportRefreshed(
        uint256 indexed proposalId,
        address indexed account,
        bytes32 indexed proposalHash,
        uint256 oldWeight,
        uint256 newWeight
    );

    event ProposalStatusChanged(
        uint256 indexed proposalId,
        bytes32 indexed proposalHash,
        ProposalStatus oldStatus,
        ProposalStatus newStatus
    );

    event ProposalFinalized(
        uint256 indexed proposalId,
        bytes32 indexed proposalHash,
        ProposalStatus finalStatus,
        uint256 finalSupportWeight,
        uint256 finalSupporterCount
    );

    event ProposalExecutionLinked(
        uint256 indexed proposalId,
        bytes32 indexed proposalHash,
        uint256 linkedGovernanceProposalId,
        bytes32 linkedTimelockOperationId
    );

    event ForeignTokenRecovered(address indexed token, address indexed to, uint256 amount);

    constructor(
        address token_,
        address controller_,
        uint256 minimumStake_,
        uint256 cooldown_,
        uint256 supportThreshold_,
        uint256 proposalCreationCooldown_
    ) {
        if (token_ == address(0) || controller_ == address(0)) revert ZeroAddress();
        if (minimumStake_ == 0 || cooldown_ == 0) revert ZeroAmount();
        if (supportThreshold_ == 0) revert InvalidThreshold();

        token = IERC20(token_);
        controller = controller_;
        minimumStake = minimumStake_;
        cooldownPeriod = cooldown_;
        supportThreshold = supportThreshold_;
        proposalCreationCooldown = proposalCreationCooldown_ == 0
            ? DEFAULT_PROPOSAL_COOLDOWN
            : proposalCreationCooldown_;
    }

    modifier onlyController() {
        if (msg.sender != controller) revert NotController();
        _;
    }

    function stake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        if (activeLotCount[msg.sender] >= MAX_ACTIVE_LOTS) revert MaxActiveLotsReached();

        _beforeBalanceChange(msg.sender);
        token.safeTransferFrom(msg.sender, address(this), amount);

        stakeLots[msg.sender].push(StakeLot({
            originalAmount: amount,
            remainingAmount: amount,
            startTime: uint64(block.timestamp),
            closedTime: 0
        }));

        activeLotCount[msg.sender] += 1;
        activeStake[msg.sender] += amount;
        totalActiveStaked += amount;

        StakeHistory storage h = histories[msg.sender];
        h.totalStakedEver += amount;
        h.lastStakeTime = block.timestamp;

        _afterBalanceChange(msg.sender);

        emit Staked(msg.sender, stakeLots[msg.sender].length - 1, amount, activeStake[msg.sender]);
    }

    function requestUnstakeFromLots(uint256[] calldata lotIds, uint256[] calldata amounts) external nonReentrant {
        uint256 n = lotIds.length;
        if (n == 0) revert ZeroAmount();
        if (n != amounts.length) revert LengthMismatch();

        uint256 totalRequested;
        StakeLot[] storage lots = stakeLots[msg.sender];

        for (uint256 i = 0; i < n; i++) {
            uint256 amount = amounts[i];
            if (amount == 0) revert ZeroAmount();

            uint256 lotId = lotIds[i];
            if (lotId >= lots.length) revert InvalidLot();

            StakeLot storage lot = lots[lotId];
            if (lot.remainingAmount < amount) revert LotAmountTooLarge();

            totalRequested += amount;
        }

        if (activeStake[msg.sender] < totalRequested) revert InsufficientStake();

        uint256 remainingActive = activeStake[msg.sender] - totalRequested;
        if (remainingActive != 0 && remainingActive < minimumStake) revert WouldFallBelowMinimumStake();

        _beforeBalanceChange(msg.sender);

        StakeHistory storage h = histories[msg.sender];
        h.totalRequestedForUnstakeEver += totalRequested;

        for (uint256 i = 0; i < n; i++) {
            uint256 lotId = lotIds[i];
            uint256 amount = amounts[i];
            StakeLot storage lot = lots[lotId];

            uint256 age = block.timestamp - lot.startTime;
            uint256 penaltyBps = _penaltyBpsForAge(age);
            uint256 penaltyAmount = (amount * penaltyBps) / BPS;

            lot.remainingAmount -= amount;
            if (lot.remainingAmount == 0 && lot.closedTime == 0) {
                lot.closedTime = uint64(block.timestamp);
                activeLotCount[msg.sender] -= 1;
            }

            pendingRequests[msg.sender].push(PendingWithdrawalRequest({
                lotId: lotId,
                grossAmount: amount,
                penaltyAmount: penaltyAmount,
                requestedAt: uint64(block.timestamp),
                unlockTime: uint64(block.timestamp + cooldownPeriod),
                withdrawn: false
            }));

            emit UnstakeRequested(
                msg.sender,
                pendingRequests[msg.sender].length - 1,
                lotId,
                amount,
                penaltyAmount,
                block.timestamp + cooldownPeriod
            );
        }

        activeStake[msg.sender] = remainingActive;
        pendingWithdrawalBalance[msg.sender] += totalRequested;
        totalActiveStaked -= totalRequested;
        totalPendingWithdrawal += totalRequested;

        if (remainingActive == 0) h.lastFullExitTime = block.timestamp;
        _afterBalanceChange(msg.sender);
    }

    function withdraw(uint256[] calldata requestIds) external nonReentrant {
        uint256 n = requestIds.length;
        if (n == 0) revert NothingToWithdraw();

        PendingWithdrawalRequest[] storage reqs = pendingRequests[msg.sender];
        uint256 totalGross;
        uint256 totalPenalty;
        uint256 totalNet;

        for (uint256 i = 0; i < n; i++) {
            uint256 requestId = requestIds[i];
            if (requestId >= reqs.length) revert InvalidRequest();

            PendingWithdrawalRequest storage r = reqs[requestId];
            if (r.withdrawn) revert RequestAlreadyWithdrawn();
            if (block.timestamp < r.unlockTime) revert CooldownNotFinished();

            r.withdrawn = true;
            uint256 net = r.grossAmount - r.penaltyAmount;
            totalGross += r.grossAmount;
            totalPenalty += r.penaltyAmount;
            totalNet += net;

            emit Withdrawn(msg.sender, requestId, r.grossAmount, r.penaltyAmount, net);
        }

        if (totalGross == 0) revert NothingToWithdraw();

        pendingWithdrawalBalance[msg.sender] -= totalGross;
        totalPendingWithdrawal -= totalGross;

        if (totalPenalty > 0) {
            _allocatePenaltyToRewards(totalPenalty);
            histories[msg.sender].totalPenaltyPaidEver += totalPenalty;
        }

        histories[msg.sender].totalWithdrawnEver += totalNet;
        token.safeTransfer(msg.sender, totalNet);
    }

    function claimRewards() external nonReentrant {
        _checkpoint(msg.sender);

        uint256 amount = accruedRewards[msg.sender];
        if (amount == 0) revert NothingToClaim();

        accruedRewards[msg.sender] = 0;
        rewardPoolBalance -= amount;
        histories[msg.sender].totalRewardsClaimedEver += amount;

        token.safeTransfer(msg.sender, amount);
        emit RewardsClaimed(msg.sender, amount);
    }

    function checkpoint(address account) external nonReentrant {
        _checkpoint(account);
    }

    function submitSignal(bytes32 signalHash, bytes32 metadataHash, string calldata metadataURI)
        external
        nonReentrant
        returns (uint256 id)
    {
        _validateHash(signalHash);
        _validateHash(metadataHash);
        _validatePermanentURI(metadataURI, MAX_SIGNAL_URI_BYTES);

        _checkpoint(msg.sender);
        if (!hasParticipationRights(msg.sender)) revert NoParticipationRights();

        id = ++signalCount;
        signals[id] = SignalRecord({
            account: msg.sender,
            signalHash: signalHash,
            metadataHash: metadataHash,
            metadataURI: metadataURI,
            timestamp: uint64(block.timestamp)
        });

        emit SignalSubmitted(id, msg.sender, signalHash, metadataHash, metadataURI);
    }

    function createProposal(
        ProposalCategory category,
        bytes32 metadataHash,
        string calldata metadataURI,
        string calldata title,
        uint64 supportWindow,
        uint256 customThreshold,
        uint256 nonce
    ) external nonReentrant returns (uint256 id, bytes32 proposalHash) {
        _validateHash(metadataHash);
        _validatePermanentURI(metadataURI, MAX_METADATA_URI_BYTES);
        _validateTitle(title);

        if (supportWindow < MIN_SUPPORT_WINDOW || supportWindow > MAX_SUPPORT_WINDOW) {
            revert InvalidWindow();
        }

        _checkpoint(msg.sender);
        if (!hasParticipationRights(msg.sender)) revert NoParticipationRights();

        StakeHistory storage h = histories[msg.sender];

        if (
            h.lastProposalCreatedAt != 0 &&
            block.timestamp < h.lastProposalCreatedAt + proposalCreationCooldown
        ) {
            revert ProposalCooldownActive();
        }

        proposalHash = _computeProposalHash(category, msg.sender, metadataHash, metadataURI, nonce);
        if (proposalIdOfHash[proposalHash] != 0) revert ProposalAlreadyExists();

        uint256 threshold = customThreshold == 0 ? supportThreshold : customThreshold;
        if (threshold == 0) revert InvalidThreshold();

        id = ++proposalCount;

        uint64 start = uint64(block.timestamp);
        uint64 end = uint64(block.timestamp + supportWindow);

        _proposals[id] = GovernanceProposal({
            id: id,
            category: category,
            status: ProposalStatus.ACTIVE,
            creator: msg.sender,
            proposalHash: proposalHash,
            metadataHash: metadataHash,
            metadataURI: metadataURI,
            title: title,
            createdAt: start,
            supportStart: start,
            supportEnd: end,
            finalizedAt: 0,
            supportWeight: 0,
            supporterCount: 0,
            finalSupportWeight: 0,
            finalSupporterCount: 0,
            threshold: threshold,
            linkedGovernanceProposalId: 0,
            linkedTimelockOperationId: bytes32(0),
            exists: true
        });

        proposalIdOfHash[proposalHash] = id;
        _proposalIdsByCreator[msg.sender].push(id);

        h.proposalsCreatedEver += 1;
        h.lastProposalCreatedAt = block.timestamp;

        emit GovernanceProposalCreated(
            id,
            msg.sender,
            proposalHash,
            category,
            metadataHash,
            metadataURI,
            title,
            threshold,
            end
        );
    }

    function submitOrRefreshProposalSupport(uint256 proposalId)
        external
        nonReentrant
        returns (bool isRefresh)
    {
        GovernanceProposal storage p = _proposal(proposalId);
        if (!_isSupportOpen(p)) revert SupportClosed();

        _checkpoint(msg.sender);
        if (!hasParticipationRights(msg.sender)) revert NoParticipationRights();

        uint256 newWeight = rewardShares[msg.sender];
        if (newWeight == 0) revert NoSupportWeight();

        ProposalSupportPosition storage pos = supportOf[proposalId][msg.sender];

        if (!pos.exists) {
            pos.supportWeight = newWeight;
            pos.firstSupportedAt = uint64(block.timestamp);
            pos.updatedAt = uint64(block.timestamp);
            pos.exists = true;

            p.supportWeight += newWeight;
            p.supporterCount += 1;

            _proposalIdsSupportedByUser[msg.sender].push(proposalId);
            histories[msg.sender].proposalsSupportedEver += 1;

            emit ProposalSupportSubmitted(proposalId, msg.sender, p.proposalHash, newWeight);
            _markSupportReachedIfNeeded(p);
            return false;
        }

        uint256 oldWeight = pos.supportWeight;
        p.supportWeight = p.supportWeight - oldWeight + newWeight;

        pos.supportWeight = newWeight;
        pos.updatedAt = uint64(block.timestamp);

        emit ProposalSupportRefreshed(proposalId, msg.sender, p.proposalHash, oldWeight, newWeight);
        _markSupportReachedIfNeeded(p);
        return true;
    }

    function finalizeProposal(uint256 proposalId) external nonReentrant {
        GovernanceProposal storage p = _proposal(proposalId);

        if (p.status != ProposalStatus.ACTIVE && p.status != ProposalStatus.SUPPORT_REACHED) {
            revert InvalidStatus();
        }

        bool windowEnded = block.timestamp > p.supportEnd;
        bool thresholdReached = p.supportWeight >= p.threshold;

        if (!windowEnded && !thresholdReached) revert SupportClosed();

        p.finalSupportWeight = p.supportWeight;
        p.finalSupporterCount = p.supporterCount;
        p.finalizedAt = uint64(block.timestamp);

        ProposalStatus oldStatus = p.status;

        if (thresholdReached) {
            p.status = ProposalStatus.CLOSED;
        } else {
            p.status = ProposalStatus.REJECTED;
        }

        emit ProposalStatusChanged(proposalId, p.proposalHash, oldStatus, p.status);
        emit ProposalFinalized(
            proposalId,
            p.proposalHash,
            p.status,
            p.finalSupportWeight,
            p.finalSupporterCount
        );
    }

    function expireProposal(uint256 proposalId) external onlyController {
        GovernanceProposal storage p = _proposal(proposalId);

        if (p.status != ProposalStatus.ACTIVE && p.status != ProposalStatus.SUPPORT_REACHED) {
            revert InvalidStatus();
        }

        if (block.timestamp <= p.supportEnd) revert SupportClosed();

        p.finalSupportWeight = p.supportWeight;
        p.finalSupporterCount = p.supporterCount;
        p.finalizedAt = uint64(block.timestamp);

        ProposalStatus oldStatus = p.status;
        p.status = p.supportWeight >= p.threshold ? ProposalStatus.CLOSED : ProposalStatus.EXPIRED;

        emit ProposalStatusChanged(proposalId, p.proposalHash, oldStatus, p.status);
        emit ProposalFinalized(
            proposalId,
            p.proposalHash,
            p.status,
            p.finalSupportWeight,
            p.finalSupporterCount
        );
    }

    function linkProposalExecution(
        uint256 proposalId,
        uint256 governanceProposalId,
        bytes32 timelockOperationId
    ) external onlyController {
        GovernanceProposal storage p = _proposal(proposalId);

        if (p.status != ProposalStatus.CLOSED && p.status != ProposalStatus.SUPPORT_REACHED) {
            revert NotFinalized();
        }

        if (p.linkedGovernanceProposalId != 0 || p.linkedTimelockOperationId != bytes32(0)) {
            revert AlreadyLinked();
        }

        if (governanceProposalId == 0 && timelockOperationId == bytes32(0)) {
            revert InvalidProposal();
        }

        p.linkedGovernanceProposalId = governanceProposalId;
        p.linkedTimelockOperationId = timelockOperationId;

        ProposalStatus oldStatus = p.status;
        p.status = ProposalStatus.LINKED_TO_EXECUTION;

        emit ProposalExecutionLinked(proposalId, p.proposalHash, governanceProposalId, timelockOperationId);
        emit ProposalStatusChanged(proposalId, p.proposalHash, oldStatus, p.status);
    }

    function markProposalExecuted(uint256 proposalId) external onlyController {
        GovernanceProposal storage p = _proposal(proposalId);

        if (
            p.status != ProposalStatus.LINKED_TO_EXECUTION &&
            p.status != ProposalStatus.CLOSED &&
            p.status != ProposalStatus.SUPPORT_REACHED
        ) {
            revert InvalidStatus();
        }

        ProposalStatus oldStatus = p.status;
        p.status = ProposalStatus.EXECUTED;

        if (p.finalizedAt == 0) {
            p.finalizedAt = uint64(block.timestamp);
        }

        emit ProposalStatusChanged(proposalId, p.proposalHash, oldStatus, p.status);
    }

    function cancelProposal(uint256 proposalId) external onlyController {
        GovernanceProposal storage p = _proposal(proposalId);

        if (p.status == ProposalStatus.EXECUTED || p.status == ProposalStatus.CANCELLED) {
            revert AlreadyFinalized();
        }

        ProposalStatus oldStatus = p.status;
        p.status = ProposalStatus.CANCELLED;

        if (p.finalizedAt == 0) {
            p.finalizedAt = uint64(block.timestamp);
        }

        emit ProposalStatusChanged(proposalId, p.proposalHash, oldStatus, p.status);
    }

    function recoverForeignToken(address foreignToken, address to, uint256 amount)
        external
        onlyController
        nonReentrant
    {
        if (foreignToken == address(token)) revert ForeignTokenRecoveryBlocked();
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        IERC20(foreignToken).safeTransfer(to, amount);
        emit ForeignTokenRecovered(foreignToken, to, amount);
    }

    function lotCount(address user) external view returns (uint256) {
        return stakeLots[user].length;
    }

    function pendingRequestCount(address user) external view returns (uint256) {
        return pendingRequests[user].length;
    }

    function proposal(uint256 proposalId) external view returns (GovernanceProposal memory) {
        return _proposal(proposalId);
    }

    function proposalByHash(bytes32 proposalHash) external view returns (GovernanceProposal memory) {
        uint256 id = proposalIdOfHash[proposalHash];
        if (id == 0) revert ProposalDoesNotExist();
        return _proposals[id];
    }

    function proposalIdsByCreator(address creator) external view returns (uint256[] memory) {
        return _proposalIdsByCreator[creator];
    }

    function proposalIdsSupportedByUser(address user) external view returns (uint256[] memory) {
        return _proposalIdsSupportedByUser[user];
    }

    function getProposalSummary(uint256 proposalId)
        external
        view
        returns (
            bytes32 proposalHash,
            address creator,
            ProposalCategory category,
            ProposalStatus status,
            string memory title,
            uint256 supportWeight,
            uint256 supporterCount,
            uint256 threshold,
            uint256 supportEnd,
            bool supportOpen
        )
    {
        GovernanceProposal storage p = _proposal(proposalId);

        return (
            p.proposalHash,
            p.creator,
            p.category,
            p.status,
            p.title,
            p.supportWeight,
            p.supporterCount,
            p.threshold,
            p.supportEnd,
            _isSupportOpen(p)
        );
    }

    function lotAge(address user, uint256 lotId) public view returns (uint256) {
        StakeLot storage lot = stakeLots[user][lotId];

        if (lot.remainingAmount == 0 && lot.closedTime != 0) {
            return lot.closedTime - lot.startTime;
        }

        return block.timestamp - lot.startTime;
    }

    function lotTimeMultiplierBps(address user, uint256 lotId) public view returns (uint256) {
        StakeLot storage lot = stakeLots[user][lotId];

        if (lot.remainingAmount == 0) return 0;

        return _timeMultiplierBpsForAge(block.timestamp - lot.startTime);
    }

    function matureActiveStake(address user) public view returns (uint256 totalMature) {
        StakeLot[] storage lots = stakeLots[user];
        uint256 n = lots.length;

        for (uint256 i = 0; i < n; i++) {
            StakeLot storage lot = lots[i];

            if (lot.remainingAmount == 0) continue;

            if (block.timestamp - lot.startTime >= REWARD_ELIGIBILITY_AGE) {
                totalMature += lot.remainingAmount;
            }
        }
    }

    function canParticipate(address user) public view returns (bool) {
        return matureActiveStake(user) >= minimumStake;
    }

    function hasParticipationRights(address user) public view returns (bool) {
        return canParticipate(user);
    }

    function currentRewardShares(address user) public view returns (uint256) {
        return _computeRewardShares(user);
    }

    function previewClaimableRewards(address user) external view returns (uint256) {
        uint256 shares = rewardShares[user];
        uint256 accumulated = accruedRewards[user];

        if (shares > 0) {
            uint256 pending = (shares * accRewardPerShare) / PRECISION;

            if (pending > rewardDebt[user]) {
                accumulated += pending - rewardDebt[user];
            }
        }

        return accumulated;
    }

    function previewWithdrawRequest(address user, uint256 requestId)
        external
        view
        returns (
            uint256 gross,
            uint256 penaltyAmount,
            uint256 net,
            uint256 unlockTime_,
            bool withdrawn
        )
    {
        PendingWithdrawalRequest storage r = pendingRequests[user][requestId];

        gross = r.grossAmount;
        penaltyAmount = r.penaltyAmount;
        net = gross - penaltyAmount;
        unlockTime_ = r.unlockTime;
        withdrawn = r.withdrawn;
    }

    function bucketNameForLot(address user, uint256 lotId) external view returns (string memory) {
        StakeLot storage lot = stakeLots[user][lotId];

        if (lot.remainingAmount == 0) return "closed";

        uint256 age = block.timestamp - lot.startTime;

        if (age < 30 days) return "under 30 days / 0x";
        if (age < 365 days) return "30 days to <365 days / 1.0x";

        return "365+ days / 1.2x";
    }

    function computeProposalHash(
        ProposalCategory category,
        address creator,
        bytes32 metadataHash,
        string calldata metadataURI,
        uint256 nonce
    ) external view returns (bytes32) {
        if (creator == address(0)) revert ZeroAddress();

        _validateHash(metadataHash);
        _validatePermanentURI(metadataURI, MAX_METADATA_URI_BYTES);

        return _computeProposalHash(category, creator, metadataHash, metadataURI, nonce);
    }

    function isSupportOpen(uint256 proposalId) external view returns (bool) {
        GovernanceProposal storage p = _proposal(proposalId);
        return _isSupportOpen(p);
    }

    function hasEnoughSupport(uint256 proposalId) external view returns (bool) {
        GovernanceProposal storage p = _proposal(proposalId);
        return p.supportWeight >= p.threshold;
    }

    function _beforeBalanceChange(address account) internal {
        _checkpoint(account);
        _removeShares(account);
    }

    function _afterBalanceChange(address account) internal {
        _addShares(account);
        _flushUndistributedPenaltiesIfPossible();

        emit Checkpoint(account, rewardShares[account]);
    }

    function _checkpoint(address account) internal {
        _settleRewards(account);
        _removeShares(account);
        _addShares(account);
        _flushUndistributedPenaltiesIfPossible();

        emit Checkpoint(account, rewardShares[account]);
    }

    function _settleRewards(address account) internal {
        uint256 shares = rewardShares[account];

        if (shares == 0) return;

        uint256 accumulated = (shares * accRewardPerShare) / PRECISION;
        uint256 debt = rewardDebt[account];

        if (accumulated > debt) {
            accruedRewards[account] += accumulated - debt;
        }
    }

    function _removeShares(address account) internal {
        uint256 shares = rewardShares[account];

        if (shares != 0) {
            totalRewardShares -= shares;
            rewardShares[account] = 0;
            rewardDebt[account] = 0;
        }
    }

    function _addShares(address account) internal {
        uint256 shares = _computeRewardShares(account);

        if (shares != 0) {
            rewardShares[account] = shares;
            totalRewardShares += shares;
            rewardDebt[account] = (shares * accRewardPerShare) / PRECISION;
        }
    }

    function _computeRewardShares(address account) internal view returns (uint256 shares) {
        StakeLot[] storage lots = stakeLots[account];
        uint256 n = lots.length;
        uint256 eligiblePrincipalConsumed;

        for (uint256 i = 0; i < n; i++) {
            StakeLot storage lot = lots[i];
            uint256 amount = lot.remainingAmount;

            if (amount == 0) continue;

            uint256 age = block.timestamp - lot.startTime;
            uint256 timeMultiplierBps = _timeMultiplierBpsForAge(age);

            if (timeMultiplierBps == 0) continue;

            uint256 baseWeight = _tieredWeightSlice(eligiblePrincipalConsumed, amount);

            eligiblePrincipalConsumed += amount;
            shares += (baseWeight * timeMultiplierBps) / BPS;
        }
    }

    function _tieredWeightSlice(uint256 startConsumed, uint256 amount)
        internal
        pure
        returns (uint256 weight)
    {
        if (amount == 0) return 0;

        uint256 remaining = amount;
        uint256 cursor = startConsumed;

        if (cursor < TIER1_CAP) {
            uint256 tierRoom = TIER1_CAP - cursor;
            uint256 tierAmt = remaining < tierRoom ? remaining : tierRoom;

            weight += (tierAmt * STAKE_TIER1_BPS) / BPS;
            remaining -= tierAmt;
            cursor += tierAmt;
        }

        if (remaining > 0 && cursor < TIER2_CAP) {
            uint256 tierRoom = TIER2_CAP - cursor;
            uint256 tierAmt = remaining < tierRoom ? remaining : tierRoom;

            weight += (tierAmt * STAKE_TIER2_BPS) / BPS;
            remaining -= tierAmt;
        }

        if (remaining > 0) {
            weight += (remaining * STAKE_TIER3_BPS) / BPS;
        }
    }

    function _allocatePenaltyToRewards(uint256 penaltyAmount) internal {
        rewardPoolBalance += penaltyAmount;

        if (totalRewardShares == 0) {
            undistributedPenaltyRewards += penaltyAmount;

            emit UndistributedPenaltyStored(penaltyAmount, undistributedPenaltyRewards);
            emit PenaltyAddedToPool(penaltyAmount, rewardPoolBalance);

            return;
        }

        accRewardPerShare += (penaltyAmount * PRECISION) / totalRewardShares;

        emit PenaltyAddedToPool(penaltyAmount, rewardPoolBalance);
    }

    function _flushUndistributedPenaltiesIfPossible() internal {
        uint256 pending = undistributedPenaltyRewards;

        if (pending == 0 || totalRewardShares == 0) return;

        undistributedPenaltyRewards = 0;
        accRewardPerShare += (pending * PRECISION) / totalRewardShares;

        emit UndistributedPenaltyFlushed(pending);
    }

    function _proposal(uint256 proposalId) internal view returns (GovernanceProposal storage p) {
        p = _proposals[proposalId];

        if (!p.exists) revert ProposalDoesNotExist();
    }

    function _computeProposalHash(
        ProposalCategory category,
        address creator,
        bytes32 metadataHash,
        string calldata metadataURI,
        uint256 nonce
    ) internal view returns (bytes32) {
        return keccak256(
            abi.encode(
                block.chainid,
                address(this),
                category,
                creator,
                metadataHash,
                keccak256(bytes(metadataURI)),
                nonce
            )
        );
    }

    function _isSupportOpen(GovernanceProposal storage p) internal view returns (bool) {
        return (
            (p.status == ProposalStatus.ACTIVE || p.status == ProposalStatus.SUPPORT_REACHED) &&
            block.timestamp >= p.supportStart &&
            block.timestamp <= p.supportEnd
        );
    }

    function _markSupportReachedIfNeeded(GovernanceProposal storage p) internal {
        if (p.status == ProposalStatus.ACTIVE && p.supportWeight >= p.threshold) {
            ProposalStatus oldStatus = p.status;
            p.status = ProposalStatus.SUPPORT_REACHED;

            emit ProposalStatusChanged(p.id, p.proposalHash, oldStatus, p.status);
        }
    }

    function _validateHash(bytes32 value) internal pure {
        if (value == bytes32(0)) revert ZeroHash();
    }

    function _validateTitle(string calldata title) internal pure {
        if (bytes(title).length > MAX_TITLE_BYTES) revert TitleTooLong();
    }

    function _validatePermanentURI(string calldata uri, uint256 maxBytes) internal pure {
        bytes calldata b = bytes(uri);

        if (b.length == 0) revert EmptyURI();
        if (b.length > maxBytes) revert URITooLong();

        if (_startsWith(b, "ipfs://") || _startsWith(b, "ar://")) return;

        if (
            _startsWith(b, "https://") &&
            (
                _contains(b, "/ipfs/") ||
                _contains(b, "/ipns/") ||
                _contains(b, "arweave.net/")
            )
        ) {
            return;
        }

        revert UnsupportedURI();
    }

    function _startsWith(bytes calldata data, string memory prefix) internal pure returns (bool) {
        bytes memory p = bytes(prefix);

        if (data.length < p.length) return false;

        for (uint256 i = 0; i < p.length; i++) {
            if (data[i] != p[i]) return false;
        }

        return true;
    }

    function _contains(bytes calldata data, string memory needle) internal pure returns (bool) {
        bytes memory n = bytes(needle);

        if (n.length == 0 || data.length < n.length) return false;

        for (uint256 i = 0; i <= data.length - n.length; i++) {
            bool ok = true;

            for (uint256 j = 0; j < n.length; j++) {
                if (data[i + j] != n[j]) {
                    ok = false;
                    break;
                }
            }

            if (ok) return true;
        }

        return false;
    }

    function _timeMultiplierBpsForAge(uint256 age) internal pure returns (uint256) {
        if (age < 30 days) return 0;
        if (age < 365 days) return MULTIPLIER_30_TO_365_BPS;

        return MULTIPLIER_365_PLUS_BPS;
    }

    function _penaltyBpsForAge(uint256 age) internal pure returns (uint256) {
        if (age < 10 days) return PENALTY_LT_10_DAYS_BPS;
        if (age < 20 days) return PENALTY_LT_20_DAYS_BPS;
        if (age < 30 days) return PENALTY_LT_30_DAYS_BPS;

        return 0;
    }
}
