"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Props = { mode: "aging" | "mothers" };

type MeshFeature = {
  type: "Feature";
  properties?: { key_code?: string; problem?: boolean; name?: string };
  geometry: { type: string; coordinates: unknown };
};

type MeshCollection = {
  type: "FeatureCollection";
  features: MeshFeature[];
};

export type MeshType = "self-contained" | "hub" | "hollowed-out" | "pass-through";

// Result per residential mesh: a = ageing (0/1), p65 = 65+ share (%), t = type, s = certainty (share of resamples giving the same type)
type MeshResult = { a: 0 | 1; p65: number; t: MeshType; s: number };
type TypeData = { meta: Record<string, string | number>; meshes: Record<string, MeshResult> };

export const TYPE_STYLE: Record<MeshType, { label: string; color: string; desc: string }> = {
  "self-contained": { label: "Self-contained", color: "#5A3D9E", desc: "Locals stay · few visitors" },
  hub: { label: "Hub", color: "#8FB0F2", desc: "Locals stay · many visitors" },
  "hollowed-out": { label: "Hollowed-out", color: "#D9770F", desc: "Locals leave · few visitors" },
  "pass-through": { label: "Pass-through", color: "#EFDC5A", desc: "Locals leave · many visitors" },
};

export const STABLE_AT = 0.8; // types with certainty below 80% are drawn lighter
const TARGET_KEY = "53394626"; // Ojima 4-chome, the connected simulation scenario

export default function TokyoMeshMap({ mode }: Props) {
  const mapNode = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | null = null;

    const loadMap = async () => {
      const L = await import("leaflet");
      const baseUrl = import.meta.env.BASE_URL ?? "/";
      const [data, types] = await Promise.all([
        fetch(`${baseUrl}tokyo_mesh1000.geojson`).then((r) => r.json() as Promise<MeshCollection>),
        mode === "aging"
          ? fetch(`${baseUrl}rq1_mesh_types.json`).then((r) => r.json() as Promise<TypeData>)
          : Promise.resolve(null),
      ]);
      if (disposed || !mapNode.current) return;

      map = L.map(mapNode.current, {
        center: [35.69, 139.76],
        zoom: 11,
        zoomControl: true,
        attributionControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      const wardFeatures = data.features.filter((feature) => feature.properties?.name);
      const meshFeatures = data.features.filter((feature) => feature.properties?.key_code);
      const results = types?.meshes ?? {};

      const meshLayer = L.geoJSON(
        { type: "FeatureCollection", features: meshFeatures } as never,
        {
          style: (feature) => {
            const key = String(feature?.properties?.key_code ?? "");
            const r = results[key];
            if (!r) {
              // outside the 519-mesh residential sample (or mothers mode)
              return { color: "#697989", weight: 0.45, opacity: 0.4, fillColor: "#77818e", fillOpacity: 0.12 };
            }
            const stable = r.s >= STABLE_AT;
            return {
              color: r.a === 1 ? "#2A2540" : "#ffffff",
              weight: r.a === 1 ? 1.4 : 0.6,
              opacity: r.a === 1 ? 0.95 : 0.8,
              fillColor: TYPE_STYLE[r.t].color,
              fillOpacity: stable ? 0.78 : 0.34,
            };
          },
          onEachFeature: (feature, layer) => {
            const key = String(feature?.properties?.key_code ?? "");
            const r = results[key];
            if (!r) return;
            const tip =
              `<strong>${TYPE_STYLE[r.t].label}</strong>${key === TARGET_KEY ? " · Ojima 4-chome target" : ""}<br/>` +
              `${TYPE_STYLE[r.t].desc}<br/>` +
              `${r.a === 1 ? "Aging area" : "Other area"} · 65+: ${r.p65}% · certainty ${Math.round(r.s * 100)}%`;
            layer.bindTooltip(tip, { sticky: true, direction: "top", className: "type-tooltip" });
          },
        },
      ).addTo(map);

      L.geoJSON(
        { type: "FeatureCollection", features: wardFeatures } as never,
        {
          style: {
            color: "#344c61",
            weight: 1.6,
            opacity: 0.82,
            fillOpacity: 0,
          },
          interactive: false, // ward outlines sit on top; let hover reach the meshes
        },
      ).addTo(map);

      // keep the connected scenario visible on top of the type layer
      const target = meshFeatures.filter((feature) => feature.properties?.key_code === TARGET_KEY);
      if (mode === "aging" && target.length) {
        L.geoJSON({ type: "FeatureCollection", features: target } as never, {
          style: { color: "#ffffff", weight: 7, opacity: 1, fillOpacity: 0 },
          interactive: false,
        }).addTo(map);
        L.geoJSON({ type: "FeatureCollection", features: target } as never, {
          style: { color: "#2A2540", weight: 3.5, opacity: 1, fillOpacity: 0 },
          interactive: false,
        }).addTo(map);
      }

      if (meshLayer.getBounds().isValid()) {
        map.fitBounds(meshLayer.getBounds(), { padding: [15, 15] });
      }
      window.setTimeout(() => map?.invalidateSize(), 60);
    };

    loadMap().catch(() => undefined);

    return () => {
      disposed = true;
      map?.remove();
      map = null;
    };
  }, [mode]);

  return <div ref={mapNode} className="leaflet-map" aria-label="OpenStreetMap with 1 km mesh overlay" />;
}
