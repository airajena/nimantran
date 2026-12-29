package in.nimantran;

import in.nimantran.payment.PaymentJobs;
import in.nimantran.shared.Tokens;
import in.nimantran.support.Browser;
import in.nimantran.support.FakeRazorpay;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class PaymentTest extends ApiTest {
    @Autowired
    PaymentJobs jobs;

    private static Map<String, Object> confirmation(String gatewayOrder, String payment) {
        return Map.of("razorpayPaymentId", payment, "razorpaySignature", Tokens.hmacSha256((gatewayOrder + "|" + payment).getBytes(StandardCharsets.UTF_8), "key-secret-for-tests"));
    }

    private String outcomeOf(String eventId) {
        eventually(() -> count("select count(*) from payment_event where razorpay_event_id = ? and outcome is not null", eventId) == 1);
        return db.sql("select outcome from payment_event where razorpay_event_id = ?").params(eventId).query(String.class).single();
    }

    private String send(String type, String payment, String gatewayOrder, long paise, String currency) {
        String event = UUID.randomUUID().toString();
        assertThat(webhook(event, Map.of("event", type, "payload", Map.of("payment", Map.of("entity", FakeRazorpay.payment(payment, gatewayOrder, paise, currency))))).status()).isEqualTo(200);
        return outcomeOf(event);
    }

    @Test
    void razorpayIsAskedForTheFullPriceWithAutomaticCapture() {
        Placed order = place();
        String gatewayOrder = startPayment(order);
        var asked = RAZORPAY.orders.get(gatewayOrder);
        assertThat(asked.path("amount").asLong()).isEqualTo(79900);
        assertThat(asked.path("currency").asString()).isEqualTo("INR");
        assertThat(asked.path("receipt").asString()).isEqualTo(order.reference());
        assertThat(asked.path("payment").path("capture").asString()).isEqualTo("automatic");
        assertThat(startPayment(order)).as("trying again continues the same payment").isEqualTo(gatewayOrder);
    }

    @Test
    void aDoubleTapOnPayOpensOnePayment() {
        Placed order = place();
        List<String> opened = IntStream.range(0, 5).mapToObj(i -> CompletableFuture.supplyAsync(() -> startPayment(order))).toList().stream().map(CompletableFuture::join).distinct().toList();
        assertThat(opened).hasSize(1);
    }

    @Test
    void aForgedWebhookChangesNothing() {
        Placed order = place();
        String gatewayOrder = startPayment(order);
        int before = count("select count(*) from payment_event");
        String body = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_x\",\"order_id\":\"" + gatewayOrder + "\",\"status\":\"captured\",\"amount\":79900,\"currency\":\"INR\"}}}}";
        Browser forger = browser();
        for (Map<String, String> headers : List.of(Map.of("x-razorpay-event-id", "e1"), Map.of("X-Razorpay-Signature", "0".repeat(64)), Map.of("X-Razorpay-Signature", Tokens.hmacSha256((body + " ").getBytes(StandardCharsets.UTF_8), "webhook-secret-for-tests")))) {
            assertThat(forger.send("POST", "/api/payments/webhook", body, headers).code()).isEqualTo("BAD_SIGNATURE");
        }
        assertThat(count("select count(*) from payment_event")).isEqualTo(before);
        assertThat(status(order)).isEqualTo("AWAITING_PAYMENT");
    }

    @Test
    void aForgedOrEarlyConfirmationDoesNotPay() {
        Placed order = place();
        assertThat(order.browser().post("/api/my-order/payment/confirmation", confirmation("order_x", "pay_x")).code()).isEqualTo("PAYMENT_NOT_CONFIRMED");
        String gatewayOrder = startPayment(order);
        assertThat(order.browser().post("/api/my-order/payment/confirmation", Map.of("razorpayPaymentId", "pay_x", "razorpaySignature", "0".repeat(64))).code()).isEqualTo("PAYMENT_NOT_CONFIRMED");
        // A right signature without captured money is still only a hint.
        assertThat(order.browser().post("/api/my-order/payment/confirmation", confirmation(gatewayOrder, "pay_y")).body().path("paid").asBoolean()).isFalse();
        assertThat(status(order)).isEqualTo("AWAITING_PAYMENT");
    }

    @Test
    void theConfirmationCanComeBeforeTheWebhook() {
        Placed order = place();
        String gatewayOrder = startPayment(order), payment = RAZORPAY.capture(gatewayOrder, 79900, "INR");
        assertThat(order.browser().post("/api/my-order/payment/confirmation", confirmation(gatewayOrder, payment)).body().path("paid").asBoolean()).isTrue();
        assertThat(status(order)).isEqualTo("PAID");
        assertThat(send("payment.captured", payment, gatewayOrder, 79900, "INR")).isEqualTo("ALREADY_APPLIED");
        assertThat(order.browser().get("/api/my-order").body().path("payment").path("razorpayPaymentId").asString()).isEqualTo(payment);
    }

    @Test
    void theWebhookCanComeBeforeTheConfirmation() {
        Placed order = place();
        String gatewayOrder = startPayment(order), payment = RAZORPAY.capture(gatewayOrder, 79900, "INR");
        assertThat(send("order.paid", payment, gatewayOrder, 79900, "INR")).isEqualTo("APPLIED");
        assertThat(order.browser().post("/api/my-order/payment/confirmation", confirmation(gatewayOrder, payment)).body().path("paid").asBoolean()).isTrue();
        assertThat(count("select count(*) from payment where razorpay_payment_id = ?", payment)).isOne();
    }

    @Test
    void twoEventsAndAReplayPayOnce() {
        Placed order = place();
        String gatewayOrder = startPayment(order), payment = RAZORPAY.capture(gatewayOrder, 79900, "INR"), event = UUID.randomUUID().toString();
        Map<String, Object> message = Map.of("event", "payment.captured", "payload", Map.of("payment", Map.of("entity", FakeRazorpay.payment(payment, gatewayOrder, 79900, "INR"))));
        List<Integer> answers = IntStream.range(0, 4).mapToObj(i -> CompletableFuture.supplyAsync(() -> webhook(event, message).status())).toList().stream().map(CompletableFuture::join).toList();
        assertThat(answers).containsOnly(200);
        assertThat(count("select count(*) from payment_event where razorpay_event_id = ?", event)).isOne();
        assertThat(outcomeOf(event)).isEqualTo("APPLIED");
        assertThat(send("order.paid", payment, gatewayOrder, 79900, "INR")).isEqualTo("ALREADY_APPLIED");
        assertThat(count("select count(*) from order_status_change s join customer_order o on o.id = s.order_id where o.reference = ?", order.reference())).isOne();
    }

    @Test
    void aPaymentThatDoesNotFitGoesToAPerson() {
        Placed order = place();
        String gatewayOrder = startPayment(order);
        assertThat(send("payment.captured", "pay_less" + UUID.randomUUID(), gatewayOrder, 100, "INR")).isEqualTo("REVIEW_WRONG_AMOUNT");
        assertThat(send("payment.captured", "pay_usd" + UUID.randomUUID(), gatewayOrder, 79900, "USD")).isEqualTo("REVIEW_WRONG_AMOUNT");
        assertThat(send("payment.captured", "pay_lost" + UUID.randomUUID(), "order_unknown", 79900, "INR")).isEqualTo("REVIEW_UNKNOWN_ORDER");
        assertThat(status(order)).isEqualTo("AWAITING_PAYMENT");
        assertThat(send("payment.captured", "pay_one" + UUID.randomUUID(), gatewayOrder, 79900, "INR")).isEqualTo("APPLIED");
        assertThat(send("payment.captured", "pay_two" + UUID.randomUUID(), gatewayOrder, 79900, "INR")).isEqualTo("REVIEW_PAID_TWICE");

        Browser owner = staff.signIn(staff.owner(), port);
        var reviews = owner.get("/api/studio/payment-reviews").body();
        assertThat(reviews.size()).isGreaterThanOrEqualTo(4);
        String path = "/api/studio/payment-reviews/" + reviews.get(0).path("id").asString() + "/resolution";
        assertThat(owner.post(path, Map.of("note", "Returned in the dashboard")).status()).isEqualTo(204);
        assertThat(owner.post(path, Map.of("note", "Again")).status()).isEqualTo(404);
        assertThat(staff.signIn(staff.designer(), port).get("/api/studio/payment-reviews").code()).isEqualTo("NOT_ALLOWED");
    }

    @Test
    void aFailedPaymentAfterASuccessIsIgnored() {
        Placed order = paid();
        String gatewayOrder = db.sql("select razorpay_order_id from payment_request r join customer_order o on o.public_id = r.order_public_id where o.reference = ?").params(order.reference()).query(String.class).single();
        assertThat(send("payment.failed", "pay_old", gatewayOrder, 79900, "INR")).isEqualTo("IGNORED");
        assertThat(status(order)).isEqualTo("PAID");
    }

    @Test
    void theRegularCheckFindsAPaymentWithoutAWebhook() {
        Placed order = place();
        RAZORPAY.capture(startPayment(order), 79900, "INR");
        clock.forward(Duration.ofMinutes(5));
        RAZORPAY.answerWith = 500;
        jobs.askAboutOpenPayments();
        assertThat(status(order)).isEqualTo("AWAITING_PAYMENT");
        RAZORPAY.answerWith = 0;
        jobs.askAboutOpenPayments();
        assertThat(status(order)).isEqualTo("PAID");
    }

    @Test
    void anOrderExpiresOnlyWhenRazorpaySaysNothingWasPaid() {
        Placed unpaid = place(), late = place(), unknown = place();
        startPayment(unpaid);
        String lateOrder = startPayment(late);
        startPayment(unknown);
        clock.forward(Duration.ofHours(47));
        jobs.expireUnpaidOrders();
        assertThat(status(unpaid)).isEqualTo("AWAITING_PAYMENT");
        clock.forward(Duration.ofHours(2));
        RAZORPAY.answerWith = 500;
        jobs.expireUnpaidOrders();
        assertThat(status(unknown)).isEqualTo("AWAITING_PAYMENT");
        RAZORPAY.answerWith = 0;
        String payment = RAZORPAY.capture(lateOrder, 79900, "INR");
        jobs.expireUnpaidOrders();
        assertThat(status(unpaid)).isEqualTo("EXPIRED");
        assertThat(status(late)).isEqualTo("PAID");
        // Money for a closed order never opens it again by itself.
        String closed = db.sql("select razorpay_order_id from payment_request r join customer_order o on o.public_id = r.order_public_id where o.reference = ?").params(unpaid.reference()).query(String.class).single();
        assertThat(send("payment.captured", payment + "x", closed, 79900, "INR")).isEqualTo("REVIEW_ORDER_CLOSED");
        assertThat(status(unpaid)).isEqualTo("EXPIRED");
    }

    @Test
    void whenRazorpayIsDownTheOrderStays() {
        Placed order = place();
        RAZORPAY.answerWith = 503;
        assertThat(order.browser().post("/api/my-order/payment", null).code()).isEqualTo("PAYMENT_UNAVAILABLE");
        RAZORPAY.answerWith = 0;
        assertThat(startPayment(order)).startsWith("order_");
    }

    @Test
    void refundsNeedTheOwnerAReasonAndAFreshCode() {
        Placed order = paid();
        String path = "/api/studio/orders/" + order.reference() + "/refunds";
        var designer = staff.designer();
        assertThat(staff.signIn(designer, port).send("POST", path, Map.of("amountPaise", 100, "reason", "x", "code", staff.code(designer, 0)), key()).code()).isEqualTo("NOT_ALLOWED");
        assertThat(order.browser().send("POST", path, Map.of("amountPaise", 100, "reason", "x", "code", "123456"), key()).code()).isEqualTo("NOT_ALLOWED");
        var member = staff.owner();
        Browser owner = staff.signIn(member, port);
        assertThat(owner.send("POST", path, Map.of("amountPaise", 100, "reason", " ", "code", staff.code(member, 0)), key()).code()).isEqualTo("INVALID_FIELDS");
        assertThat(owner.send("POST", path, Map.of("amountPaise", 79901, "reason", "Too much", "code", staff.code(member, 0)), key()).code()).isEqualTo("REFUND_TOO_LARGE");
        assertThat(owner.send("POST", path, Map.of("amountPaise", 100, "reason", "Used code", "code", staff.code(member, 0)), key()).code()).isEqualTo("WRONG_CODE");
        var once = key();
        assertThat(owner.send("POST", path, Map.of("amountPaise", 50000, "reason", "Changed plans", "code", staff.code(member, 1)), once).body().path("status").asString()).isEqualTo("PENDING");
        assertThat(owner.send("POST", path, Map.of("amountPaise", 50000, "reason", "Changed plans", "code", "000000"), once).status()).as("the same tap twice is one refund").isEqualTo(200);
        assertThat(count("select count(*) from refund f join payment p on p.id = f.payment_id join payment_request r on r.id = p.payment_request_id join customer_order o on o.public_id = r.order_public_id where o.reference = ?", order.reference())).isOne();
        var seen = order.browser().get("/api/my-order").body().path("refunds").get(0);
        assertThat(seen.path("amountPaise").asLong()).isEqualTo(50000);
        assertThat(seen.has("reason")).isFalse();
        assertThat(count("select count(*) from audit_log where action = 'REFUND' and target = ?", order.reference())).isOne();
    }

    @Test
    void parallelRefundsCannotPassThePayment() {
        Placed order = paid();
        UUID orderId = db.sql("select public_id from customer_order where reference = ?").params(order.reference()).query(UUID.class).single();
        List<Boolean> made = IntStream.range(0, 4).mapToObj(i -> CompletableFuture.supplyAsync(() -> jobs.refundWithoutCode(order.reference(), orderId, 50000))).toList().stream().map(CompletableFuture::join).toList();
        assertThat(made.stream().filter(m -> m)).hasSize(1);
    }

    @Test
    void aRefundWithALostAnswerIsFoundAgain() {
        Placed order = paid();
        UUID orderId = db.sql("select public_id from customer_order where reference = ?").params(order.reference()).query(UUID.class).single();
        RAZORPAY.answerWith = -1;
        jobs.refundWithoutCode(order.reference(), orderId, 1000);
        RAZORPAY.answerWith = 0;
        String payment = order.browser().get("/api/my-order").body().path("payment").path("razorpayPaymentId").asString();
        assertThat(RAZORPAY.refundCount(payment)).isOne();
        assertThat(jobs.statusOfRefund(orderId)).isEqualTo("ASKED");
        clock.forward(Duration.ofMinutes(6));
        jobs.askAboutOpenRefunds();
        assertThat(jobs.statusOfRefund(orderId)).isEqualTo("PENDING");

        String ours = db.sql("select f.public_id::text from refund f join payment p on p.id = f.payment_id where p.razorpay_payment_id = ?").params(payment).query(String.class).single();
        for (String news : List.of("processed", "failed")) {
            String event = UUID.randomUUID().toString();
            webhook(event, Map.of("event", "refund." + news, "payload", Map.of("refund", Map.of("entity", Map.of("id", "rfnd_" + ours, "status", news, "notes", Map.of("refund", ours))))));
            assertThat(outcomeOf(event)).isEqualTo("REFUND_UPDATED");
        }
        assertThat(jobs.statusOfRefund(orderId)).as("a final result stays").isEqualTo("PROCESSED");
    }

    @Test
    void aRefusedRefundGivesTheMoneyFreeAgain() {
        Placed order = paid();
        UUID orderId = db.sql("select public_id from customer_order where reference = ?").params(order.reference()).query(UUID.class).single();
        RAZORPAY.answerWith = 400;
        jobs.refundWithoutCode(order.reference(), orderId, 79900);
        assertThat(jobs.statusOfRefund(orderId)).isEqualTo("FAILED");
        RAZORPAY.answerWith = 0;
        assertThat(jobs.refundWithoutCode(order.reference(), orderId, 79900)).isTrue();
    }
}
