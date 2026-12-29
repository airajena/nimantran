package in.nimantran.ordering;

import in.nimantran.shared.Money;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** What other modules may know about an order. */
public record OrderSummary(UUID id, String reference, OrderStatus status, String productSlug, String productName, String designSlug, String designName, String colour, Money price,
                           int draftWorkingDays, int changeRounds, int roundsLeft, String customerName, String email, String whatsapp, LocalDate eventDate, Instant placedAt, LocalDate draftDue, Instant approvedAt) {}
