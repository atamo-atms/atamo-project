const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Timelock branch coverage push — fixed", function () {
  let owner, guardian, attacker;
  let timelock, target;

  const DAY = 24 * 60 * 60;
  const MIN_DELAY = 2 * DAY;
  const GRACE = 60 * DAY;

  async function increaseTime(seconds) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine");
  }

  async function deployFixture() {
    [owner, guardian, attacker] = await ethers.getSigners();

    const Timelock = await ethers.getContractFactory("Timelock");
    timelock = await upgrades.deployProxy(
      Timelock,
      [owner.address, guardian.address, MIN_DELAY, GRACE],
      { kind: "uups", initializer: "initialize" }
    );
    await timelock.waitForDeployment();

    const DummyTarget = await ethers.getContractFactory("DummyTarget");
    target = await DummyTarget.deploy();
    await target.waitForDeployment();
  }

  beforeEach(async function () {
    await deployFixture();
  });

  function dataSetValue(value) {
    return target.interface.encodeFunctionData("setValue", [value]);
  }

  function dataPing() {
    return target.interface.encodeFunctionData("ping", []);
  }

  function dataRevert() {
    return target.interface.encodeFunctionData("alwaysRevert", []);
  }

  async function opIdOf(op) {
    return timelock.getOperationId(op.targetAddress, op.data, op.predecessor, op.salt);
  }

  async function scheduleOperation(value, saltLabel = "salt") {
    const targetAddress = await target.getAddress();
    const data = dataSetValue(value);
    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes(saltLabel));

    await timelock.connect(owner).schedule(
      targetAddress,
      data,
      predecessor,
      salt,
      MIN_DELAY
    );

    return { targetAddress, data, predecessor, salt };
  }

  async function schedulePing(saltLabel = "ping") {
    const targetAddress = await target.getAddress();
    const data = dataPing();
    const predecessor = ethers.ZeroHash;
    const salt = ethers.keccak256(ethers.toUtf8Bytes(saltLabel));

    await timelock.connect(owner).schedule(
      targetAddress,
      data,
      predecessor,
      salt,
      MIN_DELAY
    );

    return { targetAddress, data, predecessor, salt };
  }

  async function cancelOp(signer, op) {
    const id = await opIdOf(op);
    return timelock.connect(signer).cancel(id);
  }

  async function rescheduleOp(signer, op, newDelay) {
    const id = await opIdOf(op);
    return timelock.connect(signer).reschedule(id, newDelay);
  }

  describe("schedule edge branches", function () {
    it("rejects duplicate schedule for same operation", async function () {
      const op = await scheduleOperation(1, "duplicate-schedule");

      await expect(
        timelock.connect(owner).schedule(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt,
          MIN_DELAY
        )
      ).to.be.reverted;
    });

    it("rejects schedule below minDelay", async function () {
      await expect(
        timelock.connect(owner).schedule(
          await target.getAddress(),
          dataSetValue(2),
          ethers.ZeroHash,
          ethers.keccak256(ethers.toUtf8Bytes("below-min")),
          MIN_DELAY - 1
        )
      ).to.be.reverted;
    });

    it("rejects schedule by non-owner", async function () {
      await expect(
        timelock.connect(attacker).schedule(
          await target.getAddress(),
          dataSetValue(3),
          ethers.ZeroHash,
          ethers.keccak256(ethers.toUtf8Bytes("non-owner-schedule")),
          MIN_DELAY
        )
      ).to.be.reverted;
    });

    it("schedules different salts independently", async function () {
      const targetAddress = await target.getAddress();
      const data = dataSetValue(4);
      const predecessor = ethers.ZeroHash;

      await expect(
        timelock.connect(owner).schedule(
          targetAddress,
          data,
          predecessor,
          ethers.keccak256(ethers.toUtf8Bytes("salt-1")),
          MIN_DELAY
        )
      ).to.not.be.reverted;

      await expect(
        timelock.connect(owner).schedule(
          targetAddress,
          data,
          predecessor,
          ethers.keccak256(ethers.toUtf8Bytes("salt-2")),
          MIN_DELAY
        )
      ).to.not.be.reverted;
    });
  });

  describe("execute edge branches", function () {
    it("executes exactly at ETA boundary", async function () {
      const op = await scheduleOperation(10, "exact-eta");

      await increaseTime(MIN_DELAY);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.not.be.reverted;

      expect(await target.value()).to.equal(10);
    });

    it("rejects execute too early", async function () {
      const op = await scheduleOperation(11, "before-eta");

      await increaseTime(MIN_DELAY - 100);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("rejects execute after operation already executed", async function () {
      const op = await scheduleOperation(12, "execute-twice");

      await increaseTime(MIN_DELAY + 1);

      await timelock.connect(owner).execute(
        op.targetAddress,
        op.data,
        op.predecessor,
        op.salt
      );

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("rejects execute after grace period expires", async function () {
      const op = await scheduleOperation(13, "expired");

      await increaseTime(MIN_DELAY + GRACE + 1);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("rejects execute by non-owner", async function () {
      const op = await scheduleOperation(14, "non-owner-execute");

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(attacker).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("rejects execute of unscheduled operation", async function () {
      await expect(
        timelock.connect(owner).execute(
          await target.getAddress(),
          dataSetValue(15),
          ethers.ZeroHash,
          ethers.keccak256(ethers.toUtf8Bytes("never-scheduled"))
        )
      ).to.be.reverted;
    });

    it("rejects execute when predecessor has not been executed", async function () {
      const first = await scheduleOperation(100, "predecessor-first");

      const targetAddress = await target.getAddress();
      const data = dataSetValue(101);
      const predecessor = await opIdOf(first);
      const salt = ethers.keccak256(ethers.toUtf8Bytes("predecessor-second"));

      await timelock.connect(owner).schedule(
        targetAddress,
        data,
        predecessor,
        salt,
        MIN_DELAY
      );

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(owner).execute(
          targetAddress,
          data,
          predecessor,
          salt
        )
      ).to.be.reverted;
    });

    it("allows execute after predecessor has executed", async function () {
      const first = await scheduleOperation(200, "predecessor-ok-first");

      const targetAddress = await target.getAddress();
      const data = dataSetValue(201);
      const predecessor = await opIdOf(first);
      const salt = ethers.keccak256(ethers.toUtf8Bytes("predecessor-ok-second"));

      await timelock.connect(owner).schedule(
        targetAddress,
        data,
        predecessor,
        salt,
        MIN_DELAY
      );

      await increaseTime(MIN_DELAY + 1);

      await timelock.connect(owner).execute(
        first.targetAddress,
        first.data,
        first.predecessor,
        first.salt
      );

      await expect(
        timelock.connect(owner).execute(
          targetAddress,
          data,
          predecessor,
          salt
        )
      ).to.not.be.reverted;

      expect(await target.value()).to.equal(201);
    });

    it("bubbles failure if target call reverts", async function () {
      const targetAddress = await target.getAddress();
      const data = dataRevert();
      const predecessor = ethers.ZeroHash;
      const salt = ethers.keccak256(ethers.toUtf8Bytes("target-revert"));

      await timelock.connect(owner).schedule(
        targetAddress,
        data,
        predecessor,
        salt,
        MIN_DELAY
      );

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(owner).execute(
          targetAddress,
          data,
          predecessor,
          salt
        )
      ).to.be.reverted;
    });

    it("bubbles failure if malformed calldata is used", async function () {
      const targetAddress = await target.getAddress();
      const malformedData = "0x12345678";
      const predecessor = ethers.ZeroHash;
      const salt = ethers.keccak256(ethers.toUtf8Bytes("malformed-exec"));

      await timelock.connect(owner).schedule(
        targetAddress,
        malformedData,
        predecessor,
        salt,
        MIN_DELAY
      );

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(owner).execute(
          targetAddress,
          malformedData,
          predecessor,
          salt
        )
      ).to.be.reverted;
    });
  });

  describe("cancel edge branches", function () {
    it("owner can cancel before ready and execution later fails", async function () {
      const op = await scheduleOperation(20, "owner-cancel-before-ready");

      await cancelOp(owner, op);

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("guardian can cancel before ready", async function () {
      const op = await scheduleOperation(21, "guardian-cancel-before-ready");

      await expect(cancelOp(guardian, op)).to.not.be.reverted;
    });

    it("rejects cancel by attacker", async function () {
      const op = await scheduleOperation(22, "attacker-cancel");

      await expect(cancelOp(attacker, op)).to.be.reverted;
    });

    it("rejects cancel of unscheduled operation", async function () {
      const fakeOp = {
        targetAddress: await target.getAddress(),
        data: dataSetValue(23),
        predecessor: ethers.ZeroHash,
        salt: ethers.keccak256(ethers.toUtf8Bytes("cancel-unscheduled")),
      };

      await expect(cancelOp(owner, fakeOp)).to.be.reverted;
    });

    it("rejects cancel after execution", async function () {
      const op = await scheduleOperation(24, "cancel-after-execute");

      await increaseTime(MIN_DELAY + 1);

      await timelock.connect(owner).execute(
        op.targetAddress,
        op.data,
        op.predecessor,
        op.salt
      );

      await expect(cancelOp(owner, op)).to.be.reverted;
    });
  });

  describe("reschedule edge branches", function () {
    it("rejects reschedule by non-owner", async function () {
      const op = await scheduleOperation(30, "reschedule-non-owner");

      await expect(
        rescheduleOp(attacker, op, MIN_DELAY + DAY)
      ).to.be.reverted;
    });

    it("rejects reschedule of unscheduled operation", async function () {
      const fakeOp = {
        targetAddress: await target.getAddress(),
        data: dataSetValue(31),
        predecessor: ethers.ZeroHash,
        salt: ethers.keccak256(ethers.toUtf8Bytes("reschedule-unscheduled")),
      };

      await expect(
        rescheduleOp(owner, fakeOp, MIN_DELAY + DAY)
      ).to.be.reverted;
    });

    it("does not reduce effective execution time", async function () {
      const op = await scheduleOperation(32, "reschedule-same-earlier");

      // reschedule to same delay → may be allowed depending on implementation
      await rescheduleOp(owner, op, MIN_DELAY);

      // but execution timing must still respect delay
      await increaseTime(MIN_DELAY - 50);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;
    });

    it("allows multiple pushes later and only executes after final ETA", async function () {
      const op = await scheduleOperation(33, "reschedule-multiple");

      await rescheduleOp(owner, op, MIN_DELAY + DAY);
      await rescheduleOp(owner, op, MIN_DELAY + 2 * DAY);

      await increaseTime(MIN_DELAY + DAY + 10);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.be.reverted;

      await increaseTime(DAY + 10);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.not.be.reverted;

      expect(await target.value()).to.equal(33);
    });

    it("rejects reschedule after execution", async function () {
      const op = await scheduleOperation(34, "reschedule-after-execute");

      await increaseTime(MIN_DELAY + 1);

      await timelock.connect(owner).execute(
        op.targetAddress,
        op.data,
        op.predecessor,
        op.salt
      );

      await expect(
        rescheduleOp(owner, op, MIN_DELAY + DAY)
      ).to.be.reverted;
    });
  });

  describe("admin/self-call branch coverage", function () {
    it("rejects direct setGuardian from owner because only timelock self-call may update it", async function () {
      await expect(
        timelock.connect(owner).setGuardian(ethers.ZeroAddress)
      ).to.be.reverted;
    });

    it("rejects direct setMinDelay from owner because only timelock self-call may update it", async function () {
      await expect(
        timelock.connect(owner).setMinDelay(MIN_DELAY + 1)
      ).to.be.reverted;
    });

    it("rejects direct setGracePeriod from owner because only timelock self-call may update it", async function () {
      await expect(
        timelock.connect(owner).setGracePeriod(GRACE + 1)
      ).to.be.reverted;
    });

    it("schedules and executes a harmless ping call", async function () {
      const op = await schedulePing("ping-final");

      await increaseTime(MIN_DELAY + 1);

      await expect(
        timelock.connect(owner).execute(
          op.targetAddress,
          op.data,
          op.predecessor,
          op.salt
        )
      ).to.not.be.reverted;

      expect(await target.pinged()).to.equal(true);
    });
  });
});
