import React, { FC, useEffect, useState } from "react";
import { Box, Text } from "@mantine/core";
import { motion } from "framer-motion";
import DotIcon from "@/assets/icons/dot";
import type { LocationPayload } from "@/api/contracts";
import { searchLocations, type LocationSuggestion } from "@/api/locationSearch";
import type { PinTarget } from "@/component/map/routeMap";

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

const isAbortError = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

interface LocationProps {
  isVisible?: boolean;
  onStateChange?: (data: { isComplete: boolean; pickup: string; dropoff: string }) => void;
  pickup?: string;
  dropoff?: string;
  onLocationChange?: (target: PinTarget, value: string) => void;
  onCoordinatesChange?: (target: PinTarget, coordinates: LocationPayload) => void;
  pickupCoordinates?: LocationPayload | null;
  dropoffCoordinates?: LocationPayload | null;
  activePin?: PinTarget | null;
  onPinTargetChange?: (target: PinTarget) => void;
}

const Location: FC<LocationProps> = ({
  isVisible = true,
  onStateChange,
  pickup = "",
  dropoff = "",
  onLocationChange,
  onCoordinatesChange,
  pickupCoordinates = null,
  dropoffCoordinates = null,
  activePin = null,
  onPinTargetChange,
}) => {
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      padding: 15,
    },
    main: {
      width: "100%",
      display: "flex",
      alignItems: "flex-start",
      gap: 12,
      borderRadius: 6,
      padding: 4,
      transition: "background-color 0.2s ease",
    },
    column: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      position: "relative",
      flexShrink: 0,
    },
    line: {
      position: "absolute",
      top: 21,
      left: "50%",
      transform: "translateX(-50%)",
      width: 1,
      height: 28,
      border: "none",
      backgroundImage: "repeating-linear-gradient(to bottom, var(--dark-200) 0, var(--dark-200) 2px, transparent 2px, transparent 4px)",
      backgroundRepeat: "repeat-y",
      zIndex: 0,
    },
    icon: {
      width: 22,
      height: 22,
      zIndex: 1,
    },
    text: {
      fontSize: 14,
      fontWeight: 500,
      color: "var(--dark-200)",
      cursor: "pointer",
      flex: 1,
    },
    input: {
      width: "100%",
      background: "transparent",
      border: "none",
      outline: "none",
      fontSize: 14,
      fontWeight: 500,
      color: "var(--dark-200)",
      padding: 0,
    },
    field: {
      position: "relative",
      flex: 1,
      minWidth: 0,
    },
    suggestions: {
      position: "absolute",
      top: "calc(100% + 8px)",
      left: 0,
      right: 0,
      zIndex: 20,
      display: "flex",
      flexDirection: "column",
      gap: 4,
      padding: 6,
      borderRadius: 8,
      background: "rgba(255, 255, 255, 0.96)",
      border: "1px solid var(--light-100)",
      boxShadow: "0 12px 30px rgba(0, 0, 0, 0.08)",
    },
    suggestion: {
      padding: "6px 8px",
      borderRadius: 6,
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-200)",
      cursor: "pointer",
    },
    hint: {
      fontSize: 11,
      fontWeight: 500,
      color: "var(--dark-300)",
      padding: "3px 2px",
    },
  } as const;

  const [isEditingDropoff, setIsEditingDropoff] = useState(false);
  const [isEditingPickup, setIsEditingPickup] = useState(false);
  const [pickupSuggestions, setPickupSuggestions] = useState<LocationSuggestion[]>([]);
  const [dropoffSuggestions, setDropoffSuggestions] = useState<LocationSuggestion[]>([]);
  const [searchingPickup, setSearchingPickup] = useState(false);
  const [searchingDropoff, setSearchingDropoff] = useState(false);
  const [pickupSearchError, setPickupSearchError] = useState("");
  const [dropoffSearchError, setDropoffSearchError] = useState("");

  useEffect(() => {
    if (onStateChange) {
      onStateChange({
        isComplete: Boolean(
          dropoff &&
            pickup &&
            pickupCoordinates &&
            dropoffCoordinates,
        ),
        pickup,
        dropoff,
      });
    }
  }, [dropoff, dropoffCoordinates, pickup, pickupCoordinates, onStateChange]);

  useEffect(() => {
    if (!isEditingPickup || pickup.trim().length < 3) {
      setPickupSuggestions([]);
      setPickupSearchError("");
      setSearchingPickup(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearchingPickup(true);
      searchLocations(pickup, controller.signal)
        .then((results) => {
          setPickupSuggestions(results);
          setPickupSearchError("");
        })
        .catch((error) => {
          if (!isAbortError(error)) {
            setPickupSuggestions([]);
            setPickupSearchError(errorMessage(error, "Location search failed."));
          }
        })
        .finally(() => setSearchingPickup(false));
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isEditingPickup, pickup]);

  useEffect(() => {
    if (!isEditingDropoff || dropoff.trim().length < 3) {
      setDropoffSuggestions([]);
      setDropoffSearchError("");
      setSearchingDropoff(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearchingDropoff(true);
      searchLocations(dropoff, controller.signal)
        .then((results) => {
          setDropoffSuggestions(results);
          setDropoffSearchError("");
        })
        .catch((error) => {
          if (!isAbortError(error)) {
            setDropoffSuggestions([]);
            setDropoffSearchError(errorMessage(error, "Location search failed."));
          }
        })
        .finally(() => setSearchingDropoff(false));
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [dropoff, isEditingDropoff]);

  const chooseSuggestion = (target: PinTarget, suggestion: LocationSuggestion) => {
    onLocationChange?.(target, suggestion.label);
    onCoordinatesChange?.(target, suggestion.coordinates);
    onPinTargetChange?.(target === "pickup" ? "dropoff" : "pickup");
    if (target === "pickup") {
      setIsEditingPickup(false);
      setPickupSuggestions([]);
    } else {
      setIsEditingDropoff(false);
      setDropoffSuggestions([]);
    }
  };

  const renderSuggestions = (
    target: PinTarget,
    suggestions: LocationSuggestion[],
    searching: boolean,
    error: string,
  ) => {
    const query = target === "pickup" ? pickup : dropoff;
    if (query.trim().length < 3) return null;

    return (
      <Box style={styles.suggestions}>
        {searching && <Text style={styles.hint}>Searching locations...</Text>}
        {!searching && error && <Text style={styles.hint}>{error}</Text>}
        {!searching && !error && !suggestions.length && (
          <Text style={styles.hint}>No matching locations found.</Text>
        )}
        {!searching &&
          suggestions.map((suggestion) => (
            <Box
              key={`${target}-${suggestion.id}`}
              style={styles.suggestion}
              onMouseDown={(event) => {
                event.preventDefault();
                chooseSuggestion(target, suggestion);
              }}
            >
              {suggestion.label}
            </Box>
          ))}
      </Box>
    );
  };

  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      <motion.div
        style={{
          ...styles.main,
          marginBottom: 17,
          background: activePin === "dropoff" ? "rgba(255, 255, 255, 0.45)" : "transparent",
        }}
        variants={itemVariants}
        onClick={() => onPinTargetChange?.("dropoff")}
        title={dropoffCoordinates ? "Drop-off pin set" : "Select drop-off pin"}
      >
        <Box style={styles.column}>
          <DotIcon style={{ ...styles.icon, color: "var(--yellow-300)" }} />
          <Box style={styles.line}></Box>
        </Box>

        <Box style={styles.field}>
          {isEditingDropoff ? (
            <>
              <input
                style={styles.input}
                value={dropoff}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  onLocationChange?.("dropoff", event.currentTarget.value)
                }
                onBlur={() => window.setTimeout(() => setIsEditingDropoff(false), 120)}
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter") { setIsEditingDropoff(false); }}}
                placeholder="Enter dropoff location"
                autoFocus
              />
              {renderSuggestions(
                "dropoff",
                dropoffSuggestions,
                searchingDropoff,
                dropoffSearchError,
              )}
            </>
          ) : (
            <Text style={styles.text} onClick={() => setIsEditingDropoff(true)}>
              {dropoff || "Enter dropoff location"}
            </Text>
          )}
        </Box>
      </motion.div>

      <motion.div
        style={{
          ...styles.main,
          background: activePin === "pickup" ? "rgba(255, 255, 255, 0.45)" : "transparent",
        }}
        variants={itemVariants}
        onClick={() => onPinTargetChange?.("pickup")}
        title={pickupCoordinates ? "Pickup pin set" : "Select pickup pin"}
      >
        <DotIcon style={{ ...styles.icon, color: "var(--green-300)" }} />

        <Box style={styles.field}>
          {isEditingPickup ? (
            <>
              <input
                style={styles.input}
                value={pickup}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  onLocationChange?.("pickup", event.currentTarget.value)
                }
                onBlur={() => window.setTimeout(() => setIsEditingPickup(false), 120)}
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter") { setIsEditingPickup(false); }}}
                placeholder="Enter pickup location"
                autoFocus
              />
              {renderSuggestions(
                "pickup",
                pickupSuggestions,
                searchingPickup,
                pickupSearchError,
              )}
            </>
          ) : (
            <Text style={styles.text} onClick={() => setIsEditingPickup(true)}>
              {pickup || "Enter pickup location"}
            </Text>
          )}
        </Box>
      </motion.div>
    </motion.div>
  );
};

export default Location;
