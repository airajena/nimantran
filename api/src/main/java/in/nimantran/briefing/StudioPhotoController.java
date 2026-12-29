package in.nimantran.briefing;

import in.nimantran.media.Photos;
import in.nimantran.ordering.Orders;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
class StudioPhotoController {
    private final Photos photos;
    private final Orders orders;

    StudioPhotoController(Photos photos, Orders orders) {
        this.photos = photos;
        this.orders = orders;
    }

    @GetMapping("/api/studio/orders/{reference}/photos/{id}")
    ResponseEntity<Resource> photo(@PathVariable String reference, @PathVariable UUID id) {
        return BriefController.picture(photos.open(orders.byReference(reference).id(), id));
    }
}
