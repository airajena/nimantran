package in.nimantran.notification;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Lets a test start the regular retry. */
@Component
public class MailJobs {
    private final UnsentMail unsent;
    private final JdbcClient db;

    MailJobs(UnsentMail unsent, JdbcClient db) {
        this.unsent = unsent;
        this.db = db;
    }

    public void tryAgain() {
        unsent.tryAgain();
    }

    public int failed() {
        return db.sql("select count(*) from event_publication where status = 'FAILED'").query(Integer.class).single();
    }
}
