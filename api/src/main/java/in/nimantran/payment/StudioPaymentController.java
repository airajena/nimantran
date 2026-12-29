package in.nimantran.payment;

import in.nimantran.access.AuditLog;
import in.nimantran.access.Staff;
import in.nimantran.shared.Problem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Money decisions belong to the owner. */
@RestController
@RequestMapping("/api/studio")
@PreAuthorize("hasRole('OWNER')")
class StudioPaymentController {
    /** @param code a fresh code from the authenticator app */
    record NewRefund(@Positive long amountPaise, @NotBlank(message = "Write a reason. It goes into the record.") @Size(max = 500) String reason, @NotBlank @Pattern(regexp = "\\d{6}", message = "The code has six numbers.") String code) {}

    record Review(UUID id, String problem, String razorpayPaymentId, String razorpayOrderId, long amountPaise, String currency, Instant noticedAt) {}

    record Resolution(@NotBlank @Size(max = 500) String note) {}

    private final Refunds refunds;
    private final JdbcClient db;
    private final AuditLog audit;
    private final Clock clock;

    StudioPaymentController(Refunds refunds, JdbcClient db, AuditLog audit, Clock clock) {
        this.refunds = refunds;
        this.db = db;
        this.audit = audit;
        this.clock = clock;
    }

    @PostMapping("/orders/{reference}/refunds")
    Refunds.RefundView refund(@PathVariable String reference, @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody NewRefund refund, @AuthenticationPrincipal Staff owner) {
        return refunds.refund(reference, refund.amountPaise(), refund.reason(), key, refund.code(), owner);
    }

    /** Payments that did not fit an order. At most fifty, the oldest first. */
    @GetMapping("/payment-reviews")
    List<Review> reviews() {
        return db.sql("select public_id, problem, razorpay_payment_id, razorpay_order_id, amount_paise, currency, noticed_at from payment_review where resolved_at is null order by id limit 50")
                .query((row, n) -> new Review(row.getObject(1, UUID.class), row.getString(2), row.getString(3), row.getString(4), row.getLong(5), row.getString(6), row.getTimestamp(7).toInstant())).list();
    }

    @PostMapping("/payment-reviews/{id}/resolution")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void resolve(@PathVariable UUID id, @Valid @RequestBody Resolution resolution, @AuthenticationPrincipal Staff owner) {
        int changed = db.sql("update payment_review set resolution = ?, resolved_by = ?, resolved_at = ? where public_id = ? and resolved_at is null").params(resolution.note(), owner.getName(), Timestamp.from(clock.instant()), id).update();
        if (changed == 0) throw Problem.notFound("There is no such open payment problem.");
        audit.record(owner, "RESOLVE_PAYMENT_REVIEW", id.toString(), null);
    }
}
