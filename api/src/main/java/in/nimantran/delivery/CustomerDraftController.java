package in.nimantran.delivery;

import in.nimantran.access.Customer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/my-order")
class CustomerDraftController {
    record OpenChanges(@NotNull @Size(max = 40) List<Deliveries.@NotNull @Valid Change> changes) {}

    record AskedChanges(@NotEmpty @Size(max = 40) List<Deliveries.@NotNull @Valid Change> changes) {}

    record Approval(@AssertTrue(message = "Check the names first.") boolean namesChecked, @AssertTrue(message = "Check the dates first.") boolean datesChecked, @AssertTrue(message = "Check the venues first.") boolean venuesChecked) {}

    private final Deliveries deliveries;

    CustomerDraftController(Deliveries deliveries) {
        this.deliveries = deliveries;
    }

    @PutMapping("/open-changes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void keep(@AuthenticationPrincipal Customer customer, @Valid @RequestBody OpenChanges open) {
        deliveries.keepOpenChanges(customer, open.changes());
    }

    @PostMapping("/drafts/{number}/change-round")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void ask(@AuthenticationPrincipal Customer customer, @PathVariable int number, @Valid @RequestBody AskedChanges asked) {
        deliveries.askForChanges(customer, number, asked.changes());
    }

    @PostMapping("/drafts/{number}/approval")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void approve(@AuthenticationPrincipal Customer customer, @PathVariable int number, @Valid @RequestBody Approval approval) {
        deliveries.approve(customer, number);
    }
}
