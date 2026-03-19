import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";
import { startAnchor, BankrunProvider } from "anchor-bankrun";
import { Keypair, LAMPORTS_PER_SOL, SystemProgram, ComputeBudgetProgram } from "@solana/web3.js";
import { expect } from "chai";

describe("contract", () => {
  it("runs crowdfunding tests", async () => {
    const donor1 = Keypair.generate();
    const donor2 = Keypair.generate();

    const context = await startAnchor(".", [], [
      {
        address: donor1.publicKey,
        info: {
          lamports: 2000 * LAMPORTS_PER_SOL,
          data: Buffer.alloc(0),
          owner: SystemProgram.programId,
          executable: false,
        },
      },
      {
        address: donor2.publicKey,
        info: {
          lamports: 2000 * LAMPORTS_PER_SOL,
          data: Buffer.alloc(0),
          owner: SystemProgram.programId,
          executable: false,
        },
      }
    ]);
    const provider = new BankrunProvider(context);
    anchor.setProvider(provider);

    const program = anchor.workspace.Contract;

    const creator = provider.wallet;

    const campaign = Keypair.generate();

    let clock = await context.banksClient.getClock();
    const currentTimestamp = Number(clock.unixTimestamp);
    const deadline = currentTimestamp + 86400; // Tomorrow
    const goal = new BN(1000 * LAMPORTS_PER_SOL);

    // 1. Try creating campaign with deadline in the past -> fail
    const pastCampaign = Keypair.generate();
    try {
      await program.methods
        .createCampaign(goal, new BN(currentTimestamp - 1000))
        .accounts({
          campaign: pastCampaign.publicKey,
          creator: creator.publicKey,
        })
        .signers([pastCampaign])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    // 2. Create a campaign
    await program.methods
      .createCampaign(goal, new BN(deadline))
      .accounts({
        campaign: campaign.publicKey,
        creator: creator.publicKey,
      })
      .signers([campaign])
      .rpc();

    let campaignData = await program.account.campaign.fetch(campaign.publicKey);
    expect(campaignData.goal.toString()).to.equal(goal.toString());
    expect(campaignData.raised.toString()).to.equal("0");

    // 3. Contribute 600 SOL
    await program.methods
      .contribute(new BN(600 * LAMPORTS_PER_SOL))
      .accounts({
        campaign: campaign.publicKey,
        donor: donor1.publicKey,
      })
      .signers([donor1])
      .rpc();

    campaignData = await program.account.campaign.fetch(campaign.publicKey);
    expect(campaignData.raised.toString()).to.equal((600 * LAMPORTS_PER_SOL).toString());

    // 4. Contribute 500 SOL
    await program.methods
      .contribute(new BN(500 * LAMPORTS_PER_SOL))
      .accounts({
        campaign: campaign.publicKey,
        donor: donor2.publicKey,
      })
      .signers([donor2])
      .rpc();

    campaignData = await program.account.campaign.fetch(campaign.publicKey);
    expect(campaignData.raised.toString()).to.equal((1100 * LAMPORTS_PER_SOL).toString());

    // 5. Try withdraw before deadline -> fail
    try {
      await program.methods
        .withdraw()
        .accounts({
          campaign: campaign.publicKey,
        })
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    // 6. Wait until after deadline and withdraw -> success
    const ClockClass = clock.constructor as any;
    context.setClock(new ClockClass(
      clock.slot,
      clock.epochStartTimestamp,
      clock.epoch,
      clock.leaderScheduleEpoch,
      BigInt(deadline + 10)
    ));

    const initialCreatorBalance = await context.banksClient.getBalance(creator.publicKey);

    await program.methods
      .withdraw()
      .accounts({
        campaign: campaign.publicKey,
      })
      .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300000 })])
      .rpc();

    const finalCreatorBalance = await context.banksClient.getBalance(creator.publicKey);
    expect(Number(finalCreatorBalance) > Number(initialCreatorBalance)).to.be.true;

    campaignData = await program.account.campaign.fetch(campaign.publicKey);
    expect(campaignData.claimed).to.be.true;

    // 7. Try contributing after deadline -> fail
    try {
      await program.methods
        .contribute(new BN(100 * LAMPORTS_PER_SOL))
        .accounts({
          campaign: campaign.publicKey,
          donor: donor1.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300004 })])
        .signers([donor1])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    // 8. Try withdraw again -> fail
    try {
      await program.methods
        .withdraw()
        .accounts({
          campaign: campaign.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300001 })])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    // 9. Try refunding from a successful campaign -> fail
    try {
      await program.methods
        .refund()
        .accounts({
          campaign: campaign.publicKey,
          donor: donor1.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300005 })])
        .signers([donor1])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    // 10. Refund - Create campaign2 and fail goal
    const campaign2 = Keypair.generate();
    const deadline2 = Number(clock.unixTimestamp) + 100000;

    await program.methods
      .createCampaign(goal, new BN(deadline2))
      .accounts({
        campaign: campaign2.publicKey,
        creator: creator.publicKey,
      })
      .signers([campaign2])
      .rpc();

    await program.methods
      .contribute(new BN(400 * LAMPORTS_PER_SOL))
      .accounts({
        campaign: campaign2.publicKey,
        donor: donor1.publicKey,
      })
      .signers([donor1])
      .rpc();

    // 11. Try refunding before deadline -> fail
    try {
      await program.methods
        .refund()
        .accounts({
          campaign: campaign2.publicKey,
          donor: donor1.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300006 })])
        .signers([donor1])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    const ClockClass2 = clock.constructor as any;
    context.setClock(new ClockClass2(
      clock.slot,
      clock.epochStartTimestamp,
      clock.epoch,
      clock.leaderScheduleEpoch,
      BigInt(deadline2 + 10)
    ));

    // 12. Try refunding with a donor who did not contribute -> fail
    try {
      await program.methods
        .refund()
        .accounts({
          campaign: campaign2.publicKey,
          donor: donor2.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300007 })])
        .signers([donor2])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }

    const initialDonorBalance = await context.banksClient.getBalance(donor1.publicKey);

    // 13. Refund successful
    await program.methods
      .refund()
      .accounts({
        campaign: campaign2.publicKey,
        donor: donor1.publicKey,
      })
      .signers([donor1])
      .rpc();

    const finalDonorBalance = await context.banksClient.getBalance(donor1.publicKey);
    expect(Number(finalDonorBalance) > Number(initialDonorBalance)).to.be.true;

    // 14. Prevent double refund
    try {
      await program.methods
        .refund()
        .accounts({
          campaign: campaign2.publicKey,
          donor: donor1.publicKey,
        })
        .preInstructions([ComputeBudgetProgram.setComputeUnitLimit({ units: 300003 })])
        .signers([donor1])
        .rpc();
      expect.fail("Should have failed");
    } catch (e: any) {
      expect(e.message).to.not.include("Should have failed");
    }
  });
});
