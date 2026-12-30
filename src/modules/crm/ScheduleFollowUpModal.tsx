"use client";

import { useState } from "react";
import { validateWithToast } from "@/helpers";
import { scheduleFollowUpSchema } from "./crm.schema";

export interface FollowUpPayload {
  type: "CALL" | "WHATSAPP" | "EMAIL" | "MEETING";
  followUpTime: string;
  message?: string;
}

export const ScheduleFollowUpModal = ({
  isOpen,
  onClose,
  leadName,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  leadName?: string;
  onSave: (data: FollowUpPayload) => Promise<void> | void;
}) => {
  const [type, setType] = useState<FollowUpPayload["type"]>("CALL");
  const [followUpTime, setFollowUpTime] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = validateWithToast(scheduleFollowUpSchema, {
      type,
      followUpTime,
      message: message.trim() || undefined,
    });
    if (!valid) return;
    setSubmitting(true);
    try {
      await onSave({
        type: valid.type,
        followUpTime: new Date(valid.followUpTime).toISOString(),
        message: valid.message,
      });
      setFollowUpTime("");
      setMessage("");
      setType("CALL");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 font-jakarta">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0B132B]">Schedule Follow-up</h3>
            {leadName && (
              <p className="text-xs text-slate-500 mt-0.5">Lead: {leadName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Channel Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Follow-up Channel
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(["CALL", "WHATSAPP", "EMAIL", "MEETING"] as const).map((channel) => (
                <button
                  key={channel}
                  type="button"
                  onClick={() => setType(channel)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                    type === channel
                      ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {channel}
                </button>
              ))}
            </div>
          </div>

          {/* Date & Time */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Date &amp; Time <span className="text-rose-500">*</span>
            </label>
            <input
              type="datetime-local"
              required
              value={followUpTime}
              onChange={(e) => setFollowUpTime(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
            />
          </div>

          {/* Message / Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Notes / Message
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Call back regarding 3BHK pricing and floor plan..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !followUpTime}
              className="px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? "Scheduling..." : "Save Follow-up"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
