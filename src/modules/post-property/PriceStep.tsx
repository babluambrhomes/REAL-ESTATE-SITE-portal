"use client";

import { TrendingUp } from "lucide-react";
import { useListingFormSchemaContext } from "@/modules/property/property.hooks";
import {
  AVAILABLE_FROM_OPTIONS,
  PREFERRED_TENANT_OPTIONS,
  PRICING_TERMS,
  type PostPropertyFormState,
} from "./postProperty.constants";
import {
  calculateDiscountPercent,
  categoryToTransactionType,
  formatInrDigitsInput,
} from "./postProperty.helpers";

interface PriceStepProps {
  form: PostPropertyFormState;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
}

type ChargeFieldKey = "bookingAmount" | "otherCharges";

const ADDITIONAL_CHARGE_FIELDS: Array<{
  key: ChargeFieldKey;
  label: string;
  placeholder: string;
}> = [
  { key: "bookingAmount", label: "Booking Amount", placeholder: "e.g. 50,000" },
  { key: "otherCharges", label: "Other Charges", placeholder: "Enter amount (optional)" },
];

const TRANSACTION_EXTRA_KEYS = new Set([
  "rentPerSqft",
  "lockInPeriodMonths",
  "noticePeriodDays",
  "maintenanceIncluded",
]);

export function PriceStep({ form, onChange }: PriceStepProps) {
  const formSchema = useListingFormSchemaContext();
  const txType = (form.transactionType || categoryToTransactionType(form.propertyCategory)).toUpperCase();
  const isSell = txType === "SALE";
  const isLease = txType === "LEASE";
  const discountPercent = calculateDiscountPercent(form.salesPrice, form.totalPrice);
  const localityText = [form.selectedLocality, form.selectedCity]
    .map((item) => item.trim())
    .filter(Boolean)
    .join(", ");

  const schemaTxFields = (formSchema?.fields ?? []).filter((field) =>
    TRANSACTION_EXTRA_KEYS.has(field.key)
  );

  const saleMoneyFields: Array<{
    key: "salesPrice" | "pricePerSqft" | "totalPrice";
    label: string;
    required?: boolean;
    placeholder: string;
  }> = [
    { key: "salesPrice", label: "Listed / Asking Price", placeholder: "e.g. 1,45,00,000" },
    { key: "pricePerSqft", label: "Price per sq.ft", placeholder: "Auto-calculated" },
    { key: "totalPrice", label: "Total / Offer Price", required: true, placeholder: "e.g. 1,42,00,000" },
  ];

  const rentMoneyFields: Array<{
    key: "monthlyRent" | "securityDeposit";
    label: string;
    required?: boolean;
    placeholder: string;
  }> = [
    {
      key: "monthlyRent",
      label: isLease ? "Lease Amount" : "Monthly Rent",
      required: true,
      placeholder: "e.g. 35,000",
    },
    { key: "securityDeposit", label: "Security Deposit", placeholder: "e.g. 70,000" },
  ];

  const rentSelectFields: Array<{
    key: "availableFrom" | "preferredTenant";
    label: string;
    options: readonly string[];
  }> = [
    { key: "availableFrom", label: "Available From", options: AVAILABLE_FROM_OPTIONS },
    { key: "preferredTenant", label: "Preferred Tenant", options: PREFERRED_TENANT_OPTIONS },
  ];

  const updateExtraDetail = (key: string, value: string | number | boolean) => {
    onChange("extraDetails", {
      ...form.extraDetails,
      [key]: value,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
      <div>
        <h3 className="text-[17px] font-bold text-[#0B132B]">4. Price & Availability</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Set accurate pricing details to attract genuine buyers or tenants.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Primary Pricing (Config & Schema Loop Driven) */}
        <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
          <h4 className="text-[13px] font-bold text-[#0B132B]">
            {isSell ? "Sales Pricing" : isLease ? "Lease Pricing" : "Rental Pricing"}
          </h4>

          {isSell ? (
            <div className="grid grid-cols-2 gap-3">
              {saleMoneyFields.map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {field.label} {field.required && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs text-slate-400">₹</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder={field.placeholder}
                      value={form[field.key]}
                      onChange={(e) => {
                        const formatted = formatInrDigitsInput(e.target.value);
                        onChange(field.key, formatted);
                        if (field.key === "totalPrice" && !form.salesPrice) {
                          onChange("salesPrice", formatted);
                        }
                      }}
                      className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Discount
                </label>
                <div className="h-10 px-3 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-xs font-extrabold text-rose-600">
                  {discountPercent > 0 ? `${discountPercent}% OFF` : "Standard Price"}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {rentMoneyFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {field.label} {field.required && <span className="text-rose-500">*</span>}
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs text-slate-400">₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={field.placeholder}
                        value={form[field.key]}
                        onChange={(e) => {
                          const formatted = formatInrDigitsInput(e.target.value);
                          onChange(field.key, formatted);
                          if (field.key === "monthlyRent") {
                            onChange("totalPrice", formatted);
                          }
                        }}
                        className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {rentSelectFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {field.label}
                    </label>
                    <select
                      value={form[field.key]}
                      onChange={(e) => onChange(field.key, e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          {schemaTxFields.length > 0 && (
            <div className="grid grid-cols-12 gap-3 pt-1">
              {schemaTxFields.map((field) => {
                const currentValue = form.extraDetails?.[field.key];
                const fieldWrapperClass = field.class || "col-span-12 sm:col-span-6";
                if (field.type === "boolean") {
                  const boolVal = Boolean(currentValue);
                  return (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => updateExtraDetail(field.key, !boolVal)}
                      className={`${fieldWrapperClass} h-10 px-3 rounded-xl border flex items-center justify-between text-[11px] font-bold transition-colors cursor-pointer ${
                        boolVal
                          ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      <span className="truncate">{field.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          boolVal ? "bg-[#1865F2] text-white" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {boolVal ? "Yes" : "No"}
                      </span>
                    </button>
                  );
                }
                return (
                  <div key={field.key} className={fieldWrapperClass}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={currentValue !== undefined ? String(currentValue) : ""}
                      onChange={(e) => updateExtraDetail(field.key, e.target.value)}
                      placeholder={field.placeholder || "Optional"}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#E6F9F0] border border-[#B3F0D2] flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#D1FAE5] flex items-center justify-center text-[#00A859] shrink-0">
              <TrendingUp size={17} />
            </div>
            <div>
              <h5 className="text-[13px] font-extrabold text-[#00A859]">
                {form.pricePerSqft
                  ? `₹ ${form.pricePerSqft} / sq.ft`
                  : isSell
                    ? "Enter total price to calculate rate / sq.ft"
                    : "Competitive rental rate"}
              </h5>
              <p className="text-[10px] text-slate-600">
                {localityText
                  ? `Estimated pricing insight for ${localityText}`
                  : "Based on built-up area and local market rates"}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Additional Charges */}
        <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
          <h4 className="text-[13px] font-bold text-[#0B132B]">
            Additional Charges <span className="text-slate-400 font-normal">(Optional)</span>
          </h4>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Maintenance Charges
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 relative flex items-center">
                <span className="absolute left-3 text-xs text-slate-400">₹</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 2,500"
                  value={form.maintenanceCharges}
                  onChange={(e) => onChange("maintenanceCharges", formatInrDigitsInput(e.target.value))}
                  className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
                />
              </div>
              <select
                value={form.maintenancePeriod}
                onChange={(e) =>
                  onChange("maintenancePeriod", e.target.value as "Per month" | "Per year")
                }
                className="h-10 px-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
              >
                <option value="Per month">Per month</option>
                <option value="Per year">Per year</option>
              </select>
            </div>
          </div>

          {ADDITIONAL_CHARGE_FIELDS.map((field) => (
            <div key={field.key}>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {field.label}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-slate-400">₹</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={field.placeholder}
                  value={form[field.key]}
                  onChange={(e) => onChange(field.key, formatInrDigitsInput(e.target.value))}
                  className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Terms & Price Justification */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div>
          <h4 className="text-[13px] font-bold text-[#0B132B] mb-2">Pricing Terms</h4>
          <div className="space-y-2">
            {PRICING_TERMS.map((term) => (
              <label key={term} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name={`pricingTerms-${isSell ? "sell" : "rent"}`}
                  checked={form.negotiable === term}
                  onChange={() => onChange("negotiable", term)}
                  className="w-4 h-4 text-[#1865F2] border-slate-300"
                />
                <span>{term}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[13px] font-bold text-[#0B132B] mb-1">
            Price Justification <span className="text-slate-400 font-normal">(Optional)</span>
          </h4>
          <p className="text-[11px] text-slate-500 mb-2">
            Highlight what justifies your price (e.g. park view, modular kitchen, corner unit).
          </p>
          <div className="relative border border-slate-200 rounded-xl p-3 bg-white shadow-2xs focus-within:border-[#1865F2]">
            <textarea
              rows={3}
              maxLength={150}
              value={form.priceJustification}
              onChange={(e) => onChange("priceJustification", e.target.value)}
              placeholder="e.g. Corner unit with park view and reserved covered parking"
              className="w-full text-xs text-slate-800 focus:outline-none resize-none leading-relaxed placeholder:text-slate-400"
            />
            <span className="block text-right text-[10px] text-slate-400 mt-1">
              {form.priceJustification.length}/150
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
