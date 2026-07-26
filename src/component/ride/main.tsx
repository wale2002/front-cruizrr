import { FC, useState, useEffect } from "react";
import { Box } from "@mantine/core";
import { motion } from "framer-motion";
import Navigator from "./navigate";
import RouteMap, { type PinTarget } from "@/component/map/routeMap";
import { useNavigate } from "react-router-dom"; 
import { ROUTES } from "@/utils/constants";
import { useSelector } from "react-redux";
import { bookingService, paymentService, trackingService, tripService } from "@/api/services";
import type { LocationPayload, Trip } from "@/api/contracts";
import type { RootState } from "@/store/store";
import {
  markRidePaymentConfirmed,
  PAYMENT_REFERENCE_KEY,
} from "@/utils/ridePayment";
import { clearRideDraft, readRideDraft, updateRideDraft } from "@/utils/rideDraft";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.1,
    },
  },
};

const bodyVariants = {
  open: {
    height: "auto",
    opacity: 1,
    y: 0,
    transition: { duration: 0.35 },
  },
  closed: {
    height: 0,
    opacity: 0,
    y: 30,
    transition: { duration: 0.28 },
  },
};

const readDriverCoordinates = (trip: Trip): LocationPayload | null => {
  if (!trip.driver || typeof trip.driver === "string") return null;
  const coordinates = trip.driver.currentLocation?.coordinates;
  if (!coordinates || coordinates.length !== 2) return null;
  const [longitude, latitude] = coordinates;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
};

const Main: FC = () => {
  const token = useSelector((state: RootState) => state.auth.token);
  const styles = {
    container: {
      flex: 1,
      minHeight: 0,
      display: "flex",
      flexDirection: "column",
      width: "100%",
      height: "calc(var(--vh) * 100)",
      overflow: "hidden",
      position: "relative",
      cursor: "pointer",
    },
    mapLayer: {
      position: "absolute",
      inset: 0,
      zIndex: 0,
    },
    gradientLayer: {
      position: "absolute",
      inset: 0,
      background: `linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.18) 50%, rgba(255,255,255,0.10) 100%)`,
      zIndex: 1,
      pointerEvents: "none",
    },
    noise: {
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      zIndex: 2,
      pointerEvents: "none",
      filter: "url(#noiseFilter)",
      opacity: 0.2,
    },
    uiLayer: {
      position: "absolute",
      inset: 0,
      zIndex: 10,
      display: "flex",
      flexDirection: "column",
      pointerEvents: "none",
    },
    header: {
      width: "100%",
      display: "flex",
      justifyContent: "flex-end",
      padding: 15,
      pointerEvents: "auto",
    },
    value: {
      padding: "4px 10px",
      background: "rgba(229, 228, 226)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      border: "1px solid var(--dark-400)",
      borderRadius: 20,
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
      cursor: "pointer",
      width: "fit-content",
    },
    box: {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 15,
    },
    body: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      padding: "clamp(8px, 2vw, 15px)",
      zIndex: 10,
      display: "flex",
      flexDirection: "column",
      minHeight: "clamp(220px, calc(var(--vh) * 33), 360px)",
      maxHeight: "calc(100% - 56px)",
      overflow: "visible",
      pointerEvents: "auto",
    },
    blurOverlay: {
      position: "absolute",
      inset: 0,
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      maskImage: `linear-gradient(to bottom, transparent 0%, black 8%, black 100%)`,
      WebkitMaskImage: `linear-gradient(to bottom, transparent 0%, black 8%, black 100%)`,
      background: `linear-gradient( to bottom, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.10) 8%, rgba(255,255,255,0.15) 100%)`,
      zIndex: 0,
    },
    content: {
      position: "relative",
      zIndex: 30,
      width: "100%",
      flex: 1,
      minHeight: 0,
      overflow: "visible",
    },
  } as const;

  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(true);
  const [rideStarted, setRideStarted] = useState(false);
  const [pickupCoordinates, setPickupCoordinates] = useState<LocationPayload | null>(
    () => readRideDraft().pickupCoordinates || null,
  );
  const [dropoffCoordinates, setDropoffCoordinates] = useState<LocationPayload | null>(
    () => readRideDraft().dropoffCoordinates || null,
  );
  const [driverCoordinates, setDriverCoordinates] = useState<LocationPayload | null>(null);
  const [activePin, setActivePin] = useState<PinTarget>("pickup");

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        setPickupCoordinates((current) => {
          if (current) return current;
          const coordinates = {
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
          updateRideDraft({ pickupCoordinates: coordinates });
          return coordinates;
        });
        setActivePin("dropoff");
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 },
    );
  }, []);

  const updateCoordinates = (target: PinTarget, coordinates: LocationPayload) => {
    if (target === "pickup") {
      setPickupCoordinates(coordinates);
      updateRideDraft({ pickupCoordinates: coordinates });
      setActivePin("dropoff");
    } else {
      setDropoffCoordinates(coordinates);
      updateRideDraft({ dropoffCoordinates: coordinates });
    }
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("rideStepStates");
      if (raw) {
        const parsed = JSON.parse(raw);
        setRideStarted(Boolean(parsed && parsed.rideArrived));
      }
    } catch {
      setRideStarted(false);
    }
    const onStorage = () => {
      try {
        const raw = window.localStorage.getItem("rideStepStates");
        if (raw) {
          const parsed = JSON.parse(raw);
          setRideStarted(Boolean(parsed && parsed.rideArrived));
        } else {
          setRideStarted(false);
        }
      } catch {
        setRideStarted(false);
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!token) return;
    let interval: number | undefined;
    let active = true;

    const startTracking = (tripId: string) => {
      if (!active) return;
      markRidePaymentConfirmed(tripId);
      if (!interval) {
        const refreshDriverLocation = async () => {
          try {
            const location = await trackingService.get(tripId, token);
            if (
              Number.isFinite(location.latitude) &&
              Number.isFinite(location.longitude) &&
              (location.latitude !== 0 || location.longitude !== 0)
            ) {
              setDriverCoordinates(location);
            }
          } catch { /* empty */ }

          try {
            const { trip } = await tripService.current(token);
            const location = readDriverCoordinates(trip);
            if (location) setDriverCoordinates(location);
          } catch { /* empty */ }
        };

        void refreshDriverLocation();
        interval = window.setInterval(() => void refreshDriverLocation(), 10000);
      }
    };

    const recoverRide = async () => {
      const bookingId = localStorage.getItem("cruizr.bookingId");
      if (bookingId) {
        try {
          const { booking, trip } = await bookingService.status(bookingId, token);
          setPickupCoordinates((current) => booking.pickupCoordinates || current);
          setDropoffCoordinates((current) => booking.dropoffCoordinates || current);
          if (trip) {
            const location = readDriverCoordinates(trip);
            if (location) setDriverCoordinates(location);
          }
        } catch { /* empty */ }
      }

      try {
        const { trip } = await tripService.current(token);
        if (typeof trip.booking !== "string") {
          setPickupCoordinates(trip.booking.pickupCoordinates || null);
          setDropoffCoordinates(trip.booking.dropoffCoordinates || null);
        }
        const location = readDriverCoordinates(trip);
        if (location) setDriverCoordinates(location);
        startTracking(trip._id);
        return;
      } catch {
        const reference = localStorage.getItem(PAYMENT_REFERENCE_KEY);
        if (!bookingId) return;

        try {
          if (reference) {
            const response = await paymentService.verify(bookingId, reference, token);
            localStorage.removeItem(PAYMENT_REFERENCE_KEY);
            startTracking(response.tripId);
            return;
          }

          const checkout = await paymentService.initialize(bookingId, token);
          if (checkout.reference) {
            localStorage.setItem(PAYMENT_REFERENCE_KEY, checkout.reference);
          }
          if (!checkout.paymentRequired) {
            localStorage.removeItem(PAYMENT_REFERENCE_KEY);
            startTracking(checkout.tripId);
          }
        } catch {
          return;
        }
      }
    };

    void recoverRide();

    return () => {
      active = false;
      if (interval) window.clearInterval(interval);
    };
  }, [token]);
  
  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate="visible" onClick={() => setIsOpen((open) => !open)}>
      <svg style={{ display: "none" }}>
        <filter id="noiseFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" stitchTiles="stitch" />
        </filter>
      </svg>

      <Box style={styles.mapLayer}>
        <RouteMap
          pickup={pickupCoordinates}
          dropoff={dropoffCoordinates}
          driver={driverCoordinates}
          activePin={activePin}
          onMapClick={(coordinates) => {
            updateCoordinates(activePin, coordinates);
          }}
        />
      </Box>
      <Box style={styles.gradientLayer} />
      <Box style={styles.noise} />

      <Box style={styles.uiLayer}>
        <Box style={styles.header}>
          <Box
            style={{
              ...styles.value,
              backgroundColor: rideStarted ? "rgba(255, 80, 80, 0.95)" : styles.value.background,
              color: rideStarted ? "#fff" : styles.value.color,
            }}
            onClick={(event) => {
              event.stopPropagation();
              try {
                window.localStorage.removeItem("rideStepStates");
                window.localStorage.removeItem("rideActiveIndex");
                window.localStorage.removeItem("rideOfferAmount");
                window.localStorage.removeItem("rideOfferConfirmed");
                clearRideDraft();
              } catch { /* empty */ }
              navigate(ROUTES.HOME);
            }}
          >
            {rideStarted ? "Cancel Trip" : "Cancel Ride"}
          </Box>
        </Box>

        <motion.div style={styles.body} variants={bodyVariants} initial={false} animate={isOpen ? "open" : "closed"} onClick={(event) => event.stopPropagation()} >
          <Box style={styles.blurOverlay} />
          <Box style={styles.content}>
            <Navigator
              isVisible={isOpen}
              pickupCoordinates={pickupCoordinates}
              dropoffCoordinates={dropoffCoordinates}
              activePin={activePin}
              onPinTargetChange={setActivePin}
              onCoordinatesChange={updateCoordinates}
            />
          </Box>
        </motion.div>
      </Box>
    </motion.div>
  );
};

export default Main;
