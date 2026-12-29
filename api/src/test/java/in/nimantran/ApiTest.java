package in.nimantran;

import in.nimantran.access.TestStaff;
import in.nimantran.notification.MailJobs;
import in.nimantran.payment.PaymentJobs;
import in.nimantran.support.Browser;
import in.nimantran.support.Browser.Answer;
import in.nimantran.support.FakeRazorpay;
import in.nimantran.support.Mailbox;
import in.nimantran.support.TestClock;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.BooleanSupplier;

import static org.assertj.core.api.Assertions.assertThat;

/** The whole program on a real PostgreSQL, spoken to over HTTP. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import({ApiTest.Fakes.class, TestStaff.class, PaymentJobs.class, MailJobs.class})
public abstract class ApiTest {
    protected static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18-alpine");
    protected static final FakeRazorpay RAZORPAY;
    private static final LocalDate WEDDING = LocalDate.now().plusDays(120);

    static {
        POSTGRES.start();
        // The same two users as in compose.yaml: one owns the schema, one runs the shop.
        try (Connection db = DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword()); var sql = db.createStatement()) {
            sql.execute("create role nimantran_owner login password 'owner'; create role nimantran_app login password 'app'; alter database " + POSTGRES.getDatabaseName() + " owner to nimantran_owner");
            RAZORPAY = new FakeRazorpay();
        } catch (SQLException | IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void places(DynamicPropertyRegistry properties) {
        properties.add("DATABASE_URL", POSTGRES::getJdbcUrl);
        properties.add("DATABASE_USER", () -> "nimantran_app");
        properties.add("DATABASE_PASSWORD", () -> "app");
        properties.add("DATABASE_OWNER_USER", () -> "nimantran_owner");
        properties.add("DATABASE_OWNER_PASSWORD", () -> "owner");
        properties.add("nimantran.razorpay.base-url", RAZORPAY::url);
    }

    @TestConfiguration
    static class Fakes {
        @Bean
        @Primary
        TestClock testClock() {
            return new TestClock();
        }

        @Bean
        @Primary
        Mailbox mailbox() {
            return new Mailbox();
        }
    }

    @LocalServerPort
    protected int port;
    @Autowired
    protected JdbcClient db;
    @Autowired
    protected Mailbox mail;
    @Autowired
    protected TestClock clock;
    @Autowired
    protected TestStaff staff;

    @AfterEach
    void backToNormal() {
        clock.reset();
        mail.broken = false;
        RAZORPAY.answerWith = 0;
    }

    /** One customer, their order and the browser that has it open. */
    protected record Placed(Browser browser, String reference, String email) {}

    protected Browser browser() {
        return new Browser(port);
    }

    protected Map<String, Object> orderForm(String email) {
        return new HashMap<>(Map.of("productSlug", "function-cards", "designSlug", "rani", "colour", "emerald", "name", "Test Customer", "email", email, "whatsapp", "98765 43210", "eventDate", WEDDING.toString(), "noticeVersion", "2026-12"));
    }

    protected static Map<String, String> key() {
        return Map.of("Idempotency-Key", UUID.randomUUID().toString());
    }

    protected Placed place() {
        String email = UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        Browser browser = browser();
        Answer answer = browser.send("POST", "/api/orders", orderForm(email), key());
        assertThat(answer.status()).isEqualTo(201);
        return new Placed(browser, answer.body().path("reference").asString(), email);
    }

    protected String startPayment(Placed order) {
        Answer checkout = order.browser().post("/api/my-order/payment", null);
        assertThat(checkout.status()).isEqualTo(200);
        return checkout.body().path("gatewayOrderId").asString();
    }

    /** Pays the normal way: the money is captured, then the webhook arrives. */
    protected Placed paid() {
        Placed order = place();
        String gatewayOrder = startPayment(order);
        String payment = RAZORPAY.capture(gatewayOrder, 79900, "INR");
        assertThat(webhook("payment.captured", payment, gatewayOrder, 79900, "INR").status()).isEqualTo(200);
        eventually(() -> status(order).equals("PAID"));
        return order;
    }

    protected Answer webhook(String type, String payment, String gatewayOrder, long paise, String currency) {
        return webhook(UUID.randomUUID().toString(), Map.of("event", type, "payload", Map.of("payment", Map.of("entity", FakeRazorpay.payment(payment, gatewayOrder, paise, currency)))));
    }

    protected Answer webhook(String eventId, Map<String, Object> message) {
        String body = new tools.jackson.databind.json.JsonMapper().writeValueAsString(message);
        String signature = in.nimantran.shared.Tokens.hmacSha256(body.getBytes(StandardCharsets.UTF_8), "webhook-secret-for-tests");
        Browser razorpay = browser();
        razorpay.cookies.clear();
        return razorpay.send("POST", "/api/payments/webhook", body, Map.of("X-Razorpay-Signature", signature, "x-razorpay-event-id", eventId));
    }

    protected static Map<String, Object> finishedBrief() {
        return new HashMap<>(Map.ofEntries(Map.entry("one", "अनन्या"), Map.entry("two", "Rohan"), Map.entry("first", "one"), Map.entry("familyOne", ""), Map.entry("familyTwo", ""), Map.entry("familyOrder", "two"),
                Map.entry("functions", List.of(Map.of("id", "a", "name", "Sangeet", "date", "2027-02-11", "time", "19:00", "venue", "The courtyard", "address", "", "guestGroups", List.of("Family", "Friends")))),
                Map.entry("languages", List.of("English", "Hindi")), Map.entry("music", ""), Map.entry("wishes", "")));
    }

    protected Placed briefed() {
        Placed order = paid();
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief())).status()).isEqualTo(200);
        assertThat(order.browser().post("/api/my-order/brief/submission", Map.of("version", 1)).status()).isEqualTo(200);
        return order;
    }

    protected Placed drafted(Browser studio) {
        Placed order = briefed();
        assertThat(studio.post("/api/studio/orders/" + order.reference() + "/start", null).status()).isEqualTo(204);
        assertThat(sendDraft(studio, order).status()).isEqualTo(204);
        return order;
    }

    protected Answer sendDraft(Browser studio, Placed order) {
        return studio.post("/api/studio/orders/" + order.reference() + "/drafts", Map.of("link", "https://drafts.example/one", "note", "First draft"));
    }

    protected String status(Placed order) {
        return db.sql("select status from customer_order where reference = ?").params(order.reference()).query(String.class).single();
    }

    protected int count(String sql, Object... values) {
        return db.sql(sql).params(values).query(Integer.class).single();
    }

    protected static void eventually(BooleanSupplier fact) {
        long end = System.nanoTime() + Duration.ofSeconds(10).toNanos();
        while (!fact.getAsBoolean()) {
            assertThat(System.nanoTime()).as("It did not happen within ten seconds").isLessThan(end);
            try {
                Thread.sleep(40);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
        }
    }
}
