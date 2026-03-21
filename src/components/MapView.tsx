import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface MapViewProps {
  onSelectComplaint: (id: string) => void;
  compact?: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  Pothole: "#ef4444",
  Garbage: "#f97316",
  Streetlight: "#eab308",
  "Water Leak": "#3b82f6",
  Other: "#8b5cf6",
};

const CATEGORY_EMOJI: Record<string, string> = {
  Pothole: "🕳",
  Garbage: "🗑",
  Streetlight: "💡",
  "Water Leak": "💧",
  Other: "⚠",
};

const STATUS_EMOJI: Record<string, string> = {
  Pending: "⏳",
  "In Progress": "🔄",
  Resolved: "✅",
};

const PRIORITY_BORDER: Record<string, string> = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#ca8a04",
  Low: "#16a34a",
};

export function MapView({ onSelectComplaint, compact }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const complaints = useQuery(api.complaints.getMapComplaints) ?? [];
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    import("leaflet").then((L) => {
      if (!mapRef.current || mapInstanceRef.current) return;

      const map = L.default.map(mapRef.current, {
        center: [20, 0],
        zoom: 2,
      });

      L.default.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
      setMapLoaded(true);
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];

      const filtered = complaints.filter(c => {
        const catOk = selectedCategory === "all" || c.category === selectedCategory;
        const statusOk = selectedStatus === "all" || c.status === selectedStatus;
        return catOk && statusOk;
      });

      filtered.forEach((c) => {
        const color = CATEGORY_COLORS[c.category] ?? "#6b7280";
        const border = c.priority ? (PRIORITY_BORDER[c.priority] ?? "#374151") : "#374151";
        const emoji = CATEGORY_EMOJI[c.category] ?? "⚠";

        const icon = L.default.divIcon({
          className: "",
          html: `<div style="width:34px;height:34px;background:${color};border:3px solid ${border};border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
            <span style="transform:rotate(45deg);font-size:13px;">${emoji}</span>
          </div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 34],
          popupAnchor: [0, -36],
        });

        const statusColor = c.status === "Resolved" ? "#dcfce7" : c.status === "In Progress" ? "#dbeafe" : "#fef9c3";
        const statusText = c.status === "Resolved" ? "#166534" : c.status === "In Progress" ? "#1e40af" : "#854d0e";

        const popup = `
          <div style="min-width:210px;font-family:system-ui,sans-serif;">
            <div style="font-weight:700;font-size:14px;margin-bottom:6px;color:#111827;">${c.title}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">
              <span style="background:#f3f4f6;color:#374151;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;">${c.category}</span>
              <span style="background:${statusColor};color:${statusText};padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;">${STATUS_EMOJI[c.status]} ${c.status}</span>
              ${c.priority ? `<span style="background:#f3f4f6;color:#374151;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;">${c.priority}</span>` : ""}
            </div>
            <div style="font-size:11px;color:#6b7280;margin-bottom:8px;">📍 ${c.location}</div>
            <button onclick="window.__selectComplaint('${c._id}')" style="background:#2563eb;color:white;border:none;padding:6px 14px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;width:100%;">View Details →</button>
          </div>`;

        const marker = L.default.marker([c.lat, c.lng], { icon });
        marker.bindPopup(popup, { maxWidth: 260 });
        marker.addTo(mapInstanceRef.current);
        markersRef.current.push(marker);
      });

      if (filtered.length > 0) {
        const bounds = L.default.latLngBounds(filtered.map(c => [c.lat, c.lng] as [number, number]));
        mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      }
    });
  }, [complaints, selectedCategory, selectedStatus, mapLoaded]);

  useEffect(() => {
    (window as any).__selectComplaint = (id: string) => onSelectComplaint(id);
    return () => { delete (window as any).__selectComplaint; };
  }, [onSelectComplaint]);

  const filteredCount = complaints.filter(c => {
    const catOk = selectedCategory === "all" || c.category === selectedCategory;
    const statusOk = selectedStatus === "all" || c.status === selectedStatus;
    return catOk && statusOk;
  }).length;

  return (
    <div className={`flex flex-col ${compact ? "h-full w-full min-h-[300px] rounded-xl overflow-hidden" : ""}`} style={compact ? {} : { height: "calc(100vh - 64px)" }}>
      {/* Controls */}
      {!compact && (
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex flex-wrap items-center gap-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">Category:</span>
          <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All</option>
            <option value="Pothole">🕳️ Pothole</option>
            <option value="Garbage">🗑️ Garbage</option>
            <option value="Streetlight">💡 Streetlight</option>
            <option value="Water Leak">💧 Water Leak</option>
            <option value="Other">⚠️ Other</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">Status:</span>
          <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All</option>
            <option value="Pending">⏳ Pending</option>
            <option value="In Progress">🔄 In Progress</option>
            <option value="Resolved">✅ Resolved</option>
          </select>
        </div>
        <span className="text-sm text-gray-500 ml-auto">{filteredCount} complaint{filteredCount !== 1 ? "s" : ""} on map</span>
        <div className="hidden md:flex items-center gap-3">
          {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
            <span key={cat} className="flex items-center gap-1 text-xs text-gray-500">
              <span style={{ background: color }} className="w-3 h-3 rounded-full inline-block flex-shrink-0"></span>
              {cat}
            </span>
          ))}
        </div>
      </div>
      )}

      {/* Map */}
      <div className="relative flex-1">
        <div ref={mapRef} className="w-full h-full" />
        {!mapLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-500">Loading map…</p>
            </div>
          </div>
        )}
        {mapLoaded && complaints.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-white rounded-xl shadow-lg p-6 text-center max-w-xs">
              <div className="text-4xl mb-3">🗺️</div>
              <p className="text-gray-700 font-semibold">No mapped complaints yet</p>
              <p className="text-gray-500 text-sm mt-1">Complaints submitted with GPS coordinates will appear here</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
