package in.nimantran.payment;

import in.nimantran.shared.Problem;
import in.nimantran.shared.Tokens;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@Hidden
@RestController
class WebhookController {
    private static final int LARGEST = 256 * 1024;
    private final RazorpaySettings settings;
    private final PaymentEvents events;

    WebhookController(RazorpaySettings settings, PaymentEvents events) {
        this.settings = settings;
        this.events = events;
    }

    /** The signature covers the exact bytes, so nothing is read from the body before it has been checked. */
    @PostMapping("/api/payments/webhook")
    void receive(HttpServletRequest request, @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature, @RequestHeader(name = "x-razorpay-event-id", required = false) String eventId) throws IOException {
        byte[] body = request.getInputStream().readNBytes(LARGEST + 1);
        if (settings.webhookSecret().isBlank() || body.length > LARGEST || !Tokens.same(Tokens.hmacSha256(body, settings.webhookSecret()), signature)) throw new Problem(HttpStatus.BAD_REQUEST, "BAD_SIGNATURE", "The signature does not match.");
        events.store(eventId == null || eventId.isBlank() ? "body-" + Tokens.hmacSha256(body, settings.webhookSecret()) : eventId, body);
    }
}
