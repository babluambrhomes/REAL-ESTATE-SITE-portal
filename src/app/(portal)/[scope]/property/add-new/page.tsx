"use client";

import { Suspense, useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock, FileText, Headphones, X } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { PageLoader } from "@/components/ui/PageLoader";
import { parseApiError, validateWithToast } from "@/helpers";
import {
  propertyImageFileSchema,
  propertyVideoFileSchema,
} from "@/modules/post-property/postProperty.schema";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import {
  deletePropertyDraft,
  getSavedPropertyDrafts,
  savePropertyDraft,
} from "@/modules/property/property.helpers";
import { propertyApi } from "@/modules/property/property.api";
import {
  ListingFormSchemaContext,
  useListingFormSchema,
  usePropertyDetail,
  usePropertyMutations,
} from "@/modules/property/property.hooks";
import { useAppSelector } from "@/store/hooks";
import {
  STEPPER,
  type PostPropertyFormState,
  type PropertyDomainType,
  type UploadedMediaFile,
  type UploadedPhotoItem,
} from "@/modules/post-property/postProperty.constants";
import {
  buildCreatePropertyPayload,
  calculatePricePerSqft,
  clearAutosavedPostProperty,
  createInitialFormState,
  extractPhotosFromProperty,
  filterListingTypesByDomain,
  getListingTypeUi,
  KYC_RETURN_TO_KEY,
  loadAutosavedPostProperty,
  mapApiPropertyToFormState,
  mapDraftToFormState,
  mapFormStateToDraft,
  persistAutosavedPostProperty,
  transactionTypeToCategory,
  validateStep,
} from "@/modules/post-property/postProperty.helpers";
import { PropertySubmittedSuccess } from "@/modules/post-property/PropertySubmittedSuccess";
import { AmenitiesStep } from "@/modules/post-property/AmenitiesStep";
import { BasicStep } from "@/modules/post-property/BasicStep";
import { DetailsStep } from "@/modules/post-property/DetailsStep";
import { LocationStep } from "@/modules/post-property/LocationStep";
import { MediaStep } from "@/modules/post-property/MediaStep";
import { PriceStep } from "@/modules/post-property/PriceStep";
import { ReviewStep } from "@/modules/post-property/ReviewStep";

interface PortalPostPropertyProps {
  onCancel?: () => void;
  onComplete?: () => void;
}

interface WizardSessionProps {
  editId: string | null;
  draftParam: string | null;
  isEditMode: boolean;
  initialVariantId: string | null;
  initialForm: PostPropertyFormState;
  initialStep: number;
  initialDraftId: string | null;
  initialPhotos: UploadedPhotoItem[];
  initialFloorPlan: UploadedMediaFile | null;
  initialBrochure: UploadedMediaFile | null;
  editDetailError: string | null;
  onRetryEditLoad: () => void;
  onCancel: () => void;
  onComplete: () => void;
}

function PostPropertyWizard({
  editId,
  draftParam,
  isEditMode,
  initialVariantId,
  initialForm,
  initialStep,
  initialDraftId,
  initialPhotos,
  initialFloorPlan,
  initialBrochure,
  editDetailError,
  onRetryEditLoad,
  onCancel,
  onComplete,
}: WizardSessionProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { user } = useAppSelector((state) => state.auth);
  const { can, workspace, userScope } = usePermissions();
  const isWorkspaceVerified =
    !workspace?.verificationStatus ||
    workspace.verificationStatus.toUpperCase() === "VERIFIED";
  const kycPath = getScopedPortalPath(pathname, userScope, "/kyc-documents");
  const accountPath = getScopedPortalPath(pathname, userScope, "/account");
  const { createProperty, updateProperty, uploadImages } = usePropertyMutations();

  const listedUserName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "";

  const [form, setForm] = useState<PostPropertyFormState>(() => initialForm);
  const [currentStep, setCurrentStep] = useState<number>(() => initialStep);
  const schemaQuery = useListingFormSchema(form.listingType, form.transactionType);
  const formSchema = schemaQuery.data ?? null;
  const schemaError = schemaQuery.isError
    ? parseApiError(schemaQuery.error, "Could not load listing form options.").message
    : null;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{ status?: number; message: string } | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showHelpGuide, setShowHelpGuide] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(() => initialDraftId);
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(null);
  const [createdVariantId, setCreatedVariantId] = useState<string | null>(null);

  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedPhotoItem[]>(() => initialPhotos);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(
    () => initialPhotos[0]?.id ?? ""
  );
  const [uploadedVideo, setUploadedVideo] = useState<UploadedMediaFile | null>(null);
  const [uploadedTour, setUploadedTour] = useState<UploadedMediaFile | null>(null);
  const [uploadedFloorPlan, setUploadedFloorPlan] = useState<UploadedMediaFile | null>(
    () => initialFloorPlan
  );
  const [uploadedBrochure, setUploadedBrochure] = useState<UploadedMediaFile | null>(
    () => initialBrochure
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const tourInputRef = useRef<HTMLInputElement>(null);
  const floorPlanInputRef = useRef<HTMLInputElement>(null);
  const brochureInputRef = useRef<HTMLInputElement>(null);

  const updateForm = useCallback(
    <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => {
      setForm((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "totalPrice" || key === "builtUpArea") {
          const computed = calculatePricePerSqft(
            String(next.totalPrice),
            String(next.builtUpArea)
          );
          if (computed) {
            next.pricePerSqft = computed;
          }
        }
        if (!isEditMode && !isSubmitted) {
          persistAutosavedPostProperty({
            ...mapFormStateToDraft(next, currentStep),
            draftId: activeDraftId ?? undefined,
          });
        }
        return next;
      });
    },
    [activeDraftId, currentStep, isEditMode, isSubmitted]
  );

  const handleDomainChange = useCallback(
    (domain: PropertyDomainType) => {
      setForm((prev) => {
        const validTypes = filterListingTypesByDomain(
          formSchema?.options?.listingType,
          domain,
          prev.transactionType
        );
        const currentStillValid = validTypes.some(
          (t) => t.toUpperCase() === prev.listingType.toUpperCase()
        );
        const nextListingType = currentStillValid
          ? prev.listingType
          : validTypes[0] ?? prev.listingType;
        const nextSubtype = getListingTypeUi(nextListingType).label;
        const next = {
          ...prev,
          propertyType: domain,
          listingType: nextListingType,
          selectedSubtype: nextSubtype,
        };
        if (!isEditMode && !isSubmitted) {
          persistAutosavedPostProperty({
            ...mapFormStateToDraft(next, currentStep),
            draftId: activeDraftId ?? undefined,
          });
        }
        return next;
      });
    },
    [activeDraftId, currentStep, formSchema, isEditMode, isSubmitted]
  );

  const handleListingTypeChange = useCallback(
    (nextListingType: string) => {
      const normalized = nextListingType.trim().toUpperCase();
      const nextSubtype = getListingTypeUi(normalized).label;
      setForm((prev) => {
        const next = {
          ...prev,
          listingType: normalized,
          selectedSubtype: nextSubtype,
        };
        if (!isEditMode && !isSubmitted) {
          persistAutosavedPostProperty({
            ...mapFormStateToDraft(next, currentStep),
            draftId: activeDraftId ?? undefined,
          });
        }
        return next;
      });
    },
    [activeDraftId, currentStep, isEditMode, isSubmitted]
  );

  const handleTransactionTypeChange = useCallback(
    (nextTx: string) => {
      const normalized = nextTx.trim().toUpperCase();
      const nextCategory = transactionTypeToCategory(normalized);
      setForm((prev) => {
        const validTypes = filterListingTypesByDomain(
          formSchema?.options?.listingType,
          prev.propertyType,
          normalized
        );
        const currentStillValid = validTypes.some(
          (t) => t.toUpperCase() === prev.listingType.toUpperCase()
        );
        const nextListingType = currentStillValid
          ? prev.listingType
          : validTypes[0] ?? prev.listingType;
        const nextSubtype = getListingTypeUi(nextListingType).label;
        const next = {
          ...prev,
          transactionType: normalized,
          propertyCategory: nextCategory,
          listingType: nextListingType,
          selectedSubtype: nextSubtype,
        };
        if (!isEditMode && !isSubmitted) {
          persistAutosavedPostProperty({
            ...mapFormStateToDraft(next, currentStep),
            draftId: activeDraftId ?? undefined,
          });
        }
        return next;
      });
    },
    [activeDraftId, currentStep, formSchema, isEditMode, isSubmitted]
  );

  const appendPhotoFiles = (files: FileList) => {
    const validFiles = Array.from(files).filter(
      (file) => propertyImageFileSchema.safeParse(file).success
    );
    if (validFiles.length === 0) {
      toast.error("Only JPG, PNG, or WEBP images are supported.");
      return;
    }
    const newItems: UploadedPhotoItem[] = validFiles.map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      tag: file.name.replace(/\.[^/.]+$/, "").slice(0, 18),
      img: URL.createObjectURL(file),
      file,
    }));
    setUploadedPhotos((prev) => {
      const updated = [...prev, ...newItems];
      if (!selectedPhotoId && updated[0]) {
        setSelectedPhotoId(updated[0].id);
      }
      return updated;
    });
    toast.success(`${validFiles.length} photo(s) added!`);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      appendPhotoFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async (id: string) => {
    const target = uploadedPhotos.find((p) => p.id === id);
    const deleteUrl = target?.rawUrl || target?.img;
    if (
      isEditMode &&
      editId &&
      propertyApi.isUUID(editId) &&
      target?.isExisting &&
      deleteUrl
    ) {
      try {
        await propertyApi.removePropertyImage(editId, deleteUrl);
        await queryClient.invalidateQueries({ queryKey: ["properties"] });
      } catch (err) {
        const extracted = parseApiError(err, "Could not publish property. Please try again.");
        toast.error(extracted.message || "Could not remove image on server.");
        return;
      }
    }
    setUploadedPhotos((prev) => {
      const current = prev.find((p) => p.id === id);
      if (current?.img.startsWith("blob:")) {
        URL.revokeObjectURL(current.img);
      }
      const next = prev.filter((p) => p.id !== id);
      if (selectedPhotoId === id) {
        setSelectedPhotoId(next[0]?.id ?? "");
      }
      return next;
    });
    toast.success("Photo removed");
  };

  const handleSetCoverPhoto = (id: string) => {
    setUploadedPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (!target) return prev;
      return [target, ...prev.filter((p) => p.id !== id)];
    });
    setSelectedPhotoId(id);
    toast.success("Cover photo updated!");
  };

  const handleReorderPhotos = (fromId: string, toId: string) => {
    setUploadedPhotos((prev) => {
      const fromIndex = prev.findIndex((p) => p.id === fromId);
      const toIndex = prev.findIndex((p) => p.id === toId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleTriggerReplacePhoto = (id: string) => {
    setSelectedPhotoId(id);
    replacePhotoInputRef.current?.click();
  };

  const handleReplacePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newUrl = URL.createObjectURL(file);
    const target = uploadedPhotos.find((p) => p.id === selectedPhotoId);
    const replaceTargetUrl = target?.rawUrl || target?.img;
    if (isEditMode && editId && propertyApi.isUUID(editId) && target?.isExisting && replaceTargetUrl) {
      void propertyApi
        .removePropertyImage(editId, replaceTargetUrl)
        .then(() => queryClient.invalidateQueries({ queryKey: ["properties"] }))
        .catch(() => {
          // Ignore if image was already removed or replaced
        });
    }
    setUploadedPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== selectedPhotoId) return p;
        if (p.img.startsWith("blob:")) URL.revokeObjectURL(p.img);
        return {
          ...p,
          img: newUrl,
          tag: file.name.replace(/\.[^/.]+$/, "").slice(0, 18),
          file,
          isExisting: false,
        };
      })
    );
    e.target.value = "";
    toast.success("Photo replaced!");
  };

  const handleUpdatePhotoTag = (id: string, tag: string) => {
    setUploadedPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, tag } : p)));
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!can("video.upload")) {
      toast.error("You do not have permission to upload videos.");
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    if (!validateWithToast(propertyVideoFileSchema, file)) {
      e.target.value = "";
      return;
    }
    setUploadedVideo({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      url: URL.createObjectURL(file),
      file,
    });
    e.target.value = "";
    toast.success("Video tour selected!");
  };

  const handleTourUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedTour({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      file,
    });
    e.target.value = "";
    toast.success("360° Virtual Tour selected!");
  };

  const handleFloorPlanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFloorPlan({
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    });
    e.target.value = "";
    toast.success("Floor plan selected!");
  };

  const handleBrochureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedBrochure({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      url: URL.createObjectURL(file),
      file,
    });
    e.target.value = "";
    toast.success("Brochure PDF attached!");
  };

  const handleStepClick = (targetStep: number) => {
    if (isSubmitted) return;
    if (targetStep < currentStep) {
      if (!isEditMode) {
        persistAutosavedPostProperty({
          ...mapFormStateToDraft(form, targetStep),
          draftId: activeDraftId ?? undefined,
        });
      }
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    for (let s = currentStep; s < targetStep; s += 1) {
      if (!validateStep(s, form, uploadedPhotos, isEditMode)) return;
    }
    if (!isEditMode) {
      persistAutosavedPostProperty({
        ...mapFormStateToDraft(form, targetStep),
        draftId: activeDraftId ?? undefined,
      });
    }
    setCurrentStep(targetStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      const nextStep = currentStep - 1;
      if (!isEditMode) {
        persistAutosavedPostProperty({
          ...mapFormStateToDraft(form, nextStep),
          draftId: activeDraftId ?? undefined,
        });
      }
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    onCancel();
  };

  const handleSaveDraft = async () => {
    if (!can("property.create")) {
      toast.error("You do not have permission to create properties.");
      return;
    }

    // Always persist locally first so partial form progress is never lost on 403/network errors.
    const savedDraft = savePropertyDraft({
      ...mapFormStateToDraft(form, currentStep),
      draftId: activeDraftId ?? undefined,
    });
    setActiveDraftId(savedDraft.draftId ?? null);
    persistAutosavedPostProperty(savedDraft);

    try {
      setSubmitError(null);
      const payload = buildCreatePropertyPayload(form);
      const existingPropertyId = isEditMode && editId ? editId : createdPropertyId;
      if (existingPropertyId) {
        await updateProperty.mutateAsync({ id: existingPropertyId, payload });
        const targetVariantId = initialVariantId || createdVariantId;
        if (targetVariantId && payload.configurations[0]) {
          try {
            await propertyApi.updateVariant(
              existingPropertyId,
              targetVariantId,
              payload.configurations[0]
            );
          } catch {
            // Non-fatal if configuration sync is skipped on partial draft
          }
        }
      } else {
        const createdRes = await createProperty.mutateAsync(payload);
        const newId = createdRes?.data?.id ?? null;
        const newVariantId =
          createdRes?.data?.configurations?.[0]?.id ??
          createdRes?.data?.variants?.[0]?.id ??
          null;
        if (newId) setCreatedPropertyId(newId);
        if (newVariantId) setCreatedVariantId(newVariantId);
      }
      toast.success("Draft saved to database! You can resume it anytime under Drafts.");
    } catch (err) {
      const extracted = parseApiError(err, "Could not save draft to database.");
      setSubmitError(extracted);
      if (extracted.status === 403) {
        toast("Draft saved locally! Complete KYC verification to sync drafts to the server.");
      } else {
        toast.error(extracted.message);
      }
    }
  };

  const handleNavigatePreservingForm = (targetPath: string, extraTab?: string) => {
    let returnUrl = pathname;
    if (isEditMode && editId) {
      returnUrl = `${pathname}?edit=${encodeURIComponent(editId)}`;
    } else {
      try {
        const savedDraft = savePropertyDraft({
          ...mapFormStateToDraft(form, currentStep),
          draftId: activeDraftId ?? undefined,
        });
        setActiveDraftId(savedDraft.draftId ?? null);
        persistAutosavedPostProperty(savedDraft);
        if (savedDraft.draftId) {
          returnUrl = `${pathname}?draft=${encodeURIComponent(savedDraft.draftId)}`;
        }
      } catch {
        persistAutosavedPostProperty({
          ...mapFormStateToDraft(form, currentStep),
          draftId: activeDraftId ?? undefined,
        });
      }
    }

    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(KYC_RETURN_TO_KEY, returnUrl);
      } catch { }
    }

    const paramsOut = new URLSearchParams();
    if (extraTab) paramsOut.set("tab", extraTab);
    paramsOut.set("returnTo", returnUrl);
    router.push(`${targetPath}?${paramsOut.toString()}`);
  };

  const handleNext = async () => {
    const requiredAction = isEditMode ? "property.update" : "property.create";
    if (!can(requiredAction)) {
      toast.error(
        isEditMode
          ? "You do not have permission to update properties."
          : "You do not have permission to create properties."
      );
      return;
    }

    if (!validateStep(currentStep, form, uploadedPhotos, isEditMode) || isSubmitting) return;

    if (currentStep < 7) {
      const nextStep = currentStep + 1;
      if (!isEditMode) {
        persistAutosavedPostProperty({
          ...mapFormStateToDraft(form, nextStep),
          draftId: activeDraftId ?? undefined,
        });
      }
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = buildCreatePropertyPayload(form);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const existingPropertyId = isEditMode && editId ? editId : createdPropertyId;
      const response = existingPropertyId
        ? await updateProperty.mutateAsync({ id: existingPropertyId, payload })
        : await createProperty.mutateAsync(payload);

      const savedPropertyId = response?.data?.id || existingPropertyId;
      const savedVariantId =
        response?.data?.configurations?.[0]?.id ||
        response?.data?.variants?.[0]?.id ||
        initialVariantId ||
        createdVariantId;
      if (!editId && savedPropertyId && !createdPropertyId) {
        setCreatedPropertyId(savedPropertyId);
      }
      if (savedVariantId && !createdVariantId) {
        setCreatedVariantId(savedVariantId);
      }

      if (existingPropertyId && savedVariantId && payload.configurations[0]) {
        try {
          await propertyApi.updateVariant(
            existingPropertyId,
            savedVariantId,
            payload.configurations[0]
          );
        } catch {
          // Non-fatal if updateProperty already persisted primary configuration fields
        }
      }

      if (savedPropertyId && !isEditMode) {
        try {
          await propertyApi.updatePropertyStatus(savedPropertyId, "PUBLISHED");
        } catch {
          // Newly created listing stays in DRAFT if seller verification/publish gate rejects status change
        }
      }


      if (existingPropertyId && savedPropertyId) {
        const existingOrderedImages = uploadedPhotos
          .filter((photo) => photo.isExisting && (photo.rawUrl || !photo.img.startsWith("blob:")))
          .map((photo, idx) => ({
            url: photo.rawUrl || photo.img,
            isFeatured: idx === 0 && uploadedPhotos[0]?.id === photo.id,
          }));
        if (existingOrderedImages.length > 0) {
          try {
            await propertyApi.replacePropertyImages(savedPropertyId, existingOrderedImages);
          } catch {
            // Non-fatal if image order sync fails
          }
        }
      }

      const filesToUpload = uploadedPhotos.filter((photo) => Boolean(photo.file));

      if (savedPropertyId && filesToUpload.length > 0) {
        const formData = new FormData();
        filesToUpload.forEach((photo) => {
          if (photo.file) formData.append("images", photo.file);
        });

        try {
          await uploadImages.mutateAsync({ propertyId: savedPropertyId, formData });
        } catch (uploadErr: unknown) {
          const uploadErrorInfo = parseApiError(uploadErr, "Image upload failed.");
          setSubmitError({
            status: uploadErrorInfo.status,
            message: `Property saved, but image upload failed (${uploadErrorInfo.message}). Click Retry / ${
              isEditMode ? "Update" : "Publish"
            } to retry uploading photos without creating a duplicate listing.`,
          });
          toast.error("Property saved, but images could not be uploaded.");
          return;
        }
      }

      let uploadedBrochureUrl: string | null = null;
      if (savedPropertyId && uploadedBrochure?.file) {
        const pdfRes = (await propertyApi.uploadPdf(uploadedBrochure.file, "brochures")) as {
          data?: { files?: Array<{ url?: string | null; key?: string }> };
        };
        uploadedBrochureUrl =
          pdfRes?.data?.files?.[0]?.url || pdfRes?.data?.files?.[0]?.key || null;
      }

      let uploadedFloorPlanUrl: string | null = null;
      if (savedPropertyId && uploadedFloorPlan?.file) {
        if (uploadedFloorPlan.file.type === "application/pdf") {
          const fpRes = (await propertyApi.uploadPdf(uploadedFloorPlan.file, "floor-plans")) as {
            data?: { files?: Array<{ url?: string | null; key?: string }> };
          };
          uploadedFloorPlanUrl =
            fpRes?.data?.files?.[0]?.url || fpRes?.data?.files?.[0]?.key || null;
        } else {
          const fpData = new FormData();
          fpData.append("images", uploadedFloorPlan.file);
          const fpImgRes = await uploadImages.mutateAsync({
            propertyId: savedPropertyId,
            formData: fpData,
          });
          const imgs = (fpImgRes as { data?: { images?: Array<string | { url?: string }> } })?.data?.images;
          const lastImg = Array.isArray(imgs) && imgs.length > 0 ? imgs[imgs.length - 1] : null;
          uploadedFloorPlanUrl =
            typeof lastImg === "string" ? lastImg : lastImg?.url || null;
        }
      }

      if (savedPropertyId && (uploadedBrochureUrl || uploadedFloorPlanUrl)) {
        await updateProperty.mutateAsync({
          id: savedPropertyId,
          payload: {
            ...(uploadedBrochureUrl ? { brochure: uploadedBrochureUrl } : {}),
            ...(uploadedFloorPlanUrl
              ? {
                  floorPlans: [
                    {
                      url: uploadedFloorPlanUrl,
                      title: uploadedFloorPlan?.name || "Floor Plan",
                    },
                  ],
                }
              : {}),
          } as Partial<ReturnType<typeof buildCreatePropertyPayload>>,
        });
      }

      if (savedPropertyId && uploadedVideo?.file) {
        const videoFile = uploadedVideo.file;
        const presignRes = await propertyApi.presignVideo({
          name: videoFile.name,
          size: videoFile.size,
          length: 30,
          listingId: savedPropertyId,
        });
        const uploadTarget =
          presignRes?.data?.uploadUrl ||
          presignRes?.data?.presignedUrl ||
          presignRes?.data?.url;
        if (uploadTarget) {
          await fetch(uploadTarget, {
            method: "PUT",
            headers: { "Content-Type": videoFile.type || "video/mp4" },
            body: videoFile,
          });
        }
      }

      if (!isEditMode && activeDraftId) {
        deletePropertyDraft(activeDraftId);
        setActiveDraftId(null);
      }
      clearAutosavedPostProperty();
      setCreatedPropertyId(null);
      setCreatedVariantId(null);

      toast.success(
        isEditMode
          ? "Property updated successfully!"
          : "Listing published successfully! It is now under review."
      );
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const extracted = parseApiError(err, "Could not publish property. Please try again.");
      if (extracted.status && extracted.status >= 400 && extracted.status < 500) {
        console.warn("API Error:", extracted.status, extracted.message);
      } else {
        console.error("API Error:", extracted, err);
      }
      setSubmitError(extracted);
      toast.error(extracted.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePostAnother = () => {
    uploadedPhotos.forEach((p) => {
      if (p.img.startsWith("blob:")) URL.revokeObjectURL(p.img);
    });
    clearAutosavedPostProperty();
    setForm(createInitialFormState());
    setUploadedPhotos([]);
    setSelectedPhotoId("");
    setUploadedVideo(null);
    setUploadedTour(null);
    setUploadedFloorPlan(null);
    setUploadedBrochure(null);
    setIsSubmitted(false);
    setCurrentStep(1);
    setActiveDraftId(null);
    setCreatedPropertyId(null);
    if (isEditMode || draftParam) {
      router.replace(pathname);
    }
  };

  return (
    <div className="space-y-6 font-jakarta pb-12">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center">
          <div className="w-1.5 h-11 bg-[#1865F2] rounded-full mr-3.5 shrink-0" />
          <div>
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B] tracking-tight">
              {isEditMode ? "Edit Property" : "Post a Property"}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
              List your property in a few simple steps. It only takes 2–3 minutes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-[#F4F8FF] border border-[#E3ECFF] rounded-2xl px-4 py-2.5 shrink-0">
          <Headphones size={22} strokeWidth={2} className="text-[#0B132B] shrink-0" />
          <div>
            <h5 className="text-[12px] font-bold text-[#0B132B]">Need Help?</h5>
            <p className="text-[10.5px] text-slate-500 leading-tight">
              Get step-by-step guidance to create the best listing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelpGuide((prev) => !prev)}
            className="ml-2 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#1865F2] text-[11px] font-semibold text-[#1865F2] bg-white transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
          >
            {showHelpGuide ? "Hide Help Guide" : "View Help Guide →"}
          </button>
        </div>
      </div>

      {showHelpGuide && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5 text-xs text-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-[#0B132B]">Quick Guide: Posting a Great Listing</h4>
            <button
              type="button"
              onClick={() => setShowHelpGuide(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px] text-slate-600 list-disc pl-4">
            <li>Enter exact Society/Project name, City, State, Locality, and 6-digit Pincode.</li>
            <li>Upload clear exterior and interior photos (first photo becomes your Cover).</li>
            <li>Use <strong>Save as Draft</strong> anytime — multiple drafts are saved separately.</li>
            <li>Review all details in Step 7 before clicking Publish / Update Listing.</li>
          </ul>
        </div>
      )}

      {editDetailError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 px-5 py-3.5 flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-rose-800">
            Could not load existing property details: {editDetailError}
          </p>
          <button
            type="button"
            onClick={onRetryEditLoad}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!isWorkspaceVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <Clock size={16} className="text-amber-600 shrink-0" />
            <span>
              <strong>Verification pending ({workspace?.verificationStatus}):</strong>{" "}
              You can save drafts now, and publishing a listing requires verification.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleNavigatePreservingForm(kycPath)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <span>Complete KYC</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* 7-Step Progress Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 sm:px-8 shadow-2xs">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar py-1">
          {STEPPER.map((st, idx) => {
            const isCurrent = !isSubmitted && currentStep === st.num;
            const isDone = isSubmitted || currentStep > st.num;
            return (
              <div key={st.num} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => handleStepClick(st.num)}
                  className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-xs transition-all group-hover:scale-105 shrink-0 ${isDone
                      ? "bg-[#1865F2] text-white"
                      : isCurrent
                        ? "bg-[#1865F2] text-white ring-4 ring-[#DBEAFE] shadow-[0_0_12px_rgba(24,101,242,0.35)]"
                        : "bg-[#1865F2] text-white"
                      }`}
                  >
                    {isDone ? <Check size={14} strokeWidth={3} /> : st.num}
                  </div>
                  <span
                    className={`text-[13px] whitespace-nowrap ${isCurrent
                      ? "text-[#1865F2] font-bold"
                      : isDone
                        ? "text-[#0B132B] font-semibold"
                        : "text-slate-500 font-medium"
                      }`}
                  >
                    {st.label}
                  </span>
                </button>

                {idx < STEPPER.length - 1 && (
                  <div
                    className={`h-[2px] flex-1 mx-3 sm:mx-4 min-w-[20px] transition-colors ${isDone ? "bg-[#1865F2]" : "bg-slate-200"
                      }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Step Content */}
      <ListingFormSchemaContext.Provider value={formSchema}>
        {isSubmitted ? (
          <PropertySubmittedSuccess
            isEditMode={isEditMode}
            onGoToProperties={onComplete}
            onPostAnother={handlePostAnother}
          />
        ) : (
          <>
            {currentStep === 1 && (
              <BasicStep
                form={form}
                listedUserName={listedUserName}
                isEditMode={isEditMode}
                formSchema={formSchema}
                isSchemaLoading={schemaQuery.isLoading}
                isSchemaFetching={schemaQuery.isFetching}
                schemaError={schemaError}
                onRetrySchema={() => void schemaQuery.refetch()}
                onChange={updateForm}
                onDomainChange={handleDomainChange}
                onListingTypeChange={handleListingTypeChange}
                onTransactionTypeChange={handleTransactionTypeChange}
                onPrev={handlePrev}
                onSaveDraft={handleSaveDraft}
                onNext={handleNext}
              />
            )}

          {currentStep === 2 && <LocationStep form={form} onChange={updateForm} />}

          {currentStep === 3 && <DetailsStep form={form} onChange={updateForm} />}

          {currentStep === 4 && <PriceStep form={form} onChange={updateForm} />}

          {currentStep === 5 && <AmenitiesStep form={form} onChange={updateForm} />}

          {currentStep === 6 && (
            <MediaStep
              form={form}
              onChange={updateForm}
              uploadedPhotos={uploadedPhotos}
              selectedPhotoId={selectedPhotoId}
              uploadedVideo={uploadedVideo}
              uploadedTour={uploadedTour}
              uploadedFloorPlan={uploadedFloorPlan}
              uploadedBrochure={uploadedBrochure}
              onSelectPhoto={setSelectedPhotoId}
              onTriggerPhotoUpload={() => fileInputRef.current?.click()}
              onDropPhotos={appendPhotoFiles}
              onReorderPhotos={handleReorderPhotos}
              onRemovePhoto={handleRemovePhoto}
              onSetCoverPhoto={handleSetCoverPhoto}
              onTriggerReplacePhoto={handleTriggerReplacePhoto}
              onUpdatePhotoTag={handleUpdatePhotoTag}
              onTriggerVideoUpload={() => videoInputRef.current?.click()}
              onRemoveVideo={() => setUploadedVideo(null)}
              onTriggerTourUpload={() => tourInputRef.current?.click()}
              onRemoveTour={() => setUploadedTour(null)}
              onTriggerFloorPlanUpload={() => floorPlanInputRef.current?.click()}
              onRemoveFloorPlan={() => setUploadedFloorPlan(null)}
              onTriggerBrochureUpload={() => brochureInputRef.current?.click()}
            />
          )}

          {currentStep === 7 && (
            <ReviewStep
              form={form}
              listedUserName={listedUserName}
              isEditMode={isEditMode}
              uploadedPhotos={uploadedPhotos}
              selectedPhotoId={selectedPhotoId}
              uploadedVideo={uploadedVideo}
              uploadedTour={uploadedTour}
              uploadedFloorPlan={uploadedFloorPlan}
              uploadedBrochure={uploadedBrochure}
              onChange={updateForm}
              onDomainChange={handleDomainChange}
              onListingTypeChange={handleListingTypeChange}
              onTransactionTypeChange={handleTransactionTypeChange}
              onSelectPhoto={setSelectedPhotoId}
              onTriggerPhotoUpload={() => fileInputRef.current?.click()}
              onDropPhotos={appendPhotoFiles}
              onReorderPhotos={handleReorderPhotos}
              onRemovePhoto={handleRemovePhoto}
              onSetCoverPhoto={handleSetCoverPhoto}
              onTriggerReplacePhoto={handleTriggerReplacePhoto}
              onUpdatePhotoTag={handleUpdatePhotoTag}
              onTriggerVideoUpload={() => videoInputRef.current?.click()}
              onRemoveVideo={() => setUploadedVideo(null)}
              onTriggerTourUpload={() => tourInputRef.current?.click()}
              onRemoveTour={() => setUploadedTour(null)}
              onTriggerFloorPlanUpload={() => floorPlanInputRef.current?.click()}
              onRemoveFloorPlan={() => setUploadedFloorPlan(null)}
              onTriggerBrochureUpload={() => brochureInputRef.current?.click()}
            />
          )}

          {/* Publish / Update Error Banner */}
          {submitError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 space-y-1">
                  <p className="font-bold">
                    {submitError.status === 403
                      ? "Permission / Verification Required (403 Forbidden)"
                      : `Could not ${isEditMode ? "update" : "publish"} property${submitError.status ? ` (${submitError.status})` : ""
                      }`}
                  </p>
                  <p className="text-rose-700">{submitError.message}</p>
                </div>
              </div>
              {submitError.status === 403 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleNavigatePreservingForm(kycPath)}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Complete KYC
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigatePreservingForm(accountPath, "verification")}
                    className="px-3.5 py-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Profile
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shared Bottom Action Bar for Steps 2–7 */}
          {currentStep > 1 && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:px-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={isSubmitting}
                  className="px-7 py-2.5 rounded-xl bg-[#F4F6FA] hover:bg-slate-200/70 text-xs font-semibold text-[#0B132B] transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>

                <div className="flex items-center gap-3">
                  {!isEditMode && (
                    <Can action="property.create">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        disabled={isSubmitting}
                        className="px-6 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#EAF2FF] hover:bg-blue-100/80 text-xs font-semibold text-[#1865F2] transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
                      >
                        <FileText size={15} className="text-[#1865F2]" />
                        <span>Save as Draft</span>
                      </button>
                    </Can>
                  )}

                  {currentStep === 7 ? (
                    <Can anyOf={["property.publish", "property.create", "property.update"]}>
                      <button
                        type="button"
                        onClick={handleNext}
                        disabled={isSubmitting}
                        className="px-8 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <span>
                          {isSubmitting
                            ? isEditMode
                              ? "Updating..."
                              : "Publishing..."
                            : isEditMode
                              ? "Update Listing"
                              : "Publish Listing"}
                        </span>
                        <ArrowRight size={14} />
                      </button>
                    </Can>
                  ) : (
                    <Can anyOf={isEditMode ? ["property.update"] : ["property.create"]}>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="px-8 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-98"
                      >
                        <span>Save &amp; Continue</span>
                        <ArrowRight size={14} />
                      </button>
                    </Can>
                  )}
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                <div
                  className="h-full bg-[#1865F2] rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((currentStep / 7) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Bottom Step Progress Bar matching Figma */}
          <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full bg-[#1865F2] rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.round((currentStep / STEPPER.length) * 100))}%` }}
            />
          </div>
        </>
      )}
      </ListingFormSchemaContext.Provider>

      {/* Hidden Native File Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handlePhotoUpload}
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />
      <input
        type="file"
        ref={replacePhotoInputRef}
        onChange={handleReplacePhotoFile}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />
      <input
        type="file"
        ref={videoInputRef}
        onChange={handleVideoUpload}
        accept="video/*"
        className="hidden"
      />
      <input
        type="file"
        ref={tourInputRef}
        onChange={handleTourUpload}
        accept=".mp4,.webm,.mov,.zip"
        className="hidden"
      />
      <input
        type="file"
        ref={floorPlanInputRef}
        onChange={handleFloorPlanUpload}
        accept="image/*,.pdf"
        className="hidden"
      />
      <input
        type="file"
        ref={brochureInputRef}
        onChange={handleBrochureUpload}
        accept=".pdf"
        className="hidden"
      />
    </div>
  );
}

const PortalPostProperty = ({
  onCancel,
  onComplete,
}: PortalPostPropertyProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { userScope } = usePermissions();
  const searchParams = useSearchParams();
  const isClientMounted = useSyncExternalStore(
    () => () => { },
    () => true,
    () => false
  );
  const editParam = searchParams.get("edit");
  const draftParam = searchParams.get("draft");
  const editId = editParam && propertyApi.isUUID(editParam) ? editParam : null;
  const isEditMode = Boolean(editId);
  const resumeDraftId = draftParam || (!isEditMode ? editParam : null);

  const editDetailQuery = usePropertyDetail(editId);

  const resolvedSession = useMemo(() => {
    const baseForm = createInitialFormState();
    if (!isClientMounted) {
      return {
        key: "hydrating",
        initialVariantId: null,
        initialForm: baseForm,
        initialStep: 1,
        initialDraftId: null,
        initialPhotos: [],
        initialFloorPlan: null,
        initialBrochure: null,
      };
    }

    if (isEditMode && editDetailQuery.data) {
      const primaryVariant =
        editDetailQuery.data.variants?.[0] ?? editDetailQuery.data.variant;
      const existingFloorPlan =
        primaryVariant?.floorPlans?.[0] ?? editDetailQuery.data.floorPlans?.[0];
      const existingBrochureUrl =
        primaryVariant?.brochure ?? editDetailQuery.data.brochure;
      return {
        key: `edit-${editId}`,
        initialVariantId: primaryVariant?.id ?? null,
        initialForm: mapApiPropertyToFormState(editDetailQuery.data, baseForm),
        initialStep: 1,
        initialDraftId: null,
        initialPhotos: extractPhotosFromProperty(editDetailQuery.data),
        initialFloorPlan: existingFloorPlan?.url
          ? {
              name: existingFloorPlan.title || "Floor Plan",
              url: existingFloorPlan.url,
            }
          : null,
        initialBrochure: existingBrochureUrl
          ? {
              name: "Property Brochure (PDF)",
              url: existingBrochureUrl,
            }
          : null,
      };
    }

    if (!isEditMode && resumeDraftId) {
      const matched = getSavedPropertyDrafts().find(
        (item) => item.draftId === resumeDraftId || item.id === resumeDraftId
      );
      if (matched) {
        const step =
          typeof matched.currentStep === "number" &&
            matched.currentStep >= 1 &&
            matched.currentStep <= 7
            ? matched.currentStep
            : 1;
        return {
          key: `draft-${matched.draftId ?? resumeDraftId}`,
          initialVariantId: null,
          initialForm: mapDraftToFormState(matched),
          initialStep: step,
          initialDraftId: matched.draftId ?? resumeDraftId,
          initialPhotos: [],
          initialFloorPlan: null,
          initialBrochure: null,
        };
      }
    }

    if (!isEditMode && !resumeDraftId) {
      const autosaved = loadAutosavedPostProperty();
      if (autosaved) {
        const step =
          typeof autosaved.currentStep === "number" &&
            autosaved.currentStep >= 1 &&
            autosaved.currentStep <= 7
            ? autosaved.currentStep
            : 1;
        return {
          key: `autosave-${autosaved.draftId ?? "active"}`,
          initialVariantId: null,
          initialForm: mapDraftToFormState(autosaved),
          initialStep: step,
          initialDraftId: autosaved.draftId ?? null,
          initialPhotos: [],
          initialFloorPlan: null,
          initialBrochure: null,
        };
      }
    }

    return {
      key: isEditMode ? `edit-empty-${editId}` : "new-property",
      initialVariantId: null,
      initialForm: baseForm,
      initialStep: 1,
      initialDraftId: resumeDraftId,
      initialPhotos: [],
      initialFloorPlan: null,
      initialBrochure: null,
    };
  }, [isClientMounted, isEditMode, editId, editDetailQuery.data, resumeDraftId]);

  if (
    !isClientMounted ||
    (isEditMode &&
      (editDetailQuery.isLoading ||
        (editDetailQuery.isFetching && !editDetailQuery.isFetchedAfterMount)))
  ) {
    return <PageLoader label="Loading property form..." />;
  }

  return (
    <PostPropertyWizard
      key={resolvedSession.key}
      editId={editId}
      draftParam={draftParam}
      isEditMode={isEditMode}
      initialVariantId={resolvedSession.initialVariantId}
      initialForm={resolvedSession.initialForm}
      initialStep={resolvedSession.initialStep}
      initialDraftId={resolvedSession.initialDraftId}
      initialPhotos={resolvedSession.initialPhotos}
      initialFloorPlan={resolvedSession.initialFloorPlan}
      initialBrochure={resolvedSession.initialBrochure}
      editDetailError={
        isEditMode && editDetailQuery.isError
          ? editDetailQuery.error?.message || "Failed to load property."
          : null
      }
      onRetryEditLoad={() => {
        void editDetailQuery.refetch();
      }}
      onCancel={
        onCancel ?? (() => router.push(getScopedPortalPath(pathname, userScope, "")))
      }
      onComplete={
        onComplete ?? (() => router.push(getScopedPortalPath(pathname, userScope, "/property")))
      }
    />
  );
};

export default function PostPropertyPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading property form..." />}>
      <PortalPostProperty />
    </Suspense>
  );
}
