import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth.slice";
import locationReducer, { persistLocation } from "./location.slice";
import workspaceReducer from "./workspace.slice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    location: locationReducer,
    workspace: workspaceReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(persistLocation),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
