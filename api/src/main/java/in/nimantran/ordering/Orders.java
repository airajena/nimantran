package in.nimantran.ordering;

import in.nimantran.access.OrderDirectory;
import in.nimantran.shared.India;
import in.nimantran.shared.Problem;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Limit;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** The door to orders for every other module. */
@Service
public class Orders implements OrderDirectory {
    public record QueuePage(List<OrderSummary> orders, String next) {}

    private static final LocalDate NEVER = LocalDate.of(9999, 12, 31);
    private static final int DAYS_KEPT = 90;
    private final CustomerOrders orders;
    private final JdbcClient db;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    Orders(CustomerOrders orders, JdbcClient db, Clock clock, ApplicationEventPublisher events) {
        this.orders = orders;
        this.db = db;
        this.clock = clock;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public OrderSummary get(UUID orderId) {
        return orders.findByPublicId(orderId).map(CustomerOrder::summary).orElseThrow(Orders::missing);
    }

    @Transactional(readOnly = true)
    public OrderSummary byReference(String reference) {
        return orders.findByReference(reference).map(CustomerOrder::summary).orElseThrow(Orders::missing);
    }

    /** Moves the order one step, or refuses. The caller's own changes are saved together with it, or not at all. */
    @Transactional
    public OrderSummary move(UUID orderId, OrderStatus to, String actor) {
        CustomerOrder order = orders.lock(orderId).orElseThrow(Orders::missing);
        Instant now = clock.instant();
        OrderStatus from = order.move(to, now);
        db.sql("insert into order_status_change (order_id, from_status, to_status, actor, at) values (?, ?, ?, ?, ?)").params(order.id(), from.name(), to.name(), actor, Timestamp.from(now)).update();
        events.publishEvent(new OrderMoved(orderId, to));
        return order.summary();
    }

    /** Holds the order still while something that belongs to one status is changed. */
    @Transactional
    public OrderSummary holdIn(UUID orderId, OrderStatus needed) {
        CustomerOrder order = orders.lock(orderId).orElseThrow(Orders::missing);
        if (order.status() != needed) throw Problem.conflict("ORDER_MOVED_ON", "This order has moved on. Reload the page to see where it is.");
        return order.summary();
    }

    /** @return false when the order no longer waits for money, so the payment needs a person */
    @Transactional
    public boolean acceptPayment(UUID orderId) {
        if (orders.lock(orderId).orElseThrow(Orders::missing).status() != OrderStatus.AWAITING_PAYMENT) return false;
        move(orderId, OrderStatus.PAID, "razorpay");
        return true;
    }

    @Transactional(readOnly = true)
    public List<UUID> unpaidSince(Instant before, int most) {
        return orders.unpaidSince(before, Limit.of(most));
    }

    @Override
    @Transactional(readOnly = true)
    public List<UUID> ordersOf(String email) {
        return orders.idsByEmail(email, Limit.of(3));
    }

    /** @param after the `next` value of the page before, or null */
    @Transactional(readOnly = true)
    public QueuePage queue(Collection<OrderStatus> statuses, String after, int size) {
        LocalDate due = LocalDate.MIN.withYear(1);
        long id = 0;
        if (after != null) {
            try {
                String[] parts = after.split("_");
                due = LocalDate.parse(parts[0]);
                id = Long.parseLong(parts[1]);
            } catch (RuntimeException e) {
                throw Problem.invalid("UNKNOWN_CURSOR", "Start again from the first page.");
            }
        }
        List<CustomerOrder> found = orders.queue(statuses, NEVER, due, id, Limit.of(size + 1));
        List<OrderSummary> page = found.stream().limit(size).map(CustomerOrder::summary).toList();
        if (found.size() <= size) return new QueuePage(page, null);
        CustomerOrder last = found.get(size - 1);
        return new QueuePage(page, (last.summary().draftDue() == null ? NEVER : last.summary().draftDue()) + "_" + last.id());
    }

    /** Details of a wedding are deleted ninety days after it. */
    @Scheduled(cron = "0 0 4 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void expireOldDetails() {
        for (CustomerOrder order : orders.weddingsBefore(India.today(clock).minusDays(DAYS_KEPT), Limit.of(200))) {
            order.detailsErased(clock.instant());
            events.publishEvent(new CustomerDataExpired(order.publicId()));
        }
    }

    private static Problem missing() {
        return Problem.notFound("There is no such order.");
    }
}
