package in.nimantran.payment;

import in.nimantran.access.Customer;
import in.nimantran.shared.Problem;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Exists only on a developer's computer. It takes the place of Razorpay's window. */
@RestController
@Profile("dev")
class SimulatedPaymentController {
    private final PaymentGateway gateway;
    private final PaymentRequests requests;
    private final Payments payments;

    SimulatedPaymentController(PaymentGateway gateway, PaymentRequests requests, Payments payments) {
        this.gateway = gateway;
        this.requests = requests;
        this.payments = payments;
    }

    @PostMapping("/api/dev/payment")
    PaymentController.PaymentState pay(@AuthenticationPrincipal Customer customer) {
        if (!(gateway instanceof SimulatedGateway simulated)) throw Problem.notFound("Payments are not simulated here.");
        PaymentRequest request = requests.findByOrderPublicId(customer.orderId()).filter(r -> r.gatewayOrderId() != null).orElseThrow(() -> Problem.notFound("Start the payment first."));
        simulated.pay(request.gatewayOrderId(), request.amount());
        return new PaymentController.PaymentState(payments.check(request));
    }
}
