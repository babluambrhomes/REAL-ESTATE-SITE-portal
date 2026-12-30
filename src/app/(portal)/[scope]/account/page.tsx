"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Download } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { PageLoader } from "@/components/ui/PageLoader";
import { getApiErrorMessage, validateWithToast } from "@/helpers";
import { accountProfileSchema } from "@/modules/account/account.schema";
import { usePermissions } from "@/helpers/usePermissions";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import { organizationApi } from "@/modules/organization/organization.api";
import { sellerApi, type SellerProfile } from "@/modules/seller/seller.api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/auth.slice";
import { extractUserFromProfileResponse, userApi } from "@/modules/account/user.api";
import {
  ACCOUNT_STEPPER,
  buildInitialAccountForm,
  computeProfileCompletionPercent,
  dedupeRepeatedTrailingWords,
  DEFAULT_AVATAR_URL,
  getIncompleteAccountTab,
  isAccountTabId,
  resolveSafeAccountImage,
  saveStoredAccountDraft,
  type AccountProfileForm,
  type AccountTabId,
} from "@/modules/account/account.helpers";
import { BusinessInfoTab } from "@/modules/account/BusinessInfoTab";
import { MyProfileOverviewTab } from "@/modules/account/MyProfileOverviewTab";
import { PersonalInfoTab } from "@/modules/account/PersonalInfoTab";
import { ProfileCompletedView } from "@/modules/account/ProfileCompletedView";
import { PublicProfileTab } from "@/modules/account/PublicProfileTab";
import { SecurityTab } from "@/modules/account/SecurityTab";
import { VerificationTab } from "@/modules/account/VerificationTab";

interface AccountWorkspaceProps {
  initialTab: AccountTabId;
  initialForm: AccountProfileForm;
  returnTo?: string | null;
}

function AccountWorkspace({ initialTab, initialForm, returnTo }: AccountWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const { can, canAny, canPath, workspace, isOrganization, organizationId } = usePermissions();
  const safeReturnTo =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") && canPath(returnTo.split("?")[0])
      ? returnTo
      : null;
  const { data: dashboardSummary, isLoading: isSummaryLoading } = useDashboardSummary();

  const canUpdateProfile = isOrganization
    ? canAny(["organization.update", "sellerProfile.update"])
    : can("sellerProfile.update");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const editedKeysRef = useRef<Set<keyof AccountProfileForm>>(new Set());

  const [tabOverride, setTabOverride] = useState<{
    fromParam: AccountTabId;
    tab: AccountTabId;
  } | null>(null);
  const activeTab: AccountTabId =
    tabOverride && tabOverride.fromParam === initialTab ? tabOverride.tab : initialTab;
  const [showCompletionSummary, setShowCompletionSummary] = useState(false);
  const [form, setForm] = useState<AccountProfileForm>(() => initialForm);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm((prev) => {
      const next = { ...prev };
      let changed = false;
      (Object.keys(initialForm) as Array<keyof AccountProfileForm>).forEach((key) => {
        if (editedKeysRef.current.has(key)) return;
        const serverVal = initialForm[key];
        if (JSON.stringify(prev[key]) !== JSON.stringify(serverVal)) {
          (next as Record<string, unknown>)[key] = serverVal;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [initialForm]);

  const localPercentage = computeProfileCompletionPercent(form);
  const profilePercentage =
    dashboardSummary?.profile?.percentage !== undefined
      ? dashboardSummary.profile.percentage
      : localPercentage;
  const missingItems = dashboardSummary?.profile?.missing ?? [];
  const recommendedTab = getIncompleteAccountTab(dashboardSummary, user);

  const roleLabel =
    workspace?.roles?.[0]?.name ||
    (workspace?.type === "ORGANIZATION"
      ? "Organization Member"
      : "Individual Property Seller");

  const updateFormField = useCallback(
    <K extends keyof AccountProfileForm>(key: K, value: AccountProfileForm[K]) => {
      editedKeysRef.current.add(key);
      setForm((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "aboutBusiness") {
          editedKeysRef.current.add("aboutPublicBusiness");
          next.aboutPublicBusiness = value as string;
        } else if (key === "aboutPublicBusiness") {
          editedKeysRef.current.add("aboutBusiness");
          next.aboutBusiness = value as string;
        }
        saveStoredAccountDraft(next);
        return next;
      });
    },
    []
  );

  const switchAccountTab = useCallback(
    (tab: AccountTabId) => {
      setShowCompletionSummary(false);
      setTabOverride({ fromParam: initialTab, tab });
      const params = new URLSearchParams(
        typeof window !== "undefined" ? window.location.search : ""
      );
      params.set("tab", tab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [initialTab, pathname, router]
  );

  const handleSaveDraft = () => {
    saveStoredAccountDraft(form);
    toast.success("Profile draft saved!");
  };

  const handleSaveProfile = async (nextTab?: AccountTabId) => {
    if (!canUpdateProfile) {
      toast.error("You do not have permission to update this profile.");
      return;
    }

    const sanitizedFullName = dedupeRepeatedTrailingWords(form.fullName);
    const validProfile = validateWithToast(accountProfileSchema, {
      ...form,
      fullName: sanitizedFullName,
    });
    if (!validProfile) return;

    if (sanitizedFullName !== form.fullName) {
      setForm((prev) => ({ ...prev, fullName: sanitizedFullName }));
    }

    const nameParts = sanitizedFullName.trim().split(/\s+/);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ");

    setIsSaving(true);
    saveStoredAccountDraft(form);

    try {
      const personalAddress = [form.addressLine1.trim(), form.addressLine2.trim()]
        .filter(Boolean)
        .join(", ");
      const personalPincode = form.pincode.replace(/\D/g, "");
      const officeAddress = [form.officeAddressLine1.trim(), form.officeAddressLine2.trim()]
        .filter(Boolean)
        .join(", ");
      const officePincode = form.officePincode.replace(/\D/g, "");
      const parsedExp = parseInt(form.yearsExperience.replace(/\D/g, ""), 10);
      const parsedHappyClients = parseInt(form.happyClientsCount.replace(/\D/g, ""), 10);
      const parsedResponseMins = parseInt(form.responseTimeMinutes.replace(/\D/g, ""), 10);
      const aboutText = (form.aboutPublicBusiness || form.aboutBusiness).trim();

      const normalizedDob = /^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth.trim())
        ? `${form.dateOfBirth.trim()}T00:00:00.000Z`
        : form.dateOfBirth.trim() || undefined;

      const userProfileRes = await userApi.updateProfile({
        firstName,
        lastName,
        ...(form.gender ? { gender: form.gender } : {}),
        ...(normalizedDob ? { dateOfBirth: normalizedDob } : {}),
        ...(personalAddress ? { addressLine: personalAddress } : {}),
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.stateName.trim() ? { state: form.stateName.trim() } : {}),
        country: "India",
        ...(personalPincode.length === 6 ? { pincode: personalPincode } : {}),
      });

      const sellerAddress = officeAddress || personalAddress;
      const sellerCity = form.officeCity.trim() || form.city.trim();
      const sellerState = form.officeState.trim() || form.stateName.trim();
      const sellerPincode = officePincode.length === 6 ? officePincode : personalPincode;
      const sellerHeadline =
        form.headline.trim() || form.agencyName.trim() || form.professionalType.trim();

      if (isOrganization && organizationId) {
        const orgName = form.agencyName.trim();
        await organizationApi.updateOrganization(organizationId, {
          ...(orgName.length >= 2 ? { name: orgName } : {}),
          ...(sellerHeadline ? { headline: sellerHeadline } : {}),
          ...(aboutText ? { about: aboutText, description: aboutText } : {}),
          ...(!Number.isNaN(parsedExp) && parsedExp >= 0 ? { experienceYears: parsedExp } : {}),
          ...(form.specializations.length > 0 ? { specializations: form.specializations } : {}),
          ...(form.languages.length > 0 ? { languages: form.languages } : {}),
          ...(sellerAddress ? { addressLine: sellerAddress } : {}),
          ...(sellerCity ? { city: sellerCity } : {}),
          ...(sellerState ? { state: sellerState } : {}),
          country: "India",
          ...(sellerPincode.length === 6 ? { pincode: sellerPincode } : {}),
          ...(form.mobileNumber.trim() ? { contactPhone: form.mobileNumber.trim() } : {}),
          ...(form.emailAddress.trim() ? { contactEmail: form.emailAddress.trim() } : {}),
          ...(form.reraNumber.trim() ? { reraNumber: form.reraNumber.trim() } : {}),
          showContactToBuyers: form.showContactToBuyers,
          isAvailable: form.isAvailable,
          ...(!Number.isNaN(parsedResponseMins) && parsedResponseMins > 0
            ? { responseTimeMinutes: parsedResponseMins }
            : {}),
        });
      } else {
        // Note: omit `name` here because userApi.updateProfile already sets firstName/lastName cleanly;
        // sending `name` to PUT /sellers/me overwrites person.firstName while leaving lastName intact.
        await sellerApi.updateMyProfile({
          ...(sellerHeadline ? { headline: sellerHeadline } : {}),
          ...(aboutText ? { about: aboutText } : {}),
          ...(!Number.isNaN(parsedExp) && parsedExp >= 0 ? { experienceYears: parsedExp } : {}),
          ...(form.specializations.length > 0 ? { specializations: form.specializations } : {}),
          ...(form.languages.length > 0 ? { languages: form.languages } : {}),
          ...(sellerAddress ? { addressLine: sellerAddress } : {}),
          ...(sellerCity ? { city: sellerCity } : {}),
          ...(sellerState ? { state: sellerState } : {}),
          country: "India",
          ...(sellerPincode.length === 6 ? { pincode: sellerPincode } : {}),
          ...(form.mobileNumber.trim() ? { contactPhone: form.mobileNumber.trim() } : {}),
          ...(form.emailAddress.trim() ? { contactEmail: form.emailAddress.trim() } : {}),
          showContactToBuyers: form.showContactToBuyers,
          isAvailable: form.isAvailable,
          ...(!Number.isNaN(parsedHappyClients) && parsedHappyClients >= 0
            ? { happyClientsCount: parsedHappyClients }
            : {}),
          ...(!Number.isNaN(parsedResponseMins) && parsedResponseMins > 0
            ? { responseTimeMinutes: parsedResponseMins }
            : {}),
        });
      }

      const updatedServerUser = extractUserFromProfileResponse(userProfileRes);
      if (updatedServerUser) {
        dispatch(updateUser(updatedServerUser));
      } else {
        dispatch(
          updateUser({
            person: {
              ...(user?.person ?? { firstName, lastName, avatarUrl: null }),
              firstName,
              lastName,
              gender: form.gender || user?.person?.gender,
              dateOfBirth: form.dateOfBirth || user?.person?.dateOfBirth,
              addressLine: personalAddress || user?.person?.addressLine,
              city: form.city.trim() || user?.person?.city,
              state: form.stateName.trim() || user?.person?.state,
              pincode: personalPincode || user?.person?.pincode,
              ...(aboutText ? { bio: aboutText } : {}),
            },
          })
        );
      }

      editedKeysRef.current.clear();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["user", "profile"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);

      toast.success("Profile saved successfully!");
      if (nextTab) {
        switchAccountTab(nextTab);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not save profile changes to server."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
      toast.error("Only JPG, PNG, or WEBP image files are allowed.");
      return;
    }

    const previousAvatarUrl = form.avatarUrl;
    const previewUrl = URL.createObjectURL(file);
    updateFormField("avatarUrl", previewUrl);

    const formData = new FormData();
    formData.append("avatar", file);

    let replacedPreview = false;
    try {
      const res = await userApi.updateAvatar(formData);
      const rawData = res?.data as
        | { avatarUrl?: string; url?: string; person?: { avatarUrl?: string }; user?: { person?: { avatarUrl?: string } } }
        | undefined;
      const serverAvatarUrl =
        rawData?.person?.avatarUrl ||
        rawData?.user?.person?.avatarUrl ||
        rawData?.avatarUrl ||
        rawData?.url;
      const updatedUser = extractUserFromProfileResponse(res);
      if (updatedUser && (updatedUser.id || updatedUser.email || updatedUser.person)) {
        dispatch(updateUser(updatedUser));
      } else if (serverAvatarUrl && user?.person) {
        dispatch(
          updateUser({
            person: {
              ...user.person,
              avatarUrl: serverAvatarUrl,
            },
          })
        );
      }
      if (typeof serverAvatarUrl === "string" && serverAvatarUrl.trim()) {
        updateFormField(
          "avatarUrl",
          resolveSafeAccountImage(serverAvatarUrl, DEFAULT_AVATAR_URL)
        );
        replacedPreview = true;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", "profile"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
      toast.success("Profile photo updated!");
    } catch (err) {
      updateFormField("avatarUrl", previousAvatarUrl);
      replacedPreview = true;
      toast.error(getApiErrorMessage(err, "Could not upload profile photo."));
    } finally {
      if (replacedPreview) {
        setTimeout(() => URL.revokeObjectURL(previewUrl), 250);
      }
    }
  };

  const handleRemoveAvatar = () => {
    updateFormField("avatarUrl", DEFAULT_AVATAR_URL);
    toast.success("Profile photo reset");
  };

  const handleExportProfile = () => {
    try {
      const blob = new Blob([JSON.stringify(form, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "roofin-profile-export.json";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Profile exported!");
    } catch {
      toast.error("Could not export profile data.");
    }
  };

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="border-l-[3.5px] border-[#1865F2] pl-3.5 space-y-0.5">
          <h1 className="text-lg sm:text-[20px] font-bold text-[#0B132B] leading-tight">
            My Profile
          </h1>
          <p className="text-xs text-slate-500 font-normal">
            Manage your personal details, business profile, verification, and security.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {safeReturnTo && (
            <button
              type="button"
              onClick={() => router.push(safeReturnTo)}
              className="px-4 py-2 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-xs font-bold text-[#1865F2] shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft size={14} />
              <span>
                {safeReturnTo.includes("/property/add-new")
                  ? "Back to Post Property"
                  : "Go Back"}
              </span>
            </button>
          )}
          {canUpdateProfile && (
            <button
              type="button"
              onClick={() => void handleSaveProfile()}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-xs font-bold text-white shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
            >
              <span>{isSaving ? "Saving..." : "Save Profile"}</span>
            </button>
          )}

          <Can anyOf={["sellerProfile.read", "report.export"]}>
            <button
              type="button"
              onClick={handleExportProfile}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={14} className="text-slate-500" />
              <span>Export</span>
            </button>
          </Can>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {ACCOUNT_STEPPER.map((item, idx) => {
            const activeIndex = ACCOUNT_STEPPER.findIndex((s) => s.id === activeTab);
            const isActive = activeTab === item.id && !showCompletionSummary;
            const isCompleted =
              showCompletionSummary || profilePercentage >= 100 || idx < activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchAccountTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#EFF6FF] border-[#1865F2] shadow-2xs"
                    : isCompleted
                      ? "bg-emerald-50/50 border-emerald-200/80 hover:border-emerald-300"
                      : "bg-slate-50/60 border-slate-200/70 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors shrink-0 ${
                    isActive
                      ? "bg-[#1865F2] text-white shadow-xs"
                      : isCompleted
                        ? "bg-emerald-500 text-white"
                        : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {isCompleted && !isActive ? <Check size={13} strokeWidth={2.5} /> : item.num}
                </div>
                <div className="min-w-0">
                  <span
                    className={`block text-[11.5px] leading-tight truncate ${
                      isActive
                        ? "font-bold text-[#1865F2]"
                        : isCompleted
                          ? "font-semibold text-emerald-800"
                          : "font-semibold text-slate-600"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {showCompletionSummary ? (
        <ProfileCompletedView
          variant="stepper"
          scopePrefix={workspace?.type === "ORGANIZATION" ? "/organization" : "/seller"}
          publicSlug={form.publicSlug}
          profilePercentage={profilePercentage}
          onSelectTab={(tab) => switchAccountTab(tab)}
          onCancel={() => switchAccountTab("security")}
          onContinue={() => switchAccountTab("my-profile")}
        />
      ) : activeTab === "my-profile" && !isSummaryLoading && profilePercentage >= 100 ? (
        <ProfileCompletedView
          variant="overview"
          scopePrefix={workspace?.type === "ORGANIZATION" ? "/organization" : "/seller"}
          publicSlug={form.publicSlug}
          profilePercentage={profilePercentage}
          onSelectTab={(tab) => switchAccountTab(tab === "my-profile" ? "personal-info" : tab)}
        />
      ) : (
        activeTab === "my-profile" && (
          <MyProfileOverviewTab
            form={form}
            roleLabel={roleLabel}
            profilePercentage={profilePercentage}
            missingItems={missingItems}
            recommendedTab={recommendedTab}
            isSummaryLoading={isSummaryLoading}
            canUpdateProfile={canUpdateProfile}
            onSelectTab={switchAccountTab}
            onTriggerAvatarUpload={() => avatarInputRef.current?.click()}
          />
        )
      )}

      {!showCompletionSummary && activeTab === "personal-info" && (
        <PersonalInfoTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          isSaving={isSaving}
          onChange={updateFormField}
          onTriggerAvatarUpload={() => avatarInputRef.current?.click()}
          onRemoveAvatar={handleRemoveAvatar}
          onSaveDraft={handleSaveDraft}
          onBack={() => switchAccountTab("my-profile")}
          onSaveAndContinue={() => void handleSaveProfile("business-info")}
        />
      )}

      {!showCompletionSummary && activeTab === "business-info" && (
        <BusinessInfoTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          isSaving={isSaving}
          onChange={updateFormField}
          onSaveDraft={handleSaveDraft}
          onBack={() => switchAccountTab("personal-info")}
          onSaveAndContinue={() => void handleSaveProfile("verification")}
        />
      )}

      {!showCompletionSummary && activeTab === "verification" && (
        <VerificationTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          onSaveDraft={handleSaveDraft}
          onBack={() => switchAccountTab("business-info")}
          onContinue={() => switchAccountTab("public-profile")}
        />
      )}

      {!showCompletionSummary && activeTab === "public-profile" && (
        <PublicProfileTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          isSaving={isSaving}
          onChange={updateFormField}
          onSaveDraft={handleSaveDraft}
          onBack={() => switchAccountTab("verification")}
          onSaveAndContinue={() => void handleSaveProfile("security")}
        />
      )}

      {!showCompletionSummary && activeTab === "security" && (
        <SecurityTab
          canUpdateProfile={canAny(["account.update", "sellerProfile.update"])}
          onBack={() => switchAccountTab("public-profile")}
          onFinish={() => setShowCompletionSummary(true)}
        />
      )}

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarSelected}
        className="hidden"
      />
    </div>
  );
}

function AccountSettingsInner() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const { can, canAny, isOrganization, organizationId } = usePermissions();

  const paramTab = searchParams.get("tab");
  const initialTab: AccountTabId = isAccountTabId(paramTab) ? paramTab : "my-profile";
  const returnTo = searchParams.get("returnTo");

  const userProfileQuery = useQuery({
    queryKey: ["user", "profile", user?.id ?? "anon"],
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      try {
        const res = await userApi.getProfile();
        return extractUserFromProfileResponse(res);
      } catch {
        return null;
      }
    },
  });

  useEffect(() => {
    if (userProfileQuery.data) {
      dispatch(updateUser(userProfileQuery.data));
    }
  }, [dispatch, userProfileQuery.data]);

  const sellerProfileQuery = useQuery<SellerProfile | null>({
    queryKey: ["seller", "me", workspaceId ?? "individual", isOrganization ? organizationId : "ind"],
    enabled: isAuthenticated && (isOrganization ? canAny(["organization.read", "sellerProfile.read"]) : can("sellerProfile.read")),
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      try {
        if (isOrganization && organizationId) {
          const res = await organizationApi.getOrganization(organizationId);
          const org = res?.data as
            | {
                id?: string;
                name?: string;
                description?: string | null;
                website?: string | null;
                registrationNumber?: string | null;
                gstNumber?: string | null;
                panNumber?: string | null;
                yearEstablished?: number | null;
                employeeCount?: number | null;
                sellerProfile?: { id?: string; slug?: string } | null;
              }
            | undefined;
          if (!org) return null;
          return {
            id: org.sellerProfile?.id ?? org.id ?? organizationId,
            sellerType: "ORGANIZATION",
            slug: org.sellerProfile?.slug,
            about: org.description ?? undefined,
            organization: {
              name: org.name,
              description: org.description ?? undefined,
              website: org.website ?? undefined,
              registrationNumber: org.registrationNumber ?? undefined,
              gstNumber: org.gstNumber ?? undefined,
              yearEstablished: org.yearEstablished ?? undefined,
              employeeCount: org.employeeCount ?? undefined,
            },
          } as SellerProfile;
        }

        const res = await sellerApi.getMyProfile();
        return (res?.data ?? null) as SellerProfile | null;
      } catch {
        return null;
      }
    },
  });

  const resolvedUser = userProfileQuery.data ?? user;
  const sessionKey = `${user?.id ?? "anon"}-${workspaceId ?? "individual"}`;
  const initialForm = buildInitialAccountForm(resolvedUser, sellerProfileQuery.data);

  return (
    <AccountWorkspace
      key={sessionKey}
      initialTab={initialTab}
      initialForm={initialForm}
      returnTo={returnTo}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading account settings..." />}>
      <AccountSettingsInner />
    </Suspense>
  );
}
