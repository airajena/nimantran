package in.nimantran.delivery;

import in.nimantran.access.AuditLog;
import in.nimantran.access.Customer;
import in.nimantran.access.Staff;
import in.nimantran.ordering.CustomerDataExpired;
import in.nimantran.ordering.OrderStatus;
import in.nimantran.ordering.OrderSummary;
import in.nimantran.ordering.Orders;
import in.nimantran.shared.Problem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class Deliveries {
    static final String HTTPS = "https://[^\\s\"'<>]{4,1000}";

    public record Draft(int number, String link, String note, Instant sentAt) {}

    public record Change(@NotNull @Size(max = 60) String area, @NotNull @Size(max = 1000) String wish) {}

    public record ChangeRound(int draft, Instant sentAt, List<Change> changes) {}

    /** @param label for example the guest group that gets this link */
    public record FinalLink(@NotBlank @Size(max = 80) String label, @NotBlank @Pattern(regexp = HTTPS, message = "Use a full https link.") String url) {}

    public record DeliveryView(List<Draft> drafts, List<ChangeRound> rounds, List<Change> openChanges, List<FinalLink> finalLinks) {}

    private static final TypeReference<List<Change>> CHANGES = new TypeReference<>() {};
    private final JdbcClient db;
    private final JsonMapper json;
    private final Clock clock;
    private final Orders orders;
    private final AuditLog audit;

    Deliveries(JdbcClient db, JsonMapper json, Clock clock, Orders orders, AuditLog audit) {
        this.db = db;
        this.json = json;
        this.clock = clock;
        this.orders = orders;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public DeliveryView of(UUID orderId) {
        List<Draft> drafts = db.sql("select number, link, note, sent_at from draft where order_public_id = ? order by number").params(orderId)
                .query((row, n) -> new Draft(row.getInt(1), row.getString(2), row.getString(3), row.getTimestamp(4).toInstant())).list();
        List<ChangeRound> rounds = db.sql("select d.number, c.sent_at, c.changes from change_round c join draft d on d.id = c.draft_id where d.order_public_id = ? order by d.number").params(orderId)
                .query((row, n) -> new ChangeRound(row.getInt(1), row.getTimestamp(2).toInstant(), json.readValue(row.getString(3), CHANGES))).list();
        List<Change> open = db.sql("select changes from open_changes where order_public_id = ?").params(orderId).query((row, n) -> json.readValue(row.getString(1), CHANGES)).optional().orElse(List.of());
        List<FinalLink> links = db.sql("select label, url from final_link where order_public_id = ? order by position").params(orderId).query((row, n) -> new FinalLink(row.getString(1), row.getString(2))).list();
        return new DeliveryView(drafts, rounds, open, links);
    }

    @Transactional
    void start(String reference, Staff staff) {
        OrderSummary order = orders.byReference(reference);
        orders.move(order.id(), OrderStatus.IN_DESIGN, staff.getName());
        audit.record(staff, "START", reference, null);
    }

    @Transactional
    void sendDraft(String reference, String link, String note, Staff staff) {
        OrderSummary order = orders.move(orders.byReference(reference).id(), OrderStatus.DRAFT_READY, staff.getName());
        db.sql("insert into draft (order_public_id, number, link, note, sent_at) select ?, coalesce(max(number), 0) + 1, ?, ?, ? from draft where order_public_id = ?")
                .params(order.id(), link, note, Timestamp.from(clock.instant()), order.id()).update();
        audit.record(staff, "SEND_DRAFT", reference, null);
    }

    @Transactional
    void deliver(String reference, List<FinalLink> links, Staff staff) {
        OrderSummary order = orders.move(orders.byReference(reference).id(), OrderStatus.DELIVERED, staff.getName());
        for (int i = 0; i < links.size(); i++) db.sql("insert into final_link (order_public_id, position, label, url) values (?, ?, ?, ?)").params(order.id(), i + 1, links.get(i).label(), links.get(i).url()).update();
        audit.record(staff, "DELIVER", reference, links.size() + " links");
    }

    /** Keeps a list the customer has not finished writing. */
    @Transactional
    void keepOpenChanges(Customer customer, List<Change> changes) {
        orders.holdIn(customer.orderId(), OrderStatus.DRAFT_READY);
        db.sql("insert into open_changes (order_public_id, changes, saved_at) values (?, ?::jsonb, ?) on conflict (order_public_id) do update set changes = excluded.changes, saved_at = excluded.saved_at")
                .params(customer.orderId(), json.writeValueAsString(changes), Timestamp.from(clock.instant())).update();
    }

    @Transactional
    void askForChanges(Customer customer, int draft, List<Change> changes) {
        if (changes.stream().anyMatch(c -> c.wish().isBlank())) throw Problem.invalid("EMPTY_CHANGE", "Write what should change, or remove the empty line.");
        orders.move(customer.orderId(), OrderStatus.CHANGES_REQUESTED, customer.getName());
        db.sql("insert into change_round (draft_id, changes, sent_at) values (?, ?::jsonb, ?)").params(latest(customer, draft), json.writeValueAsString(changes), Timestamp.from(clock.instant())).update();
        db.sql("delete from open_changes where order_public_id = ?").params(customer.orderId()).update();
    }

    @Transactional
    void approve(Customer customer, int draft) {
        orders.move(customer.orderId(), OrderStatus.APPROVED, customer.getName());
        db.sql("insert into approval (draft_id, names_checked, dates_checked, venues_checked, approved_at) values (?, true, true, true, ?)").params(latest(customer, draft), Timestamp.from(clock.instant())).update();
        db.sql("delete from open_changes where order_public_id = ?").params(customer.orderId()).update();
    }

    /** What the customer read must be the newest draft. */
    private long latest(Customer customer, int number) {
        record Row(long id, int number) {}
        Row newest = db.sql("select id, number from draft where order_public_id = ? order by number desc limit 1").params(customer.orderId()).query((row, n) -> new Row(row.getLong(1), row.getInt(2))).single();
        if (newest.number() != number) throw Problem.conflict("NEWER_DRAFT", "There is a newer draft. Look at that one first.");
        return newest.id();
    }

    /** The finished links stay: they are what the customer bought. */
    @ApplicationModuleListener
    void forget(CustomerDataExpired order) {
        db.sql("delete from approval where draft_id in (select id from draft where order_public_id = ?)").params(order.orderId()).update();
        db.sql("delete from change_round where draft_id in (select id from draft where order_public_id = ?)").params(order.orderId()).update();
        db.sql("delete from draft where order_public_id = ?").params(order.orderId()).update();
        db.sql("delete from open_changes where order_public_id = ?").params(order.orderId()).update();
    }
}
