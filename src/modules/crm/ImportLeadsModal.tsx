"use client";

import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { useMyProperties } from "@/modules/property/property.hooks";

export interface ImportedLeadInput {
  name: string;
  email: string;
  phone: string;
  message?: string;
  propertyId?: string;
}

function parseCsvLeads(text: string): ImportedLeadInput[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitRow = (line: string) =>
    line
      .split(",")
      .map((cell) => cell.trim().replace(/^"|"$/g, ""));

  const firstCells = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.includes("name") ||
    firstCells.includes("phone") ||
    firstCells.includes("email");
  const startIndex = hasHeader ? 1 : 0;

  const idxName = hasHeader ? Math.max(0, firstCells.indexOf("name")) : 0;
  const idxEmail = hasHeader ? firstCells.indexOf("email") : 1;
  const idxPhone = hasHeader ? firstCells.indexOf("phone") : 2;
  const idxMessage = hasHeader ? firstCells.indexOf("message") : 3;

  const rows: ImportedLeadInput[] = [];
  for (let i = startIndex; i < lines.length; i += 1) {
    const cells = splitRow(lines[i]);
    const name = cells[idxName] || "";
    const email = (idxEmail >= 0 ? cells[idxEmail] : "") || "";
    const phone = (idxPhone >= 0 ? cells[idxPhone] : "") || "";
    const message = (idxMessage >= 0 ? cells[idxMessage] : "") || undefined;
    if (name && (phone || email)) {
      rows.push({
        name,
        email: email || `${name.toLowerCase().replace(/[^a-z0-9]/g, "") || "lead"}@example.com`,
        phone: phone || "0000000000",
        message,
      });
    }
  }
  return rows;
}

export const ImportLeadsModal = ({
  isOpen,
  onClose,
  onImport,
}: {
  isOpen: boolean;
  onClose: () => void;
  onImport: (rows: ImportedLeadInput[]) => Promise<void>;
}) => {
  const { data: myProperties = [] } = useMyProperties();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [csvRows, setCsvRows] = useState<ImportedLeadInput[]>([]);
  const [csvFileName, setCsvFileName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const effectivePropertyId =
    selectedPropertyId === "__general__"
      ? ""
      : selectedPropertyId || myProperties[0]?.id || "";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCsvFileName(file.name);
    const content = await file.text();
    const parsed = parseCsvLeads(content);
    setCsvRows(parsed);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const basePayload: ImportedLeadInput[] =
      csvRows.length > 0
        ? csvRows
        : name.trim() && (phone.trim() || email.trim())
          ? [
              {
                name: name.trim(),
                phone: phone.trim() || "9876543210",
                email: email.trim() || "lead@example.com",
                message: message.trim() || "Added via CRM Portal",
              },
            ]
          : [];
    const payload = basePayload.map((row) => ({
      ...row,
      ...(effectivePropertyId ? { propertyId: effectivePropertyId } : {}),
    }));
    if (payload.length === 0) return;
    setSubmitting(true);
    try {
      await onImport(payload);
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
      setCsvRows([]);
      setCsvFileName("");
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = csvRows.length > 0 || Boolean(name.trim() && (phone.trim() || email.trim()));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 font-jakarta">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0B132B]">Import / Add Leads</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a CSV file or enter a lead manually to save to CRM.
            </p>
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
          <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#93C5FD] bg-[#EFF6FF] p-4 text-center cursor-pointer hover:bg-blue-50/80 transition-colors">
            <UploadCloud size={20} className="text-[#1865F2]" />
            <span className="text-xs font-bold text-[#1865F2]">
              {csvFileName ? csvFileName : "Choose CSV File (name, email, phone, message)"}
            </span>
            {csvRows.length > 0 && (
              <span className="text-[11px] font-semibold text-emerald-600">
                {csvRows.length} lead(s) ready to import
              </span>
            )}
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>

          {myProperties.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Link To Property
              </label>
              <select
                value={selectedPropertyId || myProperties[0]?.id || "__general__"}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
              >
                {myProperties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.title || prop.city || prop.id}
                  </option>
                ))}
                <option value="__general__">General Enquiry (No specific property)</option>
              </select>
            </div>
          )}

          {csvRows.length === 0 && (
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Or Add Single Lead
              </span>
              <input
                type="text"
                placeholder="Buyer Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>
              <input
                type="text"
                placeholder="Requirement / Note (optional)"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
              />
            </div>
          )}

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
              disabled={submitting || !canSubmit}
              className="px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {submitting
                ? "Importing..."
                : csvRows.length > 0
                  ? `Import ${csvRows.length} Lead(s)`
                  : "Add Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
