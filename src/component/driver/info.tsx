import { FC, useEffect } from "react";
import { motion } from "framer-motion";
import { Box, Text } from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/utils/constants";
import Logo from "@/assets/logo.svg?react";
import ProfileImg from "@/assets/user.jpg";
import BellIcon from "@/assets/icons/bell";
import SparkIcon from "@/assets/icons/spark";
import { useDispatch, useSelector } from "react-redux";
import { authService, authStorage, driverService, trackingService, tripService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import { setNavigation } from "@/store/reducers/auth.reducer";
import type { AppDispatch, RootState } from "@/store/store";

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

interface InfoProps {
  isVisible?: boolean;
}

const Info: FC<InfoProps> = ({ isVisible = true }) => {
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((state: RootState) => state.auth.token);
  const session = useSelector((state: RootState) => state.auth.session);
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 20,
      padding: 15,
      width: "100%"
    },
    top: {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    },
    logo: {
      width: 30,
      height: 30,
      borderRadius: 8
    },
    icons: {
      width: 30,
      height: 30,
      borderRadius: "50%",
      background: "rgba(255, 255, 255, 0.15)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      border: "1px solid var(--light-100)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    icon: {
      width: 14,
      height: 14,
      color: "var(--dark-200)",
    },
    main: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 15,
      width: "100%"
    },
    initials: {
      width: 76,
      height: 76,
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
    icons1: {
      width: 20,
      height: 20,
      borderRadius: "50%",
      backgroundColor: "var(--light-100)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    icon1: {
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
  } as const;

  const navigate = useNavigate();

  useEffect(() => {
    if (!token || !session?.phone) return;

    let active = true;
    let watchId: number | undefined;
    let driverToken = authStorage.getDriverToken();

    const connectDriver = async () => {
      if (!driverToken) {
        const driverSession = await driverService.login(session.phone);
        driverToken = driverSession.token;
        authStorage.setDriverToken(driverToken);
      }
      if (!active) return;

      await driverService.setOnline(true, driverToken);
      tripService
        .driverCurrent(driverToken)
        .then(({ trip }) => localStorage.setItem("cruizr.tripId", trip._id))
        .catch(() => undefined);

      watchId = navigator.geolocation?.watchPosition(
        ({ coords }) => {
          const location = { latitude: coords.latitude, longitude: coords.longitude };
          tripService.updateLocation(location, driverToken as string).catch(() => undefined);
          const tripId = localStorage.getItem("cruizr.tripId");
          if (tripId) {
            trackingService
              .update(tripId, location, driverToken as string)
              .catch(() => undefined);
          }
        },
        () => undefined,
        { enableHighAccuracy: true, maximumAge: 10000 },
      );
    };

    connectDriver().catch(notifyErrorOnce);

    return () => {
      active = false;
      if (driverToken) driverService.setOnline(false, driverToken).catch(() => undefined);
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [session?.phone, token]);

  const switchToPassenger = async () => {
    if (!token) return;
    try {
      const response = await authService.updateMode("passenger", token);
      dispatch(setNavigation(response.data.navigation));
      navigate(response.data.navigation.nextRoute || ROUTES.HOME);
    } catch (error) {
      notifyErrorOnce(error);
    }
  };

  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      <motion.div style={styles.top} variants={itemVariants}>
        <Logo style={{ ...styles.logo, cursor: "pointer" }} onClick={switchToPassenger} aria-label="Passenger Mode" />
        <Box style={styles.icons} onClick={() => navigate(ROUTES.NOTIFY)}>
          <BellIcon style={styles.icon}/>
        </Box>
      </motion.div>

      <motion.div style={styles.main} variants={itemVariants}>
        <motion.div style={styles.initials} variants={itemVariants}>
          <img src={ProfileImg} alt="Profile Img" style={styles.initial} />
        </motion.div>

        <motion.div style={styles.titles} variants={itemVariants}>
          <Text style={styles.title}>{session ? `${session.firstName} ${session.lastName}` : "Driver"}</Text>
          <Text style={styles.subtitle}>{session?.university || "Cruza"}</Text>
        </motion.div>

        <motion.div style={styles.spans} variants={topSpansVariants}>
          <motion.div style={styles.span} variants={itemVariants}>
            <Text style={styles.value}>100</Text>
            <Text style={styles.label}>Reviews</Text>
          </motion.div>
          <motion.div style={styles.span} variants={itemVariants}>
            <Text style={styles.value}>1582</Text>
            <Text style={styles.label}>Rides</Text>
          </motion.div>
          <motion.div style={styles.span} variants={itemVariants}>
            <Text style={styles.value}>2</Text>
            <Text style={styles.label}>Vehicles</Text>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div style={styles.middle} variants={itemVariants}>
        <Box style={styles.box}>
          <Box style={styles.flex}>
            <Box style={styles.icons1}>
              <SparkIcon style={styles.icon1} />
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
    </motion.div>
  );
};

export default Info;
