package in.nimantran.access;

import java.util.UUID;

/** Someone asked for a link to this order. It is sent only to the address on the order. */
public record AccessLinkAsked(UUID orderId) {}
