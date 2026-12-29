package in.nimantran.ordering;

import java.util.UUID;

/** Ninety days have passed since the wedding. Everything about the wedding must be deleted; the payment record stays. */
public record CustomerDataExpired(UUID orderId) {}
