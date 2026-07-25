import { FC, useCallback, useState, useEffect } from "react";
import { Box, Text } from "@mantine/core";
import { motion } from "framer-motion";
import Scheduler from "./scheduler";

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

interface ScheduleProps {
  isVisible?: boolean;
  pickupDate?: Date | null;
  onPickupDateChange?: (date: Date) => void;
  onStateChange?: (isComplete: boolean) => void;
}

const Schedule: FC<ScheduleProps> = ({ isVisible = true, pickupDate: externalPickupDate = null, onPickupDateChange, onStateChange }) => {
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      padding: 15,
      overflow: "hidden",
    },
    main: {
      width: "100%",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 10,
    },
    title: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
    },
    time: {
      fontSize: 16,
      fontWeight: 500,
      color: "var(--dark-200)",
      fontFamily: "Ticketing",
      cursor: "pointer",
    },
    input: {
      background: "transparent",
      border: "none",
      outline: "none",
      fontSize: 16,
      fontWeight: 500,
      color: "var(--dark-200)",
      fontFamily: "Ticketing",
      padding: 0,
      textAlign: "center",
    },
    error: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--red-300)",
      textAlign: "center",
    },
  } as const;

  const [showPicker, setShowPicker] = useState(false);
  const [error, setError] = useState("");
  const pickupDate = externalPickupDate;

  useEffect(() => {
    if (onStateChange) {
      onStateChange(Boolean(pickupDate && pickupDate.getTime() >= Date.now()));
    }
  }, [pickupDate, onStateChange]);

  const formatPickupDate = (value: Date | null) => {
    if (!value) return "Select pickup time";

    const date = value;

    try {
      const formatted =
        date.toLocaleDateString("en-US", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }) +
        " • " +
        date.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        });

      return formatted;
    } catch {
      return "";
    }
  };

  const handleChange = useCallback(
    (value: string) => {
      const date = new Date(value);

      if (!isNaN(date.getTime())) {
        if (date.getTime() < Date.now()) {
          setError("Choose a future pickup time.");
          return;
        }
        setError("");
        if (onPickupDateChange) { onPickupDateChange(date) }
      }

      setShowPicker(false);
    },
    [onPickupDateChange],
  );

  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      {showPicker ? (
        <Scheduler key="scheduler" onChange={handleChange} />
      ) : (
        <Box style={styles.main}>
          <Text style={styles.title}>Schedule pickup time</Text>
          <Box style={styles.time} onClick={() => setShowPicker(true)}>
            {formatPickupDate(pickupDate)}
          </Box>
          {error && <Text style={styles.error}>{error}</Text>}
        </Box>
      )}
    </motion.div>
  );
};

export default Schedule;
