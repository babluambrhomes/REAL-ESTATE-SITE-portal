"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Clock, FileText, Mail, Phone, ShieldCheck, X } from "lucide-react";
import toast from "react-hot-toast";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { usePermissions } from "@/lib/auth/usePermissions";
import { authApi } from "@/lib/features/auth/authApi";
import { useKycDocuments } from "@/lib/features/kyc/useKycDocuments";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slice/authSlice";
import { extractAccountApiError } from "../helpers";
import type { AccountProfileForm } from "../types";

interface VerificationTabProps {
  form: AccountProfileForm;
  canUpdateProfile: boolean;
  onSaveDraft: () => void;
  onBack: () => void;
  onContinue: () => void;
}

export function VerificationTab({
  form,
  canUpdateProfile,
  onSaveDraft,
  onBack,
  onContinue,
}: VerificationTabProps) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const { userScope, workspace } = usePermissions();
  const { data: kycData } = useKycDocuments();

  const baseKycPath = getScopedPortalPath(pathname, userScope, "/kyc-documents");
  const accountVerificationPath = `${pathname}?tab=verification`;
  const kycPath = `${baseKycPath}?returnTo=${encodeURIComponent(accountVerificationPath)}`;

  const [contactModalMode, setContactModalMode] = useState<"phone" | "email" | null>(null);
  const [contactInput, setContactInput] = useState("");
  const [updatingContact, setUpdatingContact] = useState(false);

  const phoneValue = user?.phone || form.mobileNumber || "Not added";
  const emailValue = user?.email || form.emailAddress || "Not added";
  const isPhoneVerified = Boolean(user?.phoneVerified);
  const isEmailVerified = Boolean(user?.emailVerified);

  const kycDocs = kycData?.documents ?? [];
  const requiredStatuses = (kycData?.submissionStatus ?? []).filter((s) => s.isRequired);
  const submittedRequired = requiredStatuses.filter((s) => s.submitted).length;
  const workspaceStatus = (workspace?.verificationStatus || "").toUpperCase();
  const isBusinessVerified =
    workspaceStatus === "VERIFIED" ||
    (kycDocs.length > 0 && kycDocs.every((doc) => doc.status === "VERIFIED"));
  const isBusinessPending =
    !isBusinessVerified &&
    (workspaceStatus === "PENDING" || kycDocs.some((doc) => doc.status === "PENDING"));

  const openContactModal = (mode: "phone" | "email") => {
    setContactInput(mode === "phone" ? user?.phone || "" : user?.email || "");
    setContactModalMode(mode);
  };

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contactInput.trim();
    if (!trimmed) {
      toast.error(`Please enter a valid ${contactModalMode === "phone" ? "mobile number" : "email"}.`);
      return;
    }

    setUpdatingContact(true);
    try {
      const payload = contactModalMode === "phone" ? { phone: trimmed } : { email: trimmed };
      const res = await authApi.updateContact(payload);
      dispatch(updateUser(payload));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["user", "profile"] }),
      ]);
      toast.success(res?.message || "Contact updated successfully.");
      setContactModalMode(null);
    } catch (err) {
      toast.error(extractAccountApiError(err, "Could not update contact details."));
    } finally {
      setUpdatingContact(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-4">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
            4. Verification
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify your mobile number, email address, and business KYC documents to build trust.
          </p>
        </div>

        {/* Mobile Number */}
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                isPhoneVerified ? "bg-[#E6F7ED] text-[#00A35C]" : "bg-amber-50 text-amber-600"
              }`}
            >
              <Phone size={18} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-[13.5px]">Mobile Number</span>
                {isPhoneVerified ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#E6F7ED] text-[#00A35C] border border-[#A7F3D0] text-[10px] font-bold flex items-center gap-1">
                    <Check size={10} strokeWidth={3} />
                    Verified
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                    Unverified
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Used for login, alerts, and buyer communication.
              </p>
              <p className="text-xs font-bold text-slate-900 pt-0.5">{phoneValue}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openContactModal("phone")}
            className="px-5 py-2.5 rounded-lg border border-[#BFDBFE] bg-white hover:bg-blue-50 text-[#1865F2] text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            Change Number
          </button>
        </div>

        {/* Email Address */}
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                isEmailVerified ? "bg-[#E6F7ED] text-[#00A35C]" : "bg-amber-50 text-amber-600"
              }`}
            >
              <Mail size={18} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-[13.5px]">Email Address</span>
                {isEmailVerified ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#E6F7ED] text-[#00A35C] border border-[#A7F3D0] text-[10px] font-bold flex items-center gap-1">
                    <Check size={10} strokeWidth={3} />
                    Verified
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                    Unverified
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Used for notifications, account recovery, and important updates.
              </p>
              <p className="text-xs font-bold text-slate-900 pt-0.5 truncate">{emailValue}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openContactModal("email")}
            className="px-5 py-2.5 rounded-lg border border-[#BFDBFE] bg-white hover:bg-blue-50 text-[#1865F2] text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            Change Email
          </button>
        </div>

        {/* Business & KYC Verification */}
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200/80 bg-white space-y-3.5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                  isBusinessVerified
                    ? "bg-[#E6F7ED] text-[#00A35C]"
                    : "bg-[#FEF6EB] text-[#F59E0B]"
                }`}
              >
                <ShieldCheck size={22} />
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 text-[13.5px]">
                    Business &amp; KYC Verification
                  </span>
                  {isBusinessVerified ? (
                    <span className="px-2 py-0.5 rounded-md bg-[#E6F7ED] text-[#00A35C] border border-[#A7F3D0] text-[10.5px] font-bold flex items-center gap-1">
                      <Check size={10} strokeWidth={3} />
                      Verified
                    </span>
                  ) : isBusinessPending ? (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10.5px] font-bold flex items-center gap-1">
                      <Clock size={10} />
                      Pending Review
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-[#FEE2E2] text-[#EF4444] border border-[#FECACA] text-[10.5px] font-bold flex items-center gap-1">
                      <X size={10} strokeWidth={3} />
                      Not Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 font-medium">
                  {requiredStatuses.length > 0
                    ? `${submittedRequired} of ${requiredStatuses.length} required KYC documents submitted.`
                    : "Upload your KYC documents to unlock property publishing and get a Verified Badge."}
                </p>
              </div>
            </div>

            <Link
              href={kycPath}
              onClick={() => {
                try {
                  window.sessionStorage.setItem("roofin_kyc_return_to", accountVerificationPath);
                } catch {}
              }}
              className="px-6 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer shrink-0 text-center"
            >
              {isBusinessVerified ? "View KYC Docs" : "Verify Now"}
            </Link>
          </div>

          <div className="rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1865F2]">
              <div className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[10px] font-black">
                i
              </div>
              <span>Documents Required</span>
            </div>
            <ul className="text-xs text-slate-600 pl-6 space-y-1 leading-relaxed">
              <li>• Government ID (Aadhaar / PAN Card)</li>
              <li>• Business Registration (Company Registration / GST / RERA Certificate)</li>
              <li>• Office Address Proof (Utility Bill / Rent Agreement)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Contact Update Modal */}
      {contactModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-[#0B132B]">
                Update {contactModalMode === "phone" ? "Mobile Number" : "Email Address"}
              </h3>
              <button
                type="button"
                onClick={() => setContactModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdateContact} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  New {contactModalMode === "phone" ? "Mobile Number" : "Email Address"}
                </label>
                <input
                  type={contactModalMode === "email" ? "email" : "text"}
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  placeholder={contactModalMode === "phone" ? "+91 98XXXXXXXX" : "you@example.com"}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContactModalMode(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingContact}
                  className="px-5 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {updatingContact ? "Updating..." : "Save Change"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer w-full sm:w-auto"
        >
          ← Back
        </button>

        {canUpdateProfile && (
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onSaveDraft}
              className="px-5 py-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none"
            >
              <FileText size={13} />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none"
            >
              <span>Continue →</span>
            </button>
          </div>
        )}
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden pt-0.5">
        <div className="w-[66%] h-full bg-[#1865F2] rounded-full" />
      </div>
    </div>
  );
}
