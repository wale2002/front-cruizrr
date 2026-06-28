export const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export const ROUTES = {
  LOGIN: "/login",
  REGISTER: "/register",
  ROOT: "/",
  AUTH: "/auth",
  HOME: "/home",
  ACTIVITY: "/activity",
  RIDE: "/ride",
  RIDE_SUCCESS: "/ride/success",
  DRIVER: "/driver",
  BOOKING: "/booking",
  BOOKINGS: "/bookings",
  NOTIFY: "/notify",
  OFFERS: "/offers",
  CHAT: "/chat",
  ONBOARDING: "/onboarding",
};
