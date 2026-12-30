"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff, type LucideIcon } from "lucide-react";

export type DynamicFieldOption = string | { label: string; value: string };

export type DynamicFieldType =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "number"
  | "date"
  | "datetime-local"
  | "password"
  | "select"
  | "textarea";

export interface DynamicFieldConfig<K extends string = string> {
  key: K;
  label: string;
  type: DynamicFieldType;
  required?: boolean;
  placeholder?: string;
  icon?: LucideIcon;
  options?: readonly DynamicFieldOption[];
  emptyOption?: string;
  class?: string;
  colSpanClass?: string;
  maxLength?: number;
  min?: number | string;
  rows?: number;
  digitsOnly?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

interface DynamicFieldGridProps<K extends string = string> {
  fields: readonly DynamicFieldConfig<K>[];
  values: Partial<Record<K, unknown>>;
  onChange: (key: K, value: string) => void;
  gridClassName?: string;
  variant?: "default" | "compact";
  labelClassName?: string;
}

/**
 * Shared config-driven form grid renderer used across portal modules so every form renders
 * consistently via declarative field arrays instead of duplicated field markup.
 */
export function DynamicFieldGrid<K extends string = string>({
  fields,
  values,
  onChange,
  gridClassName = "grid grid-cols-1 md:grid-cols-2 gap-4",
  variant = "default",
  labelClassName = "block text-[11.5px] font-bold text-slate-700 mb-1.5",
}: DynamicFieldGridProps<K>) {
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const heightClass = variant === "compact" ? "h-10 rounded-xl" : "h-11 rounded-lg";

  return (
    <div className={gridClassName}>
      {fields.map((field) => {
        const Icon = field.icon;
        const rawValue = values[field.key];
        const value = rawValue === undefined || rawValue === null ? "" : String(rawValue);
        const isReadOnly = Boolean(field.readOnly || field.disabled);
        const wrapperClass = field.class || field.colSpanClass;
        const baseColorClass = isReadOnly
          ? "border-slate-200 bg-slate-50 text-slate-600"
          : "border-slate-200 bg-white text-slate-800 focus:border-[#1865F2]";

        if (field.type === "textarea") {
          return (
            <div key={field.key} className={wrapperClass}>
              <label className={labelClassName}>
                {field.label} {field.required && <span className="text-rose-500">*</span>}
              </label>
              <textarea
                rows={field.rows ?? 3}
                maxLength={field.maxLength}
                value={value}
                readOnly={field.readOnly}
                disabled={field.disabled}
                required={field.required}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={`w-full p-3 rounded-lg border text-xs placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed transition-colors ${baseColorClass}`}
              />
              {field.maxLength && (
                <span className="block text-right text-[11px] text-slate-400 mt-1">
                  {value.length}/{field.maxLength} characters
                </span>
              )}
            </div>
          );
        }

        if (field.type === "select") {
          const normalizedOptions = (field.options ?? []).map((opt) =>
            typeof opt === "string" ? { label: opt, value: opt } : opt
          );
          const hasCurrentOutsideList =
            value && !normalizedOptions.some((opt) => opt.value === value);

          return (
            <div key={field.key} className={wrapperClass}>
              <label className={labelClassName}>
                {field.label} {field.required && <span className="text-rose-500">*</span>}
              </label>
              <div className="relative">
                <select
                  value={value}
                  disabled={field.disabled}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className={`w-full ${heightClass} px-3.5 pr-8 border text-xs focus:outline-none appearance-none cursor-pointer transition-colors ${baseColorClass}`}
                >
                  {field.emptyOption !== undefined && (
                    <option value="">{field.emptyOption}</option>
                  )}
                  {hasCurrentOutsideList && <option value={value}>{value}</option>}
                  {normalizedOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={13}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
              </div>
            </div>
          );
        }

        const isPassword = field.type === "password";
        const isShown = isPassword && Boolean(visiblePasswords[field.key]);
        const resolvedType = isPassword ? (isShown ? "text" : "password") : field.type;
        const leftPad = Icon ? "pl-9" : "px-3.5";
        const rightPad = isPassword ? "pr-9" : "pr-3";

        return (
          <div key={field.key} className={wrapperClass}>
            <label className={labelClassName}>
              {field.label} {field.required && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              {Icon && (
                <Icon
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
              )}
              <input
                type={resolvedType}
                min={field.min}
                maxLength={field.maxLength}
                readOnly={field.readOnly}
                disabled={field.disabled}
                required={field.required}
                value={value}
                onChange={(e) =>
                  onChange(
                    field.key,
                    field.digitsOnly ? e.target.value.replace(/\D/g, "") : e.target.value
                  )
                }
                placeholder={field.placeholder}
                className={`w-full ${heightClass} ${leftPad} ${rightPad} border text-xs placeholder:text-slate-400 focus:outline-none transition-colors ${baseColorClass}`}
              />
              {isPassword && (
                <button
                  type="button"
                  onClick={() =>
                    setVisiblePasswords((prev) => ({
                      ...prev,
                      [field.key]: !prev[field.key],
                    }))
                  }
                  aria-label={isShown ? `Hide ${field.label}` : `Show ${field.label}`}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {isShown ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
