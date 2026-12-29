package in.nimantran.access;

import in.nimantran.shared.Problem;
import in.nimantran.shared.Settings;
import in.nimantran.shared.Tokens;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/** Counts how often something is done, in fixed windows. The counter survives a refused or failed request. */
@Service
public class RateLimits {
    private final JdbcClient db;
    private final Clock clock;
    private final Settings settings;

    RateLimits(JdbcClient db, Clock clock, Settings settings) {
        this.db = db;
        this.clock = clock;
        this.settings = settings;
    }

    /** @param who an address or email. Only a keyed hash of it is stored */
    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = Problem.class)
    public void count(String action, String who, int most, Duration window) {
        long length = window.toMillis();
        Instant start = Instant.ofEpochMilli(clock.millis() / length * length);
        String key = action + ":" + Tokens.hmacSha256(who.getBytes(StandardCharsets.UTF_8), settings.secretKey());
        int hits = db.sql("insert into rate_counter as c (counter_key, window_start, hits) values (?, ?, 1) on conflict (counter_key, window_start) do update set hits = c.hits + 1 returning hits")
                .params(key, Timestamp.from(start)).query(Integer.class).single();
        if (hits > most) throw new TooMany();
    }

    @Scheduled(cron = "0 15 * * * *")
    void forgetOldCounters() {
        db.sql("delete from rate_counter where window_start < ?").params(Timestamp.from(clock.instant().minus(Duration.ofDays(2)))).update();
    }

    /** Thrown after the count is saved, so asking again and again does not reset anything. */
    static final class TooMany extends Problem {
        TooMany() {
            super(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", "That was tried too often. Wait a while and try again.");
        }
    }
}
