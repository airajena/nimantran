package in.nimantran.payment;

import in.nimantran.ordering.Orders;
import in.nimantran.payment.PaymentGateway.GatewayPayment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.UUID;

/** The only place where money becomes a paid order. The webhook, the browser and the regular check all end here. */
@Service
class Captures {
    private final PaymentRequests requests;
    private final Orders orders;
    private final JdbcClient db;
    private final Clock clock;

    Captures(PaymentRequests requests, Orders orders, JdbcClient db, Clock clock) {
        this.requests = requests;
        this.orders = orders;
        this.db = db;
        this.clock = clock;
    }

    /** Safe to call any number of times for one payment. @return what happened, for the event record */
    @Transactional
    String apply(GatewayPayment payment) {
        PaymentRequest request = requests.lockByGatewayOrder(payment.orderId()).orElse(null);
        if (request == null) return review("UNKNOWN_ORDER", payment);
        if (db.sql("select count(*) from payment where razorpay_payment_id = ?").params(payment.id()).query(Integer.class).single() > 0) return "ALREADY_APPLIED";
        if (!payment.amount().equals(request.amount())) return review("WRONG_AMOUNT", payment);
        if (request.isPaid()) return review("PAID_TWICE", payment);
        if (!orders.acceptPayment(request.orderId())) return review("ORDER_CLOSED", payment);
        request.paid();
        db.sql("insert into payment (payment_request_id, razorpay_payment_id, amount_paise, currency, method, captured_at) values (?, ?, ?, ?, ?, ?)")
                .params(request.id(), payment.id(), payment.amount().paise(), payment.amount().currency(), payment.method(), Timestamp.from(clock.instant())).update();
        return "APPLIED";
    }

    private String review(String problem, GatewayPayment payment) {
        db.sql("insert into payment_review (public_id, problem, razorpay_payment_id, razorpay_order_id, amount_paise, currency, noticed_at) values (?, ?, ?, ?, ?, ?, ?) on conflict (problem, razorpay_payment_id) do nothing")
                .params(UUID.randomUUID(), problem, payment.id(), payment.orderId(), payment.amount().paise(), payment.amount().currency(), Timestamp.from(clock.instant())).update();
        return "REVIEW_" + problem;
    }
}
