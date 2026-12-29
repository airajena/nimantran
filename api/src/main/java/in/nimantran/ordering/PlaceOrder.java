package in.nimantran.ordering;

import in.nimantran.catalog.Catalogue;
import in.nimantran.shared.India;
import in.nimantran.shared.Problem;
import in.nimantran.shared.Settings;
import in.nimantran.shared.Tokens;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

/** Takes a new order. The price always comes from the catalogue, never from the browser. */
@Service
class PlaceOrder {
    record NewOrder(@NotBlank @Size(max = 60) String productSlug, @NotBlank @Size(max = 60) String designSlug, @Size(max = 40) String colour,
                    @NotBlank @Size(min = 2, max = 80, message = "Use 2 to 80 letters.") String name,
                    @NotBlank @Email(message = "Check the email address.") @Size(max = 254) String email,
                    @NotBlank @Pattern(regexp = "\\+?[\\d\\s-]{10,17}", message = "Write the full number.") String whatsapp,
                    @NotNull LocalDate eventDate,
                    @NotBlank @Size(max = 40) String noticeVersion) {}

    /** The same two-day margin as checkDelivery in web/src/lib/dates.ts. */
    private static final int DAYS_AFTER_DRAFT = 2;
    private final CustomerOrders orders;
    private final Catalogue catalogue;
    private final Settings settings;
    private final JdbcClient db;
    private final Clock clock;
    private final TransactionTemplate transaction;

    PlaceOrder(CustomerOrders orders, Catalogue catalogue, Settings settings, JdbcClient db, Clock clock, TransactionTemplate transaction) {
        this.orders = orders;
        this.catalogue = catalogue;
        this.settings = settings;
        this.db = db;
        this.clock = clock;
        this.transaction = transaction;
    }

    /** The same key with the same details gives the same order, so a double tap or a lost answer is harmless. */
    OrderSummary place(UUID key, NewOrder form) {
        String hash = Tokens.hash(form.toString());
        return earlier(key, hash).orElseGet(() -> {
            CustomerOrder order = check(key, hash, form);
            try {
                return transaction.execute(tx -> save(order, form.noticeVersion()));
            } catch (DataIntegrityViolationException e) {
                return earlier(key, hash).orElseThrow(() -> e);
            }
        });
    }

    private Optional<OrderSummary> earlier(UUID key, String hash) {
        return orders.findByIdempotencyKey(key).map(order -> {
            if (!order.isSameRequest(hash) || order.status() != OrderStatus.AWAITING_PAYMENT) throw Problem.conflict("KEY_ALREADY_USED", "This order was already placed. Open it from your email, or start again.");
            return order.summary();
        });
    }

    private CustomerOrder check(UUID key, String hash, NewOrder form) {
        Catalogue.Product product = catalogue.product(form.productSlug()).orElseThrow(PlaceOrder::gone);
        Catalogue.Design design = catalogue.design(form.designSlug()).orElseThrow(PlaceOrder::gone);
        if (design.sample() && !settings.allowSampleOrders()) throw Problem.invalid("SAMPLE_DESIGN", "This is a sample design. It cannot be ordered yet.");
        if (form.colour() != null && !design.colours().contains(form.colour())) throw Problem.invalid("UNKNOWN_COLOUR", "This design does not come in that colour.");
        LocalDate today = India.today(clock);
        if (!form.eventDate().isAfter(today)) throw Problem.invalid("EVENT_IN_THE_PAST", "This date has already passed. Please check it.");
        if (form.eventDate().isAfter(today.plusYears(3))) throw Problem.invalid("EVENT_TOO_FAR", "This date is more than three years away. Please check it.");
        LocalDate draft = India.addWorkingDays(today, product.draftWorkingDays());
        if (!form.eventDate().isAfter(India.addWorkingDays(draft, DAYS_AFTER_DRAFT))) throw Problem.invalid("EVENT_TOO_SOON", "This is too close for us to promise a draft in time. Contact us before you order.");
        CustomerOrder.Contact contact = new CustomerOrder.Contact(form.name().trim(), form.email().trim(), international(form.whatsapp()));
        return new CustomerOrder("INV-" + Tokens.readable(4) + "-" + Tokens.readable(4), key, hash, product, design, form.colour(), contact, form.eventDate(), clock.instant());
    }

    private OrderSummary save(CustomerOrder order, String noticeVersion) {
        CustomerOrder saved = orders.saveAndFlush(order);
        Instant now = clock.instant();
        db.sql("insert into consent_record (order_id, notice_version, at) values (?, ?, ?)").params(saved.id(), noticeVersion, Timestamp.from(now)).update();
        return saved.summary();
    }

    /** Ten digits are an Indian number. Anything else must bring its own country code. */
    static String international(String written) {
        String digits = written.replaceAll("\\D", "");
        if (written.trim().startsWith("+")) return "+" + digits;
        String local = digits.startsWith("0") ? digits.substring(1) : digits;
        if (local.length() == 10) return "+91" + local;
        if (local.length() == 12 && local.startsWith("91")) return "+" + local;
        throw Problem.invalid("UNCLEAR_NUMBER", "Add the country code to the WhatsApp number, for example +44.");
    }

    private static Problem gone() {
        return Problem.invalid("NOT_AVAILABLE", "That design is no longer available.");
    }
}
