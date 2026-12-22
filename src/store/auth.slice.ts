import { createSlice } from "@reduxjs/toolkit";
import type { AuthState } from "@/types";

const AUTH_STORAGE_KEY = "roofin_auth";

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  verificationToken: null,
  isAuthenticated: false,
  requiresOtp: false,
  otpIdentifier: null,
  otpPurpose: null,
};

// ============================================================
// Persistence Helpers
// ============================================================

const loadInitialState = (): AuthState => {
  if (typeof window === "undefined") return initialState;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    if (!parsed.accessToken || !parsed.user) return initialState;
    return {
      ...initialState,
      user: parsed.user,
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken || null,
      isAuthenticated: true,
    };
  } catch (err) {
    console.error("Failed to parse stored auth", err);
    return initialState;
  }
};

const persistAuth = (auth: {
  user: AuthState["user"];
  accessToken: string;
  refreshToken?: string | null;
}) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch (err) {
    console.error("Failed to persist auth", err);
  }
};

const removePersistedAuth = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (err) {
    console.error("Failed to remove persisted auth", err);
  }
};

const resetAuthState = (state: AuthState) => {
  Object.assign(state, initialState);
  removePersistedAuth();
};

// ============================================================
// Slice
// ============================================================

const authSlice = createSlice({
  name: "auth",
  initialState: loadInitialState(),
  reducers: {
    setAuth(state, action) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.verificationToken = null;
      state.isAuthenticated = true;
      persistAuth({
        user: action.payload.user,
        accessToken: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
      });
    },
    updateUser(state, action) {
      state.user = { ...state.user, ...action.payload };
      if (state.accessToken) {
        persistAuth({
          user: state.user,
          accessToken: state.accessToken,
          refreshToken: state.refreshToken,
        });
      }
    },
    setVerificationToken(state, action) {
      state.verificationToken = action.payload;
    },
    tokensRefreshed(state, action) {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      if (state.user) {
        persistAuth({
          user: state.user,
          accessToken: action.payload.accessToken,
          refreshToken: action.payload.refreshToken,
        });
      }
    },
    setRequiresOtp(state, action) {
      state.requiresOtp = action.payload;
    },
    setOtpState(state, action) {
      state.otpIdentifier = action.payload.identifier;
      state.otpPurpose = action.payload.purpose;
    },
    clearOtpState(state) {
      state.requiresOtp = false;
      state.otpIdentifier = null;
      state.otpPurpose = null;
      state.verificationToken = null;
    },
    clearAuth: resetAuthState,
    logout: resetAuthState,
  },
});

export const {
  setAuth,
  updateUser,
  setVerificationToken,
  tokensRefreshed,
  setRequiresOtp,
  setOtpState,
  clearOtpState,
  clearAuth,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
