package in.nimantran.briefing;

import in.nimantran.media.Photos;
import in.nimantran.ordering.CustomerDataExpired;
import in.nimantran.ordering.OrderStatus;
import in.nimantran.ordering.Orders;
import in.nimantran.shared.Problem;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class Briefs {
    /** @param version send it back when saving. Zero means nothing is saved yet */
    public record BriefView(int version, BriefContent content, Instant savedAt, Instant submittedAt, List<Photos.Photo> photos) {}

    private final JdbcClient db;
    private final JsonMapper json;
    private final Clock clock;
    private final Orders orders;
    private final Photos photos;

    Briefs(JdbcClient db, JsonMapper json, Clock clock, Orders orders, Photos photos) {
        this.db = db;
        this.json = json;
        this.clock = clock;
        this.orders = orders;
        this.photos = photos;
    }

    @Transactional(readOnly = true)
    public BriefView of(UUID orderId) {
        return saved(orderId).orElseGet(() -> new BriefView(0, BriefContent.empty(orders.get(orderId).eventDate()), null, null, photos.of(orderId)));
    }

    /** Saves only over the version this browser has seen, so two open windows cannot undo each other. */
    @Transactional
    BriefView save(UUID orderId, int version, BriefContent content) {
        orders.holdIn(orderId, OrderStatus.PAID);
        Timestamp now = Timestamp.from(clock.instant());
        String text = json.writeValueAsString(content);
        int changed = version == 0
                ? db.sql("insert into brief (order_public_id, content, saved_at, version) values (?, ?::jsonb, ?, 1) on conflict (order_public_id) do nothing").params(orderId, text, now).update()
                : db.sql("update brief set content = ?::jsonb, saved_at = ?, version = version + 1 where order_public_id = ? and version = ?").params(text, now, orderId, version).update();
        if (changed == 0) throw changedElsewhere();
        return of(orderId);
    }

    @Transactional
    BriefView submit(UUID orderId, int version, String actor) {
        orders.holdIn(orderId, OrderStatus.PAID);
        BriefView brief = of(orderId);
        if (brief.version() != version) throw changedElsewhere();
        if (!brief.content().isComplete()) throw Problem.invalid("BRIEF_INCOMPLETE", "Both names are needed, and a name, date, time and venue for every function.");
        db.sql("update brief set submitted_at = ? where order_public_id = ?").params(Timestamp.from(clock.instant()), orderId).update();
        orders.move(orderId, OrderStatus.BRIEF_RECEIVED, actor);
        return of(orderId);
    }

    @ApplicationModuleListener
    void forget(CustomerDataExpired order) {
        db.sql("delete from brief where order_public_id = ?").params(order.orderId()).update();
        photos.removeAll(order.orderId());
    }

    private Optional<BriefView> saved(UUID orderId) {
        return db.sql("select version, content, saved_at, submitted_at from brief where order_public_id = ?").params(orderId)
                .query((row, n) -> new BriefView(row.getInt("version"), json.readValue(row.getString("content"), BriefContent.class), instant(row, "saved_at"), instant(row, "submitted_at"), photos.of(orderId))).optional();
    }

    private static Instant instant(ResultSet row, String column) throws SQLException {
        Timestamp value = row.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }

    private static Problem changedElsewhere() {
        return Problem.conflict("CHANGED_ELSEWHERE", "This form was changed in another window. Reload it to see the latest answers.");
    }
}
