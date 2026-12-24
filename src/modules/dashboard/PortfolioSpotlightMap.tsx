"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  X,
} from "lucide-react";
import type { PortalPropertyRecord } from "@/types";
import {
  formatPriceInr,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";

const CITY_CENTER_COORDS: Array<[string, [number, number]]> = [
  ["greater noida", [77.504, 28.4744]],
  ["noida", [77.391, 28.5355]],
  ["gurugram", [77.0266, 28.4595]],
  ["gurgaon", [77.0266, 28.4595]],
  ["ghaziabad", [77.4538, 28.6692]],
  ["faridabad", [77.3178, 28.4089]],
  ["delhi", [77.209, 28.6139]],
  ["mumbai", [72.8777, 19.076]],
  ["bengaluru", [77.5946, 12.9716]],
  ["bangalore", [77.5946, 12.9716]],
  ["pune", [73.8567, 18.5204]],
  ["hyderabad", [78.4867, 17.385]],
  ["chennai", [80.2707, 13.0827]],
  ["kolkata", [88.3639, 22.5726]],
  ["jaipur", [75.7873, 26.9124]],
  ["lucknow", [80.9462, 26.8467]],
];

const DEFAULT_COORDS: [number, number] = [77.391, 28.5355];
const FALLBACK_CARD_IMAGE = "/images/properties/property-4-clean.png";

function getPropertyCoords(
  property: PortalPropertyRecord,
  index: number
): [number, number] {
  const lat = Number(property.latitude);
  const lng = Number(property.longitude);

  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat !== 0 &&
    lng !== 0 &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  ) {
    return [lng, lat];
  }

  const cityHaystack = [property.city, property.addressLine, property.state]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const matched = CITY_CENTER_COORDS.find(([name]) => cityHaystack.includes(name));
  const base = matched ? matched[1] : DEFAULT_COORDS;

  // Deterministic slight spread so properties in the same city do not stack at one point
  const angle = index * 1.7;
  const radius = index === 0 ? 0 : 0.008 + (index % 4) * 0.004;
  return [
    base[0] + Math.cos(angle) * radius,
    base[1] + Math.sin(angle) * radius,
  ];
}

function createOsmStyle(mode: "map" | "satellite"): maplibregl.StyleSpecification {
  const tiles =
    mode === "satellite"
      ? [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ]
      : [
          "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
          "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
          "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
        ];

  return {
    version: 8,
    sources: {
      basemap: {
        type: "raster",
        tiles,
        tileSize: 256,
        attribution:
          mode === "satellite" ? "© Esri World Imagery" : "© OpenStreetMap",
      },
    },
    layers: [
      {
        id: "basemap-layer",
        type: "raster",
        source: "basemap",
      },
    ],
  };
}

interface PortfolioSpotlightMapProps {
  properties: PortalPropertyRecord[];
  activeProperty: PortalPropertyRecord | null;
  onSelectProperty: (property: PortalPropertyRecord) => void;
  propertiesHref: string;
  canReadProperty: boolean;
  onPostProperty: () => void;
  canCreateProperty: boolean;
}

export function PortfolioSpotlightMap({
  properties,
  activeProperty,
  onSelectProperty,
  propertiesHref,
  canReadProperty,
  onPostProperty,
  canCreateProperty,
}: PortfolioSpotlightMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const initialStyleRef = useRef(true);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectRef = useRef(onSelectProperty);
  const [mapMode, setMapMode] = useState<"map" | "satellite">("map");
  const [dismissedPropertyId, setDismissedPropertyId] = useState<string | null>(null);
  const [failedImgUrl, setFailedImgUrl] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  const points = useMemo(
    () =>
      properties.map((property, index) => ({
        property,
        coords: getPropertyCoords(property, index),
      })),
    [properties]
  );

  const activePoint = useMemo(() => {
    if (!activeProperty) return points[0] ?? null;
    return points.find((p) => p.property.id === activeProperty.id) ?? points[0] ?? null;
  }, [points, activeProperty]);

  const activeIndex = activePoint
    ? points.findIndex((p) => p.property.id === activePoint.property.id)
    : -1;

  const resolvedCardImg = useMemo(() => {
    const p = activePoint?.property;
    if (!p) return FALLBACK_CARD_IMAGE;
    return resolvePropertyImageUrl(
      p.featuredImage ||
        p.variant?.images?.[0]?.url ||
        p.variants?.[0]?.images?.[0]?.url,
      FALLBACK_CARD_IMAGE
    );
  }, [activePoint]);

  const imgSrc =
    failedImgUrl === resolvedCardImg ? FALLBACK_CARD_IMAGE : resolvedCardImg;
  const cardDismissed =
    Boolean(activePoint?.property.id) &&
    dismissedPropertyId === activePoint?.property.id;

  // Initialize MapLibre map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialCenter = points[0]?.coords ?? DEFAULT_COORDS;
    const map = new maplibregl.Map({
      container,
      style: createOsmStyle("map"),
      center: initialCenter,
      zoom: 11.5,
      attributionControl: false,
    });

    mapRef.current = map;

    const handleResize = () => map.resize();
    const timer = setTimeout(handleResize, 120);

    return () => {
      clearTimeout(timer);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch map / satellite tiles cleanly
  useEffect(() => {
    if (initialStyleRef.current) {
      initialStyleRef.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(createOsmStyle(mapMode));
  }, [mapMode]);

  // Render property pin markers + fly to active property
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const syncMarkers = () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      points.forEach(({ property, coords }) => {
        const isSelected = activePoint?.property.id === property.id;

        const el = document.createElement("button");
        el.type = "button";
        el.title = property.title;
        el.style.cssText = `
          width: ${isSelected ? 40 : 32}px;
          height: ${isSelected ? 40 : 32}px;
          border: none;
          background: transparent;
          padding: 0;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        `;

        const img = document.createElement("img");
        img.src = "/icon/map_icon.png";
        img.alt = property.title;
        img.style.cssText = `
          width: 100%;
          height: 100%;
          object-fit: contain;
          filter: ${
            isSelected
              ? "drop-shadow(0 4px 10px rgba(24, 101, 242, 0.45))"
              : "drop-shadow(0 2px 5px rgba(15, 23, 42, 0.28))"
          };
        `;
        el.appendChild(img);

        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setDismissedPropertyId(null);
          onSelectRef.current(property);
          map.flyTo({ center: coords, zoom: 12.5, duration: 450 });
        });

        const marker = new maplibregl.Marker({
          element: el,
          anchor: "bottom",
        })
          .setLngLat(coords)
          .addTo(map);

        markersRef.current.push(marker);
      });
    };

    if (map.isStyleLoaded()) {
      syncMarkers();
    } else {
      map.once("load", syncMarkers);
    }
  }, [points, activePoint?.property.id]);

  // Recenter smoothly when active city/property changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activePoint) return;
    map.flyTo({
      center: activePoint.coords,
      zoom: 12,
      offset: [0, -45],
      duration: 450,
    });
  }, [activePoint]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const center = activePoint?.coords ?? DEFAULT_COORDS;
    map.flyTo({
      center,
      zoom: 12,
      offset: activePoint && !cardDismissed ? [0, -45] : [0, 0],
      duration: 400,
    });
  };

  const handleCycle = (delta: number) => {
    if (points.length <= 1) return;
    const nextIdx = (activeIndex + delta + points.length) % points.length;
    setDismissedPropertyId(null);
    onSelectProperty(points[nextIdx].property);
  };

  const featuredMinPrice =
    activePoint?.property.minPrice !== undefined &&
    activePoint?.property.minPrice !== null
      ? Number(activePoint.property.minPrice)
      : NaN;

  return (
    <div className="relative w-full h-[300px] rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100 mt-2">
      {/* Live MapLibre Map */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-left Map / Satellite pill (clean & compact) */}
      <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 p-0.5 shadow-sm">
        <button
          type="button"
          onClick={() => setMapMode("map")}
          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
            mapMode === "map"
              ? "bg-[#1865F2] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Map
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
            mapMode === "satellite"
              ? "bg-[#1865F2] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Satellite
        </button>
      </div>

      {/* Top-right Zoom & Recenter controls */}
      <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg p-1 shadow-sm">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn({ duration: 200 })}
          className="w-6 h-6 rounded flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
          title="Zoom in"
        >
          <Plus size={12} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut({ duration: 200 })}
          className="w-6 h-6 rounded flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
          title="Zoom out"
        >
          <Minus size={12} />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          className="w-6 h-6 rounded flex items-center justify-center text-[#1865F2] hover:bg-blue-50 cursor-pointer border-t border-slate-100 pt-0.5"
          title="Recenter map"
        >
          <LocateFixed size={12} />
        </button>
      </div>

      {/* Floating Compact Spotlight Property Card at bottom */}
      {activePoint && !cardDismissed ? (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 bg-white/98 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200/90 p-2.5">
          <div className="flex items-center gap-2.5">
            <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgSrc}
                alt={activePoint.property.title}
                onError={() => {
                  if (resolvedCardImg !== FALLBACK_CARD_IMAGE) {
                    setFailedImgUrl(resolvedCardImg);
                  }
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF2FF] text-[#1865F2] text-[9.5px] font-semibold truncate">
                  {activePoint.property.propertyType || "Property"}
                  {!Number.isNaN(featuredMinPrice) && featuredMinPrice > 0
                    ? ` • ${formatPriceInr(featuredMinPrice)}`
                    : ""}
                </span>

                <div className="flex items-center gap-0.5 shrink-0">
                  {points.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCycle(-1)}
                        className="w-5 h-5 rounded hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                        title="Previous property"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      <span className="text-[9.5px] font-semibold text-slate-400 px-0.5">
                        {activeIndex + 1}/{points.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCycle(1)}
                        className="w-5 h-5 rounded hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                        title="Next property"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setDismissedPropertyId(activePoint.property.id)}
                    className="w-5 h-5 rounded hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
                    title="Minimize card"
                  >
                    <X size={11} />
                  </button>
                </div>
              </div>

              <h5 className="text-[12px] font-bold text-[#0B132B] truncate mt-1 leading-tight">
                {activePoint.property.title}
              </h5>
              <p className="text-[10.5px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                <MapPin size={10} className="text-[#1865F2] shrink-0" />
                <span className="truncate">
                  {[activePoint.property.addressLine, activePoint.property.city]
                    .filter(Boolean)
                    .join(", ") || "Location listed"}
                </span>
              </p>

              {canReadProperty && (
                <Link
                  href={`${propertiesHref}/${encodeURIComponent(
                    activePoint.property.id
                  )}/preview`}
                  className="mt-1.5 inline-flex items-center justify-center w-full py-1 bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[10.5px] rounded-lg transition-colors"
                >
                  View Details →
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : activePoint && cardDismissed ? (
        <button
          type="button"
          onClick={() => setDismissedPropertyId(null)}
          className="absolute bottom-2.5 left-2.5 z-10 px-3 py-1.5 rounded-lg bg-white/95 border border-slate-200 shadow-md text-[11px] font-semibold text-[#0B132B] hover:border-[#1865F2] cursor-pointer"
        >
          Show Selected Listing ({activeIndex + 1}/{points.length})
        </button>
      ) : (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 bg-white/95 backdrop-blur-xs rounded-xl shadow-md border border-slate-200 p-3 text-center space-y-1.5">
          <p className="text-xs font-bold text-[#0B132B]">No properties posted yet</p>
          <p className="text-[10.5px] text-slate-500">
            Post your first listing to view its pin on this map.
          </p>
          {canCreateProperty && (
            <button
              type="button"
              onClick={onPostProperty}
              className="w-full py-1.5 bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
            >
              Post Property
            </button>
          )}
        </div>
      )}
    </div>
  );
}
