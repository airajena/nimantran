package in.nimantran.payment;

import in.nimantran.shared.Money;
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
import java.util.UUID;

/** The full amount we ask for one order. */
@Entity
class PaymentRequest {
    enum Status { PENDING, PAID }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private UUID orderPublicId;
    private long amountPaise;
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 3)
    private String currency;
    @Enumerated(EnumType.STRING)
    private Status status;
    private String razorpayOrderId;
    private Instant createdAt;
    private Instant lastCheckedAt;
    @Version
    private int version;

    protected PaymentRequest() {}

    PaymentRequest(UUID orderId, Money amount, Instant now) {
        this.orderPublicId = orderId;
        this.amountPaise = amount.paise();
        this.currency = amount.currency();
        this.status = Status.PENDING;
        this.createdAt = now;
    }

    /** Keeps the first one when two windows ask at the same moment. */
    void openedAs(String gatewayOrderId) {
        if (razorpayOrderId == null) razorpayOrderId = gatewayOrderId;
    }

    void paid() {
        status = Status.PAID;
    }

    void checked(Instant now) {
        lastCheckedAt = now;
    }

    boolean isPaid() {
        return status == Status.PAID;
    }

    Money amount() {
        return new Money(amountPaise, currency);
    }

    Long id() {
        return id;
    }

    UUID orderId() {
        return orderPublicId;
    }

    String gatewayOrderId() {
        return razorpayOrderId;
    }
}
