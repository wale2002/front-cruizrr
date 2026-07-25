import type { LocationPayload } from "@/api/contracts";

export interface RideDraft {
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupCoordinates?: LocationPayload | null;
  dropoffCoordinates?: LocationPayload | null;
  pickupTime?: string | null;
}

export const RIDE_DRAFT_STORAGE_KEY = "cruizr.rideDraft";

export const readRideDraft = (): RideDraft => {
  if (typeof window === "undefined") return {};

  try {
    return JSON.parse(window.localStorage.getItem(RIDE_DRAFT_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

export const updateRideDraft = (patch: RideDraft): RideDraft => {
  if (typeof window === "undefined") return patch;

  const next = { ...readRideDraft(), ...patch };
  window.localStorage.setItem(RIDE_DRAFT_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("cruizr:ride-draft"));
  return next;
};

export const clearRideDraft = () => {
  if (typeof window === "undefined") return;

  window.localStorage.removeItem(RIDE_DRAFT_STORAGE_KEY);
  window.dispatchEvent(new Event("cruizr:ride-draft"));
};
