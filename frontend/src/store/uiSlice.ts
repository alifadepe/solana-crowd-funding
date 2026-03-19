import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  createForm: { goal: string; deadlineDate: string; loading: boolean };
  contributeForms: { [publicKeyString: string]: { amount: string; loading: boolean } };
  campaignActions: { [publicKeyString: string]: { loading: boolean } };
}

const initialState: UiState = {
  createForm: { goal: "", deadlineDate: "", loading: false },
  contributeForms: {},
  campaignActions: {},
};

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setCreateFormGoal: (state, action: PayloadAction<string>) => {
      state.createForm.goal = action.payload;
    },
    setCreateFormDeadlineDate: (state, action: PayloadAction<string>) => {
      state.createForm.deadlineDate = action.payload;
    },
    setCreateFormLoading: (state, action: PayloadAction<boolean>) => {
      state.createForm.loading = action.payload;
    },
    resetCreateForm: (state) => {
      state.createForm.goal = "";
      state.createForm.deadlineDate = "";
    },
    setContributeAmount: (state, action: PayloadAction<{ publicKey: string; amount: string }>) => {
      if (!state.contributeForms[action.payload.publicKey]) {
        state.contributeForms[action.payload.publicKey] = { amount: "", loading: false };
      }
      state.contributeForms[action.payload.publicKey].amount = action.payload.amount;
    },
    setContributeLoading: (state, action: PayloadAction<{ publicKey: string; loading: boolean }>) => {
      if (!state.contributeForms[action.payload.publicKey]) {
        state.contributeForms[action.payload.publicKey] = { amount: "", loading: false };
      }
      state.contributeForms[action.payload.publicKey].loading = action.payload.loading;
    },
    resetContributeForm: (state, action: PayloadAction<string>) => {
      if (state.contributeForms[action.payload]) {
        state.contributeForms[action.payload].amount = "";
      }
    },
    setCampaignActionLoading: (state, action: PayloadAction<{ publicKey: string; loading: boolean }>) => {
      if (!state.campaignActions[action.payload.publicKey]) {
        state.campaignActions[action.payload.publicKey] = { loading: false };
      }
      state.campaignActions[action.payload.publicKey].loading = action.payload.loading;
    },
  },
});

export const { 
  setCreateFormGoal, 
  setCreateFormDeadlineDate, 
  setCreateFormLoading, 
  resetCreateForm,
  setContributeAmount,
  setContributeLoading,
  resetContributeForm,
  setCampaignActionLoading
} = uiSlice.actions;

export default uiSlice.reducer;
