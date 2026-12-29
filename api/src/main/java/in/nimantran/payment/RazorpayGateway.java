package in.nimantran.payment;

import in.nimantran.shared.Money;
import in.nimantran.shared.Tokens;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Razorpay's Orders, Payments and Refunds API, version 1. */
class RazorpayGateway implements PaymentGateway {
    private final RazorpaySettings settings;
    private final RestClient http;

    RazorpayGateway(RazorpaySettings settings) {
        this.settings = settings;
        JdkClientHttpRequestFactory requests = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        requests.setReadTimeout(Duration.ofSeconds(15));
        this.http = RestClient.builder().requestFactory(requests).baseUrl(settings.baseUrl())
                .defaultHeaders(h -> h.setBasicAuth(settings.keyId(), settings.keySecret(), StandardCharsets.UTF_8))
                .defaultStatusHandler(HttpStatusCode::is4xxClientError, (request, response) -> {
                    // Too many requests, and a timeout on their side, say nothing about the request itself.
                    int status = response.getStatusCode().value();
                    if (status == 408 || status == 429) throw new IllegalStateException("Razorpay is busy: " + status);
                    throw new Refused();
                }).build();
    }

    @Override
    public boolean simulated() {
        return false;
    }

    @Override
    public String publicKey() {
        return settings.keyId();
    }

    @Override
    public String createOrder(Money amount, String reference) {
        // Asks for automatic capture here, so it does not depend on a setting in the dashboard.
        Map<String, Object> payment = Map.of("capture", "automatic", "capture_options", Map.of("automatic_expiry_period", 4320, "manual_expiry_period", 7200, "refund_speed", "normal"));
        return text(post("/v1/orders", Map.of("amount", amount.paise(), "currency", amount.currency(), "receipt", reference, "payment", payment)), "id");
    }

    @Override
    public List<PaymentGateway.GatewayPayment> paymentsOf(String gatewayOrderId) {
        List<GatewayPayment> payments = new ArrayList<>();
        for (JsonNode p : get("/v1/orders/{id}/payments", gatewayOrderId).path("items")) payments.add(payment(p));
        return payments;
    }

    @Override
    public GatewayRefund refund(String paymentId, Money amount, UUID ourId) {
        return refund(http.post().uri("/v1/payments/{id}/refund", paymentId).contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("amount", amount.paise(), "speed", "normal", "receipt", ourId.toString(), "notes", Map.of("refund", ourId.toString()))).retrieve().body(JsonNode.class));
    }

    @Override
    public List<GatewayRefund> refundsOf(String paymentId) {
        List<GatewayRefund> refunds = new ArrayList<>();
        for (JsonNode r : get("/v1/payments/{id}/refunds?count=100", paymentId).path("items")) refunds.add(refund(r));
        return refunds;
    }

    /** The order ID is the one we stored, not the one the browser sent. */
    @Override
    public boolean isGenuineCheckout(String gatewayOrderId, String paymentId, String signature) {
        return Tokens.same(Tokens.hmacSha256((gatewayOrderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8), settings.keySecret()), signature);
    }

    static GatewayPayment payment(JsonNode p) {
        return new GatewayPayment(text(p, "id"), p.path("order_id").asString(""), p.path("status").asString("").equals("captured"), new Money(p.path("amount").asLong(), text(p, "currency")), p.path("method").asString(null));
    }

    static GatewayRefund refund(JsonNode r) {
        RefundStatus status = switch (r.path("status").asString("")) {
            case "processed" -> RefundStatus.PROCESSED;
            case "failed" -> RefundStatus.FAILED;
            default -> RefundStatus.PENDING;
        };
        return new GatewayRefund(text(r, "id"), status, r.path("notes").path("refund").asString(""));
    }

    private JsonNode get(String path, String id) {
        return http.get().uri(path, id).retrieve().body(JsonNode.class);
    }

    private JsonNode post(String path, Object body) {
        return http.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(JsonNode.class);
    }

    private static String text(JsonNode node, String field) {
        String value = node.path(field).asString("");
        if (value.isEmpty()) throw new IllegalStateException("Razorpay left out " + field);
        return value;
    }
}
