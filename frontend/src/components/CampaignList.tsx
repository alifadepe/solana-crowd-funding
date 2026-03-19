"use client";

import { useCallback, useEffect } from "react";
import { useCrowdfunding } from "@/hooks/useCrowdfunding";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import BN from "bn.js";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setCampaigns, setLoading as setGlobalLoading, CampaignData } from "@/store/campaignsSlice";
import { setContributeAmount, setCampaignActionLoading, resetContributeForm } from "@/store/uiSlice";
import type { Program } from "@coral-xyz/anchor";
import type { Contract } from "@/idl/contract";
import type { AnchorWallet } from "@solana/wallet-adapter-react";

export default function CampaignList() {
  const { program, wallet } = useCrowdfunding();
  const dispatch = useAppDispatch();
  const { items: campaigns, loading } = useAppSelector((state) => state.campaigns);

  const fetchCampaigns = useCallback(async () => {
    if (!program) {
      dispatch(setGlobalLoading(false));
      return;
    }
    try {
      const allCampaigns = await program.account.campaign.all();
      dispatch(setCampaigns(allCampaigns as unknown as CampaignData[]));
    } catch (err) {
      console.error("Error fetching campaigns:", err);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [program, dispatch]);

  useEffect(() => {
    fetchCampaigns();
    const interval = setInterval(fetchCampaigns, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, [fetchCampaigns]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center justify-center h-64 text-slate-500">
        No campaigns found. Be the first to create one!
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Active Campaigns</h3>
        <button onClick={fetchCampaigns} className="text-sm text-blue-600 hover:text-blue-800">
          Refresh
        </button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {campaigns.map((camp) => (
          <CampaignCard key={camp.publicKey.toString()} campaign={camp} program={program} wallet={wallet} />
        ))}
      </div>
    </div>
  );
}

function CampaignCard({ campaign, program, wallet }: Readonly<{ campaign: CampaignData, program: Program<Contract>, wallet: AnchorWallet | undefined }>) {
  const dispatch = useAppDispatch();
  const pubstring = campaign.publicKey.toString();
  const formData = useAppSelector(state => state.ui.contributeForms[pubstring]) || { amount: "", loading: false };
  const actionData = useAppSelector(state => state.ui.campaignActions[pubstring]) || { loading: false };

  const amount = formData.amount;
  const actionLoading = formData.loading || actionData.loading;

  const { publicKey, account } = campaign;
  const goalSol = account.goal.toNumber() / LAMPORTS_PER_SOL;
  const raisedSol = account.raised.toNumber() / LAMPORTS_PER_SOL;
  const progress = Math.min((raisedSol / goalSol) * 100, 100);

  const now = Math.floor(Date.now() / 1000);
  const deadline = account.deadline.toNumber();
  const isEnded = now >= deadline;
  const isSuccessful = raisedSol >= goalSol;

  const handleContribute = async () => {
    if (!wallet) return alert("Connect wallet first");
    try {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: true }));
      const amountLamports = new BN(Number.parseFloat(amount) * LAMPORTS_PER_SOL);

      const tx = await program.methods
        .contribute(amountLamports)
        .accounts({
          campaign: publicKey,
          donor: wallet.publicKey,
        })
        .rpc();

      alert(`Successfully contributed! TX: ${tx}`);
      dispatch(resetContributeForm(pubstring));
    } catch (error: unknown) {
      const err = error as Error;
      console.error(err);
      alert(`Error contributing: ${err.message}`);
    } finally {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: false }));
    }
  };

  const handleWithdraw = async () => {
    if (!wallet) return alert("Connect wallet first");
    try {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: true }));
      const tx = await program.methods
        .withdraw()
        .accounts({
          campaign: publicKey,
        })
        .rpc();
      alert(`Withdrawal successful! TX: ${tx}`);
    } catch (error: unknown) {
      const err = error as Error;
      console.error(err);
      alert(`Error withdrawing: ${err.message}`);
    } finally {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: false }));
    }
  };

  const handleRefund = async () => {
    if (!wallet) return alert("Connect wallet first");
    try {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: true }));
      const tx = await program.methods
        .refund()
        .accounts({
          campaign: publicKey,
        })
        .rpc();
      alert(`Refund successful! TX: ${tx}`);
    } catch (error: unknown) {
      const err = error as Error;
      console.error(err);
      alert(`Error refunding: ${err.message}`);
    } finally {
      dispatch(setCampaignActionLoading({ publicKey: pubstring, loading: false }));
    }
  };

  let statusBadge;
  if (account.claimed) {
    statusBadge = <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-1 rounded">CLAIMED</span>;
  } else if (isEnded) {
    statusBadge = (
      <span className={`text-xs font-bold px-2 py-1 rounded ${isSuccessful ? 'text-blue-700 bg-blue-100' : 'text-red-700 bg-red-100'}`}>
        {isSuccessful ? 'SUCCESS' : 'FAILED'}
      </span>
    );
  } else {
    statusBadge = <span className="text-xs font-bold text-yellow-700 bg-yellow-100 px-2 py-1 rounded">ACTIVE</span>;
  }

  return (
    <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-600 truncate max-w-[150px]">
            {publicKey.toString()}
          </span>
          {statusBadge}
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-semibold">{raisedSol} SOL</span>
            <span className="text-slate-500">of {goalSol} SOL</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2.5">
            <div className={`h-2.5 rounded-full ${isSuccessful ? 'bg-green-500' : 'bg-blue-600'}`} style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-4">
          Deadline: {new Date(deadline * 1000).toLocaleString()}
        </p>
      </div>

      <div className="mt-6 border-t pt-4">
        {!isEnded && !account.claimed && (
          <div className="flex gap-2">
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => dispatch(setContributeAmount({ publicKey: pubstring, amount: e.target.value }))}
              placeholder="SOL"
              className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-blue-500"
            />
            <button
              onClick={handleContribute}
              disabled={actionLoading || !amount}
              className="flex-1 bg-blue-100 text-blue-700 font-semibold py-2 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
            >
              Support
            </button>
          </div>
        )}

        {isEnded && isSuccessful && !account.claimed && wallet?.publicKey.toString() === account.creator.toString() && (
          <button
            onClick={handleWithdraw}
            disabled={actionLoading}
            className="w-full bg-green-600 text-white font-semibold py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            Withdraw Funds
          </button>
        )}

        {isEnded && !isSuccessful && (
          <button
            onClick={handleRefund}
            disabled={actionLoading}
            className="w-full border-2 border-red-200 text-red-600 font-semibold py-2 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            Claim Refund
          </button>
        )}
      </div>
    </div>
  );
}
