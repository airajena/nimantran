package in.nimantran.ordering;

import in.nimantran.access.AuditLog;
import in.nimantran.access.Staff;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StudioCancellationController {
    record Cancellation(@NotBlank(message = "Write a reason. It goes into the record.") @Size(max = 500) String reason) {}

    private final Orders orders;
    private final AuditLog audit;

    StudioCancellationController(Orders orders, AuditLog audit) {
        this.orders = orders;
        this.audit = audit;
    }

    /** Stops the work. A refund is a separate decision. */
    @PostMapping("/api/studio/orders/{reference}/cancellation")
    @PreAuthorize("hasRole('OWNER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void cancel(@PathVariable String reference, @Valid @RequestBody Cancellation cancellation, @AuthenticationPrincipal Staff owner) {
        orders.move(orders.byReference(reference).id(), OrderStatus.CANCELLED, owner.getName());
        audit.record(owner, "CANCEL", reference, cancellation.reason());
    }
}
