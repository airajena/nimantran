package in.nimantran.payment;

import in.nimantran.ordering.OrderStatus;
import in.nimantran.ordering.OrderSummary;
import in.nimantran.ordering.Orders;
import in.nimantran.payment.PaymentGateway.GatewayPayment;
import in.nimantran.shared.Problem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class Payments {
    /** What the browser needs to open the payment window. */
    record Checkout(String keyId, String gatewayOrderId, long amountPaise, String currency, String reference, boolean simulated) {}

    public record PaymentView(String razorpayPaymentId, long amountPaise, String currency, String method, Instant capturedAt) {}

    private static final Logger log = LoggerFactory.getLogger(Payments.class);
    /** Razorpay can still capture a slow payment three days later, so we keep asking a little longer than that. */
    private static final Duration UNPAID_LIFETIME = Duration.ofHours(48), KEEP_ASKING = Duration.ofDays(5);
    private final PaymentRequests requests;
    private final Captures captures;
    private final PaymentGateway gateway;
    private final Orders orders;
    private final TransactionTemplate transaction;
    private final JdbcClient db;
    private final Clock clock;

    Payments(PaymentRequests requests, Captures captures, PaymentGateway gateway, Orders orders, TransactionTemplate transaction, JdbcClient db, Clock clock) {
        this.requests = requests;
        this.captures = captures;
        this.gateway = gateway;
        this.orders = orders;
        this.transaction = transaction;
        this.db = db;
        this.clock = clock;
    }

    /** Can be called again after a failed or closed payment. It always continues with the same request. */
    Checkout start(UUID orderId) {
        OrderSummary order = orders.get(orderId);
        if (order.status() != OrderStatus.AWAITING_PAYMENT) throw Problem.conflict("NOT_WAITING_FOR_PAYMENT", "This order is not waiting for a payment.");
        String gatewayOrder = request(order).gatewayOrderId();
        if (gatewayOrder == null) {
            String created;
            try {
                created = gateway.createOrder(order.price(), order.reference());
            } catch (RuntimeException e) {
                log.warn("Razorpay did not open a payment: {}", e.getClass().getSimpleName());
                throw unreachable();
            }
            gatewayOrder = transaction.execute(tx -> {
                PaymentRequest request = requests.lockByOrder(orderId).orElseThrow();
                request.openedAs(created);
                return request.gatewayOrderId();
            });
        }
        return new Checkout(gateway.publicKey(), gatewayOrder, order.price().paise(), order.price().currency(), order.reference(), gateway.simulated());
    }

    private PaymentRequest request(OrderSummary order) {
        return requests.findByOrderPublicId(order.id()).orElseGet(() -> {
            try {
                return requests.saveAndFlush(new PaymentRequest(order.id(), order.price(), clock.instant()));
            } catch (DataIntegrityViolationException e) {
                return requests.findByOrderPublicId(order.id()).orElseThrow(() -> e);
            }
        });
    }

    /**
     * The browser says it has paid. A right signature only makes us ask Razorpay now instead of waiting for the webhook.
     *
     * @return whether the order is paid already
     */
    boolean confirm(UUID orderId, String paymentId, String signature) {
        PaymentRequest request = requests.findByOrderPublicId(orderId).filter(r -> r.gatewayOrderId() != null).orElseThrow(Payments::notGenuine);
        if (!gateway.isGenuineCheckout(request.gatewayOrderId(), paymentId, signature)) throw notGenuine();
        return check(request);
    }

    /** @return whether the order is paid. False can also mean that Razorpay did not answer */
    boolean check(PaymentRequest request) {
        try {
            applyAll(request);
        } catch (RuntimeException e) {
            log.warn("Razorpay could not be asked about a payment: {}", e.getClass().getSimpleName());
        }
        return requests.findByOrderPublicId(request.orderId()).orElseThrow().isPaid();
    }

    private void applyAll(PaymentRequest request) {
        gateway.paymentsOf(request.gatewayOrderId()).stream().filter(GatewayPayment::captured).forEach(captures::apply);
    }

    /** For webhooks that never arrive. */
    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT10M")
    void askAboutOpenPayments() {
        Instant now = clock.instant();
        for (PaymentRequest request : requests.waiting(now.minus(KEEP_ASKING), now.minus(Duration.ofMinutes(2)), Limit.of(50))) {
            check(request);
            transaction.executeWithoutResult(tx -> requests.lockByOrder(request.orderId()).orElseThrow().checked(clock.instant()));
        }
    }

    /** An order expires only after Razorpay has said that nothing was paid. Without an answer it waits for the next round. */
    @Scheduled(initialDelayString = "PT2M", fixedDelayString = "PT30M")
    void expireUnpaidOrders() {
        for (UUID orderId : orders.unpaidSince(clock.instant().minus(UNPAID_LIFETIME), 50)) {
            try {
                requests.findByOrderPublicId(orderId).filter(r -> r.gatewayOrderId() != null).ifPresent(this::applyAll);
                if (orders.get(orderId).status() == OrderStatus.AWAITING_PAYMENT) orders.move(orderId, OrderStatus.EXPIRED, "system");
            } catch (RuntimeException e) {
                log.warn("An unpaid order could not be closed yet: {}", e.getClass().getSimpleName());
            }
        }
    }

    @Scheduled(cron = "0 45 3 * * *", zone = "Asia/Kolkata")
    void forgetRawEvents() {
        db.sql("update payment_event set raw_body = null where raw_body is not null and outcome is not null and received_at < ?").params(Timestamp.from(clock.instant().minus(Duration.ofDays(90)))).update();
    }

    public PaymentView of(UUID orderId) {
        return db.sql("select p.razorpay_payment_id, p.amount_paise, p.currency, p.method, p.captured_at from payment p join payment_request r on r.id = p.payment_request_id where r.order_public_id = ?").params(orderId)
                .query((row, n) -> new PaymentView(row.getString(1), row.getLong(2), row.getString(3), row.getString(4), row.getTimestamp(5).toInstant())).optional().orElse(null);
    }

    private static Problem notGenuine() {
        return Problem.invalid("PAYMENT_NOT_CONFIRMED", "We could not confirm this payment. If money was taken, we will email you as soon as it arrives.");
    }

    private static Problem unreachable() {
        return new Problem(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_UNAVAILABLE", "The payment window could not be opened. No money was taken. Try again in a minute.");
    }
}
