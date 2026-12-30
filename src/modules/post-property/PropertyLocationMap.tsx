"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { LocateFixed, Minus, Plus } from "lucide-react";
import type { MapViewMode } from "./postProperty.constants";

interface PropertyLocationMapProps {
  latitude: number;
  longitude: number;
  mapMode: MapViewMode;
  label?: string;
  onChangeCoordinates: (lat: number, lng: number) => void;
  onChangeMapMode: (mode: MapViewMode) => void;
}

function buildMapStyle(mode: MapViewMode): maplibregl.StyleSpecification {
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
          mode === "satellite"
            ? "© Esri World Imagery"
            : "© OpenStreetMap contributors",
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

export function PropertyLocationMap({
  latitude,
  longitude,
  mapMode,
  label,
  onChangeCoordinates,
  onChangeMapMode,
}: PropertyLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChangeCoordinates);
  const initialCoordsRef = useRef<[number, number]>([longitude, latitude]);
  const initialModeRef = useRef<MapViewMode>(mapMode);

  useEffect(() => {
    onChangeRef.current = onChangeCoordinates;
  }, [onChangeCoordinates]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: buildMapStyle(initialModeRef.current),
      center: initialCoordsRef.current,
      zoom: 13,
      attributionControl: false,
    });

    const markerEl = document.createElement("div");
    markerEl.style.cssText =
      "width: 40px; height: 40px; cursor: grab; display: flex; align-items: center; justify-content: center;";

    const pinImg = document.createElement("img");
    pinImg.src = "/icon/map_icon.png";
    pinImg.alt = "Property Pin";
    pinImg.style.cssText =
      "width: 40px; height: 40px; object-fit: contain; filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.28));";
    markerEl.appendChild(pinImg);

    const marker = new maplibregl.Marker({
      element: markerEl,
      anchor: "bottom",
      draggable: true,
    })
      .setLngLat(initialCoordsRef.current)
      .addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLngLat();
      onChangeRef.current(pos.lat, pos.lng);
    });

    map.on("click", (e) => {
      marker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
      onChangeRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      marker.remove();
      map.remove();
      markerRef.current = null;
      mapRef.current = null;
    };
  }, []);

  // Update map center & marker when coordinates change from search/dropdown
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLngLat();
    const movedEnough =
      Math.abs(current.lat - latitude) > 0.0001 ||
      Math.abs(current.lng - longitude) > 0.0001;

    if (movedEnough) {
      marker.setLngLat([longitude, latitude]);
      map.flyTo({
        center: [longitude, latitude],
        zoom: 13.5,
        duration: 500,
      });
    }
  }, [latitude, longitude]);

  // Switch between Map View (OSM) and Satellite View (Esri)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(buildMapStyle(mapMode));
  }, [mapMode]);

  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: [longitude, latitude],
      zoom: 14,
      duration: 450,
    });
  };

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />

      {/* Zoom & Recenter Controls (Top-Left matching updated Figma) */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
          title="Zoom in"
          className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
          title="Zoom out"
          className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          title="Center on pin"
          className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[#1865F2] flex items-center justify-center shadow-sm cursor-pointer"
        >
          <LocateFixed size={14} />
        </button>
      </div>

      {/* Drag Pin Hint & Selected Location Pill */}
      <div className="pointer-events-none absolute top-3 left-14 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="max-w-[260px] rounded-xl bg-white/95 backdrop-blur-xs border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-[#0B132B] shadow-md truncate">
          {label || "Click map or search locality to place pin"}
        </div>
        <div className="hidden sm:block rounded-xl bg-white/95 backdrop-blur-xs border border-slate-200/90 px-3 py-1.5 text-[10.5px] font-medium text-slate-600 shadow-md">
          Drag the pin to adjust the exact location
        </div>
      </div>

      {/* Coordinates Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow-xs">
        {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </div>

      {/* Map View / Satellite View Switcher */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center rounded-xl bg-white/95 border border-slate-200 p-0.5 shadow-md text-xs font-semibold">
        <button
          type="button"
          onClick={() => onChangeMapMode("map")}
          className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
            mapMode === "map" ? "bg-[#1865F2] text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Map View
        </button>
        <button
          type="button"
          onClick={() => onChangeMapMode("satellite")}
          className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
            mapMode === "satellite"
              ? "bg-[#1865F2] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Satellite View
        </button>
      </div>
    </div>
  );
}
