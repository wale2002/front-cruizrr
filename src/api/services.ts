import axios, { type AxiosRequestConfig } from "axios";

import type {
  AuthData,
  AuthEnvelope,
  Booking,
  DriverEarnings,
  KycRecord,
  LocationPayload,
  NavigationDecision,
  PayoutAccount,
  PayoutBank,
  SessionUser,
  Trip,
  UserMode,
} from "@/api/contracts";
import { ENDPOINTS } from "@/api/endpoints";
import { BASE_URL } from "@/utils/constants";

const http = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: { Accept: "application/json" },
});

const auth = (token: string): AxiosRequestConfig => ({
  headers: { Authorization: `Bearer ${token}` },
});

const data = async <T>(request: Promise<{ data: T }>): Promise<T> =>
  (await request).data;

export const AUTH_STORAGE_KEYS = {
  userToken: "cruizr.userToken",
  adminToken: "cruizr.adminToken",
} as const;

export const authStorage = {
  getUserToken: () => localStorage.getItem(AUTH_STORAGE_KEYS.userToken),
  getAdminToken: () => localStorage.getItem(AUTH_STORAGE_KEYS.adminToken),
  setUserToken: (token: string) =>
    localStorage.setItem(AUTH_STORAGE_KEYS.userToken, token),
  setAdminToken: (token: string) =>
    localStorage.setItem(AUTH_STORAGE_KEYS.adminToken, token),
  clear: () => {
    Object.values(AUTH_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem("cruizr.driverToken");
  },
};

export interface SignupPayload {
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface BookingPayload {
  pickupLocation: string;
  dropoffLocation: string;
  pickupCoordinates?: LocationPayload | null;
  dropoffCoordinates?: LocationPayload | null;
  pickupTime: string;
  fareAmount: number;
  luggageDescription?: string;
  luggageImageUrl?: string | null;
}

export interface ChooseBidResponse {
  success: boolean;
  message: string;
  bookingId: string;
  tripId: string;
  authorization_url: string | null;
  reference: string | null;
  paymentRequired: boolean;
}

export interface PaymentInitializeResponse {
  success: boolean;
  message: string;
  authorization_url: string | null;
  reference: string;
  finalFare: number;
  bookingId: string;
  tripId: string;
  paymentRequired: boolean;
}

export interface KycEnvelope {
  success: boolean;
  message?: string;
  kyc: KycRecord;
}

export const healthService = {
  get: () => data<{ success: boolean; service: string }>(http.get(ENDPOINTS.health)),
};

export const authService = {
  signup: (payload: SignupPayload) =>
    data<AuthEnvelope>(http.post(ENDPOINTS.auth.signup, payload)),
  login: (payload: LoginPayload) =>
    data<AuthEnvelope>(http.post(ENDPOINTS.auth.login, payload)),
  google: (payload: {
    idToken: string;
    fcmToken?: string;
  }) => data<AuthEnvelope>(http.post(ENDPOINTS.auth.google, payload)),
  session: (token: string) =>
    data<AuthEnvelope<{ user: SessionUser; navigation: NavigationDecision }>>(
      http.get(ENDPOINTS.auth.session, auth(token)),
    ),
  updateProfile: (
    payload: {
      firstName: string;
      lastName: string;
      phone: string;
      university?: string;
      gender?: string;
      location?: string;
      studentId?: string;
    },
    token: string,
  ) =>
    data<AuthEnvelope<{ user: SessionUser; navigation: NavigationDecision }>>(
      http.put(ENDPOINTS.auth.profile, payload, auth(token)),
    ),
  updateMode: (mode: UserMode, token: string) =>
    data<AuthEnvelope<{ user?: SessionUser; navigation: NavigationDecision }>>(
      http.put(ENDPOINTS.auth.mode, { mode }, auth(token)),
    ),
  saveFcmToken: (fcmToken: string, token: string) =>
    data<AuthEnvelope<Record<string, never>>>(
      http.post(ENDPOINTS.auth.fcmToken, { fcmToken }, auth(token)),
    ),
  sendOtp: (phone: string) =>
    data<AuthEnvelope<{ phone: string; otpSent: boolean }>>(
      http.post(ENDPOINTS.auth.sendOtp, { phone }),
    ),
};

export const bookingService = {
  create: (payload: BookingPayload, token: string) =>
    data<{ success: boolean; booking: Booking; message: string }>(
      http.post(ENDPOINTS.bookings.create, payload, auth(token)),
    ),
  status: (bookingId: string, token: string) =>
    data<{ success: boolean; booking: Booking; trip: Trip | null; canPay: boolean }>(
      http.get(ENDPOINTS.bookings.status(bookingId), auth(token)),
    ),
  recent: (token: string) =>
    data<{ success: boolean; recent: Booking[] }>(
      http.get(ENDPOINTS.bookings.recent, auth(token)),
    ),
  activity: (token: string) =>
    data<{ success: boolean; trips: Trip[] }>(
      http.get(ENDPOINTS.bookings.activity, auth(token)),
    ),
  bids: (bookingId: string, token: string) =>
    data<{ success: boolean; bids: Trip[] }>(
      http.get(ENDPOINTS.bookings.bids(bookingId), auth(token)),
    ),
  chooseBid: (bidId: string, token: string) =>
    data<ChooseBidResponse>(
      http.post(ENDPOINTS.bookings.chooseBid, { bidId }, auth(token)),
    ),
};

export const driverService = {
  kyc: {
    status: (token: string) =>
      data<KycEnvelope>(http.get(ENDPOINTS.driver.kyc.status, auth(token))),
    start: (token: string) =>
      data<KycEnvelope>(http.post(ENDPOINTS.driver.kyc.start, undefined, auth(token))),
    license: (
      payload: {
        imageFileId: string;
        licenseNumber: string;
        expirationDate: string;
        readable: boolean;
      },
      token: string,
    ) => data<KycEnvelope>(http.put(ENDPOINTS.driver.kyc.license, payload, auth(token))),
    vehicle: (
      payload: {
        pictureFileId: string;
        brand: string;
        model: string;
        color: string;
        plateNumber: string;
        productionYear: number;
      },
      token: string,
    ) => data<KycEnvelope>(http.put(ENDPOINTS.driver.kyc.vehicle, payload, auth(token))),
    registration: (
      payload: {
        frontImageFileId: string;
        backImageFileId?: string | null;
        expiryDate: string;
        clearAndUnfiltered: boolean;
      },
      token: string,
    ) =>
      data<KycEnvelope>(
        http.put(ENDPOINTS.driver.kyc.registration, payload, auth(token)),
      ),
    optionalDocuments: (hackneyPermitFileId: string | null, token: string) =>
      data<KycEnvelope>(
        http.put(
          ENDPOINTS.driver.kyc.optionalDocuments,
          { hackneyPermitFileId },
          auth(token),
        ),
      ),
    submit: (token: string) =>
      data<KycEnvelope>(http.post(ENDPOINTS.driver.kyc.submit, undefined, auth(token))),
    permissions: (
      payload: {
        notifications: boolean;
        locationAlways: boolean;
        displayOverOtherApps: boolean;
        unrestrictedBatteryUsage: boolean;
        autoLaunch: boolean;
      },
      token: string,
    ) =>
      data<KycEnvelope>(
        http.put(ENDPOINTS.driver.kyc.permissions, payload, auth(token)),
      ),
    verification: (token: string) =>
      data<Record<string, unknown>>(
        http.get(ENDPOINTS.driver.kyc.verification, auth(token)),
      ),
  },
  setOnline: (isOnline: boolean, token: string) =>
    data<Record<string, unknown>>(
      http.put(ENDPOINTS.driver.online, { isOnline }, auth(token)),
    ),
  availableTrips: (token: string) =>
    data<{ success: boolean; availableBookings: Booking[] }>(
      http.get(ENDPOINTS.driver.availableTrips, auth(token)),
    ),
  acceptTrip: (bookingId: string, token: string) =>
    data<Record<string, unknown>>(
      http.post(ENDPOINTS.driver.acceptTrip, { bookingId }, auth(token)),
    ),
  counterOffer: (
    payload: {
      bookingId: string;
      offeredFare: number;
      estimatedPickupTime?: string;
      notes?: string;
    },
    token: string,
  ) => data<Record<string, unknown>>(http.post(ENDPOINTS.driver.counterOffer, payload, auth(token))),
  completeTrip: (tripId: string, token: string) =>
    data<{ success: boolean; message: string; trip: Trip; payout: Record<string, unknown> }>(
      http.post(ENDPOINTS.driver.completeTrip, { tripId }, auth(token)),
    ),
  earnings: (token: string) =>
    data<DriverEarnings>(http.get(ENDPOINTS.driver.earnings, auth(token))),
  payoutAccount: (token: string) =>
    data<{ success: boolean; payoutAccount: PayoutAccount }>(
      http.get(ENDPOINTS.driver.payoutAccount, auth(token)),
    ),
  payoutBanks: (token: string) =>
    data<{ success: boolean; banks: PayoutBank[] }>(
      http.get(ENDPOINTS.driver.payoutBanks, auth(token)),
    ),
  savePayoutAccount: (
    payload: { bankCode: string; accountNumber: string },
    token: string,
  ) =>
    data<{ success: boolean; message: string; payoutAccount: PayoutAccount }>(
      http.put(ENDPOINTS.driver.payoutAccount, payload, auth(token)),
    ),
  retryPayouts: (token: string) =>
    data<DriverEarnings>(
      http.post(ENDPOINTS.driver.retryPayouts, undefined, auth(token)),
    ),
};

export const tripService = {
  current: (token: string) =>
    data<{ success: boolean; trip: Trip }>(http.get(ENDPOINTS.trips.current, auth(token))),
  driverCurrent: (token: string) =>
    data<{ success: boolean; trip: Trip | null }>(
      http.get(ENDPOINTS.trips.driverCurrent, auth(token)),
    ),
  updateLocation: (payload: LocationPayload, token: string) =>
    data<Record<string, unknown>>(http.put(ENDPOINTS.trips.location, payload, auth(token))),
  complete: (tripId: string, token: string) =>
    data<Record<string, unknown>>(
      http.post(ENDPOINTS.trips.complete, { tripId }, auth(token)),
    ),
  history: (token: string) =>
    data<{ success: boolean; trips: Trip[] }>(http.get(ENDPOINTS.trips.history, auth(token))),
};

export const adminService = {
  drivers: (token: string) => data<Record<string, unknown>>(http.get(ENDPOINTS.admin.drivers, auth(token))),
  approveDriver: (driverId: string, token: string) =>
    data<Record<string, unknown>>(http.put(ENDPOINTS.admin.approveDriver(driverId), undefined, auth(token))),
  trips: (token: string) => data<Record<string, unknown>>(http.get(ENDPOINTS.admin.trips, auth(token))),
  approveKyc: (kycId: string, token: string) =>
    data<Record<string, unknown>>(http.post(ENDPOINTS.admin.approveKyc(kycId), undefined, auth(token))),
  rejectKyc: (kycId: string, reasons: string[], token: string) =>
    data<Record<string, unknown>>(http.post(ENDPOINTS.admin.rejectKyc(kycId), { reasons }, auth(token))),
  requestResubmission: (
    kycId: string,
    payload: { currentStep: string; reasons: string[] },
    token: string,
  ) => data<Record<string, unknown>>(http.post(ENDPOINTS.admin.requestResubmission(kycId), payload, auth(token))),
};

export const paymentService = {
  initialize: (bookingId: string, token: string) =>
    data<PaymentInitializeResponse>(
      http.post(ENDPOINTS.payment.initialize, { bookingId }, auth(token)),
    ),
  verify: (bookingId: string, reference: string, token: string) =>
    data<{ success: boolean; tripId: string; bookingId: string; trip: Trip }>(
      http.post(ENDPOINTS.payment.verify, { bookingId, reference }, auth(token)),
    ),
  webhook: (payload: unknown) =>
    data<unknown>(http.post(ENDPOINTS.payment.webhook, payload)),
};

const upload = async (
  endpoint: string,
  field: string,
  file: File,
  token: string,
) => {
  const form = new FormData();
  form.append(field, file);
  return data<Record<string, string>>(
    http.post(endpoint, form, {
      ...auth(token),
      headers: {
        ...auth(token).headers,
        "Content-Type": "multipart/form-data",
      },
    }),
  );
};

export const uploadService = {
  luggage: (file: File, token: string) =>
    upload(ENDPOINTS.upload.luggage, "luggage", file, token),
  kyc: (file: File, token: string) =>
    upload(ENDPOINTS.upload.kyc, "document", file, token),
};

export const notificationService = {
  saveToken: (fcmToken: string, role: "user" | "driver", token: string) =>
    data<Record<string, unknown>>(
      http.post(ENDPOINTS.notifications.token, { fcmToken, role }, auth(token)),
    ),
  test: (
    payload: { token: string; title?: string; body?: string },
    authToken: string,
  ) => data<Record<string, unknown>>(http.post(ENDPOINTS.notifications.test, payload, auth(authToken))),
};

export const trackingService = {
  get: (tripId: string, token: string) =>
    data<LocationPayload>(http.get(ENDPOINTS.tracking.location(tripId), auth(token))),
  update: (tripId: string, payload: LocationPayload, token: string) =>
    data<Record<string, unknown>>(
      http.put(ENDPOINTS.tracking.location(tripId), payload, auth(token)),
    ),
};

export type { AuthData };
