import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";

export interface CampaignData {
  publicKey: PublicKey;
  account: {
    creator: PublicKey;
    goal: BN;
    raised: BN;
    deadline: BN;
    claimed: boolean;
  };
}

interface CampaignsState {
  items: CampaignData[];
  loading: boolean;
  error: string | null;
}

const initialState: CampaignsState = {
  items: [],
  loading: true,
  error: null,
};

export const campaignsSlice = createSlice({
  name: "campaigns",
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setCampaigns: (state, action: PayloadAction<CampaignData[]>) => {
      state.items = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setLoading, setCampaigns, setError } = campaignsSlice.actions;
export default campaignsSlice.reducer;
