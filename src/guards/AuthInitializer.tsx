"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser, logout } from "@/store/auth.slice";
import {
  hydrateWorkspaces,
  markWorkspacesHydrated,
  resetWorkspace,
} from "@/store/workspace.slice";
import { extractUserFromProfileResponse, userApi } from "@/modules/account/user.api";
import { authApi } from "@/modules/auth/auth.api";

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
        const profile = extractUserFromProfileResponse(res);
        if (isMounted && profile) {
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
