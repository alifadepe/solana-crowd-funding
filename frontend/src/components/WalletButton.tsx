"use client";

import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import React, { useEffect, useState } from "react";

export default function WalletButton() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-10 w-36 bg-gray-200 animate-pulse rounded-md"></div>;
  }

  return <WalletMultiButton className="!bg-blue-600 hover:!bg-blue-700 !transition-colors !rounded-lg font-semibold" />;
}
