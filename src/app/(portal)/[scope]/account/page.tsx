"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { PageLoader } from "@/components/ui/PageLoader";
import { getApiErrorMessage } from "@/helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import { sellerApi, type SellerProfile } from "@/modules/seller/seller.api";
import { extractUserFromProfileResponse, userApi } from "@/modules/account/user.api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/auth.slice";
import {
  ACCOUNT_STEPPER,
  buildInitialAccountForm,
  computeProfileCompletionPercent,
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
import { PublicProfileTab } from "@/modules/account/PublicProfileTab";
import { SecurityTab } from "@/modules/account/SecurityTab";
import { VerificationTab } from "@/modules/account/VerificationTab";
import { ProfileCompletedView } from "@/modules/account/ProfileCompletedView";

interface AccountWorkspaceProps {
  initialTab: AccountTabId;
  initialForm: AccountProfileForm;
  returnTo?: string | null;
}

function AccountWorkspace({ initialTab, initialForm, returnTo }: AccountWorkspaceProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const { can, canAny, canPath, workspace } = usePermissions();
  const safeReturnTo =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") && canPath(returnTo.split("?")[0])
      ? returnTo
      : null;
  const { data: dashboardSummary, isLoading: isSummaryLoading } = useDashboardSummary();

  const canUpdateProfile = can("sellerProfile.update");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const editedKeysRef = useRef<Set<keyof AccountProfileForm>>(new Set());

  const [activeTab, setActiveTab] = useState<AccountTabId>(() => initialTab);
  const [showCompletionSummary, setShowCompletionSummary] = useState(false);
  const [form, setForm] = useState<AccountProfileForm>(() => initialForm);
  const [isSaving, setIsSaving] = useState(false);

  // Hydrate freshly fetched server values into untouched fields without remounting/losing activeTab.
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
    dashboardSummary?.profile.percentage !== undefined
      ? dashboardSummary.profile.percentage
      : localPercentage;
  const missingItems = dashboardSummary?.profile.missing ?? [];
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

  const handleSaveDraft = () => {
    saveStoredAccountDraft(form);
    toast.success("Profile draft saved!");
  };

  const handleSaveProfile = async (nextTab?: AccountTabId) => {
    if (!canUpdateProfile) {
      toast.error("You do not have permission to update this profile.");
      return;
    }

    if (!form.fullName.trim()) {
      toast.error("Please enter your Full Name.");
      return;
    }

    const nameParts = form.fullName.trim().split(/\s+/);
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

      await sellerApi.updateMyProfile({
        name: form.fullName.trim(),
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
        setActiveTab(nextTab);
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
      {/* Header Banner */}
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

      {/* Stepper Tabs */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-2xs flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        {ACCOUNT_STEPPER.map((item) => {
          const isActive = activeTab === item.id;
          const isAllCompleted = showCompletionSummary || profilePercentage >= 100;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setShowCompletionSummary(false);
                setActiveTab(item.id);
              }}
              className="flex items-center gap-2.5 cursor-pointer group shrink-0"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors shrink-0 ${
                  isActive || isAllCompleted
                    ? "bg-[#1865F2] text-white shadow-xs"
                    : "bg-[#1865F2]/10 text-[#1865F2] group-hover:bg-[#1865F2] group-hover:text-white"
                }`}
              >
                {item.num}
              </div>
              <span
                className={`text-xs whitespace-nowrap transition-colors ${
                  isActive || isAllCompleted
                    ? "font-bold text-[#0B132B]"
                    : "font-medium text-slate-600 group-hover:text-[#0B132B]"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {showCompletionSummary ? (
        <ProfileCompletedView
          variant="stepper"
          scopePrefix={workspace?.type === "ORGANIZATION" ? "/organization" : "/seller"}
          publicSlug={form.publicSlug}
          profilePercentage={profilePercentage}
          onSelectTab={(tab) => {
            setShowCompletionSummary(false);
            setActiveTab(tab);
          }}
          onCancel={() => {
            setShowCompletionSummary(false);
            setActiveTab("security");
          }}
          onContinue={() => {
            setShowCompletionSummary(false);
            setActiveTab("my-profile");
          }}
        />
      ) : activeTab === "my-profile" && profilePercentage >= 100 ? (
        <ProfileCompletedView
          variant="overview"
          scopePrefix={workspace?.type === "ORGANIZATION" ? "/organization" : "/seller"}
          publicSlug={form.publicSlug}
          profilePercentage={profilePercentage}
          onSelectTab={(tab) => {
            setShowCompletionSummary(false);
            setActiveTab(tab === "my-profile" ? "personal-info" : tab);
          }}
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
            onSelectTab={setActiveTab}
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
          onBack={() => setActiveTab("my-profile")}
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
          onBack={() => setActiveTab("personal-info")}
          onSaveAndContinue={() => void handleSaveProfile("verification")}
        />
      )}

      {!showCompletionSummary && activeTab === "verification" && (
        <VerificationTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          onSaveDraft={handleSaveDraft}
          onBack={() => setActiveTab("business-info")}
          onContinue={() => setActiveTab("public-profile")}
        />
      )}

      {!showCompletionSummary && activeTab === "public-profile" && (
        <PublicProfileTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          isSaving={isSaving}
          onChange={updateFormField}
          onSaveDraft={handleSaveDraft}
          onBack={() => setActiveTab("verification")}
          onSaveAndContinue={() => void handleSaveProfile("security")}
        />
      )}

      {!showCompletionSummary && activeTab === "security" && (
        <SecurityTab
          canUpdateProfile={canAny(["account.update", "sellerProfile.update"])}
          onBack={() => setActiveTab("public-profile")}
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
  const { can } = usePermissions();

  const paramTab = searchParams.get("tab");
  const initialTab: AccountTabId = isAccountTabId(paramTab) ? paramTab : "my-profile";
  const returnTo = searchParams.get("returnTo");

  const userProfileQuery = useQuery({
    queryKey: ["user", "profile", user?.id ?? "anon"],
    enabled: isAuthenticated,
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
    queryKey: ["seller", "me", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("sellerProfile.read"),
    queryFn: async () => {
      try {
        const res = await sellerApi.getMyProfile();
        return (res?.data ?? null) as SellerProfile | null;
      } catch {
        return null;
      }
    },
  });

  const resolvedUser = userProfileQuery.data ?? user;
  const sessionKey = `${user?.id ?? "anon"}-${initialTab}`;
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

export default function AccountSettings() {
  return (
    <Suspense fallback={<PageLoader label="Loading account settings..." />}>
      <AccountSettingsInner />
    </Suspense>
  );
}
