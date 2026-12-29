package in.nimantran.ordering;

import in.nimantran.catalog.Catalogue;
import in.nimantran.shared.India;
import in.nimantran.shared.Money;
import in.nimantran.shared.Problem;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
class CustomerOrder {
    record Contact(String name, String email, String whatsapp) {}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private UUID publicId;
    private String reference;
    private UUID idempotencyKey;
    private String requestHash;
    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    // Copied from the catalogue when the order is placed. A trigger in the database keeps it that way.
    private String productSlug;
    private String productName;
    private String designSlug;
    private String designName;
    private String colour;
    private long pricePaise;
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 3)
    private String currency;
    private int draftWorkingDays;
    private int changeRounds;
    private int roundsUsed;
    private String customerName;
    private String email;
    private String whatsapp;
    private LocalDate eventDate;
    private Instant placedAt;
    private LocalDate draftDue;
    private Instant approvedAt;
    private Instant detailsErasedAt;
    @Version
    private int version;

    protected CustomerOrder() {}

    CustomerOrder(String reference, UUID idempotencyKey, String requestHash, Catalogue.Product product, Catalogue.Design design, String colour, Contact contact, LocalDate eventDate, Instant now) {
        this.publicId = UUID.randomUUID();
        this.reference = reference;
        this.idempotencyKey = idempotencyKey;
        this.requestHash = requestHash;
        this.status = OrderStatus.AWAITING_PAYMENT;
        this.productSlug = product.slug();
        this.productName = product.name();
        this.designSlug = design.slug();
        this.designName = design.name();
        this.colour = colour;
        this.pricePaise = product.price().paise();
        this.currency = product.price().currency();
        this.draftWorkingDays = product.draftWorkingDays();
        this.changeRounds = product.changeRounds();
        this.customerName = contact.name();
        this.email = contact.email();
        this.whatsapp = contact.whatsapp();
        this.eventDate = eventDate;
        this.placedAt = now;
    }

    /** @return where the order was before */
    OrderStatus move(OrderStatus to, Instant now) {
        if (!status.canBecome(to)) throw Problem.conflict("ORDER_MOVED_ON", "This order has moved on. Reload the page to see where it is.");
        switch (to) {
            case BRIEF_RECEIVED -> draftDue = India.addWorkingDays(now.atZone(India.ZONE).toLocalDate(), draftWorkingDays);
            case CHANGES_REQUESTED -> {
                if (roundsUsed >= changeRounds) throw Problem.conflict("NO_ROUNDS_LEFT", "There are no change rounds left on this order.");
                roundsUsed++;
            }
            case APPROVED -> approvedAt = now;
            default -> { }
        }
        OrderStatus from = status;
        status = to;
        return from;
    }

    boolean isSameRequest(String hash) {
        return requestHash.equals(hash);
    }

    void detailsErased(Instant now) {
        detailsErasedAt = now;
    }

    OrderSummary summary() {
        return new OrderSummary(publicId, reference, status, productSlug, productName, designSlug, designName, colour, new Money(pricePaise, currency), draftWorkingDays, changeRounds, changeRounds - roundsUsed,
                customerName, email, whatsapp, eventDate, placedAt, draftDue, approvedAt);
    }

    Long id() {
        return id;
    }

    UUID publicId() {
        return publicId;
    }

    OrderStatus status() {
        return status;
    }
}
