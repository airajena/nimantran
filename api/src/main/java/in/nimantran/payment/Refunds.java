package in.nimantran.payment;

import in.nimantran.access.AuditLog;
import in.nimantran.access.Staff;
import in.nimantran.access.StaffAccounts;
import in.nimantran.ordering.Orders;
import in.nimantran.payment.PaymentGateway.GatewayRefund;
import in.nimantran.shared.Money;
import in.nimantran.shared.Problem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Money that goes back. It can never be more than what was captured. */
@Service
public class Refunds {
    public record RefundView(UUID id, long amountPaise, String reason, RefundStatus status, Instant askedAt) {}

    private record Captured(long id, String razorpayPaymentId, Money amount) {}

    private static final Logger log = LoggerFactory.getLogger(Refunds.class);
    private final JdbcClient db;
    private final PaymentGateway gateway;
    private final Orders orders;
    private final StaffAccounts staff;
    private final AuditLog audit;
    private final TransactionTemplate transaction;
    private final Clock clock;

    Refunds(JdbcClient db, PaymentGateway gateway, Orders orders, StaffAccounts staff, AuditLog audit, TransactionTemplate transaction, Clock clock) {
        this.db = db;
        this.gateway = gateway;
        this.orders = orders;
        this.staff = staff;
        this.audit = audit;
        this.transaction = transaction;
        this.clock = clock;
    }

    /** First our own record, then Razorpay, then the result. A crash in between leaves a refund marked ASKED, never a lost one. */
    RefundView refund(String reference, long paise, String reason, UUID key, String code, Staff owner) {
        UUID orderId = orders.byReference(reference).id();
        Optional<RefundView> earlier = byKey(orderId, key);
        if (earlier.isPresent()) return earlier.get();
        staff.confirm(owner, code);
        return record(reference, orderId, paise, reason, key, owner);
    }

    RefundView record(String reference, UUID orderId, long paise, String reason, UUID key, Staff owner) {
        UUID id = UUID.randomUUID();
        Captured payment;
        try {
            payment = transaction.execute(tx -> ask(orderId, id, key, paise, reason, reference, owner));
        } catch (DataIntegrityViolationException e) {
            return byKey(orderId, key).orElseThrow(() -> e);
        }
        send(id, payment.razorpayPaymentId(), new Money(paise, payment.amount().currency()));
        return byKey(orderId, key).orElseThrow();
    }

    private Captured ask(UUID orderId, UUID id, UUID key, long paise, String reason, String reference, Staff owner) {
        // The lock makes two refunds at the same moment wait for each other.
        Captured payment = db.sql("select p.id, p.razorpay_payment_id, p.amount_paise, p.currency from payment p join payment_request r on r.id = p.payment_request_id where r.order_public_id = ? for update of p").params(orderId)
                .query((row, n) -> new Captured(row.getLong(1), row.getString(2), new Money(row.getLong(3), row.getString(4)))).optional().orElseThrow(() -> Problem.conflict("NOTHING_PAID", "Nothing was paid for this order."));
        long given = db.sql("select coalesce(sum(amount_paise), 0) from refund where payment_id = ? and status <> 'FAILED'").params(payment.id()).query(Long.class).single();
        if (paise > payment.amount().paise() - given) throw Problem.invalid("REFUND_TOO_LARGE", "A refund cannot be more than what is left of the payment.");
        db.sql("insert into refund (public_id, payment_id, idempotency_key, amount_paise, reason, status, requested_by, requested_at, version) values (?, ?, ?, ?, ?, 'ASKED', ?, ?, 0)")
                .params(id, payment.id(), key, paise, reason.trim(), owner.getName(), Timestamp.from(clock.instant())).update();
        audit.record(owner, "REFUND", reference, paise + " paise");
        return payment;
    }

    private void send(UUID id, String paymentId, Money amount) {
        try {
            save(id, gateway.refund(paymentId, amount, id));
        } catch (PaymentGateway.Refused e) {
            db.sql("update refund set status = 'FAILED', version = version + 1 where public_id = ? and status = 'ASKED'").params(id).update();
        } catch (RuntimeException e) {
            log.warn("The result of a refund is not known yet: {}", e.getClass().getSimpleName());
        }
    }

    /** News from the webhook. @return false when the refund was not made here, for example in Razorpay's dashboard */
    @Transactional
    boolean update(GatewayRefund news) {
        UUID id;
        try {
            id = UUID.fromString(news.ourId());
        } catch (IllegalArgumentException e) {
            return false;
        }
        return db.sql("select count(*) from refund where public_id = ?").params(id).query(Integer.class).single() > 0 && save(id, news);
    }

    /** PROCESSED and FAILED are final, so late news cannot turn them back. */
    private boolean save(UUID id, GatewayRefund news) {
        db.sql("update refund set razorpay_refund_id = ?, status = ?, version = version + 1 where public_id = ? and status in ('ASKED', 'PENDING')").params(news.id(), news.status().name(), id).update();
        return true;
    }

    /** Finds out what became of refunds without a final answer. */
    @Scheduled(initialDelayString = "PT3M", fixedDelayString = "PT15M")
    void askAboutOpenRefunds() {
        record Open(UUID id, String paymentId, RefundStatus status, Instant askedAt) {}
        Instant now = clock.instant();
        List<Open> open = db.sql("select f.public_id, p.razorpay_payment_id, f.status, f.requested_at from refund f join payment p on p.id = f.payment_id where f.status in ('ASKED', 'PENDING') and f.requested_at < ? order by f.id limit 50")
                .params(Timestamp.from(now.minus(Duration.ofMinutes(5)))).query((row, n) -> new Open(row.getObject(1, UUID.class), row.getString(2), RefundStatus.valueOf(row.getString(3)), row.getTimestamp(4).toInstant())).list();
        for (Open refund : open) {
            try {
                Optional<GatewayRefund> known = gateway.refundsOf(refund.paymentId()).stream().filter(r -> r.ourId().equals(refund.id().toString())).findFirst();
                if (known.isPresent()) save(refund.id(), known.get());
                else if (refund.status() == RefundStatus.ASKED && refund.askedAt().isBefore(now.minus(Duration.ofMinutes(30)))) db.sql("update refund set status = 'FAILED', version = version + 1 where public_id = ? and status = 'ASKED'").params(refund.id()).update();
            } catch (RuntimeException e) {
                log.warn("Razorpay could not be asked about a refund: {}", e.getClass().getSimpleName());
            }
        }
    }

    public List<RefundView> of(UUID orderId) {
        return db.sql("select f.public_id, f.amount_paise, f.reason, f.status, f.requested_at from refund f join payment p on p.id = f.payment_id join payment_request r on r.id = p.payment_request_id where r.order_public_id = ? order by f.id").params(orderId).query(Refunds::view).list();
    }

    private Optional<RefundView> byKey(UUID orderId, UUID key) {
        return db.sql("select f.public_id, f.amount_paise, f.reason, f.status, f.requested_at from refund f join payment p on p.id = f.payment_id join payment_request r on r.id = p.payment_request_id where f.idempotency_key = ? and r.order_public_id = ?").params(key, orderId).query(Refunds::view).optional();
    }

    private static RefundView view(java.sql.ResultSet row, int n) throws java.sql.SQLException {
        return new RefundView(row.getObject(1, UUID.class), row.getLong(2), row.getString(3), RefundStatus.valueOf(row.getString(4)), row.getTimestamp(5).toInstant());
    }
}
