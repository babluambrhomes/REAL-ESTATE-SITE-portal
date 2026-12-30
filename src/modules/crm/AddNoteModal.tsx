"use client";

import { useRef, useState } from "react";
import { X, UploadCloud, FileText } from "lucide-react";
import { validateWithToast } from "@/helpers";
import { leadNoteSchema } from "./crm.schema";

interface AddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (note: { type: string; details: string }) => void;
}

export const AddNoteModal = ({ isOpen, onClose, onSave }: AddNoteModalProps) => {
  const [noteType, setNoteType] = useState("Call summary");
  const [details, setDetails] = useState("");
  const [attachedFileName, setAttachedFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const NOTE_TYPES = [
    "General",
    "Call summary",
    "Follow up",
    "Requirement",
    "Site Visit",
    "Other",
  ];

  const handleClose = () => {
    setDetails("");
    setAttachedFileName("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 font-jakarta">
      <div className="relative w-full max-w-[440px] bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-[19px] font-bold text-[#0B132B] tracking-tight">
            Add note
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-6 h-6 rounded-full bg-[#0B132B] hover:bg-slate-800 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>

        {/* Note Type Pills (3x2 grid) */}
        <div>
          <span className="block text-[12px] font-semibold text-[#0B132B] mb-2">
            Note Type
          </span>
          <div className="grid grid-cols-3 gap-2">
            {NOTE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setNoteType(t)}
                className={`h-8 px-2.5 rounded-full text-[11px] font-medium border transition-all cursor-pointer truncate ${
                  noteType === t
                    ? "bg-[#0B132B] text-white border-[#0B132B]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Note Details Textarea */}
        <div>
          <span className="block text-[12px] font-semibold text-[#0B132B] mb-1.5">
            Note Details
          </span>
          <textarea
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Type your notes here..."
            className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] resize-none"
          />
        </div>

        {/* Add File (optional) */}
        <div>
          <span className="block text-[12px] font-semibold text-[#0B132B] mb-1.5">
            Add File (optional)
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setAttachedFileName(file ? file.name : "");
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full px-4 py-3.5 rounded-xl border border-slate-200 hover:border-[#1865F2] bg-white flex items-center justify-center gap-3 text-left cursor-pointer transition-colors"
          >
            <UploadCloud size={22} className="text-[#0B132B] shrink-0" strokeWidth={1.75} />
            <div className="min-w-0">
              {attachedFileName ? (
                <p className="text-[11.5px] font-semibold text-[#1865F2] flex items-center gap-1.5 truncate">
                  <FileText size={13} className="shrink-0" />
                  <span className="truncate">{attachedFileName}</span>
                </p>
              ) : (
                <>
                  <p className="text-[11.5px] font-medium text-[#0B132B]">
                    Drag &amp; drop files or{" "}
                    <span className="text-[#1865F2] font-semibold">browse</span>
                  </p>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    Pdf, images, document(Max 10MB)
                  </span>
                </>
              )}
            </div>
          </button>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="w-[106px] h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const combinedDetails = attachedFileName
                ? `${details.trim()}${details.trim() ? "\n" : ""}[Attachment: ${attachedFileName}]`
                : details;
              const valid = validateWithToast(leadNoteSchema, {
                type: noteType,
                details: combinedDetails,
              });
              if (!valid) return;
              onSave?.(valid);
              setDetails("");
              setAttachedFileName("");
              onClose();
            }}
            className="w-[116px] h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[12px] shadow-xs transition-all cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
