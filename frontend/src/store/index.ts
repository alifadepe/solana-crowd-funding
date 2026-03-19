import { configureStore } from "@reduxjs/toolkit";
import campaignsReducer from "./campaignsSlice";
import uiReducer from "./uiSlice";

export const store = configureStore({
  reducer: {
    campaigns: campaignsReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      // Disable serializability checks to inherently allow PublicKey and BN objects in state
      serializableCheck: false, 
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
