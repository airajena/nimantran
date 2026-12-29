package in.nimantran.payment;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.Optional;

/** Saves what Razorpay sends, and works on it afterwards. Events can come twice, late or in any order. */
@Service
class PaymentEvents {
    private final JdbcClient db;
    private final JsonMapper json;
    private final Clock clock;
    private final ApplicationEventPublisher events;
    private final Captures captures;
    private final Refunds refunds;

    PaymentEvents(JdbcClient db, JsonMapper json, Clock clock, ApplicationEventPublisher events, Captures captures, Refunds refunds) {
        this.db = db;
        this.json = json;
        this.clock = clock;
        this.events = events;
        this.captures = captures;
        this.refunds = refunds;
    }

    @Transactional
    void store(String eventId, byte[] body) {
        String text = new String(body, StandardCharsets.UTF_8);
        String type = json.readTree(text).path("event").asString("unknown");
        Optional<Long> id = db.sql("insert into payment_event (razorpay_event_id, type, raw_body, received_at) values (?, ?, ?, ?) on conflict (razorpay_event_id) do nothing returning id")
                .params(eventId, type, text, Timestamp.from(clock.instant())).query(Long.class).optional();
        id.ifPresent(stored -> events.publishEvent(new PaymentEventStored(stored)));
    }

    @ApplicationModuleListener
    void work(PaymentEventStored event) {
        String body = db.sql("select raw_body from payment_event where id = ? and outcome is null").params(event.id()).query(String.class).optional().orElse(null);
        if (body == null) return;
        db.sql("update payment_event set outcome = ? where id = ?").params(outcome(json.readTree(body)), event.id()).update();
    }

    private String outcome(JsonNode message) {
        JsonNode payload = message.path("payload");
        return switch (message.path("event").asString("")) {
            // Two events describe the same capture. Whichever comes first does the work.
            case "payment.captured", "order.paid" -> {
                PaymentGateway.GatewayPayment payment = RazorpayGateway.payment(payload.path("payment").path("entity"));
                yield payment.captured() ? captures.apply(payment) : "NOT_CAPTURED";
            }
            case "refund.created", "refund.processed", "refund.failed" -> refunds.update(RazorpayGateway.refund(payload.path("refund").path("entity"))) ? "REFUND_UPDATED" : "UNKNOWN_REFUND";
            default -> "IGNORED";
        };
    }
}
