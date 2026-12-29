package in.nimantran.payment;

import in.nimantran.shared.Money;
import in.nimantran.shared.Tokens;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Stands in for Razorpay on a developer's computer. It keeps nothing after a restart and moves no money. */
class SimulatedGateway implements PaymentGateway {
    private final Map<String, Money> orders = new ConcurrentHashMap<>();
    private final Map<String, GatewayPayment> payments = new ConcurrentHashMap<>();

    /** Does what a customer does in Razorpay's window. */
    GatewayPayment pay(String gatewayOrderId, Money amount) {
        return payments.computeIfAbsent(gatewayOrderId, id -> new GatewayPayment("pay_simulated_" + Tokens.readable(12), id, true, orders.getOrDefault(id, amount), "simulated"));
    }

    @Override
    public boolean simulated() {
        return true;
    }

    @Override
    public String publicKey() {
        return "simulated";
    }

    @Override
    public String createOrder(Money amount, String reference) {
        String id = "order_simulated_" + Tokens.readable(12);
        orders.put(id, amount);
        return id;
    }

    @Override
    public List<GatewayPayment> paymentsOf(String gatewayOrderId) {
        GatewayPayment payment = payments.get(gatewayOrderId);
        return payment == null ? List.of() : List.of(payment);
    }

    @Override
    public GatewayRefund refund(String paymentId, Money amount, UUID ourId) {
        return new GatewayRefund("rfnd_simulated_" + Tokens.readable(12), RefundStatus.PROCESSED, ourId.toString());
    }

    @Override
    public List<GatewayRefund> refundsOf(String paymentId) {
        return List.of();
    }

    @Override
    public boolean isGenuineCheckout(String gatewayOrderId, String paymentId, String signature) {
        return false;
    }
}
