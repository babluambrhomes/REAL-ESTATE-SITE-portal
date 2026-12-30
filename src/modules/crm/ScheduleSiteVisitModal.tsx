"use client";

import { useState } from "react";
import { X, Calendar, MapPin, MessageCircle } from "lucide-react";
import { DynamicFieldGrid, type DynamicFieldConfig } from "@/components/ui/DynamicFieldGrid";
import { validateWithToast } from "@/helpers";
import { scheduleSiteVisitSchema } from "./crm.schema";

export interface SiteVisitModalPayload {
  date?: string;
  visitDate?: string;
  timeSlot?: string;
  startTime?: string;
  endTime?: string;
  visitType?: string;
  duration?: string;
  meetingPoint?: string;
}

interface ScheduleSiteVisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: SiteVisitModalPayload) => Promise<void> | void;
}

function parseSlotTo24h(slot: string): { startTime: string; endTime?: string } {
  const to24h = (part: string): string => {
    const match = part.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return "14:00";
    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const meridiem = match[3]?.toUpperCase();
    if (meridiem === "PM" && hour < 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;
    return `${String(hour).padStart(2, "0")}:${minute}`;
  };
  const [startRaw, endRaw] = slot.split("-").map((s) => s.trim());
  return {
    startTime: startRaw ? to24h(startRaw) : "14:00",
    ...(endRaw ? { endTime: to24h(endRaw) } : {}),
  };
}

export const ScheduleSiteVisitModal = ({
  isOpen,
  onClose,
  onSave,
}: ScheduleSiteVisitModalProps) => {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState("2:00 PM - 3:00 PM");
  const [visitType, setVisitType] = useState("Site visit");
  const [duration, setDuration] = useState("30 Minutes");
  const [meetingPoint, setMeetingPoint] = useState("");
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifySms, setNotifySms] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 font-jakarta">
      <div className="relative w-full max-w-[460px] bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-[19px] font-bold text-[#0B132B] tracking-tight">
            Schedule Site Visit
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-6 h-6 rounded-full bg-[#0B132B] hover:bg-slate-800 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>

        {/* Soft Blue Section Bar */}
        <div className="px-3 py-2 rounded-lg bg-[#F4F8FF] text-[12px] font-semibold text-[#0B132B]">
          Visit Details
        </div>

        {/* Visit Details Fields (Loop Driven) */}
        <div className="space-y-3">
          <DynamicFieldGrid
            fields={
              [
                {
                  key: "date",
                  label: "Date",
                  type: "date",
                  required: true,
                  min: today,
                  icon: Calendar,
                },
                {
                  key: "timeSlot",
                  label: "Time slot",
                  type: "select",
                  required: true,
                  options: [
                    "10:00 AM - 11:00 AM",
                    "11:00 AM - 12:00 PM",
                    "2:00 PM - 3:00 PM",
                    "3:00 PM - 4:00 PM",
                    "4:00 PM - 5:00 PM",
                    "5:00 PM - 6:00 PM",
                  ],
                },
                {
                  key: "visitType",
                  label: "Visit Type",
                  type: "select",
                  required: true,
                  options: ["Site visit", "Virtual visit", "Office meeting"],
                },
                {
                  key: "duration",
                  label: "Duration",
                  type: "select",
                  required: true,
                  options: ["30 Minutes", "45 Minutes", "1 Hour"],
                },
                {
                  key: "meetingPoint",
                  label: "Meeting Point / Address",
                  type: "text",
                  required: true,
                  placeholder: "Tower A, NBCC Aspire Silicon City, Sector 76, Noida",
                  icon: MapPin,
                  colSpanClass: "sm:col-span-2",
                },
              ] satisfies DynamicFieldConfig<
                "date" | "timeSlot" | "visitType" | "duration" | "meetingPoint"
              >[]
            }
            values={{ date, timeSlot, visitType, duration, meetingPoint }}
            onChange={(key, val) => {
              if (key === "date") setDate(val);
              else if (key === "timeSlot") setTimeSlot(val);
              else if (key === "visitType") setVisitType(val);
              else if (key === "duration") setDuration(val);
              else setMeetingPoint(val);
            }}
            gridClassName="grid grid-cols-1 sm:grid-cols-2 gap-3"
            variant="compact"
            labelClassName="block text-[11.5px] font-semibold text-[#0B132B] mb-1"
          />
        </div>

        {/* Notifications */}
        <div>
          <span className="block text-[11.5px] font-semibold text-[#0B132B] mb-2">
            Send Notification to Customer
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyWhatsapp}
                onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] border-slate-300 cursor-pointer"
              />
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B]">
                <MessageCircle size={13} className="text-emerald-500" />
                <span>WhatsApp (Recommended)</span>
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifySms}
                onChange={(e) => setNotifySms(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] border-slate-300 cursor-pointer"
              />
              <span className="font-medium text-[#0B132B]">SMS</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] border-slate-300 cursor-pointer"
              />
              <span className="font-medium text-[#0B132B]">Email</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-[106px] h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              const valid = validateWithToast(scheduleSiteVisitSchema, {
                date,
                timeSlot,
                visitType,
                duration,
                meetingPoint: meetingPoint.trim() || undefined,
              });
              if (!valid) return;
              const { startTime, endTime } = parseSlotTo24h(valid.timeSlot);
              const isoStartTime = `${valid.date}T${startTime}:00.000Z`;
              const isoEndTime = endTime ? `${valid.date}T${endTime}:00.000Z` : undefined;
              setSubmitting(true);
              try {
                await onSave?.({
                  date: valid.date,
                  visitDate: valid.date,
                  timeSlot: valid.timeSlot,
                  startTime: isoStartTime,
                  endTime: isoEndTime,
                  visitType: valid.visitType,
                  duration: valid.duration,
                  meetingPoint: valid.meetingPoint,
                });
                onClose();
              } finally {
                setSubmitting(false);
              }
            }}
            className="w-[116px] h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-[12px] shadow-xs transition-all cursor-pointer"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};
