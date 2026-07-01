import { useEffect } from "react";
import { Center, Loader } from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import { paymentService } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import type { RootState } from "@/store/store";
import { ROUTES } from "@/utils/constants";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const token = useSelector((state: RootState) => state.auth.token);

  useEffect(() => {
    const bookingId = localStorage.getItem("cruizr.bookingId");
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!token || !bookingId || !reference) {
      navigate(ROUTES.HOME, { replace: true });
      return;
    }

    paymentService
      .verify(bookingId, reference, token)
      .then((response) => {
        if (typeof response.tripId === "string") {
          localStorage.setItem("cruizr.tripId", response.tripId);
        }
        const stored = JSON.parse(localStorage.getItem("rideStepStates") || "{}");
        stored.offerConfirmed = true;
        stored.offerComplete = true;
        localStorage.setItem("rideActiveIndex", "4");
        localStorage.setItem("rideStepStates", JSON.stringify(stored));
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
