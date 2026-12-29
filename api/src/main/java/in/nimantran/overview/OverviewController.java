package in.nimantran.overview;

import in.nimantran.access.Customer;
import in.nimantran.briefing.Briefs;
import in.nimantran.delivery.Deliveries;
import in.nimantran.ordering.OrderStatus;
import in.nimantran.ordering.OrderSummary;
import in.nimantran.ordering.Orders;
import in.nimantran.payment.Payments;
import in.nimantran.payment.RefundStatus;
import in.nimantran.payment.Refunds;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api")
class OverviewController {
    record OrderView(String reference, OrderStatus status, String productSlug, String productName, String designSlug, String designName, String colour, long pricePaise, String currency, int draftWorkingDays, int changeRounds, int roundsLeft,
                     String name, String email, String whatsapp, LocalDate eventDate, Instant placedAt, LocalDate draftDue, Instant approvedAt) {
        static OrderView of(OrderSummary o) {
            return new OrderView(o.reference(), o.status(), o.productSlug(), o.productName(), o.designSlug(), o.designName(), o.colour(), o.price().paise(), o.price().currency(), o.draftWorkingDays(), o.changeRounds(), o.roundsLeft(), o.customerName(), o.email(), o.whatsapp(), o.eventDate(), o.placedAt(), o.draftDue(), o.approvedAt());
        }
    }

    /** The customer sees that money went back, but not the note the team wrote about it. */
    record CustomerRefund(long amountPaise, RefundStatus status, Instant askedAt) {}

    record CustomerOrderView(OrderView order, Payments.PaymentView payment, List<CustomerRefund> refunds, Deliveries.DeliveryView delivery) {}

    record StudioOrderView(OrderView order, Payments.PaymentView payment, List<Refunds.RefundView> refunds, Briefs.BriefView brief, Deliveries.DeliveryView delivery) {}

    record QueueItem(String reference, OrderStatus status, String productName, String designName, String colour, String name, LocalDate eventDate, LocalDate draftDue, Instant placedAt, int roundsLeft) {}

    record QueueView(List<QueueItem> orders, String next) {}

    private static final Set<OrderStatus> OPEN = EnumSet.range(OrderStatus.PAID, OrderStatus.APPROVED);
    private final Orders orders;
    private final Payments payments;
    private final Refunds refunds;
    private final Briefs briefs;
    private final Deliveries deliveries;

    OverviewController(Orders orders, Payments payments, Refunds refunds, Briefs briefs, Deliveries deliveries) {
        this.orders = orders;
        this.payments = payments;
        this.refunds = refunds;
        this.briefs = briefs;
        this.deliveries = deliveries;
    }

    @GetMapping("/my-order")
    CustomerOrderView mine(@AuthenticationPrincipal Customer customer) {
        List<CustomerRefund> back = refunds.of(customer.orderId()).stream().map(r -> new CustomerRefund(r.amountPaise(), r.status(), r.askedAt())).toList();
        return new CustomerOrderView(OrderView.of(orders.get(customer.orderId())), payments.of(customer.orderId()), back, deliveries.of(customer.orderId()));
    }

    /** @param status leave it out for every order that still needs work */
    @GetMapping("/studio/orders")
    QueueView queue(@RequestParam(required = false) OrderStatus status, @RequestParam(required = false) String after, @RequestParam(defaultValue = "50") int size) {
        Orders.QueuePage page = orders.queue(status == null ? OPEN : EnumSet.of(status), after, Math.clamp(size, 1, 50));
        return new QueueView(page.orders().stream().map(o -> new QueueItem(o.reference(), o.status(), o.productName(), o.designName(), o.colour(), o.customerName(), o.eventDate(), o.draftDue(), o.placedAt(), o.roundsLeft())).toList(), page.next());
    }

    @GetMapping("/studio/orders/{reference}")
    StudioOrderView one(@PathVariable String reference) {
        OrderSummary order = orders.byReference(reference);
        return new StudioOrderView(OrderView.of(order), payments.of(order.id()), refunds.of(order.id()), briefs.of(order.id()), deliveries.of(order.id()));
    }
}
