"use client";

import { useCallback } from "react";
import { useAppSelector } from "@/store/hooks";
import {
  canAccessPath,
  hasAnyPermission,
  hasPermission,
  resolvePermission,
  resolveUserScope,
} from "./access-control";
import type { ActionKey } from "./access-control";

export function usePermissions() {
  const selectedWorkspace = useAppSelector((state) => {
    const { workspaces, selectedWorkspaceId } = state.workspace;
    return workspaces.find((workspace) => workspace.id === selectedWorkspaceId) ?? null;
  });
  const user = useAppSelector((state) => state.auth.user);
  const isReady = useAppSelector((state) => state.workspace.hydrated);
  const userScope = resolveUserScope(selectedWorkspace, user);

  const can = useCallback(
    (action: ActionKey | string) => hasPermission(selectedWorkspace, action),
    [selectedWorkspace]
  );

  const canAny = useCallback(
    (actions: Array<ActionKey | string>) => hasAnyPermission(selectedWorkspace, actions),
    [selectedWorkspace]
  );

  const canPath = useCallback(
    (pathname: string) => canAccessPath(selectedWorkspace, pathname, user),
    [selectedWorkspace, user]
  );

  return {
    workspace: selectedWorkspace,
    userScope,
    permissions: selectedWorkspace?.permissions ?? [],
    can,
    canAny,
    canPath,
    canKey: (key: string) => hasPermission(selectedWorkspace, key),
    resolvePermission,
    isOrganization: userScope === "ORGANIZATION",
    isOperations: userScope === "OPERATIONS",
    organizationId: selectedWorkspace?.organizationId ?? null,
    isReady,
  };
}
