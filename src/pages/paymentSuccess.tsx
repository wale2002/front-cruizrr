import { useEffect } from "react";
import { Center, Loader } from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import { paymentService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import type { RootState } from "@/store/store";
import { ROUTES } from "@/utils/constants";
import {
  markRidePaymentConfirmed,
  PAYMENT_REFERENCE_KEY,
} from "@/utils/ridePayment";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const token = useSelector((state: RootState) => state.auth.token);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bookingId =
      params.get("bookingId") || localStorage.getItem("cruizr.bookingId");
    const reference =
      params.get("reference") ||
      params.get("trxref") ||
      localStorage.getItem(PAYMENT_REFERENCE_KEY);
    if (!token || !bookingId || !reference) {
      navigate(ROUTES.HOME, { replace: true });
      return;
    }

    paymentService
      .verify(bookingId, reference, token)
      .then((response) => {
        localStorage.setItem("cruizr.bookingId", response.bookingId);
        markRidePaymentConfirmed(response.tripId);
        localStorage.removeItem(PAYMENT_REFERENCE_KEY);
        navigate(ROUTES.RIDE, { replace: true });
      })
      .catch((error) => {
        notifyErrorOnce(error);
        navigate(ROUTES.RIDE, { replace: true });
      });
  }, [navigate, token]);

  return (
    <Center h="100vh">
      <Loader size="sm" color="dark" />
    </Center>
  );
}
