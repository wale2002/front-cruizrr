import { FC, useEffect, useState } from "react";
import { Box, Text } from "@mantine/core";
import { motion } from "framer-motion";
import ProfileImg from "@/assets/user.jpg";
import SparkIcon from "@/assets/icons/spark";
import { useSelector } from "react-redux";
import { bookingService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import type { RootState } from "@/store/store";
import { ROUTES } from "@/utils/constants";
import { useNavigate } from "react-router-dom";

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

const topSpansVariants = {
  hidden: {
    transition: {
      staggerChildren: 0.08,
      staggerDirection: -1,
    },
  },
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

interface ActivityProps {
  isVisible?: boolean;
}

const Activity: FC<ActivityProps> = ({ isVisible = true }) => {
  const token = useSelector((state: RootState) => state.auth.token);
  const session = useSelector((state: RootState) => state.auth.session);
  const [recentCount, setRecentCount] = useState(0);
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      gap: 20,
    },
    initials: {
      width: 66,
      height: 66,
      backgroundColor: "var(--light-100)",
      border: "1px dashed var(--dark-300)",
      borderRadius: "50%",
      padding: 2,
      display: "flex",
      alignItems: "center",
      margin: "0 auto",
    },
    initial: {
      width: "100%",
      height: "100%",
      backgroundColor: "var(--light-200)",
      borderRadius: "50%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      objectFit: "cover",
      objectPosition: "top",
    },
    titles: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 4,
    },
    title: {
      fontSize: 16,
      fontWeight: 500,
      color: "var(--dark-100)",
      textTransform: "capitalize"
    },
    subtitle: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-200)",
      textTransform: "lowercase"
    },
    spans: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: 35,
      width: "100%",
      marginTop: 2,
    },
    span: {
      display: "flex",
      justifyContent: "flex-end",
      alignItems: "flex-end",
      gap: 6,
    },
    value: {
      fontSize: 13,
      fontWeight: 500,
      color: "var(--dark-100)",
    },
    label: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-200)",
      textTransform: "capitalize",
    },
    middle: {
      width: "100%",
      border: "1px solid var(--light-100)",
      borderRadius: 12,
      padding: 2,
      background: "rgba(255, 255, 255, 0.15)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      marginTop: 10,
    },
    box: {
      width: "100%",
      borderRadius: 10,
      padding: 10,
      background: "rgba(255, 255, 255, 0.15)",
      display: "flex",
      flexDirection: "column",
      gap: 15,
    },
    flex: {
      display: "flex",
      alignItems: "center",
      gap: 10,
    },
    icons: {
      width: 20,
      height: 20,
      borderRadius: "50%",
      backgroundColor: "var(--light-100)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    icon: {
      width: 12,
      height: 12,
      color: "var(--dark-200)",
    },
    text: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-100)",
    },
    bars: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      width: "100%",
    },
    fill: {
      flex: 1,
      height: 8,
      borderRadius: 8,
      backgroundColor: "color-mix(in srgb, var(--dark-400) 40%, transparent)",
    },
    filled: {
      flex: 1,
      height: 8,
      borderRadius: 8,
      backgroundColor: "var(--dark-200)",
    },
    info: {
      fontSize: 12,
      fontWeight: 500,
      color: "var(--dark-200)",
      lineHeight: 1.4,
    },
    bottoms: {
      width: "100%",
      border: "1px solid rgba(102, 102, 102)",
      borderRadius: 12,
      padding: 10,
      background: "rgba(102, 102, 102)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      fontSize: 14,
      fontWeight: 500,
      color: "var(--light-100)",
      textAlign: "center",
    },
  } as const;

  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    bookingService
      .recent(token)
      .then(({ recent }) => setRecentCount(recent.length))
      .catch(notifyErrorOnce);
  }, [token]);
  
  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      <motion.div style={styles.initials} variants={itemVariants}>
        <img src={ProfileImg} alt="Profile Img" style={styles.initial} />
      </motion.div>

      <motion.div style={styles.titles} variants={itemVariants}>
        <Text style={styles.title}>{session ? `${session.firstName} ${session.lastName}` : "Cruza Rider"}</Text>
        <Text style={styles.subtitle}>{session?.university || "Passenger Mode"}</Text>
      </motion.div>

      <motion.div style={styles.spans} variants={topSpansVariants}>
        <motion.div style={styles.span} variants={itemVariants}>
          <Text style={styles.value}>100</Text>
          <Text style={styles.label}>Reviews</Text>
        </motion.div>
        <motion.div style={styles.span} variants={itemVariants}>
          <Text style={styles.value}>{recentCount}</Text>
          <Text style={styles.label}>Rides</Text>
        </motion.div>
        <motion.div style={styles.span} variants={itemVariants}>
          <Text style={styles.value}>2</Text>
          <Text style={styles.label}>Vehicles</Text>
        </motion.div>
      </motion.div>

      <motion.div style={styles.middle} variants={itemVariants} onClick={() => navigate(ROUTES.ACTIVITY)}>
        <Box style={styles.box}>
          <Box style={styles.flex}>
            <Box style={styles.icons}>
              <SparkIcon style={styles.icon} />
            </Box>

            <Text style={styles.text}>Ride Activity</Text>
          </Box>

          <Box style={styles.bars}>
            <Box style={styles.filled} />
            <Box style={styles.filled} />
            <Box style={styles.filled} />
            <Box style={styles.filled} />
            <Box style={styles.filled} />
            <Box style={styles.filled} />
            <Box style={styles.fill} />
            <Box style={styles.fill} />
            <Box style={styles.fill} />
          </Box>

          <Text style={styles.info}>
            You have completed 75% of your ride activity!
          </Text>
        </Box>
      </motion.div>

      <motion.div style={styles.bottoms} variants={itemVariants} onClick={() => { navigate(ROUTES.RIDE); }}>Book Ride</motion.div>
    </motion.div>
  );
};

export default Activity;
