import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import { Program, AnchorProvider } from "@coral-xyz/anchor";
import type { Contract } from "@/idl/contract";
import { useMemo } from "react";
import idl from "@/idl/contract.json";
import { PublicKey } from "@solana/web3.js";

// The Program ID specified in lib.rs
export const PROGRAM_ID = new PublicKey("CXueNRniULH59ViMwGnw8XFy38uZf4X2wRCpjaeR2Pcb");

export function useCrowdfunding() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();

  const provider = useMemo(() => {
    if (!wallet) return null;
    return new AnchorProvider(connection, wallet, {
      preflightCommitment: "processed",
    });
  }, [connection, wallet]);

  const program = useMemo(() => {
    const activeProvider = provider || new AnchorProvider(
      connection,
      {
        publicKey: PublicKey.default,
        signTransaction: async () => { throw new Error("Wallet not connected") },
        signAllTransactions: async () => { throw new Error("Wallet not connected") },
      },
      { preflightCommitment: "processed" }
    );

    return new Program<Contract>(idl as unknown as Contract, activeProvider);
  }, [provider, connection]);

  return { program, provider, connection, wallet };
}
