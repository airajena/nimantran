package in.nimantran.briefing;

import in.nimantran.access.Customer;
import in.nimantran.access.RateLimits;
import in.nimantran.media.Photos;
import in.nimantran.ordering.OrderStatus;
import in.nimantran.ordering.Orders;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;

/** The order always comes from the session. No address here names one, so there is none to change. */
@RestController
@RequestMapping("/api/my-order/brief")
class BriefController {
    record SaveBrief(int version, @NotNull @Valid BriefContent content) {}

    record SubmitBrief(int version) {}

    private final Briefs briefs;
    private final Photos photos;
    private final Orders orders;
    private final RateLimits limits;
    private final TransactionTemplate transaction;

    BriefController(Briefs briefs, Photos photos, Orders orders, RateLimits limits, TransactionTemplate transaction) {
        this.briefs = briefs;
        this.photos = photos;
        this.orders = orders;
        this.limits = limits;
        this.transaction = transaction;
    }

    @GetMapping
    Briefs.BriefView read(@AuthenticationPrincipal Customer customer) {
        return briefs.of(customer.orderId());
    }

    @PutMapping
    Briefs.BriefView save(@AuthenticationPrincipal Customer customer, @Valid @RequestBody SaveBrief brief) {
        return briefs.save(customer.orderId(), brief.version(), brief.content());
    }

    @PostMapping("/submission")
    Briefs.BriefView submit(@AuthenticationPrincipal Customer customer, @RequestBody SubmitBrief brief) {
        return briefs.submit(customer.orderId(), brief.version(), customer.getName());
    }

    @PostMapping(path = "/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Photos.Photo addPhoto(@AuthenticationPrincipal Customer customer, @RequestPart("file") MultipartFile file) throws IOException {
        limits.count("photo", customer.getName(), 60, Duration.ofHours(1));
        transaction.executeWithoutResult(tx -> orders.holdIn(customer.orderId(), OrderStatus.PAID));
        Path upload = Files.createTempFile("photo-", null);
        try {
            file.transferTo(upload);
            Photos.Cleaned cleaned = photos.clean(upload);
            return transaction.execute(tx -> {
                orders.holdIn(customer.orderId(), OrderStatus.PAID);
                return photos.add(customer.orderId(), file.getOriginalFilename(), cleaned);
            });
        } finally {
            Files.deleteIfExists(upload);
        }
    }

    @GetMapping("/photos/{id}")
    ResponseEntity<Resource> photo(@AuthenticationPrincipal Customer customer, @PathVariable UUID id) {
        return picture(photos.open(customer.orderId(), id));
    }

    @DeleteMapping("/photos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removePhoto(@AuthenticationPrincipal Customer customer, @PathVariable UUID id) {
        transaction.executeWithoutResult(tx -> {
            orders.holdIn(customer.orderId(), OrderStatus.PAID);
            photos.remove(customer.orderId(), id);
        });
    }

    static ResponseEntity<Resource> picture(Resource file) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore()).body(file);
    }
}
