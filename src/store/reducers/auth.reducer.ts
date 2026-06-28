import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { AuthState } from "@/types/auth";
import { ReduxSlices } from "@/types/enums";
import type { AuthData, NavigationDecision, SessionUser } from "@/api/contracts";

export const initialAuthState: AuthState = {
    loggedIn: false,
    token: null,
    session: null,
    navigation: null,
};

export const authSlice = createSlice({
  name: ReduxSlices.Auth,
  initialState: initialAuthState,
  reducers: {
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
    },

    loginUser: (state, action: PayloadAction<string>) => {
      state.loggedIn = true;
      state.token = action.payload;
    },
    establishSession: (state, action: PayloadAction<AuthData>) => {
      state.loggedIn = true;
      state.token = action.payload.token;
      state.session = action.payload.user;
      state.navigation = action.payload.navigation;
    },
    refreshSession: (
      state,
      action: PayloadAction<{
        user: SessionUser;
        navigation: NavigationDecision;
      }>,
    ) => {
      state.loggedIn = true;
      state.session = action.payload.user;
      state.navigation = action.payload.navigation;
    },
    setNavigation: (state, action: PayloadAction<NavigationDecision>) => {
      state.navigation = action.payload;
      if (state.session) state.session.activeMode = action.payload.activeMode;
    },
    logoutAuth: () => initialAuthState,
  },
});

export const {
  establishSession,
  loginUser,
  logoutAuth,
  refreshSession,
  setNavigation,
  setToken,
} = authSlice.actions;

export default authSlice.reducer;
