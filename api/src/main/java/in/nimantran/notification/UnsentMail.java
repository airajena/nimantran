package in.nimantran.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.modulith.events.EventPublication;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;

/**
 * Tries unfinished events again: emails, payment news and deletions. The wait grows with every try, up to six hours.
 * After three days it stops, and the row stays in event_publication for a person.
 */
@Component
class UnsentMail {
    private static final Logger log = LoggerFactory.getLogger(UnsentMail.class);
    private final FailedEventPublications failed;
    private final Clock clock;

    UnsentMail(FailedEventPublications failed, Clock clock) {
        this.failed = failed;
        this.clock = clock;
    }

    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1M")
    void tryAgain() {
        failed.resubmit(ResubmissionOptions.defaults().withBatchSize(50).withFilter(this::isDue));
    }

    private boolean isDue(EventPublication event) {
        Duration age = Duration.between(event.getPublicationDate(), clock.instant());
        if (age.compareTo(Duration.ofDays(3)) > 0) return false;
        Duration wait = Duration.ofMinutes(Math.min(360, 1L << Math.min(9, event.getCompletionAttempts())));
        boolean due = event.getLastResubmissionDate() == null || event.getLastResubmissionDate().plus(wait).isBefore(clock.instant());
        if (due) log.info("Trying {} again, attempt {}", event.getEvent().getClass().getSimpleName(), event.getCompletionAttempts() + 1);
        return due;
    }
}
