"use client";

import { ArrowUpRight, MapPin } from "lucide-react";
import toast from "react-hot-toast";

const BUYER_SEARCH_DATA = [
  {
    id: "bs-1",
    buyer: "Vikram Singhania",
    locality: "Sector 150, Noida",
    bhk: "3 BHK / 4 BHK",
    budget: "₹ 1.5 Cr - 2.0 Cr",
    timeline: "Ready to Move / < 6 Months",
    matchScore: 98,
  },
  {
    id: "bs-2",
    buyer: "Meenakshi Sundaram",
    locality: "Greater Noida West",
    bhk: "2 BHK / 3 BHK",
    budget: "₹ 75 L - 95 L",
    timeline: "Immediate",
    matchScore: 91,
  },
  {
    id: "bs-3",
    buyer: "Capt. Rajesh Bhardwaj",
    locality: "Sector 128 Expressway",
    bhk: "4 BHK Penthouse",
    budget: "₹ 3.5 Cr - 5.0 Cr",
    timeline: "Flexible",
    matchScore: 95,
  },
];

const PRICE_TREND_CARDS = [
  { loc: "Sector 150 Noida", rate: "₹ 9,200", growth: "+14.2% YoY", tag: "High Growth" },
  { loc: "Sector 128 Expressway", rate: "₹ 14,800", growth: "+21.5% YoY", tag: "Luxury Hub" },
  { loc: "Greater Noida West", rate: "₹ 5,600", growth: "+18.4% YoY", tag: "Volume Driver" },
  { loc: "Sector 62 IT Hub", rate: "₹ 7,400", growth: "+8.1% YoY", tag: "Stable Yield" },
];

const INFRA_DRIVERS = [
  {
    title: "Jewar Noida International Airport",
    dist: "38 km (35 mins)",
    impact: "+28% Value Surge",
    desc: "Runway trials active. Operational flights expected to unlock international corporate transit.",
  },
  {
    title: "Aqua Line Metro Extension",
    dist: "500m Walk",
    impact: "Direct Delhi Connect",
    desc: "Connecting Botanical Garden to Sector 142 directly, bypassing peak roadway congestion.",
  },
  {
    title: "FNG 6-Lane Expressway",
    dist: "2.5 km away",
    impact: "Tri-City Corridor",
    desc: "High-speed loop linking Faridabad, Noida and Ghaziabad within 25 minutes travel time.",
  },
];

export function BuyersSearchTab() {
  return (
    <div className="p-6 space-y-5">
      <div>
        <h3 className="text-[20px] font-bold text-[#0B132B]">
          Verified Buyer Requirements (Delhi NCR)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Buyers with pre-approved loans and high intent looking for homes matching your listings
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {BUYER_SEARCH_DATA.map((b) => (
          <div
            key={b.id}
            className="rounded-xl border border-slate-200/80 bg-white p-5 hover:border-blue-200 hover:shadow-xs transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-blue-50 text-[#1865F2]">
                  {b.bhk}
                </span>
                <span className="text-xs font-extrabold text-[#00BA63]">
                  {b.matchScore}% Match
                </span>
              </div>

              <h4 className="text-[15px] font-bold text-[#0B132B] mt-3">{b.buyer}</h4>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin size={13} className="text-slate-400" />
                <span>{b.locality}</span>
              </p>

              <div className="mt-3.5 p-3 rounded-xl bg-slate-50 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Budget:</span>
                  <strong className="text-[#0B132B]">{b.budget}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Timeline:</span>
                  <strong className="text-slate-700">{b.timeline}</strong>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => toast.success(`Property pitch sent to ${b.buyer}!`)}
                className="w-full py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer text-center"
              >
                Pitch My Property
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PriceTrendsTab() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            Noida &amp; NCR Micro-Market Price Trends
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Current average rates per sq.ft and YoY capital appreciation benchmark
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
          Avg Market Growth +16.2%
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PRICE_TREND_CARDS.map((card) => (
          <div
            key={card.loc}
            className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-2xs hover:border-blue-200 transition-all"
          >
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              {card.loc}
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-[22px] font-extrabold text-[#0B132B]">{card.rate}</span>
              <span className="text-xs text-slate-400 font-medium">/ sq.ft</span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-0.5">
                <ArrowUpRight size={14} />
                {card.growth}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 text-[#1865F2]">
                {card.tag}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LocationInsightsTab() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h3 className="text-[20px] font-bold text-[#0B132B]">
          Key Infrastructure &amp; Growth Drivers
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Upcoming transit corridors, metro networks, and commercial developments
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {INFRA_DRIVERS.map((infra) => (
          <div
            key={infra.title}
            className="p-5 rounded-xl border border-slate-200/80 bg-white shadow-2xs hover:border-blue-200 transition-all flex flex-col justify-between"
          >
            <div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#1865F2]">
                {infra.dist}
              </span>
              <h4 className="text-[15px] font-bold text-[#0B132B] mt-3">{infra.title}</h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{infra.desc}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-emerald-600">
              {infra.impact}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketOutlookTab() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            NCR Real Estate Sentiment Index
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Quarterly market confidence, absorption velocity, and supply inventory
          </p>
        </div>
        <div className="text-right">
          <span className="text-[24px] font-black text-[#1865F2]">8.8 / 10</span>
          <span className="block text-[11px] font-bold text-emerald-600">Extremely Bullish</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-400 font-medium">Inventory Absorption Rate</span>
          <p className="text-xl font-bold text-[#0B132B] mt-1">2.4 Months</p>
          <p className="text-[11px] text-emerald-600 mt-1">Lowest inventory holding in 5 years</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-400 font-medium">Ready-To-Move Premium</span>
          <p className="text-xl font-bold text-[#0B132B] mt-1">+18.5%</p>
          <p className="text-[11px] text-blue-600 mt-1">
            Buyers willing to pay premium for immediate possession
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-400 font-medium">Avg Inquiry Response Time</span>
          <p className="text-xl font-bold text-[#0B132B] mt-1">&lt; 14 Minutes</p>
          <p className="text-[11px] text-slate-500 mt-1">
            Top converting agents respond within 15 mins
          </p>
        </div>
      </div>
    </div>
  );
}
