package in.nimantran.notification;

import in.nimantran.access.AccessLinkAsked;
import in.nimantran.access.AccessLinks;
import in.nimantran.ordering.OrderMoved;
import in.nimantran.ordering.OrderSummary;
import in.nimantran.ordering.Orders;
import in.nimantran.shared.Settings;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.UUID;

/** Every email to a customer carries a new link to the order. The link is made at the moment of sending and is not stored. */
@Component
class CustomerMail {
    private final Post post;
    private final Orders orders;
    private final AccessLinks links;
    private final Settings settings;

    CustomerMail(Post post, Orders orders, AccessLinks links, Settings settings) {
        this.post = post;
        this.orders = orders;
        this.links = links;
        this.settings = settings;
    }

    @Async
    @TransactionalEventListener
    void on(OrderMoved moved) {
        switch (moved.to()) {
            case PAID -> write(moved.orderId(), "We have your order", "Thank you. Your payment has arrived.\n\nNext, tell us about the wedding: names, functions and venues. It saves as you go, so you can finish it another day. The date of your first draft is counted from the day you send it.");
            case DRAFT_READY -> write(moved.orderId(), "Your draft is ready", "Your draft is ready. Look at it together with the family, then ask for changes or approve it.");
            case DELIVERED -> write(moved.orderId(), "Your invitation is ready to share", "Your invitation is finished. Open your order to find the links to share.");
            default -> { }
        }
    }

    @Async
    @TransactionalEventListener
    void on(AccessLinkAsked asked) {
        write(asked.orderId(), "The link to your order", "Here is the link you asked for. If that was not you, you can ignore this email.");
    }

    private void write(UUID orderId, String subject, String text) {
        OrderSummary order = orders.get(orderId);
        // The part after # never leaves the browser, so the token is not in any server's log.
        String link = settings.page("/order/open#" + links.create(orderId));
        post.send(order.email(), subject + " (" + order.reference() + ")", """
                %s

                Open your order: %s

                The link works once, for %d minutes. If it has ended, the page sends you a new one.

                Nimantran
                """.formatted(text, link, AccessLinks.LIFETIME.toMinutes()));
    }
}
