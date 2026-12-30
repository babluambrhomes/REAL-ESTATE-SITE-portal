"use client";

import { Edit3, Eye, Trash2 } from "lucide-react";

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Shared delete confirmation modal used across Properties, Drafts, Content, KYC, Team, and CRM
 * so destructive actions are always safely separated from view and edit actions.
 */
export function ConfirmDeleteModal({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm Delete",
  isDeleting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-jakarta">
      <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Trash2 size={18} />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-[#0B132B]">{title}</h4>
            <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CrudActionGroupProps {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  viewLabel?: string;
  editLabel?: string;
  deleteLabel?: string;
  disabled?: boolean;
  compact?: boolean;
}

/**
 * Shared separated View | Edit | Delete button strip for list cards and table rows.
 */
export function CrudActionGroup({
  onView,
  onEdit,
  onDelete,
  viewLabel = "View",
  editLabel = "Edit",
  deleteLabel = "Delete",
  disabled = false,
  compact = false,
}: CrudActionGroupProps) {
  const padClass = compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-[12px]";

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {onView && (
        <button
          type="button"
          disabled={disabled}
          onClick={onView}
          className={`${padClass} rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50`}
          title={viewLabel}
        >
          <Eye size={12} className="text-slate-500" />
          <span>{viewLabel}</span>
        </button>
      )}
      {onEdit && (
        <button
          type="button"
          disabled={disabled}
          onClick={onEdit}
          className={`${padClass} rounded-lg border border-blue-100 bg-[#F0F5FF] hover:bg-blue-100 text-[#1865F2] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50`}
          title={editLabel}
        >
          <Edit3 size={12} />
          <span>{editLabel}</span>
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          disabled={disabled}
          onClick={onDelete}
          className={`${padClass} rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50`}
          title={deleteLabel}
        >
          <Trash2 size={12} />
          <span>{deleteLabel}</span>
        </button>
      )}
    </div>
  );
}
