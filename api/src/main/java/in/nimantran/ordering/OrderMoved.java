package in.nimantran.ordering;

import java.util.UUID;

/** An order took a step. Whoever cares looks at where it went. */
public record OrderMoved(UUID orderId, OrderStatus to) {}
