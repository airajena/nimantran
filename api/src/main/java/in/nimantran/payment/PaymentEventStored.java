package in.nimantran.payment;

/** Razorpay told us something, and it is safely stored. The work happens after we have answered. */
record PaymentEventStored(long id) {}
