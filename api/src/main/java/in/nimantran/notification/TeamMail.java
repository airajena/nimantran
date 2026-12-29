package in.nimantran.notification;

import in.nimantran.enquiry.EnquiryReceived;
import in.nimantran.ordering.OrderMoved;
import in.nimantran.ordering.OrderSummary;
import in.nimantran.ordering.Orders;
import in.nimantran.shared.Settings;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Tells the team what to do next. No names, numbers or venues here: those are only in Studio. */
@Component
class TeamMail {
    private final Post post;
    private final Orders orders;
    private final Settings settings;

    TeamMail(Post post, Orders orders, Settings settings) {
        this.post = post;
        this.orders = orders;
        this.settings = settings;
    }

    @Async
    @TransactionalEventListener
    void on(OrderMoved moved) {
        String news = switch (moved.to()) {
            case PAID -> "is paid. The customer now fills in the details.";
            case BRIEF_RECEIVED -> "has its details. You can start the design.";
            case CHANGES_REQUESTED -> "has a list of changes.";
            case APPROVED -> "is approved. Make the final files and send them.";
            default -> null;
        };
        if (news == null) return;
        OrderSummary order = orders.get(moved.orderId());
        String due = order.draftDue() == null ? "" : "\nFirst draft due: " + order.draftDue();
        post.toTeam(order.reference() + " " + news, """
                %s %s

                %s, %s%s
                Open it in Studio: %s
                """.formatted(order.reference(), news, order.productName(), order.designName() + (order.colour() == null ? "" : " in " + order.colour()), due, settings.page("/studio/orders/" + order.reference())));
    }

    @Async
    @TransactionalEventListener
    void on(EnquiryReceived enquiry) {
        post.toTeam("New question on the website", "Someone wrote to us through the website.\n\nRead it in Studio: " + settings.page("/studio/enquiries") + "\n");
    }
}
