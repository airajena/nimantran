package in.nimantran.payment;

import in.nimantran.shared.Money;

import java.util.List;
import java.util.UUID;

/** The outside company that takes the money. Never call it while a database transaction is open. */
interface PaymentGateway {
    record GatewayPayment(String id, String orderId, boolean captured, Money amount, String method) {}

    /** @param ourId our own ID for the refund, which we sent along in the notes */
    record GatewayRefund(String id, RefundStatus status, String ourId) {}

    /** The gateway understood the request and said no. Any other failure leaves the result unknown. */
    class Refused extends RuntimeException {}

    boolean simulated();

    /** Goes to the browser, which needs it to open the payment window. */
    String publicKey();

    String createOrder(Money amount, String reference);

    List<GatewayPayment> paymentsOf(String gatewayOrderId);

    GatewayRefund refund(String paymentId, Money amount, UUID ourId);

    List<GatewayRefund> refundsOf(String paymentId);

    boolean isGenuineCheckout(String gatewayOrderId, String paymentId, String signature);
}
