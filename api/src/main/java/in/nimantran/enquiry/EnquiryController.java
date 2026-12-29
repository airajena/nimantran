package in.nimantran.enquiry;

import in.nimantran.access.AuditLog;
import in.nimantran.access.RateLimits;
import in.nimantran.access.Staff;
import in.nimantran.shared.Problem;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
class EnquiryController {
    enum Kind { CONTACT, CUSTOM }

    /** @param website a box that people cannot see. Only programs fill it in */
    record NewEnquiry(@NotNull Kind kind, @NotBlank @Size(max = 80) String name, @Email(message = "Check the email address.") @Size(max = 254) String email,
                      @Pattern(regexp = "|\\+?[\\d\\s-]{10,17}", message = "Write the full number.") String whatsapp, LocalDate eventDate, @NotBlank @Size(max = 3000) String message, @Size(max = 200) String website) {
        @AssertTrue(message = "Leave an email address or a WhatsApp number, so we can answer.")
        boolean isReachable() {
            return given(email) || given(whatsapp);
        }
    }

    record EnquiryView(UUID id, Kind kind, String name, String email, String whatsapp, LocalDate eventDate, String message, Instant receivedAt) {}

    private final JdbcClient db;
    private final RateLimits limits;
    private final AuditLog audit;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    EnquiryController(JdbcClient db, RateLimits limits, AuditLog audit, ApplicationEventPublisher events, Clock clock) {
        this.db = db;
        this.limits = limits;
        this.audit = audit;
        this.events = events;
        this.clock = clock;
    }

    @PostMapping("/api/enquiries")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    void send(@Valid @RequestBody NewEnquiry enquiry, HttpServletRequest request) {
        limits.count("enquiry-ip", request.getRemoteAddr(), 5, Duration.ofHours(1));
        if (given(enquiry.website())) return;
        UUID id = UUID.randomUUID();
        db.sql("insert into enquiry (public_id, kind, name, email, whatsapp, event_date, message, received_at) values (?, ?, ?, ?, ?, ?, ?, ?)")
                .params(id, enquiry.kind().name(), enquiry.name().trim(), given(enquiry.email()) ? enquiry.email().trim() : null, given(enquiry.whatsapp()) ? enquiry.whatsapp().trim() : null, enquiry.eventDate(), enquiry.message().trim(), Timestamp.from(clock.instant())).update();
        events.publishEvent(new EnquiryReceived(id));
    }

    /** Those still without an answer, the oldest first. */
    @GetMapping("/api/studio/enquiries")
    List<EnquiryView> open() {
        return db.sql("select public_id, kind, name, email, whatsapp, event_date, message, received_at from enquiry where answered_at is null order by id limit 50")
                .query((row, n) -> new EnquiryView(row.getObject(1, UUID.class), Kind.valueOf(row.getString(2)), row.getString(3), row.getString(4), row.getString(5), row.getObject(6, LocalDate.class), row.getString(7), row.getTimestamp(8).toInstant())).list();
    }

    @PostMapping("/api/studio/enquiries/{id}/answered")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void answered(@PathVariable UUID id, @AuthenticationPrincipal Staff staff) {
        int changed = db.sql("update enquiry set answered_by = ?, answered_at = ? where public_id = ? and answered_at is null").params(staff.getName(), Timestamp.from(clock.instant()), id).update();
        if (changed == 0) throw Problem.notFound("There is no such open enquiry.");
        audit.record(staff, "ANSWER_ENQUIRY", id.toString(), null);
    }

    private static boolean given(String text) {
        return text != null && !text.isBlank();
    }
}
