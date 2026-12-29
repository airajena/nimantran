package in.nimantran.support;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Answers like Razorpay's API, so the real client is tested, including its errors. */
public class FakeRazorpay {
    private final JsonMapper json = new JsonMapper();
    private final HttpServer server;
    private final Map<String, List<Map<String, Object>>> payments = new ConcurrentHashMap<>();
    private final Map<String, List<Map<String, Object>>> refunds = new ConcurrentHashMap<>();
    public final Map<String, JsonNode> orders = new ConcurrentHashMap<>();
    /** Zero answers normally. -1 does the work and then breaks the connection. */
    public volatile int answerWith;

    public FakeRazorpay() throws IOException {
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/v1/", this::answer);
        server.start();
    }

    public String url() {
        return "http://localhost:" + server.getAddress().getPort();
    }

    public String capture(String orderId, long paise, String currency) {
        String id = "pay_" + UUID.randomUUID().toString().substring(0, 14);
        payments.computeIfAbsent(orderId, o -> new ArrayList<>()).add(payment(id, orderId, paise, currency));
        return id;
    }

    public static Map<String, Object> payment(String id, String orderId, long paise, String currency) {
        return Map.of("id", id, "entity", "payment", "order_id", orderId, "status", "captured", "amount", paise, "currency", currency, "method", "upi", "email", "someone@example.com");
    }

    private void answer(HttpExchange call) throws IOException {
        String path = call.getRequestURI().getPath();
        byte[] body = call.getRequestBody().readAllBytes();
        if (answerWith > 0) {
            send(call, answerWith, Map.of("error", Map.of("code", "BAD_REQUEST_ERROR")));
            return;
        }
        Object result;
        if (path.equals("/v1/orders")) {
            String id = "order_" + UUID.randomUUID().toString().substring(0, 14);
            orders.put(id, json.readTree(body));
            result = Map.of("id", id, "status", "created");
        } else if (path.startsWith("/v1/orders/")) {
            result = Map.of("items", payments.getOrDefault(path.split("/")[3], List.of()));
        } else if (path.endsWith("/refund")) {
            JsonNode asked = json.readTree(body);
            Map<String, Object> refund = new LinkedHashMap<>(Map.of("id", "rfnd_" + UUID.randomUUID().toString().substring(0, 14), "status", "pending", "amount", asked.path("amount").asLong(), "notes", Map.of("refund", asked.path("notes").path("refund").asString())));
            refunds.computeIfAbsent(path.split("/")[3], p -> new ArrayList<>()).add(refund);
            result = refund;
        } else {
            result = Map.of("items", refunds.getOrDefault(path.split("/")[3], List.of()));
        }
        if (answerWith == -1) call.close();
        else send(call, 200, result);
    }

    public int refundCount(String paymentId) {
        return refunds.getOrDefault(paymentId, List.of()).size();
    }

    private void send(HttpExchange call, int status, Object body) throws IOException {
        byte[] bytes = json.writeValueAsBytes(body);
        call.getResponseHeaders().add("Content-Type", "application/json");
        call.sendResponseHeaders(status, bytes.length);
        call.getResponseBody().write(bytes);
        call.close();
    }
}
