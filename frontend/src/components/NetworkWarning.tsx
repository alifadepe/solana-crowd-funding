"use client";

import { useConnection } from "@solana/wallet-adapter-react";

export function NetworkWarning() {
  const { connection } = useConnection();

  // Check if the current RPC endpoint is for devnet
  const endpoint = connection.rpcEndpoint.toLowerCase();
  const isDevnet = endpoint.includes("devnet") || endpoint.includes("localhost") || endpoint.includes("127.0.0.1");

  if (isDevnet) return null;

  return (
    <div className="bg-red-500 text-white text-center py-2 px-4 shadow-md z-50 sticky top-0">
      <p className="font-bold text-sm">
        ⚠️ Warning: You are not connected to Devnet. Please ensure your application is configured to use the Solana Devnet.
      </p>
    </div>
  );
}
