import { useEffect, useRef } from "react";
import maplibregl, {
  LngLatBounds,
  type GeoJSONSource,
  type Map as MapLibreMap,
  type Marker,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { LocationPayload } from "@/api/contracts";
import styles from "./routeMap.module.css";

type PinTarget = "pickup" | "dropoff";
type MarkerKind = PinTarget | "driver";

interface RouteMapProps {
  pickup?: LocationPayload | null;
  dropoff?: LocationPayload | null;
  driver?: LocationPayload | null;
  activePin?: PinTarget | null;
  interactive?: boolean;
  className?: string;
  onMapClick?: (coordinates: LocationPayload) => void;
}

const DEFAULT_CENTER: [number, number] = [3.3792, 6.5244];
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const toLngLat = ({ latitude, longitude }: LocationPayload): [number, number] => [
  longitude,
  latitude,
];

const createMarkerElement = (kind: MarkerKind) => {
  const shell = document.createElement("div");
  const marker = document.createElement("span");
  shell.className = styles.markerShell;
  shell.setAttribute("aria-label", `${kind} location`);
  marker.className =
    kind === "driver"
      ? styles.driver
      : `${styles.pin} ${kind === "pickup" ? styles.pickup : styles.dropoff}`;
  shell.appendChild(marker);
  return shell;
};

const RouteMap = ({
  pickup = null,
  dropoff = null,
  driver = null,
  activePin = null,
  interactive = true,
  className,
  onMapClick,
}: RouteMapProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Record<MarkerKind, Marker | null>>({
    pickup: null,
    dropoff: null,
    driver: null,
  });
  const onMapClickRef = useRef(onMapClick);
  const interactiveRef = useRef(interactive);
  const initialPointRef = useRef(pickup || dropoff || driver);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
    interactiveRef.current = interactive;
  }, [interactive, onMapClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const firstPoint = initialPointRef.current;
    const markers = markersRef.current;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: firstPoint ? toLngLat(firstPoint) : DEFAULT_CENTER,
      zoom: firstPoint ? 14 : 11,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        showAccuracyCircle: true,
        trackUserLocation: true,
      }),
      "bottom-right",
    );
    map.addControl(new maplibregl.AttributionControl({ compact: true }));
    map.on("click", ({ lngLat }) => {
      if (!interactiveRef.current) return;
      onMapClickRef.current?.({ latitude: lngLat.lat, longitude: lngLat.lng });
    });

    const observer = new ResizeObserver(() => map.resize());
    observer.observe(containerRef.current);
    mapRef.current = map;

    return () => {
      observer.disconnect();
      Object.values(markers).forEach((marker) => marker?.remove());
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const points: Record<MarkerKind, LocationPayload | null> = {
      pickup,
      dropoff,
      driver,
    };

    (Object.entries(points) as [MarkerKind, LocationPayload | null][]).forEach(
      ([kind, point]) => {
        const current = markersRef.current[kind];
        if (!point) {
          current?.remove();
          markersRef.current[kind] = null;
          return;
        }

        if (current) {
          current.setLngLat(toLngLat(point));
          return;
        }

        markersRef.current[kind] = new maplibregl.Marker({
          element: createMarkerElement(kind),
          anchor: "bottom",
        })
          .setLngLat(toLngLat(point))
          .addTo(map);
      },
    );

    const updateRoute = () => {
      if (!map.isStyleLoaded()) return;
      const routeData: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
        type: "FeatureCollection",
        features:
          pickup && dropoff
            ? [
                {
                  type: "Feature",
                  properties: {},
                  geometry: {
                    type: "LineString",
                    coordinates: [toLngLat(pickup), toLngLat(dropoff)],
                  },
                },
              ]
            : [],
      };
      const source = map.getSource("cruza-route") as GeoJSONSource | undefined;
      if (source) {
        source.setData(routeData);
      } else {
        map.addSource("cruza-route", { type: "geojson", data: routeData });
        map.addLayer({
          id: "cruza-route-line",
          type: "line",
          source: "cruza-route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#202322", "line-width": 4, "line-opacity": 0.78 },
        });
      }
    };

    if (map.isStyleLoaded()) updateRoute();
    else map.once("load", updateRoute);
  }, [driver, dropoff, pickup]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const routePoints = [pickup, dropoff].filter(Boolean) as LocationPayload[];

    const focusRoute = () => {
      if (routePoints.length === 2) {
        const bounds = new LngLatBounds();
        routePoints.forEach((point) => bounds.extend(toLngLat(point)));
        map.fitBounds(bounds, { padding: 90, maxZoom: 15, duration: 600 });
      } else if (routePoints.length === 1) {
        map.easeTo({ center: toLngLat(routePoints[0]), zoom: 14, duration: 500 });
      }
    };

    if (map.loaded()) focusRoute();
    else map.once("load", focusRoute);
  }, [dropoff, pickup]);

  return (
    <div
      ref={containerRef}
      className={`${styles.map} ${interactive && activePin ? styles.interactive : ""} ${className || ""}`}
      onClick={(event) => event.stopPropagation()}
    />
  );
};

export type { PinTarget };
export default RouteMap;
