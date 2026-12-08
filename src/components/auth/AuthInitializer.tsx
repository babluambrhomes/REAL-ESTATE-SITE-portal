"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser, logout } from "@/store/slice/authSlice";
import {
  hydrateWorkspaces,
  markWorkspacesHydrated,
  resetWorkspace,
} from "@/store/slice/workspaceSlice";
import { userApi } from "@/lib/features/user/userApi";
import { authApi } from "@/lib/features/auth/authApi";

export const AuthInitializer = () => {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const accessToken = useAppSelector((state) => state.auth.accessToken);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    let isMounted = true;

    userApi
      .getProfile()
      .then((res) => {
        const nested = res?.data as unknown as { user?: Parameters<typeof updateUser>[0] };
        const profile = nested?.user ?? res?.data;
        if (isMounted && profile && typeof profile === "object") {
          dispatch(updateUser(profile));
        }
      })
      .catch((err) => {
        // If 401 unauthorized and refresh also failed, log out
        if (err?.response?.status === 401) {
          dispatch(logout());
          dispatch(resetWorkspace());
        }
      });

    authApi
      .getWorkspaces()
      .then((res) => {
        if (isMounted && res.data) {
          dispatch(
            hydrateWorkspaces({
              workspaces: res.data.workspaces,
              activeWorkspaceId: res.data.activeWorkspaceId ?? null,
            })
          );
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err?.response?.status === 401) {
          dispatch(logout());
          dispatch(resetWorkspace());
          return;
        }
        dispatch(markWorkspacesHydrated());
      });

    return () => {
      isMounted = false;
    };
  }, [dispatch, isAuthenticated, accessToken]);

  return null;
};
