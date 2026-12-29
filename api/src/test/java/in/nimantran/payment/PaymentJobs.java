package in.nimantran.payment;

import in.nimantran.access.Staff;
import in.nimantran.access.StaffRole;
import in.nimantran.shared.Problem;
import org.springframework.stereotype.Component;

import java.util.UUID;

/** Lets tests start the regular jobs, and the refund step that comes after the code was checked. */
@Component
public class PaymentJobs {
    private static final Staff SOMEONE = new Staff(new UUID(0, 1), StaffRole.OWNER);
    private final Payments payments;
    private final Refunds refunds;

    PaymentJobs(Payments payments, Refunds refunds) {
        this.payments = payments;
        this.refunds = refunds;
    }

    public void askAboutOpenPayments() {
        payments.askAboutOpenPayments();
    }

    public void expireUnpaidOrders() {
        payments.expireUnpaidOrders();
    }

    public void askAboutOpenRefunds() {
        refunds.askAboutOpenRefunds();
    }

    /** @return false when it was refused */
    public boolean refundWithoutCode(String reference, UUID orderId, long paise) {
        try {
            refunds.record(reference, orderId, paise, "Test", UUID.randomUUID(), SOMEONE);
            return true;
        } catch (Problem e) {
            return false;
        }
    }

    public String statusOfRefund(UUID orderId) {
        return refunds.of(orderId).getLast().status().name();
    }
}
