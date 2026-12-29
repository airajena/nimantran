package in.nimantran.delivery;

import in.nimantran.access.Staff;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/studio/orders/{reference}")
@ResponseStatus(HttpStatus.NO_CONTENT)
class StudioDraftController {
    record NewDraft(@NotBlank @Pattern(regexp = Deliveries.HTTPS, message = "Use a full https link.") String link, @NotNull @Size(max = 2000) String note) {}

    record Finished(@NotEmpty @Size(max = 20) List<Deliveries.@NotNull @Valid FinalLink> links) {}

    private final Deliveries deliveries;

    StudioDraftController(Deliveries deliveries) {
        this.deliveries = deliveries;
    }

    @PostMapping("/start")
    void start(@PathVariable String reference, @AuthenticationPrincipal Staff staff) {
        deliveries.start(reference, staff);
    }

    @PostMapping("/drafts")
    void sendDraft(@PathVariable String reference, @Valid @RequestBody NewDraft draft, @AuthenticationPrincipal Staff staff) {
        deliveries.sendDraft(reference, draft.link(), draft.note(), staff);
    }

    @PostMapping("/delivery")
    void deliver(@PathVariable String reference, @Valid @RequestBody Finished finished, @AuthenticationPrincipal Staff staff) {
        deliveries.deliver(reference, finished.links(), staff);
    }
}
