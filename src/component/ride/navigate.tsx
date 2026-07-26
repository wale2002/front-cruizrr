import { FC, useCallback, useEffect, useMemo, useState } from "react";
import { Box } from "@mantine/core";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/utils/constants";
import { useSelector } from "react-redux";
import { bookingService, uploadService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import type { LocationPayload } from "@/api/contracts";
import type { RootState } from "@/store/store";
import type { PinTarget } from "@/component/map/routeMap";
import { clearRideDraft, readRideDraft, updateRideDraft } from "@/utils/rideDraft";

import { IconChevronLeft, IconChevronRight, IconCircleCheck } from "@tabler/icons-react";
import MapIcon from "@/assets/icons/map";
import ClockIcon from "@/assets/icons/clock";
import CameraIcon from "@/assets/icons/camera";
import CashIcon from "@/assets/icons/cash";
import CarIcon from "@/assets/icons/car";
import CheckIcon from "@/assets/icons/checks";

import Location from "./location";
import Schedule from "./schedule";
import Upload from "./upload";
import Offer from "./offer";
import Journey from "./journey";
import Rating from "./rating";

const containerVariants = {
  hidden: {
    transition: {
      staggerChildren: 0.1,
      staggerDirection: -1,
    },
  },

  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    transition: { duration: 0.3 },
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35 },
  },
};

const contentVariants = {
  hidden: {
    opacity: 0,
    y: 40,
    scale: 0.92,
  },

  visible: {
    opacity: 1,
    y: 0,
    scale: 1,

    transition: {
      type: "spring" as const,
      stiffness: 260,
      damping: 24,
    },
  },

  exit: {
    opacity: 0,
    y: 30,
    scale: 0.92,

    transition: {
      duration: 0.2,
    },
  },
};

interface NavigateProps {
  isVisible?: boolean;
  pickupCoordinates?: LocationPayload | null;
  dropoffCoordinates?: LocationPayload | null;
  activePin?: PinTarget | null;
  onPinTargetChange?: (target: PinTarget) => void;
  onCoordinatesChange?: (target: PinTarget, coordinates: LocationPayload) => void;
}

interface StepState {
  locationComplete: boolean;
  scheduleComplete: boolean;
  uploadComplete: boolean;
  offerComplete: boolean;
  offerConfirmed: boolean;
  rideArrived: boolean;
  ratingComplete: boolean;
}

const defaultStepState: StepState = {
  locationComplete: false,
  scheduleComplete: false,
  uploadComplete: false,
  offerComplete: false,
  offerConfirmed: false,
  rideArrived: false,
  ratingComplete: false,
};

const STORAGE_KEYS = {
  ACTIVE_INDEX: "rideActiveIndex",
  STEP_STATES: "rideStepStates",
  OFFER_AMOUNT: "rideOfferAmount",
  OFFER_CONFIRMED: "rideOfferConfirmed",
};

const TOTAL_STEPS = 6;

const Navigate: FC<NavigateProps> = ({
  isVisible = true,
  pickupCoordinates = null,
  dropoffCoordinates = null,
  activePin = null,
  onPinTargetChange,
  onCoordinatesChange,
}) => {
  const token = useSelector((state: RootState) => state.auth.token);
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      paddingTop: 10,
    },
    middle: {
      width: "100%",
      position: "relative",
      zIndex: 10,
      border: "1px solid var(--light-100)",
      borderRadius: 12,
      padding: 2,
      background: "rgba(255, 255, 255, 0.15)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      marginTop: 10,
    },
    middleBox: {
      width: "100%",
      borderRadius: 10,
      padding: "8px 15px 5px 15px",
      background: "rgba(255, 255, 255, 0.15)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 15,
    },
    middleIcons: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      cursor: "pointer",
      position: "relative",
      transition: "all 0.2s ease",
    },
    middleIcon: {
      width: 20,
      height: 20,
      color: "var(--dark-200)",
    },
    middleDot: {
      position: "absolute",
      top: -5,
      left: "50%",
      transform: "translateX(-50%)",
      width: 8,
      height: 8,
      borderRadius: "50%",
      background: "rgba(255, 255, 255, 0.7)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
    },
    content: {
      width: "100%",
      border: "1px solid var(--light-100)",
      borderRadius: 12,
      padding: 2,
      background: "rgba(255, 255, 255, 0.15)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      position: "relative",
    },
    contentBox: {
      width: "100%",
      borderRadius: 10,
      background: "rgba(255, 255, 255, 0.7)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      height: "fit-content",
    },
    contentDot: {
      position: "absolute",
      bottom: -4,
      width: 8,
      height: 8,
      borderRadius: "50%",
      background: "rgba(255, 255, 255, 0.7)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
    },
    footer: {
      display: "flex",
      justifyContent: "center",
      gap: 8,
      marginBottom: 10,
      marginLeft: "auto"
    },
    btn: {
      width: 30,
      height: 25,
      borderRadius: 10,
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      cursor: "pointer",
      position: "relative",
      transition: "all 0.2s ease",
    },
    btn1: {
      backgroundColor: "rgba(255, 255, 255, 0.7)",
    },
    btn2: {
      backgroundColor: "var(--dark-400)",
    },
    btnIcon1: {
      width: 18,
      height: 18,
      color: "var(--dark-200)",
    },
    btnIcon2: {
      width: 16,
      height: 16,
      color: "var(--dark-100)",
    },
    summary: {
      width: "100%",
      border: "1px solid var(--light-100)",
      borderRadius: 10,
      padding: "8px 10px",
      marginBottom: 8,
      background: "rgba(255, 255, 255, 0.55)",
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
    },
    summaryItem: {
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      gap: 2,
    },
    summaryLabel: {
      fontSize: 10,
      fontWeight: 700,
      color: "var(--dark-300)",
      textTransform: "uppercase",
    },
    summaryText: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-200)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    },
  } as const;
  
  const navigate = useNavigate();

  const [activeIndex, setActiveIndex] = useState<number | null>(() => {
    if (typeof window === "undefined") {
      return 0;
    }

    const stored = window.localStorage.getItem(
      STORAGE_KEYS.ACTIVE_INDEX,
    );

    const parsed = stored ? Number(stored) : 0;

    if (
      !Number.isFinite(parsed) ||
      parsed < 0 ||
      parsed >= TOTAL_STEPS
    ) {
      return 0;
    }

    return parsed;
  });

  const [pickupDate, setPickupDate] = useState<Date | null>(() => {
    const stored = readRideDraft().pickupTime;
    if (!stored) return null;
    const date = new Date(stored);
    return Number.isNaN(date.getTime()) || date.getTime() < Date.now()
      ? null
      : date;
  });
  const [pickupLocation, setPickupLocation] = useState(
    () => readRideDraft().pickupLocation || "",
  );
  const [dropoffLocation, setDropoffLocation] = useState(
    () => readRideDraft().dropoffLocation || "",
  );
  const [luggageFile, setLuggageFile] = useState<File | null>(null);
  const [fareAmount, setFareAmount] = useState<number | null>(() => {
    const storedFare = Number(localStorage.getItem(STORAGE_KEYS.OFFER_AMOUNT));
    return Number.isFinite(storedFare) && storedFare >= 7000
      ? storedFare
      : null;
  });
  const [savingBooking, setSavingBooking] = useState(false);

  const [stepStates, setStepStates] = useState<StepState>(() => {
    if (typeof window === "undefined") {
      return defaultStepState;
    }

    try {
      const stored = window.localStorage.getItem(
        STORAGE_KEYS.STEP_STATES,
      );

      if (!stored) {
        return defaultStepState;
      }

      return {
        ...defaultStepState,
        ...JSON.parse(stored),
      };
    } catch {
      return defaultStepState;
    }
  });

  useEffect(() => {
    const syncRideState = () => {
      try {
        const storedIndex = Number(
          window.localStorage.getItem(STORAGE_KEYS.ACTIVE_INDEX),
        );
        const storedState = JSON.parse(
          window.localStorage.getItem(STORAGE_KEYS.STEP_STATES) || "{}",
        );
        if (
          Number.isInteger(storedIndex) &&
          storedIndex >= 0 &&
          storedIndex < TOTAL_STEPS
        ) {
          setActiveIndex(storedIndex);
        }
        setStepStates((current) => ({ ...current, ...storedState }));
      } catch {
        return;
      }
    };

    window.addEventListener("storage", syncRideState);
    window.addEventListener("cruizr:ride-state", syncRideState);
    return () => {
      window.removeEventListener("storage", syncRideState);
      window.removeEventListener("cruizr:ride-state", syncRideState);
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.STEP_STATES,
      JSON.stringify(stepStates),
    );
  }, [stepStates]);

  useEffect(() => {
    if (activeIndex !== null) {
      window.localStorage.setItem(
        STORAGE_KEYS.ACTIVE_INDEX,
        String(activeIndex),
      );
    }
  }, [activeIndex]);

  useEffect(() => {
    if (!stepStates.ratingComplete) {
      return;
    }

    window.localStorage.removeItem(STORAGE_KEYS.STEP_STATES);
    window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_INDEX);
    window.localStorage.removeItem(STORAGE_KEYS.OFFER_AMOUNT);
    window.localStorage.removeItem(STORAGE_KEYS.OFFER_CONFIRMED);
    clearRideDraft();

    navigate(ROUTES.ACTIVITY, { replace: true });
  }, [stepStates.ratingComplete, navigate]);

  useEffect(() => {
    updateRideDraft({
      pickupLocation,
      dropoffLocation,
      pickupTime: pickupDate?.toISOString() || null,
    });
  }, [dropoffLocation, pickupDate, pickupLocation]);

  const updateStepState = useCallback(
    <K extends keyof StepState>(
      key: K,
      value: StepState[K],
    ) => {
      setStepStates((prev) => {
        if (prev[key] === value) {
          return prev;
        }

        return {
          ...prev,
          [key]: value,
        };
      });
    },
    [],
  );

  const updateOfferState = useCallback(
    (isComplete: boolean, isConfirmed: boolean) => {
      setStepStates((prev) => {
        if (
          prev.offerComplete === isComplete &&
          prev.offerConfirmed === isConfirmed
        ) {
          return prev;
        }

        return {
          ...prev,
          offerComplete: isComplete,
          offerConfirmed: isConfirmed,
        };
      });
    },
    [],
  );

  const canNavigateTo = useCallback(
    (targetIndex: number): boolean => {
      if (targetIndex === 0) {
        return activeIndex === null || activeIndex === 0;
      }

      if (
        stepStates.offerConfirmed &&
        stepStates.rideArrived
      ) {
        if (activeIndex === 4) {
          return targetIndex === 4 || targetIndex === 5;
        }

        if (activeIndex === 5) {
          return targetIndex === 4 || targetIndex === 5;
        }
      }

      if (
        activeIndex !== null &&
        targetIndex < activeIndex
      ) {
        if (stepStates.rideArrived || stepStates.offerConfirmed) {
          return false;
        }
        return true;
      }

      switch (targetIndex) {
        case 1:
          return Boolean(
            stepStates.locationComplete &&
              pickupLocation.trim() &&
              dropoffLocation.trim() &&
              pickupCoordinates &&
              dropoffCoordinates,
          );
        case 2:
          return Boolean(
            stepStates.scheduleComplete &&
              pickupDate &&
              pickupDate.getTime() >= Date.now(),
          );
        case 3: return stepStates.uploadComplete;
        case 4:
          try {
            const rejected = typeof window !== "undefined" && window.localStorage.getItem("rideOfferRejected");
            if (rejected === "true") return true;
          } catch { /* empty */ }

          return stepStates.offerConfirmed || stepStates.offerComplete;
        case 5: return stepStates.rideArrived;
        default: return false;
      }
    },
    [
      activeIndex,
      dropoffCoordinates,
      dropoffLocation,
      pickupCoordinates,
      pickupDate,
      pickupLocation,
      stepStates,
    ],
  );

  useEffect(() => {
    if (
      activeIndex !== null &&
      !canNavigateTo(activeIndex)
    ) {
      setActiveIndex(null);
    }
  }, [activeIndex, canNavigateTo]);

  const currentStepComplete = () => {
    if (activeIndex === null) return false;

    switch (activeIndex) {
      case 0:
        return Boolean(
          stepStates.locationComplete &&
            pickupLocation.trim() &&
            dropoffLocation.trim() &&
            pickupCoordinates &&
            dropoffCoordinates,
        );
      case 1:
        return Boolean(
          stepStates.scheduleComplete &&
            pickupDate &&
            pickupDate.getTime() >= Date.now(),
        );
      case 2: return stepStates.uploadComplete;
      case 3: return stepStates.offerComplete;
      case 4: return stepStates.rideArrived;
      case 5: return stepStates.ratingComplete;
      default: return false;
    }
  };

  const goNext = async () => {
    if (activeIndex === null) return;
    if (!currentStepComplete()) return;

    if (activeIndex === 3) {
      if (!token || fareAmount === null) return;
      if (!pickupCoordinates || !dropoffCoordinates) {
        notifyErrorOnce(
          new Error("Select pickup and drop-off locations from suggestions or set both map pins."),
        );
        return;
      }
      if (!pickupDate || pickupDate.getTime() < Date.now()) {
        notifyErrorOnce(new Error("Select a future pickup date and time."));
        return;
      }

      setSavingBooking(true);
      try {
        const luggageImageUrl = luggageFile
          ? (await uploadService.luggage(luggageFile, token)).url
          : null;
        const response = await bookingService.create(
          {
            pickupLocation,
            dropoffLocation,
            pickupCoordinates,
            dropoffCoordinates,
            pickupTime: pickupDate.toISOString(),
            fareAmount,
            luggageDescription: luggageFile ? "Luggage image attached" : "",
            luggageImageUrl,
          },
          token,
        );
        localStorage.setItem("cruizr.bookingId", response.booking._id);

        try {
          const stored = window.localStorage.getItem(STORAGE_KEYS.STEP_STATES);
          const parsed = stored ? JSON.parse(stored) : {};
          parsed.offerComplete = true;
          window.localStorage.setItem(STORAGE_KEYS.STEP_STATES, JSON.stringify(parsed));
        } catch { /* empty */ }

        navigate(ROUTES.OFFERS);
      } catch (error) {
        notifyErrorOnce(error);
      } finally {
        setSavingBooking(false);
      }
      return;
    }

    const next = Math.min(TOTAL_STEPS - 1, activeIndex + 1);
    setActiveIndex(next);
  };

  const goBack = () => {
    if (activeIndex === null) return;
    if (stepStates.rideArrived || stepStates.offerConfirmed) return;
    const prev = Math.max(0, activeIndex - 1);
    setActiveIndex(prev);
  };


  const handleStepClick = (index: number) => {
    const isActive = activeIndex === index;

    if (isActive) {
      setActiveIndex(null);
      return;
    }

    if (!canNavigateTo(index)) {
      return;
    }

    setActiveIndex(index);
  };

  const icons = useMemo(
    () => [
      MapIcon,
      ClockIcon,
      CameraIcon,
      CashIcon,
      CarIcon,
      CheckIcon,
    ],
    [],
  );

  const iconSize = 40;
  const gap = 36;
  const sidePadding = 16;

  const dotPosition =
    activeIndex !== null
      ? sidePadding +
        activeIndex * (iconSize + gap) +
        iconSize / 2
      : 0;

  const contentComponents = useMemo(
    () => [
      <Location
        key="location"
        pickup={pickupLocation}
        dropoff={dropoffLocation}
        pickupCoordinates={pickupCoordinates}
        dropoffCoordinates={dropoffCoordinates}
        activePin={activePin}
        onPinTargetChange={onPinTargetChange}
        onLocationChange={(target, value) => {
          if (target === "pickup") {
            setPickupLocation(value);
          } else {
            setDropoffLocation(value);
          }
        }}
        onCoordinatesChange={onCoordinatesChange}
        onStateChange={({ isComplete, pickup, dropoff }) => {
          setPickupLocation(pickup);
          setDropoffLocation(dropoff);
          updateStepState("locationComplete", isComplete);
        }}
      />,

      <Schedule
        key="schedule"
        pickupDate={pickupDate}
        onPickupDateChange={setPickupDate}
        onStateChange={(isComplete: boolean) =>
          updateStepState(
            "scheduleComplete",
            isComplete,
          )
        }
      />,

      <Upload
        key="upload"
        onStateChange={({ isComplete, file }) => {
          setLuggageFile(file);
          updateStepState("uploadComplete", isComplete);
        }}
      />,

      <Offer
        key="offer"
        onStateChange={(data: {
          isComplete: boolean;
          isConfirmed: boolean;
          amount: string;
        }) => {
          updateOfferState(
            data.isComplete,
            data.isConfirmed,
          );
          const nextFare = Number(data.amount);
          setFareAmount(Number.isFinite(nextFare) ? nextFare : null);
        }}
      />,

      <Journey
        key="journey"
        onStateChange={(rideArrived: boolean) =>
          updateStepState(
            "rideArrived",
            rideArrived,
          )
        }
      />,

      <Rating
        key="rating"
        onStateChange={(isComplete: boolean) =>
          updateStepState(
            "ratingComplete",
            isComplete,
          )
        }
      />,
    ],
    [
      pickupDate,
      pickupLocation,
      pickupCoordinates,
      dropoffLocation,
      dropoffCoordinates,
      activePin,
      onPinTargetChange,
      onCoordinatesChange,
      updateOfferState,
      updateStepState,
    ],
  );

  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      <AnimatePresence mode="wait">
        {activeIndex !== null && (
          <Box style={styles.footer}>
            <Box
              onClick={goBack}
              style={{
                ...styles.btn,
                ...styles.btn1,
                opacity: activeIndex === 0 || stepStates.rideArrived ? 0.5 : 1,
                cursor: activeIndex === 0 || stepStates.rideArrived ? "not-allowed" : "pointer",
              }}
            >
              <IconChevronLeft stroke={2.5} style={styles.btnIcon1} />
            </Box>

            <Box
              onClick={() => { if (currentStepComplete() && !savingBooking) void goNext(); }}
              style={{
                ...styles.btn,
                ...styles.btn2,
                opacity: currentStepComplete() && !savingBooking ? 1 : 0.6,
                cursor: currentStepComplete() && !savingBooking ? "pointer" : "not-allowed",
              }}
            >
              {activeIndex === TOTAL_STEPS - 1 ? (
                <IconCircleCheck stroke={2.5} style={styles.btnIcon2} />
              ) : (
                <IconChevronRight stroke={2.5} style={{ ...styles.btnIcon1, color: "var(--light-100)" }} />
              )}
            </Box>
          </Box>
        )}

        {activeIndex !== null && (
          <motion.div key={activeIndex} style={styles.content} variants={contentVariants} initial="hidden" animate="visible" exit="exit">
            {activeIndex > 0 && (
              <Box style={styles.summary}>
                <Box style={styles.summaryItem}>
                  <Box style={styles.summaryLabel}>Pickup</Box>
                  <Box style={styles.summaryText}>{pickupLocation || "Not selected"}</Box>
                </Box>
                <Box style={styles.summaryItem}>
                  <Box style={styles.summaryLabel}>Drop-off</Box>
                  <Box style={styles.summaryText}>{dropoffLocation || "Not selected"}</Box>
                </Box>
              </Box>
            )}

            <motion.div style={styles.contentBox}>{contentComponents[activeIndex]}</motion.div>

            <motion.div
              animate={{ left: dotPosition }}
              transition={{ type: "spring", stiffness: 300, damping: 25, }}
              style={{ ...styles.contentDot, transform: "translateX(-50%)", }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div style={styles.middle}>
        <motion.div style={styles.middleBox}>
          {icons.map((Icon, index) => {
            const isActive = activeIndex === index;
            const isDisabled = !canNavigateTo(index);

            return (
              <motion.div key={index} variants={itemVariants}>
                <Box onClick={() => handleStepClick(index)}
                  style={{
                    ...styles.middleIcons,
                    backgroundColor: isActive ? "rgba(255, 255, 255, 0.7)" : "transparent",
                    border: isActive ? "none" : "1px solid rgba(255, 255, 255, 0.15)",
                    opacity: isDisabled ? 0.45 : 1,
                    cursor: isDisabled ? "not-allowed" : "pointer",
                  }}
                  title={ isDisabled ? "Complete the previous step first" : "" }
                >
                  {isActive && ( <Box style={styles.middleDot} /> )}

                  <Icon style={styles.middleIcon} />
                </Box>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default Navigate;
