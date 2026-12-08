"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { PageLoader } from "@/components/ui/PageLoader";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useDashboardSummary } from "@/lib/features/dashboard/useDashboardSummary";
import { sellerApi, type SellerProfile } from "@/lib/features/seller/sellerApi";
import { userApi } from "@/lib/features/user/userApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slice/authSlice";
import { ACCOUNT_STEPPER } from "@/components/account/constants";
import {
  buildInitialAccountForm,
  computeProfileCompletionPercent,
  DEFAULT_AVATAR_URL,
  extractAccountApiError,
  isAccountTabId,
  resolveSafeAccountImage,
  saveStoredAccountDraft,
} from "@/components/account/helpers";
import { BusinessInfoTab } from "@/components/account/tabs/BusinessInfoTab";
import { MyProfileOverviewTab } from "@/components/account/tabs/MyProfileOverviewTab";
import { PersonalInfoTab } from "@/components/account/tabs/PersonalInfoTab";
import { PublicProfileTab } from "@/components/account/tabs/PublicProfileTab";
import { SecurityTab } from "@/components/account/tabs/SecurityTab";
import { VerificationTab } from "@/components/account/tabs/VerificationTab";
import type { AccountProfileForm, AccountTabId } from "@/components/account/types";

interface AccountWorkspaceProps {
  initialTab: AccountTabId;
  initialForm: AccountProfileForm;
  returnTo?: string | null;
}

function AccountWorkspace({ initialTab, initialForm, returnTo }: AccountWorkspaceProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { can, canAny, canPath, workspace } = usePermissions();
  const safeReturnTo =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") && canPath(returnTo.split("?")[0])
      ? returnTo
      : null;
  const { data: dashboardSummary, isLoading: isSummaryLoading } = useDashboardSummary();

  const canUpdateProfile = can("sellerProfile.update");
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<AccountTabId>(() => initialTab);
  const [form, setForm] = useState<AccountProfileForm>(() => initialForm);
  const [isSaving, setIsSaving] = useState(false);

  const localPercentage = computeProfileCompletionPercent(form);
  const profilePercentage =
    dashboardSummary?.profile.percentage && dashboardSummary.profile.percentage > 0
      ? dashboardSummary.profile.percentage
      : localPercentage;

  const roleLabel =
    workspace?.roles?.[0]?.name ||
    (workspace?.type === "ORGANIZATION"
      ? "Organization Member"
      : "Individual Property Seller");

  const updateFormField = useCallback(
    <K extends keyof AccountProfileForm>(key: K, value: AccountProfileForm[K]) => {
      setForm((prev) => {
        const next = { ...prev, [key]: value };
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
      await userApi.updateProfile({
        firstName,
        lastName,
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.stateName.trim() ? { state: form.stateName.trim() } : {}),
      });

      await sellerApi.updateMyProfile({
        name: form.fullName.trim(),
        ...(form.reraNumber.trim() ? { reraNumber: form.reraNumber.trim() } : {}),
        ...(form.mobileNumber.trim() ? { contactPhone: form.mobileNumber.trim() } : {}),
        ...(form.emailAddress.trim() ? { contactEmail: form.emailAddress.trim() } : {}),
        ...(form.agencyName.trim()
          ? { organization: { name: form.agencyName.trim() } }
          : {}),
      });

      dispatch(
        updateUser({
          person: {
            ...(user?.person ?? { firstName, lastName, avatarUrl: null }),
            firstName,
            lastName,
            city: form.city.trim() || user?.person?.city,
          },
        })
      );

      toast.success("Profile saved successfully!");
      if (nextTab) {
        setActiveTab(nextTab);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      toast.error(extractAccountApiError(err, "Could not save profile changes to server."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const previewUrl = URL.createObjectURL(file);
    updateFormField("avatarUrl", previewUrl);

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const res = await userApi.updateAvatar(formData);
      const updatedUser = res?.data;
      if (updatedUser) {
        dispatch(updateUser(updatedUser));
        if (updatedUser.person?.avatarUrl) {
          updateFormField(
            "avatarUrl",
            resolveSafeAccountImage(updatedUser.person.avatarUrl, DEFAULT_AVATAR_URL)
          );
        }
      }
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(extractAccountApiError(err, "Could not upload profile photo."));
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
          <Can action="lead.update">
            <button
              type="button"
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".csv,.xlsx";
                input.onchange = () => toast.success("Leads file selected for import!");
                input.click();
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload size={14} className="text-slate-500" />
              <span>Import Leads</span>
            </button>
          </Can>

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
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="flex items-center gap-2.5 cursor-pointer group shrink-0"
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors shrink-0 ${
                  isActive
                    ? "bg-[#1865F2] text-white shadow-xs"
                    : "bg-[#1865F2]/10 text-[#1865F2] group-hover:bg-[#1865F2] group-hover:text-white"
                }`}
              >
                {item.num}
              </div>
              <span
                className={`text-xs whitespace-nowrap transition-colors ${
                  isActive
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
      {activeTab === "my-profile" && (
        <MyProfileOverviewTab
          form={form}
          roleLabel={roleLabel}
          profilePercentage={profilePercentage}
          isSummaryLoading={isSummaryLoading}
          canUpdateProfile={canUpdateProfile}
          onSelectTab={setActiveTab}
          onTriggerAvatarUpload={() => avatarInputRef.current?.click()}
        />
      )}

      {activeTab === "personal-info" && (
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

      {activeTab === "business-info" && (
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

      {activeTab === "verification" && (
        <VerificationTab
          form={form}
          canUpdateProfile={canUpdateProfile}
          onSaveDraft={handleSaveDraft}
          onBack={() => setActiveTab("business-info")}
          onContinue={() => setActiveTab("public-profile")}
        />
      )}

      {activeTab === "public-profile" && (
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

      {activeTab === "security" && (
        <SecurityTab
          canUpdateProfile={canAny(["account.update", "sellerProfile.update"])}
          onBack={() => setActiveTab("public-profile")}
          onFinish={() => setActiveTab("my-profile")}
        />
      )}

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarSelected}
        className="hidden"
      />
    </div>
  );
}

function AccountSettingsInner() {
  const searchParams = useSearchParams();
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const { can } = usePermissions();

  const paramTab = searchParams.get("tab");
  const initialTab: AccountTabId = isAccountTabId(paramTab) ? paramTab : "my-profile";
  const returnTo = searchParams.get("returnTo");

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

  const sessionKey = `${user?.id ?? "anon"}-${initialTab}-${sellerProfileQuery.dataUpdatedAt}`;
  const initialForm = buildInitialAccountForm(user, sellerProfileQuery.data);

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
