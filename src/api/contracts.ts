export type UserMode = "passenger" | "driver";

export interface NavigationDecision {
  activeMode: UserMode;
  requestedMode: UserMode;
  driverModeEnabled: boolean;
  availableModes: UserMode[];
  kycStatus: string;
  nextRoute: string;
  redirectUrl: string;
}

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  university: string;
  gender?: string;
  location?: string;
  studentId?: string;
  profileComplete: boolean;
  role: string;
  activeMode: UserMode;
  fcmToken?: string | null;
}

export interface AuthData {
  token: string;
  user: SessionUser;
  navigation: NavigationDecision;
}

export interface AuthEnvelope<T = AuthData> {
  status: "success" | "error";
  statusCode: number;
  message: string;
  data: T;
}

export interface KycRecord {
  id?: string;
  status: string;
  displayStatus: string;
  currentStep: string;
  driverCapabilities: string[];
  driverModeEnabled: boolean;
  nextRoute: string;
  license?: Record<string, unknown>;
  vehicle?: Record<string, unknown>;
  registrationCertificate?: Record<string, unknown>;
  optionalDocuments?: Record<string, unknown>;
  permissions?: Record<string, boolean>;
  verification?: Record<string, unknown>;
}

export interface Booking {
  _id: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupCoordinates?: LocationPayload | null;
  dropoffCoordinates?: LocationPayload | null;
  pickupTime: string;
  luggageDescription?: string;
  luggageImageUrl?: string | null;
  fareAmount: number;
  status: string;
  createdAt: string;
}

export interface DriverSummary {
  _id: string;
  fullName: string;
  vehicleType?: string;
  vehicleModel?: string;
  vehicleBrand?: string;
  vehicleColor?: string;
  plateNumber?: string;
  rating?: number;
  currentLocation?: {
    type: "Point";
    coordinates: [number, number];
  } | null;
}

export interface Trip {
  _id: string;
  booking: Booking | string;
  user: SessionUser | string;
  driver: DriverSummary | string | null;
  pickupLocation?: string;
  dropoffLocation?: string;
  fare?: number;
  offeredFare: number;
  finalFare?: number;
  status: string;
  estimatedPickupTime?: string | null;
  startTime?: string;
  endTime?: string;
  notes?: string;
  createdAt: string;
}

export interface PayoutAccount {
  configured: boolean;
  bankCode: string;
  bankName: string;
  accountName: string;
  accountLast4: string;
  verifiedAt: string | null;
}

export interface Payout {
  _id: string;
  amountKobo: number;
  platformFeeKobo: number;
  grossAmountKobo: number;
  currency: "NGN";
  status:
    | "pending_completion"
    | "pending_setup"
    | "queued"
    | "processing"
    | "otp"
    | "success"
    | "failed"
    | "reversed";
  trip?: Trip | string;
  createdAt: string;
  paidAt?: string | null;
}

export interface EarningsSummary {
  lifetimeKobo: number;
  paidKobo: number;
  pendingKobo: number;
  failedKobo: number;
}

export interface DriverEarnings {
  success: boolean;
  message?: string;
  payoutsEnabled: boolean;
  payoutAccount: PayoutAccount;
  summary: EarningsSummary;
  payouts: Payout[];
}

export interface PayoutBank {
  name: string;
  code: string;
}

export interface LocationPayload {
  latitude: number;
  longitude: number;
}
