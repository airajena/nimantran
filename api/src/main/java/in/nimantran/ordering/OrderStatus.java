package in.nimantran.ordering;

import java.util.EnumSet;
import java.util.Set;

/** The one list of allowed moves. web/src/lib/order-rules.ts shows the same rules to the customer. */
public enum OrderStatus {
    AWAITING_PAYMENT, PAID, BRIEF_RECEIVED, IN_DESIGN, DRAFT_READY, CHANGES_REQUESTED, APPROVED, DELIVERED, EXPIRED, CANCELLED;

    public boolean canBecome(OrderStatus next) {
        return next().contains(next);
    }

    private Set<OrderStatus> next() {
        return switch (this) {
            case AWAITING_PAYMENT -> EnumSet.of(PAID, EXPIRED, CANCELLED);
            case PAID -> EnumSet.of(BRIEF_RECEIVED, CANCELLED);
            case BRIEF_RECEIVED, CHANGES_REQUESTED -> EnumSet.of(IN_DESIGN, CANCELLED);
            case IN_DESIGN -> EnumSet.of(DRAFT_READY, CANCELLED);
            case DRAFT_READY -> EnumSet.of(CHANGES_REQUESTED, APPROVED, CANCELLED);
            case APPROVED -> EnumSet.of(DELIVERED, CANCELLED);
            case DELIVERED, EXPIRED, CANCELLED -> EnumSet.noneOf(OrderStatus.class);
        };
    }
}
