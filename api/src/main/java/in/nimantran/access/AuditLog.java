package in.nimantran.access;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Clock;

/** What staff did, and when. Rows can only be added. Never put personal data in the details. */
@Service
public class AuditLog {
    private final JdbcClient db;
    private final Clock clock;

    AuditLog(JdbcClient db, Clock clock) {
        this.db = db;
        this.clock = clock;
    }

    public void record(Staff who, String action, String target, String details) {
        db.sql("insert into audit_log (at, actor, action, target, details) values (?, ?, ?, ?, ?)").params(Timestamp.from(clock.instant()), who.getName(), action, target, details).update();
    }
}
