export const PAYMENT_REFERENCE_KEY = "cruizr.paymentReference";

export const markRidePaymentConfirmed = (tripId?: string) => {
  if (tripId) localStorage.setItem("cruizr.tripId", tripId);

  const stored = JSON.parse(localStorage.getItem("rideStepStates") || "{}");
  stored.offerConfirmed = true;
  stored.offerComplete = true;
  localStorage.setItem("rideOfferConfirmed", "true");
  localStorage.setItem("rideActiveIndex", "4");
  localStorage.setItem("rideStepStates", JSON.stringify(stored));
  window.dispatchEvent(new Event("cruizr:ride-state"));
};
