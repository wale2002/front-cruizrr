import { FC, useEffect, useState } from "react";
import { Box, Text } from "@mantine/core";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/utils/constants";
import MapImage from "@/assets/map.jpg";
import { IconX } from "@tabler/icons-react";
import HandIcon from "@/assets/icons/hand";
import { useSelector } from "react-redux";
import { tripService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import type { DriverSummary, Trip } from "@/api/contracts";
import type { RootState } from "@/store/store";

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

type Props = {
  isVisible?: boolean;
  cardSwipe: boolean;
};

interface RideCard {
  id: string;
  title: string;
  amount: string;
  pickup: string;
  dropoff: string;
  pickupDate: string;
  distance: string;
  rideDay: string;
  rideHour: string;
  luggage: string;
  members: string;
  image: string;
  imageAlt: string;
  driverName: string;
  vehicle: string;
  plateNumber: string;
  status: string;
}

const rideDuration = (trip: Trip) => {
  if (!trip.startTime || !trip.endTime) return { days: "0", hours: "-" };
  const milliseconds = Math.max(
    0,
    new Date(trip.endTime).getTime() - new Date(trip.startTime).getTime(),
  );
  return {
    days: String(Math.floor(milliseconds / 86400000)),
    hours: String(Math.floor((milliseconds % 86400000) / 3600000)),
  };
};

const Main: FC<Props> = ({ isVisible = true, cardSwipe }) => {
  const token = useSelector((state: RootState) => state.auth.token);
  const styles = {
    container: {
      display: "flex",
      flexDirection: "column",
      padding: "20px 15px",
      gap: 15,
      width: "100%",
      height: "calc(var(--vh) * 100)",
      overflow: "hidden",
      position: "relative",
      background: "linear-gradient(135deg, var(--light-200) 0%, var(--light-200) 50%, var(--light-200) 100%)",
    },
    noise: {
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "calc(var(--vh) * 100)",
      zIndex: 0,
      pointerEvents: "none",
      filter: "url(#noiseFilter)",
      opacity: 0.2,
    },
    icons: {
      width: 24,
      height: 24,
      borderRadius: "50%",
      backgroundColor: "var(--light-100)",
      border: "1px dashed var(--dark-300)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      marginLeft: "auto"
    },
    icon: {
      width: 12,
      height: 12,
      color: "var(--dark-200)",
    },
    wrappers: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 25,
      flex: 1,   
      width: "100%",
    },
    wrapper: {
      position: "relative",
      width: "100%",
      minHeight: 450,  
    },
    cards: {
      width: "100%",
      position: "absolute",
      top: 0,
      left: 0,
      border: "1px solid var(--light-100)",
      borderRadius: 15,
      padding: 2,
      background: "rgba(255, 255, 255, 0.15)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      fontFamily: "Ticketing",
    },
    card: {
      width: "100%",
      borderRadius: 12,
      background: "rgba(255, 255, 255, 0.25)",
      display: "flex",
      flexDirection: "column",
      gap: 6,
    },
    img: {
      width: "100%",
      height: 250,
      objectFit: "cover",
      objectPosition: "center",
      borderTopLeftRadius: 12,
      borderTopRightRadius: 12,
      borderBottom: "1px dashed var(--dark-300)",
    },
    body: {
      display: "flex",
      flexDirection: "column",
      gap: 25,
      padding: "12px 10px",
    },
    title: {
      fontSize: 12,
      fontWeight: 550,
      color: "var(--dark-200)",
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    middle: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "flex-start",
      gap: 20,
      letterSpacing: 0.8,
    },
    side1: {
      flex: 0.5,
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
    },
    amount: {
      fontSize: 20,
      fontWeight: 550,
      color: "var(--dark-100)",
    },
    currency: {
      fontSize: 14,
      fontWeight: 400,
      color: "var(--dark-200)",
      textTransform: "lowercase",
      marginTop: -4,
    },
    side2: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      textTransform: "uppercase",
      gap: 6,
    },
    label: {
      fontSize: 10,
      fontWeight: 500,
      color: "var(--dark-100)",
    },
    span: {
      fontWeight: 500,
      color: "var(--dark-200)",
      marginLeft: 4,
    },
    bottom: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
    },
    driverDetails: {
      display: "grid",
      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      gap: 12,
      paddingTop: 10,
      borderTop: "1px dashed var(--dark-300)",
    },
    detail: {
      minWidth: 0,
    },
    detailValue: {
      fontSize: 12,
      fontWeight: 550,
      color: "var(--dark-100)",
      overflowWrap: "anywhere",
    },
    bottoms: {
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
    },
    tag: {
      fontSize: 10,
      fontWeight: 500,
      color: "var(--dark-200)",
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    value: {
      fontSize: 16,
      fontWeight: 550,
      color: "var(--dark-100)",
    },
    values: {
      color: "var(--dark-200)",
      marginLeft: 1.5,
    },
    offer: {
      padding: "2px 8px",
      background: "var(--light-100)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      border: "1px solid var(--light-100)",
      borderRadius: 20,
      fontSize: 10,
      fontWeight: 500,
      color: "var(--dark-200)",
      textTransform: "lowercase",
      cursor: "pointer",
      width: "fit-content",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
    },
    icon1: {
      width: 10,
      height: 10,
      color: "var(--dark-200)",
    },
  } as const;

  const [cards, setCards] = useState<RideCard[]>([]);

  useEffect(() => {
    if (!token) return;
    tripService
      .history(token)
      .then(({ trips }) => {
        setCards(
          trips.map((trip) => {
            const booking =
              typeof trip.booking === "object" ? trip.booking : null;
            const driver =
              typeof trip.driver === "object"
                ? (trip.driver as DriverSummary)
                : null;
            const duration = rideDuration(trip);
            const luggageImage = booking?.luggageImageUrl || null;

            return {
              id: trip._id,
              title: `Ride to ${booking?.dropoffLocation || trip.dropoffLocation || "destination"}`,
              amount: Number(
                trip.finalFare || trip.offeredFare || booking?.fareAmount || 0,
              ).toLocaleString(),
              pickup: booking?.pickupLocation || trip.pickupLocation || "Pickup",
              dropoff: booking?.dropoffLocation || trip.dropoffLocation || "Dropoff",
              pickupDate: new Date(
                booking?.pickupTime || trip.createdAt,
              ).toLocaleString(),
              distance: "-",
              rideDay: duration.days,
              rideHour: duration.hours,
              luggage: luggageImage
                ? "Photo attached"
                : booking?.luggageDescription || "None",
              members: "1",
              image: luggageImage || MapImage,
              imageAlt: luggageImage ? "Luggage for this ride" : "Route map",
              driverName: driver?.fullName || "Driver not assigned",
              vehicle:
                [driver?.vehicleBrand, driver?.vehicleModel || driver?.vehicleType]
                  .filter(Boolean)
                  .join(" ") || "Not provided",
              plateNumber: driver?.plateNumber || "Not provided",
              status: trip.status,
            };
          }),
        );
        setActive(0);
      })
      .catch(notifyErrorOnce);
  }, [token]);

  const navigate = useNavigate();
  const [active, setActive] = useState(0);

  return (
    <motion.div style={styles.container} variants={containerVariants} initial="hidden" animate={isVisible ? "visible" : "hidden"} exit="exit">
      <svg style={{ display: "none" }}>
        <filter id="noiseFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" stitchTiles="stitch" />
        </filter>
      </svg>

      <Box style={styles.noise} />

      <motion.div style={styles.icons} onClick={() => navigate(ROUTES.HOME)} variants={itemVariants}>
        <IconX style={styles.icon}  />
      </motion.div>

      <Box style={styles.wrappers}>
        {cards.length ? <Box style={styles.wrapper}>
          {cards.map((card, index) => {
            if (cardSwipe) {
              if (index !== active) return null;
            } else {
              if (index < active || index > active + 1) return null;
            }

            return (
              <motion.div
                key={card.id}
                drag={index === active ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.9}
                dragMomentum={true}
                whileDrag={{ rotate: index === active ? 6 : 0, scale: 1.015, cursor: "grabbing", }}
                onDragEnd={(_, info) => {
                  const swipeThreshold = 100;
                  if (info.offset.x < -swipeThreshold && active < cards.length - 1) { setActive(active + 1); return; }
                  if (info.offset.x > swipeThreshold && active > 0) { setActive(active - 1); return; }
                }}
                initial={false}
                animate={{
                  x: 0,
                  scale: index === active ? 1 : 0.96,
                  y: index === active ? 0 : 14,
                  opacity: index === active ? 1 : 0.92,
                  rotate: 0,
                }}
                transition={{ type: "spring", stiffness: 180, damping: 22, mass: 0.8, }}
                style={{
                  ...styles.cards,
                  zIndex: cards.length - index,
                  cursor: index === active ? "grab" : "default",
                }}
              >
              <Box style={styles.card}>
                <img src={card.image} alt={card.imageAlt} style={styles.img} />

                <Box style={styles.body}>
                  <Text style={styles.title}>{card.title}</Text>

                  <Box style={styles.middle}>
                    <Box style={styles.side1}>
                      <Text style={styles.amount}>{card.amount}</Text>
                      <Text style={styles.currency}>naira</Text>
                    </Box>

                    <Box style={styles.side2}>
                      <Text style={styles.label}>
                        Pickup <span style={styles.span}>{card.pickup}</span>
                      </Text>

                      <Text style={styles.label}>
                        Dropoff <span style={styles.span}>{card.dropoff}</span>
                      </Text>

                      <Text style={styles.label}>
                        Pickup Date <span style={styles.span}>{card.pickupDate}</span>
                      </Text>
                    </Box>
                  </Box>

                  <Box style={styles.bottom}>
                    <Box style={styles.bottoms}>
                      <Text style={styles.tag}>Distance</Text>
                      <Text style={styles.value}>
                        {card.distance}
                        <span style={{ ...styles.values, marginLeft: 6.5 }}>km</span>
                      </Text>
                    </Box>

                    <Box style={styles.bottoms}>
                      <Text style={styles.tag}>Ride Time</Text>
                      <Text style={styles.value}>
                        {card.rideDay}
                        <span style={styles.values}>d</span>{" "}
                        {card.rideHour}
                        <span style={styles.values}>h</span>
                      </Text>
                    </Box>

                    <Box style={styles.bottoms}>
                      <Text style={styles.tag}>Luggage</Text>
                      <Text style={styles.value}>{card.luggage}</Text>
                    </Box>

                    <Box style={styles.bottoms}>
                      <Text style={styles.tag}>Members</Text>
                      <Text style={styles.value}>{card.members}</Text>
                    </Box>
                  </Box>

                  <Box style={styles.driverDetails}>
                    {[
                      ["Driver", card.driverName],
                      ["Vehicle", card.vehicle],
                      ["Plate", card.plateNumber],
                      ["Status", card.status],
                    ].map(([label, value]) => (
                      <Box key={label} style={styles.detail}>
                        <Text style={styles.tag}>{label}</Text>
                        <Text style={styles.detailValue}>{value}</Text>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
              </motion.div>
            );
          })}
        </Box> : (
          <Text style={styles.value}>No ride activity yet.</Text>
        )}

        {cards.length ? <motion.div style={styles.offer} variants={itemVariants}>
          <HandIcon style={styles.icon1} />
          grab to swipe
        </motion.div> : null}
      </Box>
    </motion.div>
  );
};

export default Main;
