import { FC, useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Group,
  Modal,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconMapPin,
  IconRefresh,
  IconRoute,
  IconWallet,
} from "@tabler/icons-react";
import axios from "axios";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import type {
  Booking,
  DriverEarnings,
  PayoutBank,
  Trip,
} from "@/api/contracts";
import { authStorage, driverService, tripService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import { ROUTES } from "@/utils/constants";

interface ActivityProps {
  isVisible?: boolean;
}

type DriverView = "trips" | "earnings";

const money = (kobo = 0) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(kobo / 100);

const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404;

const Activity: FC<ActivityProps> = ({ isVisible = true }) => {
  const navigate = useNavigate();
  const token = authStorage.getUserToken();
  const [view, setView] = useState<DriverView>("trips");
  const [currentTrip, setCurrentTrip] = useState<Trip | null>(null);
  const [availableBookings, setAvailableBookings] = useState<Booking[]>([]);
  const [earnings, setEarnings] = useState<DriverEarnings | null>(null);
  const [banks, setBanks] = useState<PayoutBank[]>([]);
  const [bankCode, setBankCode] = useState<string | null>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [retryingPayouts, setRetryingPayouts] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadWorkspace = useCallback(async (quiet = false) => {
    if (!token) return;
    if (!quiet) setLoading(true);

    const [tripResult, requestsResult, earningsResult] = await Promise.allSettled([
      tripService.driverCurrent(token),
      driverService.availableTrips(token),
      driverService.earnings(token),
    ]);

    if (tripResult.status === "fulfilled") {
      setCurrentTrip(tripResult.value.trip);
      if (tripResult.value.trip) {
        localStorage.setItem("cruizr.tripId", tripResult.value.trip._id);
      } else {
        localStorage.removeItem("cruizr.tripId");
      }
    } else {
      setCurrentTrip(null);
      if (!isNotFound(tripResult.reason) && !quiet) notifyErrorOnce(tripResult.reason);
    }

    if (requestsResult.status === "fulfilled") {
      setAvailableBookings(requestsResult.value.availableBookings);
    } else if (!quiet) notifyErrorOnce(requestsResult.reason);

    if (earningsResult.status === "fulfilled") {
      setEarnings(earningsResult.value);
    } else if (!quiet) notifyErrorOnce(earningsResult.reason);

    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadWorkspace();
    const interval = window.setInterval(() => loadWorkspace(true), 20000);
    return () => window.clearInterval(interval);
  }, [loadWorkspace]);

  useEffect(() => {
    if (view !== "earnings" || banks.length || earnings?.payoutAccount.configured || !token) {
      return;
    }
    driverService
      .payoutBanks(token)
      .then((response) => setBanks(response.banks))
      .catch(notifyErrorOnce);
  }, [banks.length, earnings?.payoutAccount.configured, token, view]);

  const bankOptions = useMemo(
    () => {
      const uniqueBanks = new Map<string, PayoutBank>();
      banks.forEach((bank) => {
        const code = String(bank.code || "").trim();
        if (code && !uniqueBanks.has(code)) uniqueBanks.set(code, bank);
      });
      return [...uniqueBanks.values()].map((bank) => ({
        label: bank.name,
        value: bank.code,
      }));
    },
    [banks],
  );

  const booking =
    currentTrip && typeof currentTrip.booking === "object"
      ? currentTrip.booking
      : null;
  const passenger =
    currentTrip && typeof currentTrip.user === "object"
      ? `${currentTrip.user.firstName || ""} ${currentTrip.user.lastName || ""}`.trim()
      : "Passenger";

  const completeRide = async () => {
    if (!token || !currentTrip) return;
    setCompleting(true);
    try {
      const response = await driverService.completeTrip(currentTrip._id, token);
      notifications.show({ color: "green", message: response.message });
      setConfirmOpen(false);
      setCurrentTrip(null);
      localStorage.removeItem("cruizr.tripId");
      await loadWorkspace(true);
      setView("earnings");
    } catch (error) {
      notifyErrorOnce(error);
    } finally {
      setCompleting(false);
    }
  };

  const savePayoutAccount = async () => {
    if (!token || !bankCode || accountNumber.replace(/\D/g, "").length !== 10) {
      notifications.show({
        color: "red",
        message: "Select a bank and enter a valid 10-digit account number.",
      });
      return;
    }

    setSavingAccount(true);
    try {
      const response = await driverService.savePayoutAccount(
        { bankCode, accountNumber },
        token,
      );
      notifications.show({ color: "green", message: response.message });
      setAccountNumber("");
      await loadWorkspace(true);
    } catch (error) {
      notifyErrorOnce(error);
    } finally {
      setSavingAccount(false);
    }
  };

  const retryQueuedPayouts = async () => {
    if (!token) return;
    setRetryingPayouts(true);
    try {
      const response = await driverService.retryPayouts(token);
      setEarnings(response);
      notifications.show({ color: "green", message: response.message });
    } catch (error) {
      notifyErrorOnce(error);
    } finally {
      setRetryingPayouts(false);
    }
  };

  const openBooking = (bookingId: string) => {
    localStorage.setItem("cruizr.bookingId", bookingId);
    navigate(ROUTES.BOOKING);
  };

  const styles = {
    container: { display: "flex", flexDirection: "column", gap: 14 },
    toolbar: { display: "flex", justifyContent: "space-between", gap: 10 },
    section: {
      borderTop: "1px solid var(--light-200)",
      paddingTop: 14,
      display: "flex",
      flexDirection: "column",
      gap: 10,
    },
    label: { fontSize: 11, fontWeight: 600, color: "var(--dark-200)" },
    title: { fontSize: 14, fontWeight: 650, color: "var(--dark-100)" },
    text: { fontSize: 12, color: "var(--dark-200)", lineHeight: 1.5 },
    trip: {
      border: "1px solid var(--light-200)",
      borderRadius: 8,
      padding: 14,
      backgroundColor: "var(--light-200)",
      display: "flex",
      flexDirection: "column",
      gap: 12,
    },
    route: { display: "grid", gridTemplateColumns: "20px 1fr", gap: 8 },
    icon: { width: 16, height: 16, color: "var(--dark-200)", marginTop: 1 },
    metrics: {
      display: "grid",
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      gap: 8,
    },
    metric: {
      border: "1px solid var(--light-200)",
      borderRadius: 8,
      padding: 10,
      minWidth: 0,
      backgroundColor: "var(--light-100)",
    },
    request: {
      border: "1px dashed var(--dark-300)",
      borderRadius: 8,
      padding: 12,
      cursor: "pointer",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
    },
    payout: {
      borderBottom: "1px solid var(--light-200)",
      padding: "10px 0",
      display: "flex",
      justifyContent: "space-between",
      gap: 12,
    },
    luggageImage: {
      width: "min(100%, 320px)",
      aspectRatio: "16 / 9",
      objectFit: "cover",
      borderRadius: 6,
      border: "1px solid var(--light-200)",
    },
  } as const;

  return (
    <motion.div
      style={styles.container}
      initial={{ opacity: 0, y: 8 }}
      animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0 }}
    >
      <Box style={styles.toolbar}>
        <SegmentedControl
          value={view}
          onChange={(value) => setView(value as DriverView)}
          data={[
            { label: "Trips", value: "trips" },
            { label: "Earnings", value: "earnings" },
          ]}
          fullWidth
        />
        <Button
          variant="default"
          px={10}
          onClick={() => loadWorkspace()}
          loading={loading}
          aria-label="Refresh driver workspace"
        >
          <IconRefresh size={16} />
        </Button>
      </Box>

      {view === "trips" ? (
        <>
          <Box style={styles.section}>
            <Text style={styles.label}>ACTIVE RIDE</Text>
            {currentTrip ? (
              <Box style={styles.trip}>
                <Group justify="space-between" gap="sm">
                  <Box>
                    <Text style={styles.title}>{passenger || "Passenger"}</Text>
                    <Text style={styles.text}>
                      {currentTrip.status === "ongoing"
                        ? "Payment confirmed - ride in progress"
                        : currentTrip.status === "assigned"
                          ? "Waiting for passenger payment"
                          : "Waiting for passenger selection"}
                    </Text>
                    {booking ? (
                      <Text style={styles.text}>
                        Booking {booking._id.slice(-6)} | {new Date(booking.pickupTime).toLocaleString()}
                      </Text>
                    ) : null}
                  </Box>
                  <Text style={styles.label}>{currentTrip.status.toUpperCase()}</Text>
                </Group>

                <Box style={styles.route}>
                  <IconMapPin style={styles.icon} />
                  <Box>
                    <Text style={styles.label}>PICKUP</Text>
                    <Text style={styles.text}>
                      {booking?.pickupLocation || currentTrip.pickupLocation || "Not provided"}
                    </Text>
                  </Box>
                  <IconRoute style={styles.icon} />
                  <Box>
                    <Text style={styles.label}>DESTINATION</Text>
                    <Text style={styles.text}>
                      {booking?.dropoffLocation || currentTrip.dropoffLocation || "Not provided"}
                    </Text>
                  </Box>
                </Box>

                {booking?.luggageImageUrl ? (
                  <Box>
                    <Text style={styles.label}>LUGGAGE</Text>
                    <img
                      src={booking.luggageImageUrl}
                      alt="Passenger luggage"
                      style={styles.luggageImage}
                    />
                  </Box>
                ) : null}

                <Group justify="space-between">
                  <Box>
                    <Text style={styles.label}>FARE</Text>
                    <Text style={styles.title}>
                      {money(Number(currentTrip.finalFare || currentTrip.offeredFare || 0) * 100)}
                    </Text>
                  </Box>
                  {currentTrip.status === "ongoing" && (
                    <Button
                      color="dark"
                      leftSection={<IconCheck size={16} />}
                      onClick={() => setConfirmOpen(true)}
                    >
                      Complete ride
                    </Button>
                  )}
                </Group>
              </Box>
            ) : (
              <Text style={styles.text}>
                {loading ? "Checking your active ride..." : "No assigned or ongoing ride."}
              </Text>
            )}
          </Box>

          <Box style={styles.section}>
            <Text style={styles.label}>AVAILABLE REQUESTS</Text>
            {availableBookings.length ? (
              availableBookings.slice(0, 5).map((request) => (
                <Box
                  key={request._id}
                  style={styles.request}
                  onClick={() => openBooking(request._id)}
                >
                  <Box>
                    <Text style={styles.title}>{request.dropoffLocation}</Text>
                    <Text style={styles.text}>{request.pickupLocation}</Text>
                  </Box>
                  <Text style={styles.title}>{money(request.fareAmount * 100)}</Text>
                </Box>
              ))
            ) : (
              <Text style={styles.text}>No ride requests are currently available.</Text>
            )}
          </Box>
        </>
      ) : (
        <>
          <Box style={styles.metrics}>
            {[
              ["Net total", earnings?.summary.lifetimeKobo || 0],
              ["Pending", earnings?.summary.pendingKobo || 0],
              ["Paid", earnings?.summary.paidKobo || 0],
            ].map(([label, amount]) => (
              <Box key={String(label)} style={styles.metric}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.title}>{money(Number(amount))}</Text>
              </Box>
            ))}
          </Box>

          <Box style={styles.section}>
            <Group justify="space-between">
              <Text style={styles.label}>PAYOUT ACCOUNT</Text>
              <IconWallet size={17} />
            </Group>
            {earnings?.payoutAccount.configured ? (
              <Box>
                <Text style={styles.title}>{earnings.payoutAccount.accountName}</Text>
                <Text style={styles.text}>
                  {earnings.payoutAccount.bankName} - ending {earnings.payoutAccount.accountLast4}
                </Text>
              </Box>
            ) : (
              <Stack gap="sm">
                <Select
                  label="Bank"
                  placeholder={banks.length ? "Select bank" : "Loading banks..."}
                  searchable
                  data={bankOptions}
                  value={bankCode}
                  onChange={setBankCode}
                />
                <TextInput
                  label="Account number"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(event) =>
                    setAccountNumber(event.currentTarget.value.replace(/\D/g, ""))
                  }
                />
                <Button
                  color="dark"
                  leftSection={<IconWallet size={16} />}
                  loading={savingAccount}
                  onClick={savePayoutAccount}
                >
                  Verify payout account
                </Button>
              </Stack>
            )}
          </Box>

          <Box style={styles.section}>
            <Group justify="space-between" align="center">
              <Text style={styles.label}>PAYOUT HISTORY</Text>
              {earnings?.payouts.some((payout) =>
                ["queued", "failed"].includes(payout.status),
              ) && earnings.payoutsEnabled ? (
                <Button
                  variant="default"
                  size="compact-xs"
                  loading={retryingPayouts}
                  onClick={retryQueuedPayouts}
                >
                  Retry payouts
                </Button>
              ) : null}
            </Group>
            {earnings && !earnings.payoutsEnabled ? (
              <Text style={styles.text}>
                Automatic transfers are paused by platform configuration.
              </Text>
            ) : null}
            {earnings?.payouts.length ? (
              earnings.payouts.map((payout) => (
                <Box key={payout._id} style={styles.payout}>
                  <Box>
                    <Text style={styles.label}>DRIVER NET</Text>
                    <Text style={styles.title}>{money(payout.amountKobo)}</Text>
                    <Text style={styles.text}>
                      Gross {money(payout.grossAmountKobo)} | Platform fee {money(payout.platformFeeKobo)}
                    </Text>
                    <Text style={styles.text}>
                      {new Date(payout.createdAt).toLocaleDateString()}
                    </Text>
                  </Box>
                  <Text style={styles.label}>{payout.status.replaceAll("_", " ").toUpperCase()}</Text>
                </Box>
              ))
            ) : (
              <Text style={styles.text}>Verified ride payments will appear here.</Text>
            )}
          </Box>
        </>
      )}

      <Modal
        opened={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Complete this ride?"
        centered
      >
        <Stack>
          <Text size="sm">
            Confirm that the passenger has reached the destination. This records your earnings and starts payout processing.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              color="dark"
              leftSection={<IconCheck size={16} />}
              loading={completing}
              onClick={completeRide}
            >
              Complete ride
            </Button>
          </Group>
        </Stack>
      </Modal>
    </motion.div>
  );
};

export default Activity;
