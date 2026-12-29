package in.nimantran.access;

import in.nimantran.shared.Problem;
import in.nimantran.shared.Tokens;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** Links that open one order. They work once, for fifteen minutes, and only their hash is stored. */
@Service
public class AccessLinks {
    public static final Duration LIFETIME = Duration.ofMinutes(15);
    private final JdbcClient db;
    private final Clock clock;
    private final OrderDirectory orders;
    private final ApplicationEventPublisher events;

    AccessLinks(JdbcClient db, Clock clock, OrderDirectory orders, ApplicationEventPublisher events) {
        this.db = db;
        this.clock = clock;
        this.orders = orders;
        this.events = events;
    }

    /** @return the token for the email. It cannot be read again later */
    @Transactional
    public String create(UUID orderId) {
        String token = Tokens.random();
        Instant now = clock.instant();
        db.sql("insert into access_link (order_public_id, token_hash, created_at, expires_at) values (?, ?, ?, ?)").params(orderId, Tokens.hash(token), Timestamp.from(now), Timestamp.from(now.plus(LIFETIME))).update();
        return token;
    }

    /** One statement decides, so two requests at the same moment cannot both use a link. */
    @Transactional
    UUID use(String token) {
        Timestamp now = Timestamp.from(clock.instant());
        return db.sql("update access_link set used_at = ? where token_hash = ? and used_at is null and expires_at > ? returning order_public_id").params(now, Tokens.hash(token), now)
                .query(UUID.class).optional().orElseThrow(() -> new Problem(HttpStatus.GONE, "LINK_ENDED", "This link has ended or was already used. Ask for a new one."));
    }

    /** Runs after the answer has gone out, so the time taken does not show whether there is an order. */
    @Async
    @Transactional
    public void askByEmail(String email) {
        orders.ordersOf(email).forEach(order -> events.publishEvent(new AccessLinkAsked(order)));
    }

    /** An old link can only make us send a new one to the address on the order. */
    @Async
    @Transactional
    public void askByOldLink(String token) {
        db.sql("select order_public_id from access_link where token_hash = ?").params(Tokens.hash(token)).query(UUID.class).optional().ifPresent(order -> events.publishEvent(new AccessLinkAsked(order)));
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "Asia/Kolkata")
    void forgetOldLinks() {
        db.sql("delete from access_link where created_at < ?").params(Timestamp.from(clock.instant().minus(Duration.ofDays(400)))).update();
    }
}
