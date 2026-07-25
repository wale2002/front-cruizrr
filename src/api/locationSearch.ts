import type { LocationPayload } from "@/api/contracts";

export interface LocationSuggestion {
  id: string;
  label: string;
  coordinates: LocationPayload;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number | string;
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

const buildLabel = (feature: PhotonFeature) => {
  const props = feature.properties || {};
  return [props.name || props.street, props.city, props.state, props.country]
    .filter(Boolean)
    .join(", ");
};

export const searchLocations = async (
  query: string,
  signal?: AbortSignal,
): Promise<LocationSuggestion[]> => {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("limit", "6");
  url.searchParams.set("lang", "en");

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error("Location search is unavailable right now.");
  }

  const payload = (await response.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();

  return (payload.features || [])
    .map((feature, index) => {
      const [longitude, latitude] = feature.geometry?.coordinates || [];
      const label = buildLabel(feature);
      if (!label || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return null;
      }

      const id = String(feature.properties?.osm_id || `${label}-${index}`);
      const key = `${label}-${latitude}-${longitude}`;
      if (seen.has(key)) return null;
      seen.add(key);

      return {
        id,
        label,
        coordinates: { latitude, longitude },
      };
    })
    .filter((suggestion): suggestion is LocationSuggestion => Boolean(suggestion));
};
