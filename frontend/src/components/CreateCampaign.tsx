"use client";

import { useCrowdfunding } from "@/hooks/useCrowdfunding";
import { Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import BN from "bn.js";
import { CalendarIcon, BanknoteIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setCreateFormGoal,
  setCreateFormDeadlineDate,
  setCreateFormLoading,
  resetCreateForm,
} from "@/store/uiSlice";

export default function CreateCampaign() {
  const { program, wallet } = useCrowdfunding();
  const dispatch = useAppDispatch();
  const { goal, deadlineDate, loading } = useAppSelector(
    (state) => state.ui.createForm
  );

  const handleCreate = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!program || !wallet) return alert("Please connect your wallet first.");

    try {
      dispatch(setCreateFormLoading(true));
      const campaignKeypair = Keypair.generate();

      const goalLamports = new BN(Number.parseFloat(goal) * LAMPORTS_PER_SOL);
      const deadlineTimestamp = new BN(
        Math.floor(new Date(deadlineDate).getTime() / 1000)
      );

      const tx = await program.methods
        .createCampaign(goalLamports, deadlineTimestamp)
        .accounts({
          campaign: campaignKeypair.publicKey,
          creator: wallet.publicKey,
        })
        .signers([campaignKeypair])
        .rpc();

      alert(`Campaign created successfully! TX: ${tx}`);
      dispatch(resetCreateForm());
    } catch (error: unknown) {
      const err = error as Error;
      console.error(err);
      alert(`Error creating campaign: ${err.message}`);
    } finally {
      dispatch(setCreateFormLoading(false));
    }
  };

  return (
    <div className="border border-slate-200 rounded-2xl p-6 bg-white shadow-sm h-fit sticky top-24">
      <h3 className="text-xl font-bold mb-4">Create Campaign</h3>
      <p className="text-sm text-slate-500 mb-6">
        Start your own fundraising journey on Solana.
      </p>
      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label
            htmlFor="goalInput"
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Goal (SOL)
          </label>
          <div className="relative">
            <BanknoteIcon className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
            <input
              id="goalInput"
              type="number"
              step="0.01"
              required
              value={goal}
              onChange={(e) => dispatch(setCreateFormGoal(e.target.value))}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="e.g. 10"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="deadlineInput"
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Deadline Date & Time
          </label>
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
            <input
              id="deadlineInput"
              type="datetime-local"
              required
              value={deadlineDate}
              onChange={(e) => dispatch(setCreateFormDeadlineDate(e.target.value))}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading || !program}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed"
        >
          {loading ? "Creating..." : "Create Campaign"}
        </button>
      </form>
    </div>
  );
}
