package in.nimantran.payment;

import in.nimantran.access.Customer;
import in.nimantran.access.RateLimits;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/my-order/payment")
class PaymentController {
    record PaidInBrowser(@NotBlank @Size(max = 100) String razorpayPaymentId, @NotBlank @Size(max = 200) String razorpaySignature) {}

    /** @param paid false means we are still waiting for Razorpay. Ask for the order again in a few seconds */
    record PaymentState(boolean paid) {}

    private final Payments payments;
    private final RateLimits limits;

    PaymentController(Payments payments, RateLimits limits) {
        this.payments = payments;
        this.limits = limits;
    }

    @PostMapping
    Payments.Checkout start(@AuthenticationPrincipal Customer customer) {
        limits.count("payment", customer.getName(), 30, Duration.ofHours(1));
        return payments.start(customer.orderId());
    }

    @PostMapping("/confirmation")
    PaymentState confirm(@AuthenticationPrincipal Customer customer, @Valid @RequestBody PaidInBrowser paid) {
        limits.count("payment", customer.getName(), 30, Duration.ofHours(1));
        return new PaymentState(payments.confirm(customer.orderId(), paid.razorpayPaymentId(), paid.razorpaySignature()));
    }
}
