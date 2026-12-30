"use client";

import { createContext, useContext } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import type { CreatePropertyInput, PortalPropertyRecord } from "@/types";
import { dashboardSummaryKey } from "@/modules/dashboard/dashboard.hooks";
import { normalizeListingRecord } from "./property.helpers";
import { propertyApi, type ListingFormField, type ListingFormSchema } from "./property.api";

export const ListingFormSchemaContext = createContext<ListingFormSchema | null>(null);

export function useListingFormSchemaContext(): ListingFormSchema | null {
  return useContext(ListingFormSchemaContext);
}

/** Look up a single field definition from the active listing form schema by key. */
export function getSchemaField(
  schema: ListingFormSchema | null | undefined,
  key: string
): ListingFormField | undefined {
  return schema?.fields.find((field) => field.key === key);
}

/** Check whether a field key is present in the active schema (defaults true before schema loads). */
export function hasSchemaField(
  schema: ListingFormSchema | null | undefined,
  key: string
): boolean {
  if (!schema || schema.fields.length === 0) return true;
  return schema.fields.some((field) => field.key === key);
}

export const listingFormSchemaKey = (listingType: string, transactionType: string) =>
  ["listings", "form-schema", listingType, transactionType] as const;

const DETAIL_KEY_FALLBACK_MAP: Record<
  string,
  { detailKey: string; extraFields: ListingFormField[] }
> = {
  BUILDER_FLOOR: {
    detailKey: "builderFloorDetails",
    extraFields: [
      { key: "liftAvailable", label: "Lift Available", type: "boolean" },
      { key: "propertyOnFloor", label: "Property On Floor", type: "number" },
      { key: "parkingCount", label: "Parking Count", type: "number" },
      { key: "builderName", label: "Builder Name", type: "text" },
    ],
  },
  PENTHOUSE: {
    detailKey: "penthouseDetails",
    extraFields: [
      { key: "terraceArea", label: "Terrace Area", type: "number" },
      { key: "hasPrivateTerrace", label: "Has Private Terrace", type: "boolean" },
      { key: "hasSwimmingPool", label: "Has Swimming Pool", type: "boolean" },
      { key: "hasPrivateLift", label: "Has Private Lift", type: "boolean" },
      { key: "viewType", label: "View Type", type: "text" },
    ],
  },
  STUDIO: {
    detailKey: "studioDetails",
    extraFields: [
      { key: "layoutType", label: "Layout Type", type: "text" },
      { key: "suitableFor", label: "Suitable For", type: "text" },
    ],
  },
  PG_ROOM: {
    detailKey: "pgRoomDetails",
    extraFields: [
      { key: "roomType", label: "Room Type", type: "text" },
      { key: "totalBeds", label: "Total Beds", type: "number" },
      { key: "availableBeds", label: "Available Beds", type: "number" },
      { key: "genderPreference", label: "Gender Preference", type: "select", options: ["MALE", "FEMALE", "ANY"] },
      { key: "foodIncluded", label: "Food Included", type: "boolean" },
      { key: "mealsIncluded", label: "Meals Included", type: "text" },
      { key: "acAvailable", label: "AC Available", type: "boolean" },
      { key: "wifiIncluded", label: "WiFi Included", type: "boolean" },
      { key: "laundryIncluded", label: "Laundry Included", type: "boolean" },
      { key: "attachedBathroom", label: "Attached Bathroom", type: "boolean" },
      { key: "gateClosingTime", label: "Gate Closing Time", type: "text" },
      { key: "noticePeriodDays", label: "Notice Period (Days)", type: "number" },
      { key: "houseRules", label: "House Rules", type: "textarea" },
    ],
  },
  CO_LIVING: {
    detailKey: "coLivingDetails",
    extraFields: [
      { key: "occupancyType", label: "Occupancy Type", type: "text" },
      { key: "foodIncluded", label: "Food Included", type: "boolean" },
      { key: "mealsIncluded", label: "Meals Included", type: "text" },
      { key: "housekeepingIncluded", label: "Housekeeping Included", type: "boolean" },
      { key: "attachedBathroom", label: "Attached Bathroom", type: "boolean" },
      { key: "minimumStayMonths", label: "Minimum Stay (Months)", type: "number" },
      { key: "communityRules", label: "Community Rules", type: "textarea" },
    ],
  },
  AGRICULTURAL_LAND: {
    detailKey: "agriculturalLandDetails",
    extraFields: [
      { key: "soilType", label: "Soil Type", type: "text" },
      { key: "irrigationSource", label: "Irrigation Source", type: "text" },
      { key: "waterSource", label: "Water Source", type: "text" },
      { key: "currentCrop", label: "Current Crop", type: "text" },
      { key: "boundaryWall", label: "Boundary Wall", type: "boolean" },
      { key: "landUse", label: "Land Use", type: "text" },
      { key: "approvedBy", label: "Approved By", type: "text" },
    ],
  },
  FARM_HOUSE: {
    detailKey: "farmHouseDetails",
    extraFields: [
      { key: "hasGarden", label: "Has Garden", type: "boolean" },
      { key: "hasSwimmingPool", label: "Has Swimming Pool", type: "boolean" },
      { key: "hasServantRoom", label: "Has Servant Room", type: "boolean" },
      { key: "boundaryWall", label: "Boundary Wall", type: "boolean" },
      { key: "landUse", label: "Land Use", type: "text" },
    ],
  },
};

export function useListingFormSchema(listingType: string, transactionType: string) {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  return useQuery<ListingFormSchema, Error>({
    queryKey: listingFormSchemaKey(listingType, transactionType),
    enabled: isAuthenticated && Boolean(listingType) && Boolean(transactionType),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
    retry: false,
    queryFn: async () => {
      try {
        const res = await propertyApi.getListingFormSchema({ listingType, transactionType });
        if (!res?.data) {
          throw new Error(res?.message || "Failed to load listing form schema.");
        }
        return res.data;
      } catch (err) {
        const fallbackConfig = DETAIL_KEY_FALLBACK_MAP[listingType.trim().toUpperCase()];
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (fallbackConfig && (status === 400 || status === 404)) {
          const baseType = listingType === "AGRICULTURAL_LAND" ? "PLOT" : "APARTMENT";
          const baseRes = await propertyApi.getListingFormSchema({
            listingType: baseType,
            transactionType,
          });
          if (baseRes?.data) {
            return {
              ...baseRes.data,
              listingType,
              detailKey: fallbackConfig.detailKey,
              fields: [...baseRes.data.fields, ...fallbackConfig.extraFields],
            };
          }
        }
        throw err;
      }
    },
  });
}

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
    staleTime: 1000 * 60 * 2,
    retry: false,
    queryFn: async () => {
      const res = await propertyApi.getMyProperties();
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : raw && Array.isArray(raw.data)
          ? raw.data
          : [];
      return list.map(normalizeListingRecord);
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
      return normalizeListingRecord(res.data);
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
