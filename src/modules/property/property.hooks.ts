"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import type { CreatePropertyInput, PortalPropertyRecord } from "@/types";
import { dashboardSummaryKey } from "@/modules/dashboard/dashboard.hooks";
import { propertyApi } from "./property.api";

export const myPropertiesKey = (workspaceId?: string | null) =>
  ["properties", "me", workspaceId ?? "individual"] as const;

export const propertyDetailKey = (workspaceId: string | null | undefined, id: string) =>
  ["properties", "detail", workspaceId ?? "individual", id] as const;

/** Fetch current workspace's posted properties. */
export function useMyProperties() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const { can, isOperations } = usePermissions();

  return useQuery<PortalPropertyRecord[], Error>({
    queryKey: myPropertiesKey(workspaceId),
    enabled: isAuthenticated && !isOperations && can("property.read"),
    queryFn: async () => {
      const res = await propertyApi.getMyProperties();
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });
}

/** Fetch a single property for edit mode when a valid UUID is present. */
export function usePropertyDetail(propertyId?: string | null) {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const { canAny } = usePermissions();
  const isValidId = Boolean(propertyId && propertyApi.isUUID(propertyId));

  return useQuery<PortalPropertyRecord, Error>({
    queryKey: propertyDetailKey(workspaceId, propertyId ?? ""),
    enabled: isAuthenticated && isValidId && canAny(["property.read", "property.update"]),
    refetchOnMount: "always",
    queryFn: async () => {
      const res = await propertyApi.getMyProperty(propertyId as string);
      if (!res?.data) {
        throw new Error(res?.message || "Failed to load property details.");
      }
      return res.data;
    },
  });
}

/** Create, update, image upload, and delete mutations for portal properties. */
export function usePropertyMutations() {
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const queryClient = useQueryClient();

  const invalidatePropertyQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: myPropertiesKey(workspaceId) });
    await queryClient.invalidateQueries({ queryKey: ["properties", "detail", workspaceId ?? "individual"] });
    await queryClient.invalidateQueries({ queryKey: dashboardSummaryKey(workspaceId) });
  };

  const createProperty = useMutation({
    mutationFn: (payload: CreatePropertyInput) => propertyApi.createProperty(payload),
    onSuccess: invalidatePropertyQueries,
  });

  const updateProperty = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreatePropertyInput> }) =>
      propertyApi.updateProperty(id, payload),
    onSuccess: invalidatePropertyQueries,
  });

  const updatePropertyStatus = useMutation({
    mutationFn: ({ id, propertyStatus }: { id: string; propertyStatus: string }) =>
      propertyApi.updatePropertyStatus(id, propertyStatus),
    onSuccess: invalidatePropertyQueries,
  });

  const uploadImages = useMutation({
    mutationFn: ({ propertyId, formData }: { propertyId: string; formData: FormData }) =>
      propertyApi.uploadPropertyImages(propertyId, formData),
    onSuccess: invalidatePropertyQueries,
  });

  const deleteProperty = useMutation({
    mutationFn: (id: string) => propertyApi.deleteProperty(id),
    onSuccess: invalidatePropertyQueries,
  });

  return {
    createProperty,
    updateProperty,
    updatePropertyStatus,
    uploadImages,
    deleteProperty,
  };
}
